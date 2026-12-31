/**
 * Plán do přijímaček (jen s Pasem; návrh schválil Karel 31. 12. 2026, docs/pas-plan-2027-01).
 * Cesta po týdnech až do termínu přijímaček, každý týden jedno hlavní téma: nejdřív témata, kde žákovi chybí nejvíc bodů.
 *
 * U účtu (user_metadata.plan_5 / plan_9) se ukládá jen to, co se nesmí měnit: témata už začatých týdnů a tempo.
 * Budoucí týdny se pokaždé počítají znovu, takže vynechaný týden i nový test plán samy přeskládají.
 * Splněné tréninky se čtou z tabulky procvicovani. Čistá logika bez prohlížeče: používá ji Domov, stránka /plan
 * i pondělní e-mail rodičům, testuje e2e/plan-prijimacky.spec.ts.
 */
import { BODY_TEMAT } from "./odhad-vypocet";
import { pondeliTydneDne, posunDen } from "./report-frekvence";
import type { Trida } from "@/types";

/** První řádný termín (fakt jpz_2027): 12. 4. 2027 čtyřleté obory, 14. 4. 2027 víceletá gymnázia. */
export const TERMIN: Record<Trida, string> = { 9: "2027-04-12", 5: "2027-04-14" };
export type Tempo = 3 | 4 | 5;
export const TEMPA: readonly Tempo[] = [3, 4, 5];
export const VYCHOZI_TEMPO: Tempo = 4;

/** Uložené u účtu, krátké klíče (user_metadata je součást přihlašovací cookie). */
export interface UlozenyPlan {
  g: Trida;
  /** Kolikrát týdně. */
  n: Tempo;
  /** Den, kdy plán vznikl (první týden může být kratší). */
  z: string;
  /** Pondělí → "geometrie+zlomky" (hlavní téma + opakování), "cely+a+b" (celé testy), "lehky+a+b" (závěr). */
  w: Record<string, string>;
  /** Pondělí týdnů, ve kterých je test splněný. */
  h: string[];
}

export type DruhTydne = "tema" | "cely" | "lehky";
export interface TemaBodu { tema: string; max: number; /** Body, které by žák teď získal. */ body: number }
export interface RadekProcvicovani { datum: string; temata: unknown }

export interface Krok {
  typ: "trenink" | "opakovani" | "kratky" | "cely";
  tema?: string;
  hotovo: boolean;
}
export interface Tyden {
  /** Pondělí a neděle. */
  od: string;
  do: string;
  poradi: number;
  druh: DruhTydne;
  /** Hlavní téma (u týdne bez záznamu chybí). */
  tema?: string;
  kroky: Krok[];
  hotovo: number;
  /** volny = minulý týden bez jediného tréninku */
  stav: "hotovy" | "castecny" | "volny" | "ted" | "ceka";
}
export interface Plan {
  trida: Trida;
  tempo: Tempo;
  tydny: Tyden[];
  /** Index tohoto týdne (−1 = plán už skončil). */
  ted: number;
}

/** Každá třída má svůj plán, přepnutí třídy ten druhý nesmaže. */
export const klicPlanu = (trida: Trida) => `plan_${trida}`;

const DEN = /^\d{4}-\d{2}-\d{2}$/;

/** Uložená podoba z účtu, očištěná (žák ji může v prohlížeči změnit). Plán jiné třídy se nepoužije. */
export function normalizujPlan(x: unknown, trida: Trida): UlozenyPlan | null {
  const p = x as Partial<UlozenyPlan> | null;
  if (!p || typeof p !== "object" || p.g !== trida || typeof p.z !== "string" || !DEN.test(p.z)) return null;
  const temata = new Set(Object.keys(BODY_TEMAT[trida]));
  const w: Record<string, string> = {};
  for (const [od, v] of Object.entries(p.w ?? {})) {
    if (!DEN.test(od) || pondeliTydneDne(od) !== od || typeof v !== "string") continue;
    const [prvni, ...dalsi] = v.split("+");
    if (!(prvni === "cely" || prvni === "lehky" || temata.has(prvni)) || dalsi.some((t) => !temata.has(t))) continue;
    w[od] = v;
  }
  return { g: trida, n: TEMPA.includes(p.n as Tempo) ? (p.n as Tempo) : VYCHOZI_TEMPO, z: p.z, w, h: Array.isArray(p.h) ? p.h.filter((d) => typeof d === "string" && DEN.test(d)) : [] };
}

/** Kolik posledních týdnů patří celým testům a lehkému závěru. */
function zaver(tydnu: number): DruhTydne[] {
  if (tydnu >= 8) return ["cely", "cely", "lehky"];
  if (tydnu >= 3) return ["cely", "lehky"];
  return tydnu === 2 ? ["lehky"] : [];
}

/** Kolik tréninků v tématu proběhlo: sada aspoň se třemi vyřešenými příklady, delší sada se počítá po pěti. */
function treninky(radky: RadekProcvicovani[], od: string, doDne: string): Record<string, number> {
  const out: Record<string, number> = {};
  for (const r of radky) {
    if (r.datum < od || r.datum > doDne || !Array.isArray(r.temata)) continue;
    const vSade: Record<string, number> = {};
    for (const t of r.temata as { k?: unknown; n?: unknown }[]) if (typeof t?.k === "string" && Number(t.n) > 0) vSade[t.k] = (vSade[t.k] ?? 0) + Number(t.n);
    for (const [k, n] of Object.entries(vSade)) { const kolik = Math.floor((n + 2) / 5); if (kolik) out[k] = (out[k] ?? 0) + kolik; }
  }
  return out;
}

const denVTydnu = (den: string) => Math.round((Date.parse(den) - Date.parse(pondeliTydneDne(den))) / 86_400_000); // Po = 0

export function sestavPlan(v: { trida: Trida; ulozeny: UlozenyPlan | null; temata: TemaBodu[]; radky: RadekProcvicovani[]; dnes: string }): Plan {
  const { trida, ulozeny, radky, dnes } = v;
  const tempo = ulozeny?.n ?? VYCHOZI_TEMPO;
  const zalozeno = ulozeny && ulozeny.z <= dnes ? ulozeny.z : dnes;
  const start = pondeliTydneDne(zalozeno), tentoTyden = pondeliTydneDne(dnes);
  // Týdny, které celé skončí před termínem
  const pondeli: string[] = [];
  for (let d = start; posunDen(d, 7) <= TERMIN[trida] && pondeli.length < 60; d = posunDen(d, 7)) pondeli.push(d);
  const konec = zaver(pondeli.length), tematickych = pondeli.length - konec.length;

  // Kolik bodů v tématu chybí. Projité téma ustoupí ostatním, ale neztratí se.
  const vahy = BODY_TEMAT[trida];
  const chybi = new Map(Object.keys(vahy).map((k) => { const t = v.temata.find((x) => x.tema === k); return [k, Math.max(0.01, vahy[k] - (t ? Math.min(vahy[k], Math.max(0, t.body)) : 0))]; }));
  const probrana: string[] = [];
  const nejvic = (z: string[]) => z.reduce((a, b) => (chybi.get(b)! > chybi.get(a)! ? b : a));
  let minule: string | null = null;

  const tydny = pondeli.map((od, i): Tyden => {
    const doDne = posunDen(od, 6), druh: DruhTydne = i < tematickych ? "tema" : konec[i - tematickych];
    const minuly = od < tentoTyden;
    let zaznam = ulozeny?.w[od];
    // Záznam z doby, kdy byl plán jinak dlouhý (jiný druh týdne), neplatí
    if (zaznam && (zaznam.startsWith("cely") ? "cely" : zaznam.startsWith("lehky") ? "lehky" : "tema") !== druh) zaznam = undefined;
    if (minuly && !zaznam) return { od, do: doDne, poradi: i + 1, druh, kroky: [], hotovo: 0, stav: "volny" };

    let casti: string[];
    if (zaznam) casti = zaznam.split("+");
    else if (druh === "tema") {
      const zbyva = tematickych - i, nova = Object.keys(vahy).filter((k) => !probrana.includes(k));
      let z = (nova.length >= zbyva && nova.length ? nova : Object.keys(vahy)).filter((k) => k !== minule);
      if (!z.length) z = Object.keys(vahy);
      const hlavni = nejvic(z);
      // Opakování: z dřívějších témat to, které je nejdéle bez opakování
      const drivejsi = [...new Set(probrana)].filter((k) => k !== hlavni);
      casti = drivejsi.length ? [hlavni, drivejsi[i % drivejsi.length]] : [hlavni];
    } else {
      const poradi = Object.keys(vahy).sort((a, b) => chybi.get(b)! - chybi.get(a)!);
      casti = [druh, ...poradi.slice(0, 2)];
      for (const k of poradi.slice(0, 2)) chybi.set(k, chybi.get(k)! * 0.45);
    }

    const pocty = treninky(radky, od, doDne);
    const vezmi = (k: string) => { if (!pocty[k]) return false; pocty[k]--; return true; };
    const test = !!ulozeny?.h.includes(od);
    const kroky: Krok[] = [];
    if (druh === "tema") {
      const [hlavni, opak] = casti;
      const kratky = i % 4 === 3;
      // První týden, který začal uprostřed, má jen tolik tréninků, kolik zbývá dní
      const kolik = od === start ? Math.max(2, Math.min(tempo, 7 - denVTydnu(zalozeno))) : tempo;
      const hlavnich = kolik - (opak ? 1 : 0) - (kratky ? 1 : 0);
      for (let j = 0; j < Math.max(1, hlavnich); j++) kroky.push({ typ: "trenink", tema: hlavni, hotovo: vezmi(hlavni) });
      if (kratky) kroky.push({ typ: "kratky", hotovo: test });
      if (opak) kroky.push({ typ: "opakovani", tema: opak, hotovo: vezmi(opak) });
    } else {
      if (druh === "cely") kroky.push({ typ: "cely", hotovo: test });
      for (const k of casti.slice(1)) kroky.push({ typ: druh === "cely" ? "trenink" : "opakovani", tema: k, hotovo: vezmi(k) });
    }
    const hotovo = kroky.filter((k) => k.hotovo).length;
    if (druh === "tema") {
      const hl = kroky.filter((k) => k.typ === "trenink");
      // Minulý týden se počítá za probraný, když proběhla aspoň polovina tréninků tématu; jinak se téma samo vrátí
      if (!minuly || hl.filter((k) => k.hotovo).length * 2 >= hl.length) { probrana.push(casti[0]); chybi.set(casti[0], chybi.get(casti[0])! * 0.45); minule = casti[0]; }
      else minule = null;
    }
    const stav: Tyden["stav"] = od === tentoTyden ? "ted" : !minuly ? "ceka" : hotovo === 0 ? "volny" : hotovo === kroky.length ? "hotovy" : "castecny";
    return { od, do: doDne, poradi: i + 1, druh, ...(druh === "tema" ? { tema: casti[0] } : {}), kroky, hotovo, stav };
  });
  return { trida, tempo, tydny, ted: tydny.findIndex((t) => t.od === tentoTyden) };
}

/** Zápis tohoto týdne k účtu (null = už uložený je nebo plán skončil). */
export function zapisTydne(plan: Plan, ulozeny: UlozenyPlan | null, dnes: string): UlozenyPlan | null {
  const t = plan.tydny[plan.ted];
  if (!t || !t.kroky.length) return null;
  const casti = t.druh === "tema" ? [t.tema!, ...t.kroky.filter((k) => k.typ === "opakovani").map((k) => k.tema!)] : [t.druh, ...t.kroky.flatMap((k) => (k.tema ? [k.tema] : []))];
  const v = casti.join("+");
  if (ulozeny?.w[t.od] === v) return null;
  return { g: plan.trida, n: plan.tempo, z: ulozeny?.z ?? dnes, h: ulozeny?.h ?? [], w: { ...(ulozeny?.w ?? {}), [t.od]: v } };
}

/** První nesplněný krok týdne (null = všechno hotové). */
export const dalsiKrok = (t: Tyden): Krok | null => t.kroky.find((k) => !k.hotovo) ?? null;

export function odkazKroku(k: Krok): string {
  if (k.typ === "kratky") return "/cermat-test";
  if (k.typ === "cely") return "/cermat-test?cely=1";
  return `/trenink?tema=${k.tema}`;
}

export const nazevDruhu: Record<"cely" | "lehky", string> = { cely: "Celé testy", lehky: "Lehké opakování" };
export const datumKratce = (d: string) => `${Number(d.slice(8, 10))}. ${Number(d.slice(5, 7))}.`;
export const dniDoTerminu = (trida: Trida, dnes: string) => Math.max(0, Math.round((Date.parse(TERMIN[trida]) - Date.parse(dnes)) / 86_400_000));

/** Splněný test (krátký, celý) patří k tomuto týdnu. Krátký test v týdnu celých testů nestačí. null = nic nezapisovat. */
export function zapisTestu(ulozeny: UlozenyPlan | null, druh: "kratky" | "cely", dnes: string): UlozenyPlan | null {
  const od = pondeliTydneDne(dnes), w = ulozeny?.w[od];
  if (!ulozeny || !w || ulozeny.h.includes(od) || (druh === "kratky" && w.startsWith("cely"))) return null;
  return { ...ulozeny, h: [...ulozeny.h, od] };
}

const NAZVY_KROKU: Record<Krok["typ"], string> = { trenink: "Trénink", opakovani: "Z minula", kratky: "Krátký test", cely: "Celý test" };
export const nazevKroku = (k: Krok, druh: DruhTydne) => (druh === "lehky" ? "Lehký trénink" : NAZVY_KROKU[k.typ]);

/** Text na tlačítku: co přesně žáka čeká. */
export const tlacitkoKroku = (k: Krok) => (k.typ === "kratky" ? "Začít krátký test, 25 minut" : k.typ === "cely" ? "Začít celý test, 70 minut" : "Začít trénink, 5 příkladů");

/** Má Pas co nabídnout, tedy zbývá do přijímaček aspoň jeden týden plánu? */
export const planJesteBezi = (trida: Trida, dnes: string) => posunDen(pondeliTydneDne(dnes), 7) <= TERMIN[trida];
