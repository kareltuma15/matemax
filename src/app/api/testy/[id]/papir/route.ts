import { NextResponse, after } from "next/server";
import { supabaseAdmin } from "@/lib/supabase-admin";
import { prihlasenyZak } from "@/lib/vysledky-server";
import { casyTerminu, jePapir, posliVysledek, type PapirTermin } from "@/lib/online-test-papir-server";
import { upozorniAdmina } from "@/lib/admin-push";
import {
  MAX_SOUBOR_B, MAX_SOUBORU, PRIPONA, jePovolenyTyp, stavMistnosti, uzaverkaNahrani, type ArchSoubor,
} from "@/lib/online-test-papir";

export const maxDuration = 90;

const chyba = (status: number, error: string) => NextResponse.json({ error }, { status, headers: { "Cache-Control": "no-store" } });
const ms = (v: unknown) => (typeof v === "string" ? new Date(v).getTime() : null);

/**
 * Online test na papír: kroky dítěte v testové místnosti.
 * Body { akce }: "zacit" (začne tisk) · "psat" (mám vytištěno) · "dopsano" (mám hotovo dřív)
 * · "nahrat" { typ, velikost } → podepsaný odkaz pro nahrání jedné strany přímo do úložiště
 * · "odevzdat" { soubory: [{cesta, typ, stran}] } → uloží arch a hned ho pošle do Vyhodnocení (stejné id i při opravě fotky).
 */
export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  if (!supabaseAdmin) return chyba(503, "Not configured");
  const user = await prihlasenyZak(req);
  if (!user) return chyba(401, "Unauthorized");
  const { id } = await params;
  const body = (await req.json().catch(() => null)) as Record<string, unknown> | null;
  const akce = body?.akce;

  const { data: ses } = await supabaseAdmin.from("online_test_sessions").select("*").eq("id", id).maybeSingle();
  const s = ses as PapirTermin | null;
  if (!s || !(s.is_published || s.vysledky_zkouska) || !jePapir(s)) return chyba(404, "Termín nenalezen");
  const { data: enr } = await supabaseAdmin.from("online_test_enrollments").select("id, payment_status")
    .eq("session_id", id).eq("user_id", user.id).maybeSingle();
  if (enr?.payment_status !== "paid") return chyba(403, "Na tento termín nejsi přihlášen/a");

  const { data: sub } = await supabaseAdmin.from("online_test_submissions").select("*").eq("enrollment_id", enr.id).maybeSingle();
  const c = casyTerminu(s);
  const ted = Date.now();
  const st = stavMistnosti(c, {
    zacatek: ms(sub?.zacatek_at), psaniOd: ms(sub?.psani_od), psaniDo: ms(sub?.psani_do), odevzdano: ms(sub?.submitted_at),
  }, ted);
  const tedIso = new Date(ted).toISOString();

  if (akce === "zacit") {
    if (st.faze !== "otevreno") {
      if (sub?.zacatek_at) return NextResponse.json({ ok: true });
      return chyba(400, st.faze === "pred" ? "Test se ještě neotevřel." : "Na začátek testu je už pozdě.");
    }
    if (!s.zadani_pdf_url || !s.zaznamovy_arch_pdf_url) return chyba(409, "Zadání ještě připravujeme, zkus to za pár minut.");
    if (sub) {
      const { error } = await supabaseAdmin.from("online_test_submissions").update({ zacatek_at: tedIso }).eq("id", sub.id).is("zacatek_at", null);
      if (error) return chyba(500, "Database error");
    } else {
      const { error } = await supabaseAdmin.from("online_test_submissions").insert({ enrollment_id: enr.id, zacatek_at: tedIso });
      if (error && error.code !== "23505") return chyba(500, "Database error");
    }
    return NextResponse.json({ ok: true });
  }

  if (!sub) return chyba(400, "Test ještě nezačal.");

  if (akce === "psat") {
    if (st.faze === "tisk") await supabaseAdmin.from("online_test_submissions").update({ psani_od: tedIso }).eq("id", sub.id);
    return NextResponse.json({ ok: true });
  }

  if (akce === "dopsano") {
    if (st.faze === "psani") await supabaseAdmin.from("online_test_submissions").update({ psani_do: tedIso }).eq("id", sub.id);
    return NextResponse.json({ ok: true });
  }

  const muzeNahrat = (st.faze === "psani" || st.faze === "nahrani" || st.faze === "odevzdano") && ted <= uzaverkaNahrani(c);

  if (akce === "nahrat") {
    if (!muzeNahrat) return chyba(400, "Nahrávání je uzavřené.");
    const typ = body?.typ, velikost = Number(body?.velikost);
    if (!jePovolenyTyp(typ)) return chyba(400, "Nahraj fotku (JPG, PNG) nebo PDF.");
    if (!(velikost > 0) || velikost > MAX_SOUBOR_B) return chyba(400, "Soubor je prázdný nebo větší než 10 MB.");
    const cesta = `${sub.id}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${PRIPONA[typ]}`;
    const { data, error } = await supabaseAdmin.storage.from("submissions").createSignedUploadUrl(cesta);
    if (error || !data) return chyba(500, "Nahrání teď nejde, zkus to znovu.");
    return NextResponse.json({ cesta, token: data.token });
  }

  if (akce === "odevzdat") {
    if (!muzeNahrat) return chyba(400, "Nahrávání je uzavřené.");
    const raw = Array.isArray(body?.soubory) ? body!.soubory as unknown[] : [];
    if (raw.length < 1 || raw.length > MAX_SOUBORU) return chyba(400, `Nahraj 1 až ${MAX_SOUBORU} souborů.`);
    const soubory: ArchSoubor[] = [];
    for (const r of raw) {
      const f = r as Record<string, unknown>;
      if (typeof f.cesta !== "string" || !f.cesta.startsWith(`${sub.id}/`) || f.cesta.includes("..") || !jePovolenyTyp(f.typ)) return chyba(400, "Neplatný soubor.");
      soubory.push({ cesta: f.cesta, typ: f.typ, stran: Math.max(1, Math.min(50, Math.round(Number(f.stran) || 1))) });
    }
    // Soubory musí v úložišti opravdu být a mít povolenou velikost
    const { data: obsah } = await supabaseAdmin.storage.from("submissions").list(sub.id as string, { limit: 200 });
    const velikosti = new Map((obsah ?? []).map((o) => [`${sub.id}/${o.name}`, Number((o.metadata as { size?: number } | null)?.size ?? 0)]));
    for (const f of soubory) {
      const v = velikosti.get(f.cesta);
      if (v == null) return chyba(400, "Některá strana se nenahrála, přidej ji prosím znovu.");
      if (v <= 0 || v > MAX_SOUBOR_B) return chyba(400, "Některý soubor je prázdný nebo větší než 10 MB.");
    }
    const { error } = await supabaseAdmin.from("online_test_submissions").update({
      arch_soubory: soubory,
      photo_urls: soubory.map((f) => f.cesta),
      submitted_at: (sub.submitted_at as string | null) ?? tedIso,
      status: "submitted",
      vysledky_stav: "ceka",
      vysledky_pokusy: 0,
      vysledky_chyba: null,
      vysledky_dalsi_pokus: tedIso,
    }).eq("id", sub.id);
    if (error) return chyba(500, "Database error");
    after(async () => {
      const v = await posliVysledek(sub.id as string).catch((e) => { console.error("papir: odeslání do Vyhodnocení", e); return null; });
      const { data: e } = await supabaseAdmin!.from("online_test_enrollments").select("osloveni").eq("id", enr.id).maybeSingle();
      const kdo = `${(e?.osloveni as string | null) ?? "Žák"} (${s.trida ?? 9}. tř.)`;
      await upozorniAdmina("online_test", sub.submitted_at ? `Online test: nová fotka od ${kdo}` : `Online test: arch od ${kdo}`, `${soubory.length} ${soubory.length === 1 ? "soubor" : soubory.length <= 4 ? "soubory" : "souborů"}${v?.stav === "odeslano" ? ", Vyhodnocení přijalo" : v?.stav === "chyba" ? `, chyba: ${v.chyba}` : ", předává se Vyhodnocení"}`, "/admin/testy/online", `${sub.submitted_at ? "Nová fotka archu" : "Odevzdaný arch"}, ${s.trida ?? 9}. třída`);
    });
    return NextResponse.json({ ok: true });
  }

  return chyba(400, "Neznámá akce");
}
