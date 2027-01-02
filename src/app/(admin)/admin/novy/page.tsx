import { Suspense } from "react";
import Link from "next/link";
import Stranka, { ChybaMigrace } from "@/components/admin2/Stranka";
import { zaku } from "@/components/admin2/Prvky";
import { nactiDoporuceni, nactiZaklad } from "@/lib/admin2/stranka";
import { bezMigrace } from "@/lib/admin2/data";
import { cileSezony } from "@/lib/admin2/metriky";
import { zobraz } from "@/lib/admin2/sdileni";
import { supabaseAdmin } from "@/lib/supabase-admin";
import { pragueDateStr } from "@/lib/date";
import { nactiNakupy } from "@/lib/admin2/nakupy";
import { nactiNedokoncene } from "@/lib/admin2/nedokoncene";
import { Analytika, AktivitaFeed, CilKarta, Nakupy, NedokoncenePlatby, TedVAppce } from "@/components/admin2/Domu";
import { nactiDnesSamo } from "@/lib/admin2/co-kdy";
import { DnesSamoKarta } from "@/components/admin2/CoKdy";
import { nactiAnalytiku, nactiFeed, obdobiZ, type ObdobiDomu } from "@/lib/admin2/domu";

/**
 * Dnes: kdo je teď v appce, kdo co koupil, analytika s grafy, aktivita s čárou „nové od…“ a nejbližší cíl.
 * Od 30. 12. 2026 jsou fronta akcí, cíle a plán týdne v Plánu a dlaždice s lidmi v Číslech (Kdo je za čísly).
 */
export const metadata = { title: "Dnes · MateMax Admin" };

type SP = Promise<Record<string, string | string[] | undefined>>;

/** Kdy byl admin otevřený naposledy (nová návštěva = víc než 30 min od poslední aktivity). Podle toho se v Aktivitě oddělí novinky. */
async function odPosledniNavstevy(demo: boolean): Promise<string | null> {
  if (demo || !supabaseAdmin) return new Date(Date.now() - 86_400_000).toISOString();
  const db = supabaseAdmin;
  const { data } = await db.from("admin_nastaveni").select("hodnota").eq("klic", "navsteva").maybeSingle();
  const h = (data?.hodnota ?? {}) as { predchozi?: string; posledni?: string };
  const ted = new Date().toISOString();
  const od = !h.posledni || Date.now() - Date.parse(h.posledni) > 30 * 60_000 ? h.posledni ?? null : h.predchozi ?? null;
  await db.from("admin_nastaveni").upsert({ klic: "navsteva", hodnota: { predchozi: od, posledni: ted }, upraveno_at: ted });
  return od;
}

async function online(demo: boolean, idsZaku: Set<string>): Promise<{ zaci: string[]; anonymne: number }> {
  if (demo || !supabaseAdmin) return { zaci: [], anonymne: 0 };
  const [{ data: hb }, { data: nav }] = await Promise.all([
    supabaseAdmin.from("analytics_events").select("user_id").eq("event_name", "app_heartbeat").gte("created_at", new Date(Date.now() - 120_000).toISOString()).limit(200),
    supabaseAdmin.from("analytics_events").select("properties").eq("event_name", "page_viewed").gte("created_at", new Date(Date.now() - 300_000).toISOString()).limit(500),
  ]);
  const zaci = [...new Set((hb ?? []).map((r) => r.user_id as string).filter((u) => idsZaku.has(u)))];
  const anonymne = new Set((nav ?? []).filter((r) => !(r.properties as Record<string, unknown>)?.prihlasen).map((r) => (r.properties as Record<string, string>)?.v)).size;
  return { zaci, anonymne };
}

/** Co appka dnes dělá sama (návrh schválený 1. 1. 2027). Načítá se zvlášť, ať nezdržuje zbytek stránky. */
async function DnesSamo({ demo }: { demo: boolean }) {
  const z = await nactiZaklad(demo);
  const d = await nactiDnesSamo(z).catch((e) => { console.error("[admin2] dnes samo", e); return null; });
  return d && <DnesSamoKarta {...d} demo={demo} />;
}

export default async function Dnes({ searchParams }: { searchParams: SP }) {
  const sp = await searchParams;
  const demo = sp.demo === "1";
  const dnesD = new Date().toLocaleDateString("cs-CZ", { weekday: "long", day: "numeric", month: "numeric", timeZone: "Europe/Prague" });
  let obsah: React.ReactNode;
  const z = await bezMigrace(() => nactiZaklad(demo));
  if (!z) return <Stranka sekce="dnes" titulek="Dnes" demo={demo}><ChybaMigrace /></Stranka>;
  {
    const { aktivni } = await nactiDoporuceni(demo);
    const podleId = new Map(z.zaci.map((x) => [x.id, x]));
    const jm = (id: string) => { const x = podleId.get(id); return x ? zobraz(x, z.k.sdileni, z.ps).jmeno : "?"; };
    const [od, onl] = await Promise.all([odPosledniNavstevy(z.k.demo), online(z.k.demo, new Set(z.zaci.map((x) => x.id)))]);
    // Na Dnes jen cíl, který končí nejdřív a jde spočítat; všechny jsou v Plánu
    const cil = cileSezony(z.zaci, z.nastaveni).filter((c) => c.hodnota !== null && c.doKdy >= pragueDateStr()).sort((a, b) => a.doKdy.localeCompare(b.doKdy))[0];
    // Horní část ve stylu Wixu (mockup 30. 11. 2026): období analytiky v adrese ?an= (filtr dlaždic níž má vlastní ?obdobi=)
    const an = obdobiZ(sp.an);
    const adresaAn = (o: ObdobiDomu) => { const p = new URLSearchParams(); for (const [k, v] of Object.entries(sp)) if (typeof v === "string" && k !== "an") p.set(k, v); if (o !== "30") p.set("an", o); const s = p.toString(); return s ? `/admin/novy?${s}` : "/admin/novy"; };
    const [nakupy, analytika, feed, nedokoncene] = await Promise.all([nactiNakupy(z.zaci, jm, z.k.demo), nactiAnalytiku(an, z.zaci, z.aktivita, z.k.demo), nactiFeed(z.zaci, jm, z.k.demo), nactiNedokoncene(z.zaci, z.k)]);
    obsah = (
      <>
        <div className="a2-dva">
          <div className="a2-sekce">
            <TedVAppce zaci={onl.zaci.map((id) => ({ id, jmeno: jm(id), trida: podleId.get(id)?.trida ?? 9 }))} anonymne={onl.anonymne} sdileni={z.k.sdileni} />
            {nedokoncene.length > 0 && <NedokoncenePlatby polozky={nedokoncene.map((n) => ({ ...n, jmeno: jm(n.userId), trida: podleId.get(n.userId)?.trida ?? 9 }))} demo={demo} />}
            <Nakupy polozky={nakupy} />
            <Analytika obdobi={an} r={analytika.r} metriky={analytika.metriky} adresa={adresaAn} />
          </div>
          <div className="a2-sekce">
            <Suspense fallback={<div className="a2-kostra" style={{ height: 190 }} />}><DnesSamo demo={demo} /></Suspense>
            {aktivni.length > 0 && (
              <Link href={"/admin/novy/plan"} className="a2-karta a2-odkazradek" data-testid="a2-na-co-se-podivat">
                <span><b>Na co se podívat</b><span className="a2-s"> v Plánu</span></span><span className="a2-odz">{aktivni.length}</span>
              </Link>
            )}
            <AktivitaFeed polozky={feed} od={od} />
            {cil && <CilKarta c={cil} href="/admin/novy/plan?tab=tyden" />}
          </div>
        </div>

        <p className="a2-s">Přepočítáno {new Date().toLocaleTimeString("cs-CZ", { timeZone: "Europe/Prague", hour: "2-digit", minute: "2-digit" })} · počítá se z {zaku(z.zaci.length)} (bez testovacích účtů a admina) · den {pragueDateStr()}</p>
      </>
    );
  }
  return <Stranka sekce="dnes" titulek={`Dnes · ${dnesD}`} demo={demo}>{obsah}</Stranka>;
}
