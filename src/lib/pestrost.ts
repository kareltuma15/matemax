import type { DBExample } from "@/types";

/**
 * Pestrost tréninku (návrh nového tréninku, krok T1): v jedné sadě nejvýš 2 úlohy stejného typu
 * a nikdy dva stejné typy za sebou. Žáci o víkendu dostali 5× objem kvádru s jinými čísly a slovy.
 *
 * Stejný typ = stejná šablona zadání (bez čísel a LaTeXu), nebo stejné téma a aspoň dvě společná
 * významová slova při podobnosti ≥ 0,4 („kvádr … objem“ ≈ „krabička tvaru kvádru … urči objem“,
 * ale „kvádr … povrch“ už je jiný typ).
 */
export const MAX_STEJNY_TYP = 2;

type U = Pick<DBExample, "id" | "zadani" | "tema" | "podtema" | "obtiznost">;

const VATA = new Set([
  "urči", "určete", "vypočítej", "vypočítejte", "vypočti", "vypočtěte", "spočítej", "jaký", "jaká", "jaké", "jakou",
  "jeho", "její", "jejich", "kolik", "který", "která", "které", "počítej", "přesně", "výsledek", "zapiš", "zapište",
  "tvaru", "mají", "obrázku", "obrázek", "číslo", "čísla", "čísel", "takové", "platila", "rovnost", "mezi", "jsou",
  "frac", "cdot", "times", "text", "left", "right", "sqrt", "výsledkem", "základním", "zlomkem",
]);

const cache = new WeakMap<object, { klic: string; slova: Set<string> }>();
function rozbor(ex: U) {
  let r = cache.get(ex);
  if (r) return r;
  const text = ex.zadani.toLowerCase().replace(/\\[a-z]+/g, " ").replace(/\d+([.,]\d+)?/g, "#").replace(/[^\p{L}#]+/gu, " ").trim();
  const slova = text.split(/\s+/);
  r = {
    klic: `${ex.tema}|${slova.slice(0, 8).join(" ")}`,
    slova: new Set(slova.filter((s) => s.length >= 4 && !VATA.has(s)).map((s) => s.slice(0, 5))),
  };
  cache.set(ex, r);
  return r;
}

/** Klíč šablony: téma + prvních 8 slov zadání bez čísel a LaTeX příkazů. */
export function sablonaUlohy(ex: U): string { return rozbor(ex).klic; }

export function stejnyTyp(a: U, b: U): boolean {
  if (a.id === b.id) return true;
  const ra = rozbor(a), rb = rozbor(b);
  if (ra.klic === rb.klic) return true;
  if (a.tema !== b.tema) return false;
  let spolecna = 0;
  for (const s of ra.slova) if (rb.slova.has(s)) spolecna++;
  const sjednoceni = ra.slova.size + rb.slova.size - spolecna;
  return spolecna >= 2 && spolecna / sjednoceni >= 0.4;
}

/**
 * Vybere `n` úloh z `serazene` (pořadí = priorita) tak, aby jeden typ nebyl víc než 2×
 * a jedno podtéma nezabralo celou sadu (nejvýš polovinu, když je z čeho míchat).
 * Když pestrých úloh není dost, doplní se zbytkem, ať sada není kratší.
 * `uz` = úlohy, které v sadě už jsou (přizpůsobivý trénink plánuje zbytek sady): počítají se do limitů,
 * ale vrací se jen nově vybrané.
 */
export function vyberPestre<T extends U>(serazene: T[], n: number, uz: T[] = []): T[] {
  const vybrane: T[] = [...uz];
  const pouzite = new Set<string>(uz.map((e) => e.id));
  const podtemata = new Map<string, number>();
  for (const e of uz) podtemata.set(e.podtema, (podtemata.get(e.podtema) ?? 0) + 1);
  const cil = uz.length + n;
  const maxPodtema = new Set([...uz, ...serazene].map((e) => e.podtema)).size >= 2 ? Math.ceil(cil / 2) : cil;
  // Podobnost není tranzitivní (A≈B, A≈C, ale B≉C): hlídá se i to, aby už vybraná podobná úloha nepřekročila limit.
  const podobne = (ex: T) => vybrane.filter((v) => v.id !== ex.id && stejnyTyp(v, ex));
  const vejdeSe = (ex: T) => { const p = podobne(ex); return p.length < MAX_STEJNY_TYP && p.every((v) => podobne(v).length < MAX_STEJNY_TYP - 1); };

  const kola: Array<(ex: T) => boolean> = [
    (ex) => vejdeSe(ex) && (podtemata.get(ex.podtema) ?? 0) < maxPodtema,
    (ex) => vejdeSe(ex),
    () => true,
  ];
  for (const smi of kola) {
    for (const ex of serazene) {
      if (vybrane.length >= cil) return vybrane.slice(uz.length);
      if (pouzite.has(ex.id) || !smi(ex)) continue;
      vybrane.push(ex);
      pouzite.add(ex.id);
      podtemata.set(ex.podtema, (podtemata.get(ex.podtema) ?? 0) + 1);
    }
  }
  return vybrane.slice(uz.length);
}

/**
 * Přeskládá sadu tak, aby dva stejné typy nešly za sebou. Pořadí podle obtížnosti (zahřátí) zůstává:
 * prohazuje se jen s pozdější úlohou stejné obtížnosti.
 */
export function rozhazTypy<T extends U>(sada: T[]): T[] {
  const out = [...sada];
  for (let i = 1; i < out.length; i++) {
    if (!stejnyTyp(out[i], out[i - 1])) continue;
    const j = out.findIndex((ex, k) => k > i && ex.obtiznost === out[i].obtiznost && !stejnyTyp(ex, out[i - 1]));
    if (j > i) [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}
