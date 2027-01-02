import type { User } from "@supabase/supabase-js";
import { supabaseAdmin } from "@/lib/supabase-admin";
import { pragueDateStr } from "@/lib/date";
import { odhadDitete, tridaUzivatele } from "@/lib/odhad-server";
import { krystaly, type SbirkaStav } from "@/lib/sbirka";
import { normalizujDoporuceni, nazevTematu, tridaDoporuceni, type Doporuceni } from "@/lib/doporuceni";
import { isTopicLocked } from "@/lib/subscription";
import { maPremium } from "@/lib/premium-server";
import { coPoslat, serie, ZACATEK_SEZONY, type VstupRozhodnuti } from "./rozhodnuti";
import { emailovyStav, posliEmailZakovi } from "./odeslat";
import type { DataZaka, EmailZaka } from "./katalog";

/**
 * Denní běh připomínek (cron 16:00). Projde účty z letošní sezóny, z tréninků a diagnostiky rozhodne, kdo dostane
 * který e-mail (rozhodnuti.ts), doplní skutečná data (odhad, série, krystaly) a pošle. S nanecisto = true nic
 * neposílá, jen vrátí seznam (admin → E-maily, kontrola před ostrým během).
 */

export interface PolozkaBehu { uid: string; email: string; trida: 5 | 9; posle: EmailZaka; vysledek?: string }

async function vsichniUzivatele(): Promise<User[]> {
  const out: User[] = [];
  for (let page = 1; page <= 50; page++) {
    const { data, error } = await supabaseAdmin!.auth.admin.listUsers({ page, perPage: 1000 });
    if (error) throw error;
    out.push(...data.users);
    if (data.users.length < 1000) break;
  }
  return out;
}

/** Načte všechny řádky po 1000 (PostgREST jich víc najednou nevrátí). */
async function vsechnyRadky<T>(dotaz: (od: number, do_: number) => PromiseLike<{ data: T[] | null; error: { message: string } | null }>): Promise<T[]> {
  const out: T[] = [];
  for (let od = 0; ; od += 1000) {
    const { data, error } = await dotaz(od, od + 999);
    if (error) throw new Error(error.message);
    out.push(...(data ?? []));
    if (!data || data.length < 1000) break;
  }
  return out;
}

export interface VstupUctu { u: User; vstup: VstupRozhodnuti; plan: Doporuceni | null }

/**
 * Údaje, podle kterých se rozhoduje, kdo co dostane: pro všechny účty ze sezóny, nebo jen pro jeden (karta žáka).
 * Volá je ostrý běh i přehled v adminu, aby admin ukazoval přesně to, co se opravdu pošle.
 */
export async function nactiVstupy(jen?: string): Promise<VstupUctu[]> {
  if (!supabaseAdmin) throw new Error("Chybí service role");
  const dnes = pragueDateStr();
  const ted = new Date().toISOString();

  const vsichni = jen ? [(await supabaseAdmin.auth.admin.getUserById(jen)).data.user].filter((u) => u !== null) : await vsichniUzivatele();
  const uzivatele = vsichni.filter((u) => pragueDateStr(new Date(u.created_at)) >= ZACATEK_SEZONY);
  if (!uzivatele.length) return [];
  const ids = new Set(uzivatele.map((u) => u.id));

  const [treninky, diagnostiky] = await Promise.all([
    vsechnyRadky<{ user_id: string; date: string }>((a, b) => {
      const q = supabaseAdmin!.from("sessions").select("user_id, date").gte("date", ZACATEK_SEZONY);
      return (jen ? q.eq("user_id", jen) : q).order("date").range(a, b);
    }),
    vsechnyRadky<{ user_id: string; updated_at: string }>((a, b) => {
      const q = supabaseAdmin!.from("diagnostic_results").select("user_id, updated_at");
      return (jen ? q.eq("user_id", jen) : q).order("updated_at").range(a, b);
    }),
  ]);
  const treninkyUctu = new Map<string, string[]>();
  for (const t of treninky) if (ids.has(t.user_id)) treninkyUctu.set(t.user_id, [...(treninkyUctu.get(t.user_id) ?? []), t.date]);
  // Diagnostika: první den, kdy má účet výsledky (řádky po tématech, bereme nejstarší)
  const diagUctu = new Map<string, string>();
  for (const d of diagnostiky) if (ids.has(d.user_id) && !diagUctu.has(d.user_id)) diagUctu.set(d.user_id, pragueDateStr(new Date(d.updated_at)));

  // Plány z testů nanečisto, které dorazily v posledních dnech, a jestli z nich žák už něco řešil
  const odPlanu = new Date(Date.now() - 5 * 86400000).toISOString();
  const qPlany = supabaseAdmin.from("plan_po_testu")
    .select("user_id, doporuceni, ulozeno_at").eq("zdroj", "propojeni").is("splneno_at", null).gte("ulozeno_at", odPlanu);
  const { data: plany, error: chybaPlanu } = await (jen ? qPlany.eq("user_id", jen) : qPlany).limit(1000);
  if (chybaPlanu) throw new Error(chybaPlanu.message);
  const planUctu = new Map<string, { d: Doporuceni; prislo: string; zacal: boolean }>();
  for (const r of plany ?? []) {
    const d = normalizujDoporuceni(r.doporuceni);
    if (d && ids.has(r.user_id as string)) planUctu.set(r.user_id as string, { d, prislo: pragueDateStr(new Date(r.ulozeno_at as string)), zacal: false });
  }
  if (planUctu.size) {
    const reseno = await vsechnyRadky<{ user_id: string; datum: string; temata: unknown }>((a, b) =>
      supabaseAdmin!.from("procvicovani").select("user_id, datum, temata").in("user_id", [...planUctu.keys()]).gte("datum", odPlanu.slice(0, 10)).order("datum").range(a, b));
    for (const r of reseno) {
      const p = planUctu.get(r.user_id);
      if (!p || r.datum < p.prislo || !Array.isArray(r.temata)) continue;
      if ((r.temata as { k?: string }[]).some((t) => p.d.top.some((x) => x.k === t?.k))) p.zacal = true;
    }
  }

  return uzivatele.filter((u) => u.email).map((u) => {
    const trida = tridaUzivatele(u);
    const planT = planUctu.get(u.id);
    const planTest = planT && tridaDoporuceni(planT.d) === trida ? planT : null;
    return {
      u, plan: planTest?.d ?? null,
      vstup: {
        trida,
        registrace: pragueDateStr(new Date(u.created_at)),
        emailPotvrzen: !!u.email_confirmed_at,
        testovaci: !!u.app_metadata?.testovaci,
        diagnostika: diagUctu.get(u.id) ?? null,
        treninky: treninkyUctu.get(u.id) ?? [],
        planTest: planTest ? { test: planTest.d.test.d, prislo: planTest.prislo, zacal: planTest.zacal } : null,
        stav: emailovyStav(u),
        dnes, ted,
      },
    };
  });
}

export async function denniBeh(nanecisto: boolean): Promise<{ dnes: string; polozky: PolozkaBehu[] }> {
  if (!supabaseAdmin) throw new Error("Chybí service role");
  const dnes = pragueDateStr();
  const polozky: PolozkaBehu[] = [];
  for (const { u, vstup, plan } of await nactiVstupy()) {
    const { trida, treninky: dny } = vstup;
    const posle = coPoslat(vstup);
    if (!posle) continue;
    const polozka: PolozkaBehu = { uid: u.id, email: u.email!, trida, posle };
    polozky.push(polozka);
    if (nanecisto) continue;

    const data: DataZaka = { trida, dnes };
    if (posle === "plan" || posle === "sto_dni") {
      const o = await odhadDitete(supabaseAdmin, u, dnes);
      const nej = [...o.temata].sort((a, b) => (b.max - b.body) - (a.max - a.body))[0];
      data.odhad = o.bezDat ? undefined : { celkem: o.celkem, max: o.max, tema: nej && nej.max - nej.body >= 1 ? { klic: nej.tema, label: nej.label } : null };
      if (posle === "sto_dni" && data.odhad?.tema) data.temaZamcene = isTopicLocked(data.odhad.tema.klic, await maPremium(u.id));
    }
    if (posle === "plan_test" && plan) {
      const jmeno = u.user_metadata?.first_name;
      if (typeof jmeno === "string" && jmeno.trim()) data.jmeno = jmeno.trim().slice(0, 30);
      const ztraty = (k: string) => plan.top.filter((t) => t.k === k).reduce((a, t) => a + t.max - t.pts, 0);
      data.planTest = {
        datum: plan.test.d,
        temata: [...plan.top].sort((a, b) => ztraty(b.k) - ztraty(a.k)).map((t) => nazevTematu(t)),
      };
    }
    if (posle === "styska") {
      const serazene = [...new Set(dny)].sort();
      data.posledniTrenink = serazene[serazene.length - 1];
      data.serie = serie(dny);
      const { data: sb } = await supabaseAdmin.from("user_sbirka").select("state").eq("user_id", u.id).maybeSingle();
      const st = sb?.state as SbirkaStav | undefined;
      if (st && typeof st.ziskano === "number") data.krystaly = krystaly(st);
    }
    const r = await posliEmailZakovi(u, posle, data);
    polozka.vysledek = r.ok ? "odesláno" : `chyba: ${r.chyba}`;
  }
  return { dnes, polozky };
}
