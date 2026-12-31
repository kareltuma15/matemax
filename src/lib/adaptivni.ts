import type { DBExample, SM2Card } from "@/types";
import { vyberPestre, rozhazTypy, stejnyTyp } from "./pestrost";

/**
 * Přizpůsobivý trénink (návrh nového tréninku, krok T2, Karel schválil 29. 11. 2026).
 *
 * Úroveň se drží zvlášť pro každou dovednost (nebo celé téma) a mění se po každé odpovědi:
 * - správně napoprvé a rychle (pod polovinou očekávaného času úlohy): 2× po sobě = o úroveň výš,
 *   na nejvyšší úrovni přijde testová úloha z přijímaček;
 * - správně napoprve 3× po sobě (i pomalu) = o úroveň výš (Karel schválil 1. 12. 2026);
 * - nápověda: 1. stupeň („kam se dívat“) se do 3 správných počítá, od 2. stupně odpověď úroveň neposouvá ani nesráží;
 * - špatně nebo přeskočeno: 2× po sobě = o úroveň níž (z Lehké až na Začínám).
 * Úroveň 0 „Začínám“ se nikdy nenabídne sama na začátku, jen volbou žáka nebo po chybách.
 * Úlohy úrovně 0 zatím v databázi nejsou: berou se nejkratší úlohy úrovně 1 (doplní Gemini).
 *
 * Čistá logika bez Reactu, testuje e2e/trenink-t2.spec.ts.
 */

export type Uroven = 0 | 1 | 2 | 3;
export const NAZEV_UROVNE: Record<Uroven, string> = { 0: "Začínám", 1: "Lehká", 2: "Střední", 3: "Těžká" };

export const RYCHLE_POD = 0.5;
export const NEMERENO_POD_MS = 1500;
export const RYCHLYCH_NA_POSUN = 2;
/** Správně napoprve za sebou (i pomalu) = o úroveň výš. */
export const SPRAVNYCH_NA_POSUN = 3;
export const CHYB_NA_POKLES = 2;
/** Po kolika dnech bez tréninku dovednosti se appka znovu zeptá „Jak ti to jde?“. */
export const ZEPTAT_ZNOVU_PO_DNECH = 14;
/** „Nevím, vyzkoušej mě“: kolik prvních úloh posouvá úroveň hned po jedné odpovědi. */
export const ZKOUSKA_ULOH = 3;

export const UROVNE_KEY = "matemax-urovne";

export interface StavUrovne {
  u: Uroven;
  /** Kdy žák dovednost naposledy trénoval (ms). */
  kdy: number;
  rychle: number;
  chyby: number;
  /** Správně napoprve za sebou (bez nápovědy nebo s 1. stupněm). Starší uložené stavy ho nemají. */
  spravne?: number;
  /** Kolik rozřazovacích úloh ještě zbývá („Nevím, vyzkoušej mě“). */
  zkouska?: number;
  zdroj: "volba" | "zkouska" | "karty" | "algoritmus" | "diagnostika";
}

export type Zmena = "nahoru" | "dolu" | "testova" | null;

export interface VysledekOdpovedi {
  /** Správně na první pokus (null = přeskočeno bez odpovědi). */
  napoprve: boolean | null;
  preskoceno?: boolean;
  ms: number | null;
  ocekavanoMs: number | null;
  napoveda?: boolean;
  /** Nejvyšší otevřený stupeň nápovědy po krocích (0 = bez nápovědy, 1–4). */
  napovedaUroven?: number;
}

export function klicUrovne(tema: string, dovednost?: string | null): string {
  return `${tema}:${dovednost ?? "*"}`;
}

export function nactiUrovne(): Record<string, StavUrovne> {
  try {
    const raw = typeof window !== "undefined" ? localStorage.getItem(UROVNE_KEY) : null;
    return raw ? (JSON.parse(raw) as Record<string, StavUrovne>) : {};
  } catch { return {}; }
}
export function nactiUroven(klic: string): StavUrovne | null { return nactiUrovne()[klic] ?? null; }
export function ulozUroven(klic: string, stav: StavUrovne): void {
  try {
    const vse = nactiUrovne();
    vse[klic] = stav;
    localStorage.setItem(UROVNE_KEY, JSON.stringify(vse));
  } catch { /* soukromé okno: úroveň platí jen v tomto tréninku */ }
}

export function novyStav(u: Uroven, zdroj: StavUrovne["zdroj"], ted = Date.now()): StavUrovne {
  return { u, kdy: ted, rychle: 0, chyby: 0, spravne: 0, zdroj, ...(zdroj === "zkouska" ? { zkouska: ZKOUSKA_ULOH } : {}) };
}

export function jeRychlaOdpoved(o: VysledekOdpovedi): boolean {
  return o.napoprve === true && !o.napoveda && !o.napovedaUroven && o.ms !== null && o.ms >= NEMERENO_POD_MS && o.ocekavanoMs !== null && o.ms < o.ocekavanoMs * RYCHLE_POD;
}

const nahoru = (u: Uroven): Uroven => (u < 3 ? ((u + 1) as Uroven) : 3);
const dolu = (u: Uroven): Uroven => (u > 0 ? ((u - 1) as Uroven) : 0);

/** Nový stav po odpovědi a co se změnilo. */
export function vyhodnotOdpoved(stav: StavUrovne, o: VysledekOdpovedi, ted = Date.now()): { stav: StavUrovne; zmena: Zmena } {
  const s: StavUrovne = { ...stav, kdy: ted };
  const spatne = o.preskoceno || o.napoprve !== true;

  // Rozřazení: každá z prvních 3 odpovědí hned posune (správně o úroveň výš, chyba níž, nejníž Lehká)
  if (s.zkouska && s.zkouska > 0) {
    s.zkouska -= 1;
    const pred = s.u;
    s.u = spatne ? (Math.max(1, s.u - 1) as Uroven) : nahoru(s.u);
    s.rychle = 0; s.chyby = 0; s.spravne = 0;
    if (!s.zkouska) delete s.zkouska;
    return { stav: s, zmena: s.u > pred ? "nahoru" : s.u < pred ? "dolu" : null };
  }

  if (spatne) {
    s.rychle = 0; s.spravne = 0;
    s.chyby += 1;
    if (s.chyby >= CHYB_NA_POKLES && s.u > 0) {
      s.u = dolu(s.u); s.chyby = 0; s.zdroj = "algoritmus";
      return { stav: s, zmena: "dolu" };
    }
    return { stav: s, zmena: null };
  }
  s.chyby = 0;
  // Od 2. stupně nápovědy: správně, ale s velkou pomocí. Úroveň se neposouvá, rozběhnutá řada správných zůstává.
  if ((o.napovedaUroven ?? 0) >= 2) { s.rychle = 0; return { stav: s, zmena: null }; }
  s.spravne = (s.spravne ?? 0) + 1;
  s.rychle = jeRychlaOdpoved(o) ? s.rychle + 1 : 0;
  if (s.rychle < RYCHLYCH_NA_POSUN && s.spravne < SPRAVNYCH_NA_POSUN) return { stav: s, zmena: null };
  s.rychle = 0; s.spravne = 0;
  if (s.u === 3) return { stav: s, zmena: "testova" };
  s.u = nahoru(s.u); s.zdroj = "algoritmus";
  return { stav: s, zmena: "nahoru" };
}

/** „Chci těžší“: o úroveň výš hned. */
export function chciTezsi(stav: StavUrovne, ted = Date.now()): StavUrovne {
  return { ...stav, u: nahoru(stav.u), rychle: 0, chyby: 0, spravne: 0, kdy: ted, zdroj: "volba" };
}

/** Má se appka zeptat „Jak ti to jde?“: dovednost bez uložené úrovně a bez odpovědí, nebo 14+ dní pauza. */
export function zeptatSe(stav: StavUrovne | null, odpovezenoVPoolu: boolean, ted = Date.now()): boolean {
  if (stav) return ted - stav.kdy > ZEPTAT_ZNOVU_PO_DNECH * 86_400_000;
  return !odpovezenoVPoolu;
}

/** Předvybraná volba: uložená úroveň, jinak z diagnostiky (nikdy Začínám). */
export function predvybranaUroven(stav: StavUrovne | null, diagSkore: number | undefined, stavTematu?: StavUrovne | null): Uroven | null {
  if (stav) return stav.u;
  // Úroveň tématu z diagnostiky (krok T4) platí i pro jeho dovednosti, dokud v nich žák nic neudělá
  if (stavTematu?.zdroj === "diagnostika") return stavTematu.u;
  if (diagSkore === undefined) return null;
  return diagSkore >= 0.6 ? 2 : 1;
}

/**
 * Diagnostika, která rozřadí (krok T4): v každém tématu nejdřív střední úloha, po správné těžká, po chybě lehká.
 * Skóre 0–3 z 3 je rovnou úroveň, od které začne trénink tématu: 0 = Začínám (obě špatně), 1 = Lehká (střední špatně,
 * lehká správně), 2 = Střední (střední správně, těžká špatně), 3 = Těžká (obě správně). Starší výsledky ze 2 pevných otázek
 * (total ≠ 3) úroveň neurčují.
 */
export function urovenZDiagnostiky(v: { correct: number; total: number } | undefined): Uroven | null {
  if (!v || v.total !== 3) return null;
  return Math.min(3, Math.max(0, Math.round(v.correct))) as Uroven;
}

/** Uloží úrovně témat z diagnostiky (přepíše úroveň celého tématu, dovednosti nechá). Vrací uložené úrovně. */
export function ulozUrovneZDiagnostiky(vysledky: Record<string, { correct: number; total: number }>, ted = Date.now()): Record<string, Uroven> {
  const out: Record<string, Uroven> = {};
  for (const [tema, v] of Object.entries(vysledky)) {
    const u = urovenZDiagnostiky(v);
    if (u === null) continue;
    ulozUroven(klicUrovne(tema), novyStav(u, "diagnostika", ted));
    out[tema] = u;
  }
  return out;
}

type U = Pick<DBExample, "id" | "zadani" | "tema" | "podtema" | "obtiznost" | "cas_sekund" | "zaklad">;

/**
 * Úlohy dané úrovně. Úroveň 0 = úlohy označené `zaklad` (Začínám, dodává Gemini), doplněné nejkratšími
 * úlohami úrovně 1 (podle očekávaného času, pak délky zadání) na stejný počet jako dřív.
 */
export function ulohyUrovne<T extends U>(pool: T[], u: Uroven): T[] {
  if (u > 0) return pool.filter((e) => e.obtiznost === u);
  const l1 = pool.filter((e) => e.obtiznost === 1).sort((a, b) => Number(!!b.zaklad) - Number(!!a.zaklad) || a.cas_sekund - b.cas_sekund || a.zadani.length - b.zadani.length);
  const zaklad = l1.filter((e) => e.zaklad).length;
  return l1.slice(0, Math.max(zaklad, Math.ceil(l1.length / 2), Math.min(l1.length, 7)));
}

/** Pořadí sousedních úrovní, ze kterých se doplňuje, když úloh dané úrovně je málo. */
function sousedni(u: Uroven): Uroven[] {
  const r: Uroven[] = [u];
  for (let d = 1; d <= 3; d++) {
    if (u - d >= 0) r.push((u - d) as Uroven);
    if (u + d <= 3) r.push((u + d) as Uroven);
  }
  return r;
}

const zamichej = <T,>(a: T[]): T[] => { const b = [...a]; for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; } return b; };

/**
 * Naplánuje `n` dalších úloh na úrovni `u`: nové a k opakování přednostně, bez úloh už v sadě,
 * pestře (nejvýš 2 stejného typu i s úlohami, které v sadě už byly, a ne dva stejné za sebou).
 * Když na úrovni úlohy dojdou, doplní z nejbližší úrovně (nejdřív lehčí). Úroveň má přednost před pestrostí.
 */
export function naplanuj<T extends U>(pool: T[], u: Uroven, uz: T[], n: number, karty: Map<string, SM2Card>, ted = Date.now()): T[] {
  if (n <= 0) return [];
  const pouzite = new Set(uz.map((e) => e.id));
  const kOpakovani = (e: T) => { const c = karty.get(e.id); return !c || c.nextReview <= ted; };
  const serad = (a: T[]) => [...zamichej(a.filter(kOpakovani)), ...zamichej(a.filter((e) => !kOpakovani(e)))];
  // Úroveň má přednost před pestrostí: když je na ní úloh dost, z jiné úrovně se nebere.
  const vlastni = ulohyUrovne(pool, u).filter((e) => !pouzite.has(e.id));
  let kandidati: T[] = serad(vlastni);
  if (vlastni.length < n) {
    const vzate = new Set(vlastni.map((e) => e.id));
    for (const lvl of sousedni(u).slice(1)) {
      const zUrovne = ulohyUrovne(pool, lvl).filter((e) => !pouzite.has(e.id) && !vzate.has(e.id));
      for (const e of serad(zUrovne)) { kandidati.push(e); vzate.add(e.id); }
      if (kandidati.length >= n) break;
    }
    kandidati = [...kandidati];
  }
  const nove = vyberPestre(kandidati, n, uz);
  // Ať první nová úloha nenavazuje stejným typem na poslední odehranou
  const posledni = uz[uz.length - 1];
  return posledni ? rozhazTypy([posledni, ...nove]).slice(1) : rozhazTypy(nove);
}

/**
 * Celá sada na začátku tréninku: u Lehké a Střední je první úloha o úroveň lehčí (Karel 30. 12. 2026: třetina tréninků
 * končila po první nebo druhé úloze). Začínám nemá z čeho ubrat, Těžkou si žák vybral nebo si ji vytrénoval.
 */
export function naplanujSadu<T extends U>(pool: T[], u: Uroven, n: number, karty: Map<string, SM2Card>, ted = Date.now()): T[] {
  if (u !== 1 && u !== 2) return naplanuj(pool, u, [], n, karty, ted);
  const prvni = naplanuj(ulohyUrovne(pool, dolu(u)), dolu(u), [], 1, karty, ted);
  return [...prvni, ...naplanuj(pool, u, prvni, n - prvni.length, karty, ted)];
}

/** Testová úloha z přijímaček v tématu, která ještě v sadě nebyla (nejdřív jiného typu než poslední úloha). */
export function testovaUloha<T extends U>(testove: T[], uz: T[]): T | null {
  const pouzite = new Set(uz.map((e) => e.id));
  const volne = zamichej(testove.filter((e) => !pouzite.has(e.id)));
  const posledni = uz[uz.length - 1];
  return volne.find((e) => !posledni || !stejnyTyp(e, posledni)) ?? volne[0] ?? null;
}
