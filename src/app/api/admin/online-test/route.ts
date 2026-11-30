import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/admin-auth";
import { supabaseAdmin } from "@/lib/supabase-admin";
import { casyTerminu, jePapir, kontrolyZkousky, odesliCekajici, posliVysledek, stahniDefinici, type PapirTermin } from "@/lib/online-test-papir-server";
import { nahranoStran, posledniStart, stavMistnosti, type ArchSoubor, type PapirFaze } from "@/lib/online-test-papir";

export const maxDuration = 120;

export interface AdminOnlineRadek {
  submissionId: string | null;
  osloveni: string;
  rodicEmail: string;
  zaplaceno: boolean;
  faze: PapirFaze;
  psaniKonec: string | null;
  odevzdano: string | null;
  stran: number;
  vysledkyStav: string | null;
  vysledkyChyba: string | null;
  dalsiPokus: string | null;
}

export interface AdminOnlineTermin {
  id: string;
  title: string;
  trida: number;
  zkouska: boolean;
  oknoOd: string;
  oknoDo: string;
  posledniStart: string;
  cena: number;
  pripraveno: boolean;
  archStran: number | null;
  definiceStazena: string | null;
  definiceChyba: string | null;
  pocty: { prihlaseno: number; zaplaceno: number; pise: number; odevzdano: number; veVyhodnoceni: number; chyba: number };
  radky: AdminOnlineRadek[];
}

/** Přehled online testů na papír pro sobotu (bez jmen v režimu sdílení řeší stránka). Při načtení zopakuje čekající odeslání. */
export async function GET(req: Request) {
  const auth = await requireAdmin(req);
  if (!auth.ok) return NextResponse.json({ error: auth.error }, { status: auth.status });
  if (!supabaseAdmin) return NextResponse.json({ error: "Not configured" }, { status: 503 });
  await odesliCekajici(5).catch(() => null);

  const { data: ses, error } = await supabaseAdmin.from("online_test_sessions").select("*")
    .not("vysledky_g", "is", null).order("vysledky_zkouska", { ascending: true }).order("scheduled_at", { ascending: false }).limit(10);
  if (error) return NextResponse.json({ error: error.code === "42703" ? "Chybí migrace 20261201_online_test_papir.sql" : error.message }, { status: 500 });

  const ted = Date.now();
  const terminy: AdminOnlineTermin[] = [];
  for (const s of (ses ?? []) as PapirTermin[]) {
    if (!jePapir(s)) continue;
    const c = casyTerminu(s);
    const { data: enr } = await supabaseAdmin.from("online_test_enrollments").select("*").eq("session_id", s.id);
    const ids = (enr ?? []).map((e) => e.id as string);
    const { data: subs } = ids.length ? await supabaseAdmin.from("online_test_submissions").select("*").in("enrollment_id", ids) : { data: [] };
    const podle = new Map((subs ?? []).map((x) => [x.enrollment_id as string, x]));
    const radky: AdminOnlineRadek[] = (enr ?? []).map((e) => {
      const x = podle.get(e.id as string);
      const t = (v: unknown) => (typeof v === "string" ? Date.parse(v) : null);
      const st = stavMistnosti(c, { zacatek: t(x?.zacatek_at), psaniOd: t(x?.psani_od), psaniDo: t(x?.psani_do), odevzdano: t(x?.submitted_at) }, ted);
      return {
        submissionId: (x?.id as string) ?? null,
        osloveni: (e.osloveni as string) ?? "",
        rodicEmail: (e.rodic_email as string) ?? "",
        zaplaceno: e.payment_status === "paid",
        faze: st.faze,
        psaniKonec: st.psaniKonec ? new Date(st.psaniKonec).toISOString() : null,
        odevzdano: (x?.submitted_at as string) ?? null,
        stran: nahranoStran(((x?.arch_soubory as ArchSoubor[] | null) ?? [])),
        vysledkyStav: (x?.vysledky_stav as string) ?? null,
        vysledkyChyba: (x?.vysledky_chyba as string) ?? null,
        dalsiPokus: (x?.vysledky_dalsi_pokus as string) ?? null,
      };
    });
    const zapl = radky.filter((r) => r.zaplaceno);
    terminy.push({
      id: s.id, title: s.title, trida: s.trida ?? 9, zkouska: !!s.vysledky_zkouska,
      oknoOd: s.scheduled_at, oknoDo: s.okno_do!, posledniStart: new Date(posledniStart(c)).toISOString(), cena: s.price_czk,
      pripraveno: !!s.zadani_pdf_url && !!s.zaznamovy_arch_pdf_url, archStran: s.arch_stran ?? null,
      definiceStazena: s.definice_stazena_at ?? null, definiceChyba: s.definice_chyba ?? null,
      pocty: {
        prihlaseno: radky.length,
        zaplaceno: zapl.length,
        pise: zapl.filter((r) => r.faze === "tisk" || r.faze === "psani").length,
        odevzdano: zapl.filter((r) => r.odevzdano).length,
        veVyhodnoceni: zapl.filter((r) => r.vysledkyStav === "odeslano").length,
        chyba: zapl.filter((r) => r.vysledkyStav === "chyba").length,
      },
      radky: zapl.sort((a, b) => (b.odevzdano ?? "").localeCompare(a.odevzdano ?? "")),
    });
  }
  return NextResponse.json({ terminy }, { headers: { "Cache-Control": "no-store" } });
}

/** Akce: { akce: "poslat", submissionId } pošle hned do Vyhodnocení · { akce: "stahnout", sessionId } stáhne zadání a arch znovu
 *  · { akce: "kontroly", sessionId } kontroly ze zadání Vyhodnocení (jen zkouška). */
export async function POST(req: Request) {
  const auth = await requireAdmin(req);
  if (!auth.ok) return NextResponse.json({ error: auth.error }, { status: auth.status });
  if (!supabaseAdmin) return NextResponse.json({ error: "Not configured" }, { status: 503 });
  const b = (await req.json().catch(() => null)) as { akce?: string; submissionId?: string; sessionId?: string } | null;
  if (b?.akce === "poslat" && b.submissionId) {
    return NextResponse.json(await posliVysledek(b.submissionId));
  }
  if (b?.akce === "stahnout" && b.sessionId) {
    const { data } = await supabaseAdmin.from("online_test_sessions").select("*").eq("id", b.sessionId).maybeSingle();
    return NextResponse.json(await stahniDefinici(data as PapirTermin));
  }
  if (b?.akce === "kontroly" && b.sessionId) {
    return NextResponse.json({ kontroly: await kontrolyZkousky(b.sessionId) });
  }
  return NextResponse.json({ error: "Neznámá akce" }, { status: 400 });
}
