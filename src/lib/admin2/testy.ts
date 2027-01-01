/**
 * Testy v novém adminu (návrh schválený 30. 12. 2026): online testy na papír s oknem od–do.
 * Čistá logika nového termínu a přehled přihlášek. Zadání a arch se nenahrávají: MateMax si je den před
 * testem stáhne z Vyhodnocení sám, ale jen u termínu, který je na webu (stahniChybejiciDefinice).
 */
import { supabaseAdmin } from "@/lib/supabase-admin";
import { casyTerminu, jePapir, odesliCekajici, type PapirTermin } from "@/lib/online-test-papir-server";
import { MIN, nahranoStran, posledniStart, stavMistnosti, type ArchSoubor, type PapirFaze } from "@/lib/online-test-papir";
import type { Kontext } from "./data";
import { TISK_MINUT, PSANI_MINUT, CENA_ONLINE, KAPACITA_ONLINE, prahaNaIso, type NovyTermin } from "./testy-termin";

export interface PrihlaskaTestu {
  submissionId: string | null;
  osloveni: string;
  rodicEmail: string;
  faze: PapirFaze;
  psaniKonec: string | null;
  odevzdano: string | null;
  stran: number;
  vysledkyStav: string | null;
  vysledkyChyba: string | null;
  dalsiPokus: string | null;
}

export interface TerminTestu {
  id: string;
  nazev: string;
  trida: 5 | 9;
  /** online test na papír; starší termíny měly pevný začátek a nahrané PDF */
  papir: boolean;
  zkouska: boolean;
  naWebu: boolean;
  od: string;
  do: string | null;
  posledniStart: string | null;
  cena: number;
  minut: number;
  probehl: boolean;
  /** okno je otevřené, stránka se obnovuje sama */
  bezi: boolean;
  zadani: boolean;
  archStran: number | null;
  stazeno: string | null;
  chybaStazeni: string | null;
  pocty: { zaplaceno: number; nezaplaceno: number; pise: number; odevzdano: number; veVyhodnoceni: number; chyba: number };
  prihlasky: PrihlaskaTestu[];
}

type Radek = Record<string, unknown>;
const cas = (v: unknown) => (typeof v === "string" ? Date.parse(v) : null);
const text = (v: unknown) => (typeof v === "string" && v ? v : null);

export function sestavTermin(s: PapirTermin, prihlasky: Radek[], odevzdani: Map<string, Radek>, ted: number): TerminTestu {
  const papir = jePapir(s), c = papir ? casyTerminu(s) : null;
  const zaplacene = prihlasky.filter((e) => e.payment_status === "paid");
  const radky: PrihlaskaTestu[] = c ? zaplacene.map((e) => {
    const x = odevzdani.get(e.id as string);
    const st = stavMistnosti(c, { zacatek: cas(x?.zacatek_at), psaniOd: cas(x?.psani_od), psaniDo: cas(x?.psani_do), odevzdano: cas(x?.submitted_at) }, ted);
    return {
      submissionId: text(x?.id), osloveni: text(e.osloveni) ?? "", rodicEmail: text(e.rodic_email) ?? "", faze: st.faze,
      psaniKonec: st.psaniKonec ? new Date(st.psaniKonec).toISOString() : null, odevzdano: text(x?.submitted_at),
      stran: nahranoStran((x?.arch_soubory as ArchSoubor[] | null) ?? []),
      vysledkyStav: text(x?.vysledky_stav), vysledkyChyba: text(x?.vysledky_chyba), dalsiPokus: text(x?.vysledky_dalsi_pokus),
    };
  }).sort((a, b) => (b.odevzdano ?? "").localeCompare(a.odevzdano ?? "")) : [];
  return {
    id: s.id, nazev: s.title, trida: s.trida === 5 ? 5 : 9, papir, zkouska: !!s.vysledky_zkouska, naWebu: s.is_published,
    od: s.scheduled_at, do: papir ? s.okno_do! : null, posledniStart: c ? new Date(posledniStart(c)).toISOString() : null,
    cena: s.price_czk, minut: s.duration_minutes, probehl: ted > (c ? c.oknoDo + c.nahraniMin * MIN : Date.parse(s.scheduled_at) + s.duration_minutes * MIN),
    bezi: ted >= Date.parse(s.scheduled_at) && ted <= (c ? c.oknoDo + c.nahraniMin * MIN : 0),
    zadani: !!s.zadani_pdf_url && !!s.zaznamovy_arch_pdf_url, archStran: s.arch_stran ?? null, stazeno: s.definice_stazena_at ?? null,
    chybaStazeni: s.definice_chyba?.replace(/^\S+\s/, "") ?? null,
    pocty: {
      zaplaceno: zaplacene.length, nezaplaceno: prihlasky.length - zaplacene.length,
      pise: radky.filter((r) => r.faze === "tisk" || r.faze === "psani").length,
      odevzdano: c ? radky.filter((r) => r.odevzdano).length : [...odevzdani.values()].filter((x) => x.submitted_at).length,
      veVyhodnoceni: radky.filter((r) => r.vysledkyStav === "odeslano").length, chyba: radky.filter((r) => r.vysledkyStav === "chyba").length,
    },
    prihlasky: radky,
  };
}

/** Všechny termíny (nejnovější nahoře), nebo jen jeden. */
export async function nactiTerminy(k: Kontext, id?: string, ted = Date.now()): Promise<TerminTestu[]> {
  if (k.demo) return demoTerminy(ted).filter((t) => !id || t.id === id);
  if (!supabaseAdmin) return [];
  await odesliCekajici(5).catch(() => null);
  const q = supabaseAdmin.from("online_test_sessions").select("*").order("scheduled_at", { ascending: false }).limit(40);
  const { data: ses, error } = await (id ? q.eq("id", id) : q);
  if (error) throw new Error(error.message);
  const ids = (ses ?? []).map((s) => s.id as string);
  if (!ids.length) return [];
  const prihlasky: Radek[] = [];
  for (let od = 0; ; od += 1000) {
    const { data, error: e } = await supabaseAdmin.from("online_test_enrollments").select("*").in("session_id", ids).order("id").range(od, od + 999);
    if (e) throw new Error(e.message);
    prihlasky.push(...((data ?? []) as Radek[]));
    if ((data ?? []).length < 1000) break;
  }
  const odevzdani = new Map<string, Radek>();
  for (let i = 0; i < prihlasky.length; i += 200) {
    const { data, error: e } = await supabaseAdmin.from("online_test_submissions").select("*").in("enrollment_id", prihlasky.slice(i, i + 200).map((p) => p.id as string));
    if (e) throw new Error(e.message);
    for (const x of data ?? []) odevzdani.set(x.enrollment_id as string, x as Radek);
  }
  return (ses as PapirTermin[]).map((s) => {
    const p = prihlasky.filter((e) => e.session_id === s.id);
    return sestavTermin(s, p, new Map(p.flatMap((e) => { const x = odevzdani.get(e.id as string); return x ? [[e.id as string, x] as const] : []; })), ted);
  });
}

// ── Texty ──

export const denTestu = (iso: string) => new Date(iso).toLocaleDateString("cs-CZ", { weekday: "long", day: "numeric", month: "numeric", timeZone: "Europe/Prague" }).replace(/(\d+\.) (\d+\.)/, "$1\u00a0$2");
export const hodina = (iso: string) => new Date(iso).toLocaleTimeString("cs-CZ", { hour: "numeric", minute: "2-digit", timeZone: "Europe/Prague" });
export const kratce = (den: string) => { const [, m, d] = den.split("-").map(Number); return `${d}.\u00a0${m}.`; };
export const prihlasenych = (n: number) => n === 0 ? "nikdo přihlášený" : `${n} ${n === 1 ? "zaplacená přihláška" : n >= 2 && n <= 4 ? "zaplacené přihlášky" : "zaplacených přihlášek"}`;

/** Kdy a jestli je připravené zadání: stahuje se samo den před testem, jen když je termín na webu. */
export function vetaZadani(t: TerminTestu): string {
  if (t.zadani) return "Zadání a arch jsou stažené.";
  const den = denTestu(new Date(Date.parse(t.od) - 86_400_000).toISOString());
  return t.naWebu ? `Zadání a arch se stáhnou samy ${den}.${t.chybaStazeni && t.chybaStazeni !== "neni_pripraveno" ? ` Poslední pokus: ${t.chybaStazeni}` : ""}` : `Zadání a arch se stáhnou samy ${den}, když bude termín na webu.`;
}

/** Řádek do databáze pro jednu třídu. Vždy skrytý, na web ho pustí až Karel. */
export function radekTerminu(n: NovyTermin, trida: 5 | 9) {
  const [, m, d] = n.den.split("-").map(Number);
  return {
    title: `Online test nanečisto ${d}. ${m}. – ${trida}. třída`, scheduled_at: prahaNaIso(n.den, n.od), okno_do: prahaNaIso(n.den, n.do),
    duration_minutes: PSANI_MINUT, tisk_minut: TISK_MINUT, capacity: KAPACITA_ONLINE, price_czk: n.cena, is_published: false, trida,
    vysledky_g: trida === 5 ? "m5" : "m9", vysledky_d: n.den, vysledky_zkouska: false,
  };
}

/** Vymyšlená data pro ukázky, screenshoty a testy. */
export function demoTerminy(ted = Date.now()): TerminTestu[] {
  const H = 3_600_000, iso = (t: number) => new Date(t).toISOString();
  const zaklad = { papir: true, zkouska: false, cena: CENA_ONLINE, minut: PSANI_MINUT, archStran: 4, chybaStazeni: null };
  const p = (osloveni: string, faze: PapirFaze, navic: Partial<PrihlaskaTestu> = {}): PrihlaskaTestu => ({
    submissionId: null, osloveni, rodicEmail: `rodic.${osloveni.normalize("NFD").replace(/[^a-z]/gi, "").toLowerCase()}@example.cz`, faze, psaniKonec: null, odevzdano: null, stran: 0, vysledkyStav: null, vysledkyChyba: null, dalsiPokus: null, ...navic,
  });
  const dnes = [
    p("Tomáš", "odevzdano", { submissionId: "00000000-0000-4000-8000-00000000a001", odevzdano: iso(ted - H), stran: 4, vysledkyStav: "odeslano" }),
    p("Klára", "odevzdano", { submissionId: "00000000-0000-4000-8000-00000000a002", odevzdano: iso(ted - 0.3 * H), stran: 3, vysledkyStav: "ceka", vysledkyChyba: "stazeni_fotek", dalsiPokus: iso(ted + 0.1 * H) }),
    p("Eliška", "psani", { submissionId: "00000000-0000-4000-8000-00000000a003", psaniKonec: iso(ted + 0.4 * H) }),
    p("Matěj", "otevreno"),
  ];
  return [
    { ...zaklad, id: "00000000-0000-4000-8000-00000000d005", nazev: "Online test nanečisto – 5. třída", trida: 5, naWebu: false, od: iso(ted + 10 * 24 * H), do: iso(ted + 10 * 24 * H + 10 * H), posledniStart: iso(ted + 10 * 24 * H + 8.58 * H), probehl: false, bezi: false, zadani: false, stazeno: null, archStran: null, pocty: { zaplaceno: 0, nezaplaceno: 0, pise: 0, odevzdano: 0, veVyhodnoceni: 0, chyba: 0 }, prihlasky: [] },
    { ...zaklad, id: "00000000-0000-4000-8000-00000000d009", nazev: "Online test nanečisto – 9. třída", trida: 9, naWebu: true, od: iso(ted - 3 * H), do: iso(ted + 7 * H), posledniStart: iso(ted + 5.58 * H), probehl: false, bezi: true, zadani: true, stazeno: iso(ted - 24 * H), pocty: { zaplaceno: 4, nezaplaceno: 1, pise: 1, odevzdano: 2, veVyhodnoceni: 1, chyba: 0 }, prihlasky: dnes },
    ...([5, 9] as const).map((trida): TerminTestu => ({ ...zaklad, id: `00000000-0000-4000-8000-00000000e00${trida}`, nazev: `Zkouška online testu (1. test 14. 11.) – ${trida}. třída`, trida, zkouska: true, cena: 0, naWebu: false, od: iso(ted - 24 * H), do: iso(ted + 6 * 24 * H), posledniStart: iso(ted + 6 * 24 * H - 85 * 60_000), probehl: false, bezi: true, zadani: true, stazeno: iso(ted - 24 * H), pocty: { zaplaceno: trida === 5 ? 1 : 2, nezaplaceno: 0, pise: 0, odevzdano: 1, veVyhodnoceni: 1, chyba: 0 }, prihlasky: [] })),
    { ...zaklad, id: "00000000-0000-4000-8000-00000000d001", nazev: "Dřívější online test – 9. třída", trida: 9, naWebu: false, od: iso(ted - 30 * 24 * H), do: iso(ted - 30 * 24 * H + 10 * H), posledniStart: iso(ted - 30 * 24 * H + 8.58 * H), probehl: true, bezi: false, zadani: true, stazeno: iso(ted - 31 * 24 * H), pocty: { zaplaceno: 0, nezaplaceno: 0, pise: 0, odevzdano: 0, veVyhodnoceni: 0, chyba: 0 }, prihlasky: [] },
  ];
}
