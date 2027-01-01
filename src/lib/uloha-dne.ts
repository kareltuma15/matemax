/**
 * Úloha dne (Karel schválil návrh 1. 1. 2027, docs/vyzvy-2027-01): místo denní výzvy jedna úloha na úrovni přijímaček denně,
 * stejná pro celou třídu, i z témat v Premium. Kdo jich za týden dokončí pět, otevře sezónní truhlu zdarma.
 * Seznam je pevně daný předem (scripts/uloha-dne/sestav.mts). Čistá logika bez Reactu, testuje e2e/uloha-dne.spec.ts.
 */
import { aktualniSezona, otevriTruhlu, pondeli, pripis, type SbirkaStav, type TruhlaId, type VysledekTruhly } from "./sbirka";
import type { Trida } from "@/types";

export interface PolozkaDne { id: string; tema: string; /** Začátek zadání na kartu (null = zadání je hlavně vzorec). */ u: string | null }

export const ULOHA_DNE_OD = "2027-01-01";
export const KRYSTALY_ULOHA_DNE = 20;
export const ULOH_NA_TRUHLU = 5;

/** Která úloha patří ke dni. Po konci seznamu se jede znovu od začátku. */
export function ulohaDne(seznam: PolozkaDne[], den: string): PolozkaDne {
  const i = Math.round((Date.parse(den) - Date.parse(ULOHA_DNE_OD)) / 86_400_000) % seznam.length;
  return seznam[(i + seznam.length) % seznam.length];
}

export function nactiSeznamDne(trida: Trida): Promise<PolozkaDne[]> {
  return (trida === 5 ? import("@/data/uloha-dne/5.json") : import("@/data/uloha-dne/9.json")).then((m) => m.default as PolozkaDne[]);
}

const posun = (den: string, o: number) => new Date(Date.parse(den + "T12:00:00Z") + o * 86_400_000).toISOString().slice(0, 10);

/** Sedm dní týdne (Po–Ne): splněno, dnes, zbývá. */
export function tydenUloh(s: SbirkaStav, den: string): { d: string; stav: "ano" | "dnes" | "ne" }[] {
  const po = pondeli(den);
  return Array.from({ length: 7 }, (_, i) => {
    const d = posun(po, i);
    return { d, stav: s.ulohaDne?.dny.includes(d) ? "ano" : d === den ? "dnes" : "ne" };
  });
}

export const jeHotovaUloha = (s: SbirkaStav, den: string) => !!s.ulohaDne?.dny.includes(den);
const vTydnu = (s: SbirkaStav, po: string) => (s.ulohaDne?.dny ?? []).filter((d) => pondeli(d) === po).length;

/** Týden (pondělí), za který čeká truhla. Platí i minulý týden, když ji dítě nestihlo otevřít v neděli. */
export function truhlaZaTyden(s: SbirkaStav, den: string): string | null {
  const ted = pondeli(den), minuly = posun(ted, -7);
  return [minuly, ted].find((po) => vTydnu(s, po) >= ULOH_NA_TRUHLU && !s.ulohaDne!.truhly.includes(po)) ?? null;
}

export type StavTydne = { druh: "truhla" } | { druh: "otevreno" } | { druh: "chybi"; n: number } | { druh: "nestihne" };
/** Co napsat pod týden: truhla čeká, už je otevřená, kolik úloh chybí, nebo že pět jich už v tomhle týdnu nevyjde. */
export function stavTydne(s: SbirkaStav, den: string): StavTydne {
  if (truhlaZaTyden(s, den)) return { druh: "truhla" };
  const po = pondeli(den);
  if (s.ulohaDne?.truhly.includes(po)) return { druh: "otevreno" };
  const n = ULOH_NA_TRUHLU - vTydnu(s, po);
  const zbyvaDni = tydenUloh(s, den).filter((x) => x.d >= den && x.stav !== "ano").length;
  return n > zbyvaDni ? { druh: "nestihne" } : { druh: "chybi", n };
}

/** Dokončená úloha: den se počítá i po chybě, `odmena` je jen za správnou odpověď (s nápovědou menší). Jednou denně. */
export function zapisUlohuDne(s: SbirkaStav, den: string, odmena: number): { s: SbirkaStav; vysledek: number } {
  if (jeHotovaUloha(s, den)) return { s, vysledek: 0 };
  const u = s.ulohaDne ?? { dny: [], truhly: [] };
  const dalsi = { ...s, ulohaDne: { ...u, dny: [...u.dny, den].sort().slice(-21) } };
  return pripis(dalsi, odmena, den);
}

/** Mimo sezónu Velká truhla, ať týden neskončí bez odměny. */
export const druhTruhlyTydne = (den: string): TruhlaId => (aktualniSezona(den) ? "sezonni" : "velka");
export const nazevTruhlyTydne = (den: string): string => aktualniSezona(den)?.truhla ?? "Velká truhla";

export function otevriTruhluTydne(s: SbirkaStav, trida: Trida, den: string, rnd?: () => number): { s: SbirkaStav; vysledek: VysledekTruhly | null } {
  const po = truhlaZaTyden(s, den);
  if (!po) return { s, vysledek: null };
  const r = otevriTruhlu(s, druhTruhlyTydne(den), trida, den, rnd, true);
  return { ...r, s: { ...r.s, ulohaDne: { ...r.s.ulohaDne!, truhly: [...r.s.ulohaDne!.truhly, po].sort().slice(-10) } } };
}
