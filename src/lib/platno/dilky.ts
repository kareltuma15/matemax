import type { KrokPlatna, Merit, OtazkaPlatna, RadekPlatna, Scenar, Snimek } from "./typy";
import { SIRKA, svg, text } from "./kresleni";
import type { Scena } from "./sceny";

/**
 * Společný základ scénářů s dílky (5. třída, slovní úlohy): neznámé množství je dílek, počítá se se stejnými dílky, ne s x.
 * Scénář popíše, co má být na plátně po každém kroku (`Stav`), a tenhle soubor z toho složí obrázky i s animací:
 * co na předchozím obrázku nebylo, přibude; co je navíc, se škrtne; čísla do dílků vyskočí.
 */

/** Kousek řádku. `navic` = přečnívající známý kousek, `pryc` = škrtnutý. Šířka w je v dílcích. */
export interface Dil { t?: string; w?: number; navic?: boolean; pryc?: boolean }
export interface Stav {
  /** Řádky pod sebou, pořadí jako `jmena` v plánu. */
  rady: Dil[][];
  /** Jiné popisky řádků v tomto kroku (výchozí jsou v plánu). */
  jmena?: string[];
  /** Popis pod plátnem: výpočet, „?“ nebo výsledek. */
  dole?: { t: string; barva?: Barva };
  /** Modrý rám kolem všeho (dohromady). */
  celek?: boolean;
  /** Svorka pod spodním řádkem od–do (kousky), popis k ní je `dole`. */
  svorka?: [number, number];
  /** Červený rám kolem řádku, na který se úloha ptá. */
  ptame?: number;
  /** Hodnota celého spodního řádku pod svorkou (kreslí obrazPasku v procenta.ts). */
  pod?: string;
  /** Silnice, práce nebo mřížka místo dílků (kreslí obrazSceny v sceny.ts). */
  scena?: Scena;
}
export type Barva = "modra" | "cervena" | "zelena";
export interface Plan { jmena: string[]; /** nejdelší řádek v dílcích */ sirka: number; /** hodnoty za řádky */ konce?: string[]; /** místo pro `Stav.pod` */ pod?: boolean }

const ROZTEC = 56, NAHORE = 16, VYSKA_DILU = 40;
const n1 = (x: number) => Number(x.toFixed(1));

/** Obrázek stavu; `z` je stav předtím (podle něj se pozná, co je nové). */
export function obrazDilku(plan: Plan, s: Stav, z?: Stav): Snimek {
  return (merit: Merit) => {
    const kraj = 10 + Math.max(...plan.jmena.map((j) => merit(j, 17)), ...(s.jmena ?? []).map((j) => merit(j, 17))) + 14;
    const konec = plan.konce ? Math.max(...plan.konce.map((k) => merit(k, 17))) + 8 : 0;
    const U = Math.min(118, (SIRKA - 10 - kraj - konec) / plan.sirka), vyska = NAHORE + plan.jmena.length * ROZTEC + 34;
    const y = (r: number) => NAHORE + r * ROZTEC;
    let o = "", nove = 0;
    const zacatky = s.rady.map((rada) => { let x = kraj; return rada.map((d) => { const a = x; x += (d.w ?? 1) * U; return [a, x - 5] as [number, number]; }); });
    const nejdelsi = Math.max(kraj, ...zacatky.map((r) => (r.length ? r[r.length - 1][1] : kraj)));
    (s.jmena ?? plan.jmena).forEach((j, r) => { o += text(10, y(r) + 26, j, { s: 17, kotva: "start" }); });
    s.rady.forEach((rada, r) => {
      rada.forEach((d, i) => {
        const [a, b] = zacatky[r][i], pred = z?.rady[r]?.[i];
        const novy = !!z && (!pred || (pred.w ?? 1) !== (d.w ?? 1) || !!pred.navic !== !!d.navic);
        const kdy = `--d:${n1(novy ? nove++ * 0.3 : 0)}s`;
        o += `<rect x="${n1(a)}" y="${y(r)}" width="${n1(b - a)}" height="${VYSKA_DILU}" rx="7" class="${d.navic ? "pl-navic" : "pl-dil"}${d.pryc ? " pl-pryc" : ""}${novy ? " pl-hop" : ""}"${novy ? ` style="${kdy}"` : ""}/>`;
        if (d.t) {
          const velikost = merit(d.t, 19) <= b - a - 6 ? 19 : 17, zmena = !!z && pred?.t !== d.t;
          o += text((a + b) / 2, y(r) + 27, d.t, { s: velikost, trida: `pl-ink${d.pryc ? " pl-pryc" : ""}${zmena ? " pl-hop" : ""}`, styl: zmena ? (novy ? kdy : `--d:${n1(0.2 + i * 0.15)}s`) : undefined });
        }
        if (d.pryc) o += `<path pathLength="1" d="M${n1(a + 5)} ${y(r) + VYSKA_DILU - 5} L${n1(b - 5)} ${y(r) + 5}" class="pl-cara-cervena${z && !pred?.pryc ? " pl-kresli" : ""}"${z && !pred?.pryc ? ` style="--d:.3s"` : ""}/>`;
      });
      if (plan.konce && rada.length) o += text(zacatky[r][rada.length - 1][1] + 8, y(r) + 26, plan.konce[r], { s: 17, kotva: "start" });
    });
    const spodek = y(plan.jmena.length - 1) + VYSKA_DILU, poz = nove * 0.3 + 0.2, kresli = (znovu: boolean) => (znovu ? { c: " pl-kresli", s: ` style="--d:${n1(poz)}s"` } : { c: "", s: "" });
    let stred = (kraj + nejdelsi) / 2;
    if (s.celek) {
      const k = kresli(!!z && !z.celek);
      o += `<rect pathLength="1" x="${n1(kraj - 6)}" y="${NAHORE - 7}" width="${n1(nejdelsi - kraj + 12)}" height="${spodek - NAHORE + 14}" rx="12" class="pl-cara-modra${k.c}"${k.s}/>`;
    }
    if (s.ptame !== undefined && zacatky[s.ptame].length) {
      const r = s.ptame, b = zacatky[r][zacatky[r].length - 1][1], k = kresli(!!z && z.ptame !== r);
      o += `<rect pathLength="1" x="${n1(kraj - 5)}" y="${y(r) - 5}" width="${n1(b - kraj + 10)}" height="${VYSKA_DILU + 10}" rx="11" class="pl-cara-cervena${k.c}"${k.s}/>`;
    }
    const barva = s.dole?.barva ?? "modra";
    if (s.svorka) {
      const rada = zacatky[zacatky.length - 1], a = rada[s.svorka[0]][0], b = rada[s.svorka[1]][1], k = kresli(!!z && !z.svorka);
      stred = (a + b) / 2;
      o += `<path pathLength="1" d="M${n1(a)} ${spodek + 5} v6 H${n1(b)} v-6" class="pl-cara-${barva}${k.c}"${k.s}/>`;
    }
    if (s.dole) {
      const pul = merit(s.dole.t, 20) / 2 + 6, x = Math.max(pul, Math.min(SIRKA - pul, stred));
      o += text(x, vyska - 8, s.dole.t, { s: 20, trida: `pl-${barva} pl-hop`, styl: `--d:${n1(poz + 0.4)}s` });
    }
    return svg(vyska, o);
  };
}

export const cesky = (x: number | string) => String(x).replace(/\B(?=(\d{3})+(?!\d))/g, " ");
export const dilku = (n: number) => `${n} ${n === 1 ? "dílek" : n < 5 ? "dílky" : "dílků"}`;
/** Výpočet v textu se nezalomí uprostřed. */
const pevne = (t: string) => t.replace(/(\d) ([·:+−=]) (?=\d)/g, "$1 $2 ");

export interface KrokDilku {
  text: string;
  /** otázka, možnosti (první správná), po správné, po špatné odpovědi */
  otazka?: [string, string[], string, string];
  /** Co je na plátně, než žák odpoví (jinak stav po předchozím kroku). */
  pred?: Stav;
  /** Co je na plátně po kroku; víc stavů se přehraje za sebou. */
  stavy?: Stav[];
  radky?: RadekPlatna[];
  /** Krok s výpočtem. Poslední výpočet scénáře zbude na žákovi: plátno ukáže „?“ a řešení se otevře až na vyžádání. */
  pocet?: {
    /** Levá strana, prázdná = výsledek se jen přečte z obrázku. */
    l: string; v: number | string; poznamka?: string;
    /** Na čem výpočet stojí (popis pod plátnem doplní scénář). */
    kde: Omit<Stav, "dole">;
    /** Plátno po výpočtu. */
    po: Stav;
  };
}
export interface ZadaniScenare {
  nazev: string; plan: Plan; kroky: KrokDilku[];
  /** Věta u posledního výpočtu: na co se úloha ptá. */
  ptaSe: string;
  /** Věta u celého řešení (výpočet před ni doplní scénář). */
  odpoved: string;
  /** Zkouška proti podmínkám ze zadání. */
  zkouska: RadekPlatna[];
  rada: string; pozor: string;
  /** Úloha s nabídkou odpovědí. */
  vyber?: boolean;
  /** Úloha s více otázkami: scénář dovede k výsledku první z nich. */
  viceOtazek?: boolean;
  /** Jiné kreslení stavů než dílky (procenta: pásky podle velikosti). */
  obraz?: typeof obrazDilku;
}

export function sestavDilky(u: ZadaniScenare): Scenar {
  const obraz = u.obraz ?? obrazDilku;
  const prazdny: Stav = { rady: u.plan.jmena.map(() => []) };
  const kroky: KrokPlatna[] = [];
  let posledni: Stav = prazdny;
  const druh = (i: number): KrokPlatna["druh"] => (i === 0 ? "kam" : i === 1 ? "krok" : "postup");
  const bezPopisu = (s: Stav): Stav => ({ rady: s.rady, celek: s.celek, ...(s.jmena ? { jmena: s.jmena } : {}), ...(s.pod ? { pod: s.pod } : {}), ...(s.scena ? { scena: s.scena } : {}) });
  /** Pro porovnání, co je nové: popis se ukáže vždy znovu, dílky jen jednou. */
  const snimky = (stavy: Stav[]) => stavy.map((s) => { const z = posledni; posledni = s; return obraz(u.plan, s, z); });

  u.kroky.forEach((k, i) => {
    const otazka: OtazkaPlatna | undefined = k.otazka && { otazka: pevne(k.otazka[0]), moznosti: k.otazka[1].map(pevne), ok: pevne(k.otazka[2]), chyba: pevne(k.otazka[3]) };
    if (k.pred) posledni = k.pred;
    const pred = otazka ? { pred: obraz(u.plan, bezPopisu(posledni)) } : {};
    if (!k.pocet) {
      kroky.push({ druh: druh(i), text: pevne(k.text), ...(otazka ? { otazka } : {}), ...pred, snimky: snimky(k.stavy ?? [bezPopisu(posledni)]), radky: k.radky });
      return;
    }
    const { l, v, poznamka, kde, po } = k.pocet;
    const vypocet = pevne(`${l} = ${cesky(v)}`);
    if (i < u.kroky.length - 1) {
      kroky.push({
        druh: druh(i), text: pevne(k.text), ...(otazka ? { otazka } : {}), ...pred,
        snimky: snimky([...(k.stavy ?? []), { ...kde, dole: { t: vypocet } }, po]),
        radky: [{ vypocet, ...(poznamka ? { poznamka } : {}) }, ...(k.radky ?? [])],
      });
      return;
    }
    const predtim = posledni;
    kroky.push({
      druh: kroky[kroky.length - 1].druh, dopocitej: true,
      text: pevne(`${k.text} ${u.ptaSe} ${l ? "Spočítej to a" : "Podívej se na obrázek a"} ${u.vyber ? "vyber správnou odpověď." : u.viceOtazek ? "výsledek napiš do prvního políčka." : "výsledek napiš do políčka."}`),
      snimky: snimky([...(k.stavy ?? []), { ...kde, dole: { t: "?", barva: "cervena" } }]),
    });
    posledni = predtim;
    kroky.push({
      druh: "reseni",
      text: pevne(`${l ? `${vypocet}. ` : ""}${u.odpoved}`),
      snimky: snimky([{ ...kde, dole: { t: l ? vypocet : `1 dílek = ${cesky(v)}`, barva: "zelena" } }, { ...po, dole: { t: cesky(v), barva: "zelena" } }]),
      radky: [{ vypocet: l ? vypocet : `1 dílek = ${cesky(v)}`, vysledek: true }, ...u.zkouska.map((r) => ({ ...r, vypocet: pevne(r.vypocet) })), ...(k.radky ?? [])],
    });
  });
  return { nazev: u.nazev, kroky, rada: u.rada, pozor: u.pozor };
}
