/**
 * Nedokončené platby (Karel 30. 12. 2026, návrh schválený tentýž den): kdo otevřel platbu a nezaplatil.
 * Zdroj: událost platba_otevrena, kterou píše server při založení platby (src/lib/platba-zahajena.ts, měří se od 30. 12. 2026).
 * Jeden výpočet pro Dnes, kartu žáka, Čísla i upozornění na telefon. Co s tím Karel udělal (platba_napsano, platba_neresena)
 * a že upozornění odešlo (platba_upozorneno), jsou také události u účtu, takže se smažou s ním a není potřeba nová tabulka.
 */
import { supabaseAdmin } from "../supabase-admin";
import { cenaPasu } from "../pas";
import type { CoPlati } from "../platba-zahajena";
import type { Kontext } from "./data";
import type { Premium, Zak } from "./typy";

const MIN = 60_000, DEN = 86_400_000;
/** Do hodiny po otevření se nic nehlásí: člověk může platbu právě vyplňovat. */
export const CEKA_MINUT = 60;
/** Jak dlouho je nedokončená platba vidět a do kdy se platba po e-mailu počítá jako jeho výsledek. */
export const PLATI_DNI = 7;
export const MERI_SE_OD = "2026-12-30";

export interface UdalostPlatby { user_id: string | null; event_name: string; created_at: string; properties: Record<string, unknown> | null }
export interface Prihlaska { zaplaceno: boolean; termin: string | null; konec: string | null; rodic: boolean }
export interface PripadPlatby {
  userId: string; co: CoPlati; castka: number; platba: string; prihlaska: string | null;
  /** Poslední otevření platby. */
  cas: string; zaplaceno: string | null; napsano: string | null; neresit: string | null; upozorneno: string | null;
}
export interface Nedokoncena extends PripadPlatby { nazev: string; rodic: boolean }

const text = (x: unknown) => (typeof x === "string" && x ? x : null);
const NAZVY_UDALOSTI = ["platba_otevrena", "platba_napsano", "platba_neresena", "platba_upozorneno", "pas_zaplacen", "invoice_paid", "online_test_zaplacen"];

/**
 * Poskládá události do případů: jeden člověk a jedna věc (Premium nebo konkrétní přihláška na test) = jeden případ,
 * i když platbu otevře třikrát. Pas a měsíční Premium jsou jedna věc, stačí zaplatit jedno. Po zaplacení nebo
 * po 7 dnech začíná další otevření nový případ. Obnovení předplatného se za dokončení nepočítá.
 */
export function pripadyPlateb(ud: UdalostPlatby[], prihlasky: Map<string, Prihlaska> = new Map(), premium: Map<string, Premium> = new Map()): PripadPlatby[] {
  const out: PripadPlatby[] = [], otevrene = new Map<string, PripadPlatby>();
  for (const u of [...ud].sort((a, b) => a.created_at.localeCompare(b.created_at))) {
    if (!u.user_id) continue;
    const p = u.properties ?? {}, vec = (prihl: string | null, test: boolean) => `${u.user_id}|${test ? `test:${prihl ?? ""}` : "premium"}`;
    if (u.event_name === "platba_otevrena") {
      const co = (text(p.co) ?? "pas") as CoPlati, prihlaska = text(p.prihlaska), k = vec(prihlaska, co === "online_test");
      const x = otevrene.get(k), nove = { co, castka: Math.round(Number(p.castka ?? 0) / 100), platba: text(p.platba) ?? "", cas: u.created_at, neresit: null };
      if (x && !x.zaplaceno && Date.parse(u.created_at) - Date.parse(x.cas) <= PLATI_DNI * DEN) { Object.assign(x, nove); continue; }
      const novy: PripadPlatby = { userId: u.user_id, prihlaska, zaplaceno: null, napsano: null, upozorneno: null, ...nove };
      otevrene.set(k, novy); out.push(novy);
      continue;
    }
    if (u.event_name.startsWith("platba_")) {
      const x = out.findLast((y) => y.userId === u.user_id && y.platba === text(p.platba));
      if (!x) continue;
      if (u.event_name === "platba_napsano") x.napsano = u.created_at;
      if (u.event_name === "platba_neresena") x.neresit = u.created_at;
      if (u.event_name === "platba_upozorneno") x.upozorneno = u.created_at;
      continue;
    }
    if (u.event_name === "online_test_zaplacen") {
      const x = otevrene.get(vec(text(p.prihlaska), true));
      if (x && !x.zaplaceno) x.zaplaceno = u.created_at;
    } else if (u.event_name === "pas_zaplacen" || (u.event_name === "invoice_paid" && p.duvod !== "subscription_cycle")) {
      const x = otevrene.get(vec(null, false));
      if (x && !x.zaplaceno) x.zaplaceno = u.created_at;
    }
  }
  // Pojistka, kdyby zpráva o platbě nedorazila: přihláška je zaplacená, nebo účet už to, co kupoval, má
  for (const x of out) if (!x.zaplaceno) {
    const pr = premium.get(x.userId);
    const ma = x.co === "online_test" ? !!x.prihlaska && !!prihlasky.get(x.prihlaska)?.zaplaceno : pr === "pas" || (x.co === "mesicne" && (pr === "stripe" || pr === "rucne"));
    if (ma) x.zaplaceno = x.cas;
  }
  return out;
}

const datum = (iso: string) => new Date(iso).toLocaleDateString("cs-CZ", { day: "numeric", month: "numeric", timeZone: "Europe/Prague" });
export function nazevKoupe(co: CoPlati, termin: string | null = null): string {
  return co === "pas" ? "Pas do přijímaček" : co === "mesicne" ? "Měsíční Premium" : `Online test${termin ? ` ${datum(termin)}` : ""}`;
}

/** Co má smysl ukázat: víc než hodinu a míň než 7 dní staré, nezaplacené, neodložené a u testu termín ještě neskončil. */
export function nedokoncene(pripady: PripadPlatby[], prihlasky: Map<string, Prihlaska>, ted: number = Date.now()): Nedokoncena[] {
  return pripady.filter((x) => {
    const stari = ted - Date.parse(x.cas), konec = x.prihlaska ? prihlasky.get(x.prihlaska)?.konec : null;
    return !x.zaplaceno && !x.neresit && stari >= CEKA_MINUT * MIN && stari < PLATI_DNI * DEN && !(konec && Date.parse(konec) < ted);
  }).map((x) => {
    const pr = x.prihlaska ? prihlasky.get(x.prihlaska) : undefined;
    return { ...x, nazev: nazevKoupe(x.co, pr?.termin), rodic: x.co === "online_test" && !!pr?.rodic };
  }).sort((a, b) => b.cas.localeCompare(a.cas));
}

export interface StatistikaPlateb { otevreli: number; zaplatili: number; nedokoncili: number; castka: number; napsano: number; poEmailu: number }
/** Čísla → Cesta k platbě. Kdo platbu otevřel před méně než hodinou, se zatím nepočítá ani jako nedokončený. */
export function statistikaPlateb(pripady: PripadPlatby[], ted: number = Date.now()): StatistikaPlateb {
  const lidi = (x: PripadPlatby[]) => new Set(x.map((y) => y.userId)).size;
  const nehotove = pripady.filter((x) => !x.zaplaceno && ted - Date.parse(x.cas) >= CEKA_MINUT * MIN), psane = pripady.filter((x) => x.napsano);
  return {
    otevreli: lidi(pripady), zaplatili: lidi(pripady.filter((x) => x.zaplaceno)),
    nedokoncili: lidi(nehotove), castka: nehotove.reduce((s, x) => s + x.castka, 0), napsano: lidi(psane),
    poEmailu: lidi(psane.filter((x) => x.zaplaceno && x.zaplaceno > x.napsano! && Date.parse(x.zaplaceno) - Date.parse(x.napsano!) <= PLATI_DNI * DEN)),
  };
}

/** Předepsaný e-mail: jen se ptá, jestli není potřeba pomoct. Karel ho vidí a může přepsat, sám se neposílá. */
export function dotazNaPlatbu(n: Nedokoncena): { predmet: string; text: string } {
  if (n.rodic) return {
    predmet: "Přihláška na online test není dokončená",
    text: `Dobrý den,\n\npřihláška na ${n.nazev.replace(/^O/, "o")} se uložila, ale platba se nedokončila. Místo proto zatím není potvrzené a nic se nestrhlo.\n\nJestli se něco pokazilo nebo máte dotaz k testu, stačí odpovědět na tento e-mail.\n\nKarel Tůma`,
  };
  const co = n.co === "pas" ? "za Pas do přijímaček" : n.co === "mesicne" ? "za měsíční Premium" : `za ${n.nazev.replace(/^O/, "o")}`;
  return {
    predmet: "Platba v MateMaxu se nedokončila",
    text: `Ahoj,\n\nplatba ${co} se nedokončila. Nevadí, nic se nestrhlo.\n\nJestli se něco pokazilo nebo potřebuješ s něčím poradit, stačí odpovědět na tenhle e-mail. Klidně ať napíšou rodiče.\n\nKarel`,
  };
}

/** Ukázková data: jeden žák nedokončil Pas před 2 hodinami, druhý přihlášku na online test včera. */
function demo(zaci: Zak[], ted: number): DataPlateb {
  const zdarma = zaci.filter((z) => z.premium === "zdarma" && z.trida === 9 && z.dny_celkem > 0);
  const ud = zdarma.slice(0, 2).map((z, i): UdalostPlatby => ({ user_id: z.id, event_name: "platba_otevrena", created_at: new Date(ted - (i ? 26 : 2) * 60 * MIN).toISOString(), properties: i ? { co: "online_test", castka: 19900, platba: "demo-test", prihlaska: "demo" } : { co: "pas", castka: cenaPasu() * 100, platba: "demo-pas" } }));
  const prihlasky = new Map([["demo", { zaplaceno: false, termin: new Date(ted + 10 * DEN).toISOString(), konec: new Date(ted + 10 * DEN).toISOString(), rodic: true }]]);
  return { pripady: pripadyPlateb(ud, prihlasky), prihlasky };
}

export interface DataPlateb { pripady: PripadPlatby[]; prihlasky: Map<string, Prihlaska> }

/** Načte případy od daného dne (výchozí tolik, aby žádný živý nechyběl). Jen účty ze seznamu žáků, testovací se tak nepočítají. */
export async function nactiPripady(zaci: Zak[], jeDemo: boolean, odIso?: string, userId?: string): Promise<DataPlateb> {
  const ted = Date.now(), prazdno: DataPlateb = { pripady: [], prihlasky: new Map() };
  if (jeDemo) { const d = demo(zaci, ted); return userId ? { ...d, pripady: d.pripady.filter((x) => x.userId === userId) } : d; }
  if (!supabaseAdmin) return prazdno;
  const db = supabaseAdmin, od = odIso ?? new Date(ted - (PLATI_DNI + 1) * DEN).toISOString();
  const nacteno: UdalostPlatby[] = [];
  for (let i = 0; i < 20_000; i += 1000) {
    let q = db.from("analytics_events").select("user_id, event_name, created_at, properties").in("event_name", NAZVY_UDALOSTI).gte("created_at", od);
    if (userId) q = q.eq("user_id", userId);
    const { data, error } = await q.order("created_at").range(i, i + 999);
    if (error) throw new Error(error.message);
    nacteno.push(...((data ?? []) as UdalostPlatby[]));
    if ((data ?? []).length < 1000) break;
  }
  const premium = new Map(zaci.map((z) => [z.id, z.premium]));
  const ud = nacteno.filter((u) => u.user_id && premium.has(u.user_id));
  const ids = [...new Set(ud.map((u) => text(u.properties?.prihlaska)).filter((x): x is string => !!x))].slice(0, 300);
  const prihlasky = new Map<string, Prihlaska>();
  if (ids.length) {
    const { data: en } = await db.from("online_test_enrollments").select("id, session_id, payment_status, rodic_email").in("id", ids);
    const { data: se } = await db.from("online_test_sessions").select("id, scheduled_at, okno_do").in("id", [...new Set((en ?? []).map((e) => e.session_id as string))]);
    for (const e of en ?? []) {
      const t = (se ?? []).find((s) => s.id === e.session_id);
      prihlasky.set(e.id as string, { zaplaceno: e.payment_status === "paid", termin: (t?.scheduled_at as string) ?? null, konec: ((t?.okno_do ?? t?.scheduled_at) as string) ?? null, rodic: !!e.rodic_email });
    }
  }
  return { pripady: pripadyPlateb(ud, prihlasky, premium), prihlasky };
}

/** Nedokončené platby k zobrazení. Chyba načtení nesmí shodit stránku Dnes ani kartu žáka. */
export async function nactiNedokoncene(zaci: Zak[], k: Pick<Kontext, "demo">, userId?: string): Promise<Nedokoncena[]> {
  try { const d = await nactiPripady(zaci, k.demo, undefined, userId); return nedokoncene(d.pripady, d.prihlasky); }
  catch (e) { console.error("[nedokoncene]", e); return []; }
}
