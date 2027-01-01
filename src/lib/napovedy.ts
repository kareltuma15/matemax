import type { DBExample, SM2Card } from "@/types";
import { reviewCard } from "./sm2";
import { kamAutomaticky } from "./napovedy-auto";

/**
 * Nápověda po krocích (Karel schválil mockup i pravidla 1. 12. 2026, docs/trenink-2026-12/mockup-napovedy.html).
 *
 * Každá úloha má až 4 stupně, každé klepnutí na „Nápověda“ odkryje další:
 *   1 kam se dívat – jedna věta a rozsvícená část zadání, nic se nespočítá za žáka,
 *   2 první krok – první krok postupu (s animací) a „Zkus sám“, když ho úloha má,
 *   3 celý postup – všechny kroky kromě posledního, ten dopočítá žák,
 *   4 řešení – celý postup i s výsledkem.
 * Úloha s kratším postupem má stupňů méně (2 kroky: kam, první krok, řešení; 1 krok: kam, řešení), ale každý stupeň
 * nese svůj význam (`druh`), podle kterého se počítají krystaly, opakování a úroveň:
 *   - krystaly: plné do stupně 2, polovina za 3, nic po řešení,
 *   - opakování: stupeň 2 dřív než obvykle, 3 za 2 dny, 4 zítra,
 *   - úroveň (lib/adaptivni.ts): 1. stupeň se do „3 správně za sebou“ počítá, od 2. stupně úroveň neposouvá ani nesráží.
 *
 * Text „kam se dívat“, co rozsvítit a „Zkus sám“ jsou v src/data/napovedy/<tema>.json (doplňují se po dávkách,
 * první zlomky, druhá geometrie, třetí úhly, čtvrtá rovnice, pátá výrazy, šestá slovní úlohy, sedmá grafy a logika, osmá a devátá Počítání a Jednotky 5. třídy). Úloha bez zápisu bere 1. stupeň z tipů k tématu a další stupně z dnešního postupu.
 */

export type DruhStupne = "kam" | "krok" | "postup" | "reseni";
export const CISLO_DRUHU: Record<DruhStupne, 1 | 2 | 3 | 4> = { kam: 1, krok: 2, postup: 3, reseni: 4 };
export const NAZEV_DRUHU: Record<DruhStupne, string> = { kam: "Kam se dívat", krok: "První krok", postup: "Celý postup", reseni: "Řešení" };

export interface ZkusSam { otazka: string; moznosti: string[]; spravna: number; ok: string; chyba: string }
/** Zápis nápovědy k jedné úloze (src/data/napovedy/<tema>.json). */
export interface NapovedaUlohy {
  /** Věta pro 1. stupeň: kam se dívat, co si všimnout. Nesmí prozradit výsledek. */
  kam: string;
  /** Části zadání (přesný text), které se na 1. stupni rozsvítí. */
  svit?: string[];
  /** Otázka „Zkus sám“ na 2. stupni: stejný krok na jiném čísle. */
  zkus?: ZkusSam;
  /** Vlastní kroky místo `reseni_kroky` (když je dnešní postup moc stručný). */
  kroky?: string[];
}
export type NapovedyTematu = Record<string, NapovedaUlohy>;

export interface StupenNapovedy {
  druh: DruhStupne;
  /** Text Hexíkovy bubliny. */
  bublina: string;
  /** Kroky postupu ukázané na tomto stupni (animují se postupně). */
  kroky: string[];
  /** Na stupni „celý postup“: kolik kroků zbývá dopočítat (poslední se neukáže). */
  dopocitej?: boolean;
  /** Číslo prvního ukázaného kroku: další stupeň neopakuje kroky, které žák už viděl. */
  cisloOd: number;
  /** Ukázat výsledek. */
  vysledek?: boolean;
  svit: string[];
  zkus?: ZkusSam;
}


/** Úlohy ANO/NE a přiřazování: krok před řešením ukáže výpočet, ale ne verdikt („Druhé tvrzení neplatí.“, „to je C“, „(C)“). */
export function bezVerdiktu(krok: string): string {
  const t = krok
    .replace(/^(Platí|Neplatí): (.)/, (_, _v, z: string) => z.toUpperCase())
    .replace(/[.,;]? (první|druhé|druhá|třetí|čtvrté|čtvrtá) (tvrzení|rovnost) (ne)?platí(?=[.,;]|$)/gi, "")
    .replace(/, to je [A-F]\.?$/, ".")
    .replace(/ \([A-F]\)/g, "");
  return t.trim();
}

/** Stupně nápovědy pro úlohu: z jejího zápisu, jinak z tipů k tématu a z dnešního postupu. */
/** Stupně nápovědy. Bez ručního zápisu se 1. stupeň skládá z pojmu a údajů v zadání (lib/napovedy-auto.ts), nikdy z obecné rady k tématu. */
export function stupneNapovedy(ex: Pick<DBExample, "tema" | "reseni_kroky"> & Partial<Pick<DBExample, "zadani" | "latex" | "tvrzeni" | "prirazeni">>, zapis?: NapovedaUlohy | null): StupenNapovedy[] {
  const kroky = (zapis?.kroky?.length ? zapis.kroky : ex.reseni_kroky ?? []).filter((k) => k.trim());
  const ukaz = (k: string[]) => (ex.tvrzeni?.length || ex.prirazeni ? k.map(bezVerdiktu) : k);
  const auto = zapis?.kam ? null : kamAutomaticky({ zadani: ex.zadani ?? "", latex: ex.latex, tema: ex.tema });
  const kam: StupenNapovedy = {
    druh: "kam",
    bublina: zapis?.kam ?? auto!.text,
    kroky: [],
    cisloOd: 1,
    svit: zapis?.svit ?? auto?.svit ?? [],
  };
  /** Řešení: jen kroky, které žák ještě neviděl (ukázáno = kolik kroků už odkryly předchozí stupně). */
  const reseni = (ukazano: number): StupenNapovedy => ({
    druh: "reseni",
    bublina: ukazano > 0 ? "Tady je poslední krok a výsledek. Zkus odpověď zapsat sám. Úloha se ti brzy vrátí." : "Tady je celé řešení. Projdi si ho a zkus odpověď zapsat sám. Úloha se ti brzy vrátí.",
    kroky: kroky.slice(ukazano),
    cisloOd: ukazano + 1,
    vysledek: true,
    svit: [],
  });
  if (kroky.length <= 1) return [kam, reseni(0)];
  const krok: StupenNapovedy = {
    druh: "krok",
    bublina: zapis?.zkus ? "Takhle začni. Pak si stejný krok zkus sám." : "Takhle začni. Další krok zkus sám.",
    kroky: ukaz(kroky.slice(0, 1)),
    cisloOd: 1,
    svit: [],
    ...(zapis?.zkus ? { zkus: zapis.zkus } : {}),
  };
  if (kroky.length === 2) return [kam, krok, reseni(1)];
  const postup: StupenNapovedy = { druh: "postup", bublina: "Pokračuj takhle. Poslední krok dopočítej sám.", kroky: ukaz(kroky.slice(1, -1)), cisloOd: 2, dopocitej: true, svit: [] };
  return [kam, krok, postup, reseni(kroky.length - 1)];
}

/** Kolik krystalů za odpověď zůstane podle nejvyššího stupně nápovědy (0 = bez nápovědy). */
export function krystalyPoNapovede(krystaly: number, stupen: number): number {
  if (stupen >= 4) return 0;
  if (stupen === 3) return Math.floor(krystaly / 2);
  return krystaly;
}

const DEN_MS = 86_400_000;
/** Karta opakování po odpovědi podle stupně nápovědy: 2 dřív než obvykle, 3 za 2 dny, 4 zítra. */
export function kartaPoNapovede(karta: SM2Card, spravne: boolean, stupen: number, ted = Date.now()): SM2Card {
  if (!spravne) return reviewCard(karta, 1);
  if (stupen >= 4) return reviewCard(karta, 2);
  if (stupen === 3) {
    const k = reviewCard(karta, 3);
    return k.interval > 2 ? { ...k, interval: 2, nextReview: ted + 2 * DEN_MS } : k;
  }
  return reviewCard(karta, stupen === 2 ? 3 : 4);
}

/** Neviditelné značky začátku a konce rozsvícené prózy; na podbarvení je mění MathDisplay. */
export const SVIT_OD = "\uE000", SVIT_DO = "\uE001";

/** LaTeXové zadání s rozsvícenými částmi (ve vzorci podbarvení přes \colorbox, uvnitř \( \) místo $, ať se nerozbije dělení
 *  na $…$ bloky; v próze značky SVIT_OD/SVIT_DO – \colorbox mimo vzorec by se žákovi vypsal jako červený kód, 14. 12.). */
export function svitTex(tex: string, svit: string[]): string {
  const hledat = svit.filter((s) => s.trim().length > 0);
  if (!hledat.length) return tex;
  const obal = (s: string) => hledat.reduce((acc, k) => (acc.includes(k) ? acc.split(k).join("\\colorbox{#FFE7B8}{\\(\\displaystyle " + k + "\\)}") : acc), s);
  const proza = (s: string) => rozdelProSvit(s, svit).map(([t, sviti]) => (sviti ? SVIT_OD + t + SVIT_DO : t)).join("");
  if (!tex.includes("$")) return /[\\^_{}]/.test(tex) ? obal(tex) : proza(tex);
  return tex
    .split(/(\$[^$]+\$)/g)
    .map((p) => (p.length > 1 && p.startsWith("$") && p.endsWith("$") ? "$" + obal(p.slice(1, -1)) + "$" : proza(p)))
    .join("");
}

/** Části textu pro rozsvícení: [text, svítí?]. Hledá jen mimo $…$ (vzorce se nerozdělují). */
export function rozdelProSvit(text: string, svit: string[]): [string, boolean][] {
  const hledat = svit.filter((s) => s.trim().length > 0);
  if (!hledat.length) return [[text, false]];
  const vzorce: [number, number][] = [];
  const re = /\$[^$]*\$/g;
  for (let m = re.exec(text); m; m = re.exec(text)) vzorce.push([m.index, m.index + m[0].length]);
  const uvnitr = (a: number, b: number) => vzorce.some(([x, y]) => a < y && b > x);
  const useky: [number, number][] = [];
  for (const s of hledat) {
    let od = 0;
    for (let i = text.indexOf(s, od); i >= 0; i = text.indexOf(s, od)) {
      const j = i + s.length;
      if (!uvnitr(i, j) && !useky.some(([x, y]) => i < y && j > x)) useky.push([i, j]);
      od = j;
    }
  }
  if (!useky.length) return [[text, false]];
  useky.sort((a, b) => a[0] - b[0]);
  const out: [string, boolean][] = [];
  let k = 0;
  for (const [a, b] of useky) {
    if (a > k) out.push([text.slice(k, a), false]);
    out.push([text.slice(a, b), true]);
    k = b;
  }
  if (k < text.length) out.push([text.slice(k), false]);
  return out;
}

/** Témata se zápisy nápověd: soubor se načte, až ho trénink potřebuje (nezvětšuje první načtení stránky). */
const SOUBORY: Record<string, () => Promise<{ default: unknown }>> = {
  zlomky: () => import("@/data/napovedy/zlomky.json"),
  geometrie: () => import("@/data/napovedy/geometrie.json"),
  uhly: () => import("@/data/napovedy/uhly.json"),
  rovnice: () => import("@/data/napovedy/rovnice.json"),
  vyrazy: () => import("@/data/napovedy/vyrazy.json"),
  slovni_ulohy: () => import("@/data/napovedy/slovni_ulohy.json"),
  grafy_logika: () => import("@/data/napovedy/grafy_logika.json"),
  p5_pocitani: () => import("@/data/napovedy/p5_pocitani.json"),
  p5_jednotky: () => import("@/data/napovedy/p5_jednotky.json"),
  p5_slovni: () => import("@/data/napovedy/p5_slovni.json"),
  p5_zlomky: () => import("@/data/napovedy/p5_zlomky.json"),
  p5_obsah: () => import("@/data/napovedy/p5_obsah.json"),
  p5_telesa: () => import("@/data/napovedy/p5_telesa.json"),
  p5_rysovani: () => import("@/data/napovedy/p5_rysovani.json"),
  p5_grafy: () => import("@/data/napovedy/p5_grafy.json"),
};
const cache = new Map<string, Promise<NapovedyTematu>>();
/** Načte zápisy nápověd tématu (prázdné, když téma ještě žádné nemá). */
export function nactiNapovedy(tema: string): Promise<NapovedyTematu> {
  const nacti = SOUBORY[tema];
  if (!nacti) return Promise.resolve({});
  let p = cache.get(tema);
  if (!p) {
    p = nacti().then((m) => m.default as NapovedyTematu).catch(() => ({}));
    cache.set(tema, p);
  }
  return p;
}
