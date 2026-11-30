/**
 * Data testové místnosti pro online test na papír (server). Zadání a arch se ukážou až po kliknutí na Začít
 * a jen do konce psaní: test nikdo nesmí vidět dřív (zadání od Vyhodnocení, 30. 11. 2026).
 */
import { supabaseAdmin } from "./supabase-admin";
import { casyTerminu, odkazNaPdf, stahniDefinici, type PapirTermin } from "./online-test-papir-server";
import { posledniStart, stavMistnosti, uzaverkaNahrani, type ArchSoubor, type PapirFaze } from "./online-test-papir";

export interface PapirRoomData {
  rezim: "papir";
  id: string;
  title: string;
  trida: number;
  zkouska: boolean;
  serverNow: string;
  oknoOd: string;
  oknoDo: string;
  posledniStart: string;
  uzaverka: string;
  tiskMin: number;
  psaniMin: number;
  nahraniMin: number;
  archStran: number | null;
  maxBodu: number | null;
  /** PDF od Vyhodnocení jsou stažená (jinak „připravujeme“) */
  pripraveno: boolean;
  faze: PapirFaze;
  psaniOd: string | null;
  psaniKonec: string | null;
  nahraniDo: string | null;
  poUzaverce: boolean;
  zadaniUrl: string | null;
  archUrl: string | null;
  osloveni: string | null;
  rodicEmail: string | null;
  soubory: ArchSoubor[];
  odevzdano: string | null;
  vysledkyStav: string | null;
}

type Sub = Record<string, unknown> | null;
const ms = (v: unknown) => (typeof v === "string" ? new Date(v).getTime() : null);
const iso = (v: number | null) => (v == null ? null : new Date(v).toISOString());

export async function papirMistnost(puvodni: PapirTermin, enrollment: { id: string }, sub: Sub): Promise<PapirRoomData> {
  const ted = Date.now();
  let s = puvodni;
  // Zadání ještě není stažené: zkusit ho stáhnout hned (zkouška kdykoli, ostrý test v den před testem a v den testu).
  // Nejvýš jednou za minutu, aby obnovování stránky nezahltilo Vyhodnocení. Jinak to dělá cron každých 5 minut.
  const chybi = !s.zadani_pdf_url || !s.zaznamovy_arch_pdf_url;
  const naRade = s.vysledky_zkouska || ted >= Date.parse(s.scheduled_at) - 24 * 60 * 60_000;
  const posledniPokus = s.definice_chyba ? Date.parse(s.definice_chyba.split(" ")[0]) : 0;
  if (chybi && naRade && !(ted - posledniPokus < 60_000) && supabaseAdmin) {
    await stahniDefinici(s).catch(() => null);
    const { data } = await supabaseAdmin.from("online_test_sessions").select("*").eq("id", s.id).maybeSingle();
    if (data) s = data as PapirTermin;
  }
  const c = casyTerminu(s);
  const st = stavMistnosti(c, {
    zacatek: ms(sub?.zacatek_at), psaniOd: ms(sub?.psani_od), psaniDo: ms(sub?.psani_do), odevzdano: ms(sub?.submitted_at),
  }, ted);
  const { data: e } = supabaseAdmin
    ? await supabaseAdmin.from("online_test_enrollments").select("*").eq("id", enrollment.id).maybeSingle()
    : { data: null };

  // PDF jen během tisku a psaní; odkaz platí do konce psaní + 10 minut
  const ukazPdf = (st.faze === "tisk" || st.faze === "psani") && st.psaniKonec != null;
  const platnost = ukazPdf ? (st.psaniKonec! - ted) / 1000 + 600 : 0;
  const [zadaniUrl, archUrl] = ukazPdf
    ? await Promise.all([odkazNaPdf(s.zadani_pdf_url, platnost), odkazNaPdf(s.zaznamovy_arch_pdf_url, platnost)])
    : [null, null];

  return {
    rezim: "papir",
    id: s.id,
    title: s.title,
    trida: s.trida ?? (s.vysledky_g === "m5" ? 5 : 9),
    zkouska: !!s.vysledky_zkouska,
    serverNow: new Date(ted).toISOString(),
    oknoOd: s.scheduled_at,
    oknoDo: s.okno_do!,
    posledniStart: new Date(posledniStart(c)).toISOString(),
    uzaverka: new Date(uzaverkaNahrani(c)).toISOString(),
    tiskMin: c.tiskMin,
    psaniMin: c.psaniMin,
    nahraniMin: c.nahraniMin,
    archStran: s.arch_stran ?? null,
    maxBodu: s.max_bodu ?? null,
    pripraveno: !!s.zadani_pdf_url && !!s.zaznamovy_arch_pdf_url,
    faze: st.faze,
    psaniOd: iso(st.psaniOd),
    psaniKonec: iso(st.psaniKonec),
    nahraniDo: iso(st.nahraniDo),
    poUzaverce: st.poUzaverce,
    zadaniUrl,
    archUrl,
    osloveni: (e?.osloveni as string | null) ?? null,
    rodicEmail: (e?.rodic_email as string | null) ?? null,
    soubory: (sub?.arch_soubory as ArchSoubor[] | null) ?? [],
    odevzdano: (sub?.submitted_at as string | null) ?? null,
    vysledkyStav: (sub?.vysledky_stav as string | null) ?? null,
  };
}
