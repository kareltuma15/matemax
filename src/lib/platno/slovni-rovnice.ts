import type { Scenar } from "./typy";
import type { Dil, KrokDilku, Stav, ZadaniScenare } from "./dilky";
import { obrazPasku } from "./procenta";
import { CESTA, PRACE, cz, delnici, dilku, dohani, hodin, lideADny, mriz, naDny, overeny, pocet, silnice, sklon, slozit, zbytekSam, type Vysledek } from "./pohyb-prace";
import { N, dilky, let_, nasobky, soucet, vekPosun } from "./pomer-vek";

/**
 * Slovní úlohy 9. třídy: rovnice ze zadání a peníze. Rovnice jsou dva stejně dlouhé řádky (levá a pravá strana), ve kterých se
 * škrtá totéž; peníze a směsi jsou pásky. Úlohy jsou zapsané podle id (ULOHY dole), platí jen při shodě s uloženou odpovědí.
 */
type Popis = Omit<ZadaniScenare, "plan">;
type Otazka = NonNullable<KrokDilku["otazka"]>;
const pasky = (jmena: string[], sirka: number, z: Popis): Vysledek => slozit({ jmena, sirka }, { ...z, obraz: obrazPasku });
const d = (w: number, t?: string, co: Partial<Dil> = {}): Dil => ({ w, ...(t ? { t } : {}), ...co });
const nav = (w: number, t?: string): Dil => d(w, t, { navic: true }), skr = (w: number, t?: string): Dil => d(w, t, { pryc: true });
const R = (...rady: Dil[][]): Stav => ({ rady });
const kc = (n: number) => `${cz(n)} Kč`, kus = (n: number) => cz(n);

// ── rovnováha: a·x + c = b·x + e ────────────────────────────────────────────
interface Strany {
  nazev?: string; jmena: [string, string];
  /** [kolik dílků, číslo k tomu] vlevo a vpravo */
  L: [number, number]; P: [number, number];
  /** Jeden dílek je koef · x (80x, 30x). */
  koef?: number;
  /** Dílek není x, ale část čísla (pětina, polovina): bez písmen. */
  casti?: boolean;
  uvod: KrokDilku[];
  sestav: { text: string; otazka?: Otazka; stavy?: Stav[]; radky?: KrokDilku["radky"] };
  /** Větší z čísel složené ze dvou kousků (18 a 6). */
  kusy?: [number, number];
  /** Výpočet jednoho dílku, když po škrtnutí zbude právě jeden. */
  zbytek?: string;
  t: (n: number) => string;
  konec?: { text: string; l: string; v: string; poznamka?: string }[];
  vice?: boolean; ptaSe: string; odpoved: string; zkouska: ZadaniScenare["zkouska"]; rada?: string; pozor: string;
}
function strany(u: Strany): Vysledek {
  const [[a, c], [b, e]] = [u.L, u.P], m = Math.min(a, b), k = Math.min(c, e), D = Math.abs(a - b), r = Math.abs(c - e), K = u.koef ?? 1, x = r / D;
  const nx = (n: number) => (u.casti ? dilku(n) : n * K === 1 ? "x" : `${n * K}x`), zn = u.casti ? undefined : nx(1), w0 = k ? Math.max(0.7, Math.min(1.5, k / x)) : 0;
  const strana = (n: number, q: number, o: { skrtni?: boolean; val?: string; tajne?: boolean } = {}): Dil[] => {
    const bunky: Dil[] = Array.from({ length: n }, (_, i) => ({ t: o.val ?? zn, ...(o.skrtni && i < m ? { pryc: true } : {}) })), velke = q > k, w = w0 + (velke ? D : 0);
    if (!q) return bunky;
    if (o.skrtni && k) return [...bunky, d(w0, cz(k), { navic: true, pryc: true }), ...(velke ? [nav(D, o.tajne ? "?" : cz(r))] : [])];
    return [...bunky, ...(velke && u.kusy ? u.kusy.map((z, i, v) => { const p = Math.max(0.26, Math.min(0.74, z / (v[0] + v[1]))); return nav(w * p, cz(z)); }) : [nav(w, cz(q))])];
  };
  const obe = (o: Parameters<typeof strana>[2] = {}): Dil[][] => [strana(a, c, o), strana(b, e, o)];
  const zapis = (n: number, q: number) => [n ? nx(n) : "", q ? cz(q) : ""].filter(Boolean).join(" + "), rovnice = `${zapis(a, c)} = ${zapis(b, e)}`;
  const totez = [m ? nx(m) : "", k ? cz(k) : ""].filter(Boolean).join(" a "), skrtam = m > 0 || k > 0, hotovo: Stav = { rady: obe({ val: cz(x) }) }, zbylo: Stav = { rady: skrtam ? obe({ skrtni: true }) : obe() };
  const kroky: KrokDilku[] = [...u.uvod, {
    text: u.sestav.text, otazka: u.sestav.otazka, stavy: [...(u.sestav.stavy ?? []), { rady: obe(), ...(u.casti || u.kusy ? {} : { dole: { t: rovnice } }) }],
    radky: u.sestav.radky ?? (u.casti ? undefined : [{ vypocet: rovnice, poznamka: "rovnice" }]),
  }];
  const skrtni = `Řádky jsou stejně dlouhé. Škrtni v obou totéž: ${totez}.`;
  if (D === 1) {
    const l = u.zbytek ?? (k ? `${cz(Math.max(c, e))} − ${cz(k)}` : u.casti ? "" : `${nx(m + 1)} − ${nx(m)}`);
    kroky.push(l ? { text: skrtni, pocet: pocet(l, u.t(x / K), { rady: obe({ skrtni: true, tajne: true }) }, hotovo, u.casti ? "jeden dílek" : "x") } : { text: `${skrtni} Zbude jeden dílek a číslo ${cz(r)}.`, stavy: [zbylo, { ...hotovo, dole: { t: `1 dílek = ${cz(x)}` } }] });
  } else {
    if (skrtam) kroky.push({ text: skrtni, stavy: [{ ...zbylo, dole: { t: `${nx(D)} = ${cz(r)}` } }], radky: [...(k ? [{ vypocet: `${cz(Math.max(c, e))} − ${cz(k)} = ${cz(r)}`, poznamka: "zbylo" }] : []), ...(u.casti ? [] : [{ vypocet: `${nx(D)} = ${cz(r)}`, poznamka: "po škrtnutí" }])] });
    kroky.push({ text: "Dílky jsou stejné, takže stačí dělit.", pocet: pocet(`${cz(r)} : ${D * K}`, u.t(x / K), zbylo, hotovo, u.casti ? "jeden dílek" : "x") });
  }
  for (const q of u.konec ?? []) kroky.push({ text: q.text, pocet: pocet(q.l, q.v, hotovo, hotovo, q.poznamka) });
  return dilky({ jmena: u.jmena, sirka: Math.max(a + w0 + (c > k ? D : 0), b + w0 + (e > k ? D : 0)) }, {
    nazev: u.nazev ?? "Rovnice ze zadání", viceOtazek: u.vice, kroky, ptaSe: u.ptaSe, odpoved: u.odpoved, zkouska: u.zkouska,
    rada: u.rada ?? "Obě strany rovnice jsou stejně dlouhé. Co je v obou, můžeš škrtnout.", pozor: u.pozor,
  });
}
const X = (n = 1): Dil[] => N(n, "x");
const zacni = (text: string, ...rady: Dil[][]): KrokDilku => ({ text, stavy: [R(...rady)] });

// ── výměna: „kdyby byli všichni děti“ ───────────────────────────────────────
interface Vymena {
  jmena: [string, string]; uvod?: KrokDilku;
  kdyby: string; l: string; zaklad: number; S: number; t: (n: number) => string;
  rozdilText: string; vymen: [string, Otazka]; zaKus: number;
  posledni: string; v: string; vice?: boolean; ptaSe: string; odpoved: string; zkouska: ZadaniScenare["zkouska"]; pozor: string;
}
function vymena(u: Vymena): Vysledek {
  const vic = u.S > u.zaklad, rozdil = Math.abs(u.S - u.zaklad), nej = Math.max(u.S, u.zaklad), W = Math.max(rozdil, nej * 0.3), z = nej - rozdil, B = (t: string) => d(z, t);
  const prvni = R([d(vic ? z : z + W, u.t(u.zaklad))], []), oba = (t: string): Stav => R(vic ? [B(u.t(u.zaklad))] : [d(z + W, u.t(u.zaklad))], vic ? [B(""), nav(W, t)] : [B(u.t(u.S)), d(W, t, { navic: true, pryc: true })]);
  return pasky(u.jmena, z + W, {
    nazev: "Kdyby byly všechny stejné", viceOtazek: u.vice, kroky: [
      ...(u.uvod ? [u.uvod] : []),
      { text: u.kdyby, pocet: pocet(u.l, u.t(u.zaklad), R([d(vic ? z : z + W, "?")], []), prvni, "kdyby") },
      { text: u.rozdilText, pocet: pocet(vic ? `${cz(u.S)} − ${cz(u.zaklad)}` : `${cz(u.zaklad)} − ${cz(u.S)}`, u.t(rozdil), oba("?"), oba(cz(rozdil)), "rozdíl") },
      { text: u.vymen[0], otazka: u.vymen[1], stavy: [oba(cz(rozdil))] },
      { text: u.posledni, pocet: pocet(`${cz(rozdil)} : ${cz(u.zaKus)}`, u.v, oba(cz(rozdil))) },
    ],
    ptaSe: u.ptaSe, odpoved: u.odpoved, zkouska: u.zkouska, rada: "Představ si, že jsou všechny stejné, a zjisti, o kolik se to liší od skutečnosti.", pozor: u.pozor,
  });
}

// ── dvojice čísel se známým součinem ────────────────────────────────────────
function dvojice(u: { P: number; a: number[]; uvod: string; otazka: [string, Otazka]; posledni: [string, string, string]; ptaSe: string; odpoved: string; zkouska: ZadaniScenare["zkouska"]; rada: string; pozor: string }): Vysledek {
  // nejmenší rozdíl musí unést popisek, proto má aspoň pětinu šířky
  const sirka = u.P / u.a[0], st = (videt: boolean) => R(...u.a.map((a) => [d(Math.max(a, sirka * 0.05)), nav(Math.max(u.P / a - a, sirka * 0.2), videt ? `+ ${u.P / a - a}` : "+ ?")]));
  return pasky(u.a.map((a) => `${a} · ${u.P / a}`), sirka * 1.05, {
    nazev: "Dvojice se známým součinem", kroky: [
      { text: u.uvod, stavy: [st(false)] },
      { text: u.otazka[0], otazka: u.otazka[1], stavy: [st(true)] },
      { text: u.posledni[0], pocet: pocet(u.posledni[1], u.posledni[2], st(true)) },
    ],
    ptaSe: u.ptaSe, odpoved: u.odpoved, zkouska: u.zkouska, rada: u.rada, pozor: u.pozor,
  });
}

// ── rovnice z částí čísla ───────────────────────────────────────────────────
const dveTretiny = () => strany({
  jmena: ["polovina", "dvě třetiny"], L: [3, 8], P: [4, 0], casti: true, kusy: [7, 1], zbytek: "7 + 1", t: kus,
  uvod: [zacni("Hledané číslo si rozděl na 6 stejných dílků, to jde dělit dvěma i třemi. Polovina jsou 3 dílky.", N(3), [])],
  sestav: { text: "Polovina a k ní 7 je stejně jako dvě třetiny bez 1. Přidej na obě strany 1.", otazka: ["Kolik dílků jsou dvě třetiny?", ["4 dílky", "2 dílky", "3 dílky"], "Třetina jsou 2 dílky, dvě třetiny dvakrát tolik.", "Třetina ze šesti jsou 2 dílky. Dvě třetiny jsou dvakrát tolik."] },
  konec: [{ text: "Celé číslo má 6 dílků.", l: "6 · 8", v: "48" }], ptaSe: "Jaké je to číslo?", odpoved: "Myšlené číslo je 48.", zkouska: [{ vypocet: "48 : 2 + 7 = 48 : 3 · 2 − 1", poznamka: "kontrola: obě strany" }],
  rada: "Rozděl číslo na 6 dílků a porovnej polovinu se dvěma třetinami.", pozor: "8 je jen jeden dílek, hledané číslo jich má šest.",
});
const dvojnasobekBezCtyr = () => strany({
  jmena: ["dvojnásobek", "3 poloviny"], L: [4, 0], P: [3, 4], casti: true, t: kus,
  uvod: [zacni("Číslo rozděl na dvě poloviny. Jeden dílek je polovina čísla, dvojnásobek čísla jsou 4 takové dílky.", N(4), [])],
  sestav: { text: "Když od dvojnásobku odečteš 4, zbude třikrát polovina čísla.", otazka: ["O kolik je dvojnásobek větší než tři poloviny?", ["o 4", "o 2", "o 3"], "Po odečtení 4 se rovnají, takže je větší právě o 4.", "Teprve když od dvojnásobku ubereš 4, jsou stejné."] },
  konec: [{ text: "Celé číslo jsou dvě poloviny.", l: "2 · 4", v: "8" }], ptaSe: "Jaké je to číslo?", odpoved: "Neznámé číslo je 8.", zkouska: [{ vypocet: "2 · 8 − 4 = 3 · 8 : 2", poznamka: "kontrola: obě strany" }],
  rada: "Zapiš obě strany v polovinách čísla a porovnej je.", pozor: "Jeden dílek je jen polovina čísla.",
});
const polovinaATretina = () => strany({
  jmena: ["obě části", "součet"], L: [5, 0], P: [0, 25], casti: true, t: kus,
  uvod: [zacni("Hledané číslo si rozděl na 6 stejných dílků. Polovina jsou 3 z nich.", N(3), [])],
  sestav: { text: "K polovině přidej třetinu. Dohromady je to 25.", otazka: ["Kolik dílků je třetina?", ["2 dílky", "3 dílky", "1 dílek"], "6 : 3 = 2. Polovina a třetina mají dohromady 5 dílků.", "Všech 6 dílků rozděl na tři stejné části."] },
  konec: [{ text: "Celé číslo má 6 dílků.", l: "6 · 5", v: "30" }], ptaSe: "Jaké je to číslo?", odpoved: "Hledané číslo je 30.", zkouska: [{ vypocet: "30 : 2 + 30 : 3 = 25", poznamka: "kontrola: součet" }],
  rada: "Rozděl číslo na 6 dílků. Spočítej, kolik jich mají obě části dohromady.", pozor: "Polovina a třetina nejsou dohromady dvě pětiny, ale pět šestin.",
});
const noviChlapci = () => strany({
  nazev: "Část, která se změní", jmena: ["chlapci", "dívky"], L: [2, 3], P: [3, 0], casti: true, t: kus,
  uvod: [{ text: "Chlapců je 40 % žáků. Rozděl třídu na 5 stejných dílků po 20 %.", otazka: ["Kolik dílků mají dívky?", ["3 dílky", "2 dílky", "4 dílky"], "Chlapci mají 2 dílky, na dívky zbývají 3.", "40 % jsou 2 dílky z pěti. Zbytek jsou dívky."], pred: R(N(2), []), stavy: [R(N(2), N(3))] }],
  sestav: { text: "Přijdou 3 noví chlapci a tvoří polovinu třídy. Chlapců je pak stejně jako dívek." },
  konec: [{ text: "Na začátku měla třída 5 dílků.", l: "5 · 3", v: "15" }], ptaSe: "Kolik žáků to bylo?", odpoved: "Ve třídě bylo 15 žáků.", zkouska: [{ vypocet: "15 : 5 · 2 + 3 = 15 : 5 · 3", poznamka: "kontrola: pak je jich stejně" }],
  rada: "Počet dívek se nemění. Porovnej s ním chlapce po změně.", pozor: "Úloha se ptá na původní počet žáků, tři nové nepočítej.",
});

const brigada = (): Vysledek => {
  const st = (k: number, t?: string, celkem?: boolean): Stav => ({ rady: [N(5, t), k > 1 ? N(6, t) : [], k > 2 ? [...N(5, t), { t: celkem ? t : "− 3", navic: true }] : []], ...(celkem ? { celek: true } : {}) });
  return dilky({ jmena: ["Petr", "Jirka", "Karel"], sirka: 6 }, {
    nazev: "Hodiny po dílcích", kroky: [
      { text: "Hodiny Petra rozděl na 5 stejných dílků. Každý je 20 %.", stavy: [st(1)] },
      { text: "Jirka odpracoval o 20 % víc.", otazka: ["Kolik dílků má Jirka?", ["6 dílků", "5 dílků", "7 dílků"], "K pěti dílkům přibude jeden, protože 20 % je jeden dílek.", "20 % je právě jeden dílek z pěti. Přidej ho."], stavy: [st(2)] },
      { text: "Karel má o 3 hodiny méně než Jirka. Kdyby měli stejně, bylo by hodin dohromady o 3 víc.", stavy: [st(3)], pocet: pocet("48 + 3", "51 hodin", st(3), st(3, undefined, true), "s třemi navíc") },
      { text: "Teď jsou to celé dílky: 5 + 6 + 6 = 17.", pocet: pocet("51 : 17", "3 hodiny", st(3, undefined, true), st(3, "3", true), "jeden dílek") },
      { text: "Petr má 5 dílků.", pocet: pocet("5 · 3", "15 hodin", { ...st(1, "3"), ptame: 0 }) },
    ],
    ptaSe: "Kolik hodin to je?", odpoved: "Petr odpracoval 15 hodin.", zkouska: [{ vypocet: "15 + 18 + 15 = 48", poznamka: "kontrola: dohromady" }],
    rada: "20 % je pětina. Zapiš hodiny všech tří v dílcích.", pozor: "Tři hodiny, které Karel nemá, nejdřív přičti. Jinak dílky nevyjdou.",
  });
};

// ── dva nákupy ──────────────────────────────────────────────────────────────
const J = (n: number, pryc = false): Dil[] => Array.from({ length: n }, () => ({ t: "J", ...(pryc ? { pryc } : {}) })), H = (n: number, pryc = false): Dil[] => Array.from({ length: n }, () => ({ t: "H", navic: true, ...(pryc ? { pryc } : {}) }));
const jablkaHrusky = (): Vysledek => {
  const oba = R([...J(5), ...H(3)], [...J(3), ...H(5)]), paru = R([...J(2), ...J(3, true), ...H(3, true)], []);
  return dilky({ jmena: ["1. nákup", "2. nákup"], sirka: 8 }, {
    nazev: "Dva nákupy", kroky: [
      { text: "Nakresli oba nákupy. J je jablko, H je hruška.", stavy: [oba] },
      { text: "Dej oba nákupy dohromady.", otazka: ["Kolik ovoce to bude?", ["8 jablek a 8 hrušek", "5 jablek a 5 hrušek", "3 jablka a 3 hrušky"], "Jablek je 5 + 3 a hrušek 3 + 5, obojího stejně.", "Sečti jablka z obou nákupů a potom hrušky."], stavy: [{ ...oba, celek: true }], radky: [{ vypocet: "37 + 35 = 72 Kč", poznamka: "oba nákupy" }] },
      { text: "Je to 8 stejných dvojic: jedno jablko a jedna hruška.", pocet: pocet("72 : 8", "9 Kč", { ...oba, celek: true }, oba, "jedna dvojice") },
      { text: "V prvním nákupu jsou tři takové dvojice a 2 jablka navíc. Dvojice škrtni.", pocet: pocet("37 − 3 · 9", "10 Kč", paru, paru, "2 jablka") },
      { text: "Zbyla dvě jablka.", pocet: pocet("10 : 2", "5 Kč", paru) },
    ],
    ptaSe: "Kolik stojí jedno?", odpoved: "Jedno jablko stojí 5 Kč.", zkouska: [{ vypocet: "5 · 5 + 3 · 4 = 37", poznamka: "kontrola: 1. nákup" }, { vypocet: "3 · 5 + 5 · 4 = 35", poznamka: "kontrola: 2. nákup" }],
    rada: "Sečti oba nákupy. Jablek a hrušek pak bude stejně.", pozor: "9 Kč stojí jablko a hruška dohromady, ne jedno jablko.",
  });
};
const jablkaHruskyKila = (): Vysledek => {
  const zac = R([...J(3), ...H(2)], [...J(1), ...H(3)]), tri = (s = false): Stav => ({ rady: [[...J(3, s), ...H(2, s)], [...J(3, s), ...H(2, s), ...H(7)]], jmena: ["1. nákup", "třikrát 2."] }), jeden = (s = false): Stav => R([], [...J(1), ...H(3, s)]);
  return dilky({ jmena: ["1. nákup", "třikrát 2."], sirka: 12 }, {
    nazev: "Dva nákupy", kroky: [
      { text: "Nakresli oba nákupy. J je kilogram jablek, H kilogram hrušek.", stavy: [{ ...zac, jmena: ["1. nákup", "2. nákup"] }] },
      { text: "Vezmi druhý nákup třikrát, ať je jablek v obou řádcích stejně.", otazka: ["Kolik kilogramů hrušek v něm pak bude?", ["9 kg", "3 kg", "6 kg"], "Třikrát se bere všechno: jablka, hrušky i cena.", "Nestačí ztrojnásobit jablka. Hrušky i cenu musíš také vzít třikrát."], stavy: [tri()], radky: [{ vypocet: "3 · 119 = 357 Kč", poznamka: "třikrát 2. nákup" }] },
      { text: "Škrtni, co je v obou řádcích: 3 kg jablek a 2 kg hrušek.", pocet: pocet("357 − 126", "231 Kč", tri(true), tri(true), "7 kg hrušek") },
      { text: "Zbylo 7 kg hrušek.", pocet: pocet("231 : 7", "33 Kč", tri(true), tri(true), "1 kg hrušek") },
      { text: "Vrať se ke druhému nákupu: 1 kg jablek a 3 kg hrušek za 119 Kč. Hrušky odečti.", pocet: pocet("119 − 3 · 33", "20 Kč", { ...jeden(true), jmena: ["", "2. nákup"] }) },
    ],
    ptaSe: "Kolik stojí kilogram jablek?", odpoved: "Kilogram jablek stojí 20 Kč.", zkouska: [{ vypocet: "3 · 20 + 2 · 33 = 126", poznamka: "kontrola: 1. nákup" }],
    rada: "Uprav nákupy tak, aby v nich bylo jablek stejně. Rozdíl jsou pak jen hrušky.", pozor: "33 Kč stojí hrušky. Úloha se ptá na jablka.",
  });
};

// ── směsi ───────────────────────────────────────────────────────────────────
const pridejCukr = (): Vysledek => {
  const ted = [d(60, "60 g"), d(140, "voda", { navic: true })], po = [ted[0], d(140, "voda 140", { navic: true })], pak = (t: string): Stav => R(po, [d(60, "60"), d(80, t), d(140, "voda 140", { navic: true })]);
  return pasky(["teď", "potom"], 280, {
    nazev: "Voda zůstane stejná", kroky: [
      { text: "Roztok má 200 g a 30 % z toho je cukr.", pocet: pocet("200 : 100 · 30", "60 g", R([d(200, "200 g")], []), R(ted, []), "cukr") },
      { text: "Ostatní je voda. Cukr se přidává, voda ne.", pocet: pocet("200 − 60", "140 g", R(ted, []), R(po, []), "voda") },
      { text: "Nový roztok má být padesátiprocentní.", otazka: ["Kolik gramů cukru v něm bude?", ["140 g", "100 g", "60 g"], "50 % cukru znamená, že je ho stejně jako vody.", "Polovina je cukr a polovina voda. Vody je pořád 140 g."], pred: R(po, []), stavy: [pak("?")] },
      { text: "Cukru má být 140 g a 60 g už tam je.", pocet: pocet("140 − 60", "80 g", pak("?"), pak("80 g")) },
    ],
    ptaSe: "Kolik cukru přidáš?", odpoved: "Přidáš 80 g cukru.", zkouska: [{ vypocet: "140 : 280 · 100 = 50 %", poznamka: "kontrola: podíl cukru" }],
    rada: "Množství vody se nemění. Spočítej ho a pak k němu dorovnej cukr.", pozor: "50 % se nepočítá z 200 g. Přidáním cukru se zvětší celý roztok.",
  });
};
const smichejRoztoky = (): Vysledek => {
  const st = (k: number, t = "?"): Stav => R([d(10, "má 10 %"), nav(10, "chybí")], k > 1 ? [d(20, "má 20 %"), nav(10, t)] : []);
  return pasky(["10% roztok", "30% roztok"], 30, {
    nazev: "Dorovnání na 20 %", kroky: [
      { text: "Výsledek má mít 20 %. Každému litru 10% roztoku do toho něco chybí.", stavy: [st(1)] },
      { text: "V 30% roztoku je toho naopak víc, než potřebuješ.", otazka: ["O kolik procent má 30% roztok víc než 20 %?", ["o 10 %", "o 30 %", "o 20 %"], "30 − 20 = 10. Jeden litr druhého dorovná jeden litr prvního.", "Porovnej 30 % s dvaceti procenty."], stavy: [st(2, "navíc")] },
      { text: "Litr prvního má o 10 % míň, než je potřeba. Zjisti, kolik chybí v 6 litrech.", pocet: pocet("6 · 0,1", "0,6 l", st(2, "navíc"), st(2, "navíc"), "chybí celkem") },
      { text: "Každý přidaný litr má navíc 0,1 l.", pocet: pocet("0,6 : 0,1", "6 litrů", st(2, "navíc")) },
    ],
    ptaSe: "Kolik litrů přidáš?", odpoved: "Přidáš 6 litrů 30% roztoku.", zkouska: [{ vypocet: "6 · 0,1 + 6 · 0,3 = 12 · 0,2", poznamka: "kontrola: látka v roztoku" }],
    rada: "Porovnej oba roztoky s 20 %. Co jednomu chybí, musí druhý dorovnat.", pozor: "Stejné množství vyjde jen proto, že 20 % leží přesně uprostřed mezi 10 % a 30 %.",
  });
};

// ── peníze ──────────────────────────────────────────────────────────────────
const triDruhy = (): Vysledek => {
  const st = (a: string, b: string, c: string) => R([d(50, a)], [d(90, b)], [d(40, c)]);
  return pasky(["2 kg po 25", "3 kg po 30", "1 kg po 40"], 90, {
    nazev: "Nákup po druzích", kroky: [
      { text: "Spočítej každý druh zvlášť. Každý má svou cenu a svoje množství.", stavy: [st("?", "?", "?")] },
      { text: "První druh: 2 kg, kilogram za 25 Kč.", otazka: ["Jak spočítáš cenu?", ["2 · 25", "2 + 25", "25 : 2"], "Dva kilogramy, každý za 25 Kč.", "Za každý kilogram se platí 25 Kč, takže se násobí."], stavy: [st("50 Kč", "?", "?")], radky: [{ vypocet: "2 · 25 = 50 Kč", poznamka: "1. druh" }] },
      { text: "Druhý druh: 3 kg po 30 Kč.", pocet: pocet("3 · 30", "90 Kč", st("50 Kč", "?", "?"), st("50 Kč", "90 Kč", "40 Kč"), "2. druh") },
      { text: "Třetího druhu je jen 1 kg, stojí 40 Kč. Všechno sečti.", pocet: pocet("50 + 90 + 40", "180 Kč", st("50 Kč", "90 Kč", "40 Kč")) },
    ],
    ptaSe: "Kolik stojí celý nákup?", odpoved: "Celý nákup stojí 180 Kč.", zkouska: [{ vypocet: "180 − 40 − 90 = 50", poznamka: "kontrola: zbude 1. druh" }],
    rada: "U každého druhu vynásob množství a cenu, pak sečti.", pozor: "Nesčítej ceny za kilogram. Každého druhu je jiné množství.",
  });
};
const sesityTuzky = (): Vysledek => {
  const st = (k: number) => R([d(88, "88 Kč")], k ? [d(68, "3 sešity"), nav(20, k > 1 ? "16 Kč" : "tužky")] : []);
  return pasky(["celkem", "části"], 88, {
    nazev: "Odečti, co znáš", kroky: [
      { text: "Celý nákup stojí 88 Kč. Jsou v něm 3 sešity a 2 tužky.", stavy: [st(0), st(1)] },
      { text: "Víš, že jeden sešit stojí 24 Kč.", otazka: ["Co z toho spočítáš nejdřív?", ["cenu všech sešitů", "cenu jedné tužky", "cenu obou tužek"], "Tři sešity po 24 Kč.", "O tužkách zatím nic nevíš. Znáš cenu sešitu a jejich počet."], stavy: [st(1)], radky: [{ vypocet: "3 · 24 = 72 Kč", poznamka: "sešity" }] },
      { text: "Od celého nákupu odečti sešity.", pocet: pocet("88 − 72", "16 Kč", st(1), st(2), "obě tužky") },
      { text: "Tužky jsou dvě a stojí stejně.", pocet: pocet("16 : 2", "8 Kč", st(2)) },
    ],
    ptaSe: "Kolik stojí jedna?", odpoved: "Jedna tužka stojí 8 Kč.", zkouska: [{ vypocet: "3 · 24 + 2 · 8 = 88", poznamka: "kontrola: celý nákup" }],
    rada: "Spočítej sešity a odečti je od celého nákupu.", pozor: "16 Kč stojí obě tužky dohromady.",
  });
};
const kapesne = (): Vysledek => {
  const st = (t: string) => R([d(3, "1 500 Kč")], [nav(1, t), d(2, "utratí")]);
  return pasky(["měsíc", "rozdělení"], 3, {
    nazev: "Třetina a celý rok", kroky: [
      { text: "Kapesné za měsíc je 1 500 Kč. Rozděl ho na třetiny.", stavy: [st("šetří")] },
      { text: "Jedna třetina se šetří.", pocet: pocet("1 500 : 3", "500 Kč", st("šetří"), st("500 Kč"), "za měsíc") },
      { text: "Úloha se ptá na celý rok.", otazka: ["Kolikrát se těch 500 Kč uloží?", ["12krát", "3krát", "10krát"], "Rok má 12 měsíců.", "Ukládá se každý měsíc a rok jich má 12."], stavy: [st("500 Kč")] },
      { text: "Každý měsíc stejná částka.", pocet: pocet("12 · 500", "6 000 Kč", st("500 Kč")) },
    ],
    ptaSe: "Kolik korun to bude?", odpoved: "Za rok to bude 6 000 Kč.", zkouska: [{ vypocet: "6 000 : 12 = 500", poznamka: "kontrola: za měsíc" }],
    rada: "Nejdřív spočítej třetinu z měsíčního kapesného, pak celý rok.", pozor: "Nezastav se u jednoho měsíce. Otázka je na rok.",
  });
};
const materialPrace = (): Vysledek => {
  const zaklad = R([d(60, "materiál 60"), d(40, "práce 40")], []), nar = (a: string, b: string): Stav => R([d(60, "materiál 60"), d(40, "práce 40")], [nav(30, a), nav(30, b)]);
  return pasky(["cena 100", "zdražení"], 100, {
    nazev: "Zvol si cenu 100 Kč", kroky: [
      { text: "Představ si, že výrobek stojí 100 Kč. Materiál je pak za 60 Kč a práce za 40 Kč.", stavy: [zaklad] },
      { text: "Materiál zdraží o 10 %.", otazka: ["Kolik korun to je?", ["6 Kč", "10 Kč", "16 Kč"], "10 % z 60 Kč.", "Deset procent se počítá jen z materiálu, tedy z 60 Kč."], stavy: [nar("6 Kč", "?")], radky: [{ vypocet: "60 : 10 = 6 Kč", poznamka: "materiál" }] },
      { text: "Práce zdraží o 15 %, a to ze 40 Kč.", pocet: pocet("40 : 100 · 15", "6 Kč", nar("6 Kč", "?"), nar("6 Kč", "6 Kč"), "práce") },
      { text: "Obojí dohromady. Cena byla 100 Kč, takže koruny jsou rovnou procenta.", pocet: pocet("6 + 6", "12 %", nar("6 Kč", "6 Kč")) },
    ],
    ptaSe: "O kolik procent výrobek zdražil?", odpoved: "Výrobek zdražil o 12 %.", zkouska: [{ vypocet: "66 + 46 = 112", poznamka: "nová cena místo 100" }],
    rada: "Zvol si cenu 100 Kč a spočítej zdražení každé části zvlášť.", pozor: "Procenta 10 a 15 se nesčítají ani neprůměrují, každé je z jiné částky.",
  });
};
const kolo = (): Vysledek => {
  const st = (k: number) => R([d(120, "12 000 Kč")], k > 0 ? [d(102, k > 1 ? "10 200 Kč" : "?"), skr(18)] : [], k > 2 ? [d(91.8, k > 3 ? "9 180 Kč" : "?"), skr(10.2)] : [], k > 4 ? [d(86.8, k > 5 ? "8 680 Kč" : "?"), skr(5)] : []);
  return pasky(["původně", "1. sleva", "2. sleva", "kupón"], 120, {
    nazev: "Slevy za sebou", kroky: [
      { text: "První sleva je 15 % z původní ceny.", pocet: pocet("12 000 : 100 · 15", "1 800 Kč", st(0), st(1), "1. sleva") },
      { text: "Odečti ji od ceny.", pocet: pocet("12 000 − 1 800", "10 200 Kč", st(1), st(2), "po 1. slevě") },
      { text: "Druhá sleva je 10 % z aktuální ceny.", otazka: ["Z které částky se počítá?", ["z 10 200 Kč", "z 12 000 Kč", "z 1 800 Kč"], "Aktuální cena je ta po první slevě.", "Aktuální je cena po první slevě, ne původní."], pred: st(1), stavy: [st(3)], radky: [{ vypocet: "10 200 : 10 = 1 020 Kč", poznamka: "2. sleva" }] },
      { text: "Odečti i druhou slevu.", pocet: pocet("10 200 − 1 020", "9 180 Kč", st(3), st(4), "po 2. slevě") },
      { text: "Nakonec kupón na 500 Kč.", pocet: pocet("9 180 − 500", "8 680 Kč", st(5), st(6), "zaplaceno") },
      { text: "Úloha se ptá, kolik se ušetřilo. Porovnej původní a zaplacenou cenu.", pocet: pocet("12 000 − 8 680", "3 320 Kč", st(6)) },
    ],
    ptaSe: "Kolik korun to je?", odpoved: "Celkem se ušetřilo 3 320 Kč.", zkouska: [{ vypocet: "1 800 + 1 020 + 500 = 3 320", poznamka: "kontrola: všechny slevy" }],
    rada: "Počítej slevy jednu po druhé, každou z aktuální ceny.", pozor: "Slevy 15 % a 10 % se nesčítají na 25 %. Druhá je z nižší ceny.",
  });
};
const zaloha = (): Vysledek => {
  const st = (k: number) => R([nav(30, "záloha"), d(70, "14 700 Kč")], k ? [d(90, k > 1 ? "18 900 Kč" : "?"), skr(10)] : []);
  return pasky(["cena", "o 10 % míň"], 100, {
    nazev: "Záloha a doplatek", kroky: [
      { text: "Záloha je 30 % ceny, zbytek je doplatek.", otazka: ["Kolik procent ceny je doplatek?", ["70 %", "30 %", "130 %"], "100 − 30 = 70. A to je 14 700 Kč.", "Celá cena je 100 %. Odečti od ní zálohu."], pred: R([nav(30, "záloha"), d(70, "doplatek")], []), stavy: [st(0)] },
      { text: "Zjisti 1 % ceny.", pocet: pocet("14 700 : 70", "210 Kč", st(0), st(0), "1 %") },
      { text: "Celá cena je 100 %.", pocet: pocet("100 · 210", "21 000 Kč", st(0), st(0), "celá cena") },
      { text: "Levnější zboží stojí o 10 % míň, tedy devět desetin.", pocet: pocet("21 000 : 10 · 9", "18 900 Kč", st(1), st(2), "nová cena") },
      { text: "Nová záloha je 30 % z nové ceny, to jsou tři desetiny.", pocet: pocet("18 900 : 10 · 3", "5 670 Kč", st(2)) },
    ],
    ptaSe: "Kolik korun to je?", odpoved: "Záloha by byla 5 670 Kč.", zkouska: [{ vypocet: "21 000 : 10 · 3 = 6 300", poznamka: "původní záloha" }, { vypocet: "6 300 : 10 · 9 = 5 670", poznamka: "kontrola: o 10 % míň" }],
    rada: "Doplatek je 70 % ceny. Z něj zjisti celou cenu.", pozor: "14 700 Kč není celá cena, jen doplatek.",
  });
};
const hala = (): Vysledek => {
  const st = (k: number) => R([nav(1), ...Array.from({ length: 7 }, () => d(1))], k ? [nav(1), ...Array.from({ length: 19 }, () => d(1))] : []);
  return pasky(["loni", "letos"], 20, {
    nazev: "Stejná část, jiný celek", kroky: [
      { text: "Loni bylo 24 míst jedna osmina haly. Jeden dílek je 24 míst.", stavy: [st(0)] },
      { text: "Celá hala má osm takových dílků.", pocet: pocet("8 · 24", "192 míst", st(0), st(0), "loni") },
      { text: "Letos je těch 24 míst jen 5 % haly.", otazka: ["Kolikrát se 5 % vejde do 100 %?", ["20krát", "5krát", "8krát"], "100 : 5 = 20. Letos má hala 20 dílků po 24 místech.", "Vyděl 100 % pěti procenty."], stavy: [st(1)] },
      { text: "Spočítej letošní kapacitu.", pocet: pocet("20 · 24", "480 míst", st(1), st(1), "letos") },
      { text: "Zajímá nás, o kolik se hala zvětšila.", pocet: pocet("480 − 192", "o 288 míst", st(1)) },
    ],
    ptaSe: "O kolik míst to je?", odpoved: "Kapacita se zvětšila o 288 míst.", zkouska: [{ vypocet: "(20 − 8) · 24 = 288", poznamka: "kontrola: dílky navíc" }],
    rada: "24 míst je loni osmina a letos dvacetina. Spočítej obě kapacity.", pozor: "480 míst je celá letošní hala, ne zvětšení.",
  });
};
const sud = (): Vysledek => {
  const st = (t: string, s = "sud") => R([d(14, s), nav(25, t), nav(25, t)], [d(14, s), nav(25, t), skr(25)]);
  return pasky(["plný 64 kg", "potom 34 kg"], 64, {
    nazev: "Co se nezměnilo", kroky: [
      { text: "Plný sud má 64 kg: samotný sud a dvě poloviny vody. Obrázek je jen náčrt.", stavy: [R([d(14, "sud"), nav(25, "?"), nav(25, "?")], [])] },
      { text: "Po odlití má 34 kg.", otazka: ["Čím se hmotnost zmenšila?", ["jen polovinou vody", "polovinou všeho", "všechnou vodou"], "Sud zůstal stejný, ubyla polovina vody.", "Sud zůstal celý. Odlila se jen polovina vody."], stavy: [st("?")] },
      { text: "Rozdíl hmotností je polovina vody.", pocet: pocet("64 − 34", "30 kg", st("?"), st("30 kg"), "polovina vody") },
      { text: "Po odlití zbyl sud a polovina vody, dohromady 34 kg.", pocet: pocet("34 − 30", "4 kg", st("30 kg", "?"), st("30 kg", "4 kg")) },
    ],
    ptaSe: "Kolik má prázdný sud?", odpoved: "Prázdný sud má 4 kg.", zkouska: [{ vypocet: "4 + 2 · 30 = 64", poznamka: "kontrola: plný sud" }],
    rada: "Porovnej obě vážení. Rozdíl je polovina vody.", pozor: "Polovina z 64 kg nepomůže, protože sud se nedělí.",
  });
};
const darek = (): Vysledek => {
  const st = (k: number) => R([d(60, "vybráno"), d(12, "60", { navic: true, pryc: true })], k ? [d(72, "dárek"), nav(28, "150")] : []);
  return pasky(["po 40 Kč", "po 50 Kč"], 100, {
    nazev: "Jednou chybí, jednou zbude", viceOtazek: true, kroky: [
      { text: "Když dá každý 40 Kč, na dárek chybí 60 Kč.", stavy: [st(0)] },
      { text: "Když dá každý 50 Kč, zbude 150 Kč navíc.", otazka: ["O kolik korun víc se vybere než poprvé?", ["o 210 Kč", "o 90 Kč", "o 150 Kč"], "Nejdřív se doplní chybějících 60 a pak ještě 150 navíc.", "Nejdřív se musí doplnit 60 Kč, které chyběly. Pak teprve zbývá 150."], stavy: [st(1)], radky: [{ vypocet: "60 + 150 = 210 Kč", poznamka: "rozdíl" }] },
      { text: "Každý přidal o 10 Kč víc a dohromady to dělá 210 Kč.", pocet: pocet("210 : 10", "21", st(1)) },
    ],
    ptaSe: "Kolik žáků se skládá?", odpoved: "Žáků je 21. Cenu dárku spočítej z prvního pokusu.", zkouska: [{ vypocet: "21 · 10 = 210", poznamka: "kontrola: rozdíl" }],
    rada: "Porovnej obě možnosti: o kolik víc se vybere a o kolik víc dá každý.", pozor: "Jednou peníze chybí, podruhé přebývají. Obě čísla se proto sčítají.",
  });
};
const maminkaDcera = (): Vysledek => {
  const st = (t?: string, sv = true): Stav => ({ rady: [N(1, t), N(5, t)], ...(sv ? { svorka: [1, 4] as [number, number] } : {}) });
  return dilky({ jmena: ["dcera", "maminka"], sirka: 5 }, {
    nazev: "Věk a rozdíl věků", viceOtazek: true, kroky: [
      { text: "Začni chvílí před třemi lety. Dcera je jeden dílek, maminka 5 dílků.", stavy: [st(undefined, false)] },
      { text: "Maminka je teď o 24 let starší.", otazka: ["O kolik let byla starší tehdy?", ["také o 24 let", "o 21 let", "o 27 let"], "Rozdíl věků se nemění. Na obrázku jsou to 4 dílky.", "Oběma přibývá stejně, takže rozdíl věků je pořád stejný."], stavy: [{ ...st(), dole: { t: "4 dílky = 24 let" } }] },
      { text: "Rozdíl jsou čtyři stejné dílky.", pocet: pocet("24 : 4", "6 let", st(), st("6", false), "dcera tehdy") },
      { text: "Od té doby uběhly 3 roky.", pocet: pocet("6 + 3", "9 let", st("6", false)) },
    ],
    ptaSe: "Kolik let je dceři teď?", odpoved: "Dceři je teď 9 let.", zkouska: [{ vypocet: "6 + 24 = 5 · 6", poznamka: "kontrola: tehdy pětkrát víc" }],
    rada: "Nakresli věky před třemi lety. Rozdíl věků je pořád 24 let.", pozor: "Šest let bylo dceři před třemi lety, ne teď.",
  });
};

// ── práce, pohyb a stroje ───────────────────────────────────────────────────
const triTrubky = (): Vysledek => {
  const st = (a: number | null, b: number | null, c: number | null, plne: [number, number][] = []): Stav => ({ rady: [], scena: { typ: "prace", celkem: 24, jednotka: "za 1 h", kdo: [{ jm: "1. trubka", n: a }, { jm: "2. trubka", n: b }, { jm: "odtok", n: c, minus: true }], plne, co: "celý bazén" } });
  return slozit(PRACE, {
    nazev: "Dva přítoky a odtok", kroky: [
      { text: "Rozděl bazén na 24 dílků. To číslo jde dělit 6, 12 i 8.", stavy: [st(null, null, null)] },
      { text: "První trubka naplní bazén za 6 hodin.", otazka: ["Kolik dílků přiteče za hodinu?", ["4 dílky", "6 dílků", "2 dílky"], "24 : 6 = 4. Druhou trubkou přitečou 24 : 12 = 2.", "Všech 24 dílků rozděl na 6 hodin."], stavy: [st(4, null, null), st(4, 2, null)], radky: [{ vypocet: "24 : 6 = 4", poznamka: "1. trubka" }, { vypocet: "24 : 12 = 2", poznamka: "2. trubka" }] },
      { text: "Odtok vypustí plný bazén za 8 hodin.", pocet: pocet("24 : 8", "3 dílky", st(4, 2, null), st(4, 2, 3), "odteče za hodinu") },
      { text: "Přítoky přidávají, odtok ubírá.", pocet: pocet("4 + 2 − 3", "3 dílky", st(4, 2, 3), st(4, 2, 3, [[0, 3]]), "přibude za hodinu") },
      { text: "Bazén má 24 dílků, za hodinu přibudou 3.", pocet: pocet("24 : 3", "8 hodin", st(4, 2, 3, [[0, 3]]), st(4, 2, 3, [[0, 24]])) },
    ],
    ptaSe: "Jak dlouho se bude plnit?", odpoved: "Bazén se naplní za 8 hodin.", zkouska: [{ vypocet: "8 · 4 + 8 · 2 − 8 · 3 = 24", poznamka: "kontrola: dílky" }],
    rada: "Zjisti, kolik dílků přibude za hodinu, když teče všechno najednou.", pozor: "Odtok vodu ubírá, proto se jeho dílky odečítají.",
  });
};
const druhyPrivod = (): Vysledek => {
  const st = (a: number | null, b: number | null, plne: [number, number][] = []): Stav => ({ rady: [], scena: { typ: "prace", celkem: 12, jednotka: "za 1 h", kdo: [{ jm: "1. přívod", n: a }, { jm: "2. přívod", n: b }], plne, co: "celý bazén" } });
  return slozit(PRACE, {
    nazev: "Nejdřív jeden, pak oba", kroky: [
      { text: "Rozděl bazén na 12 dílků. To číslo jde dělit 6 i 12.", stavy: [st(null, null)] },
      { text: "První přívod naplní bazén za 6 hodin. Od 8:00 do 9:00 teče sám.", otazka: ["Kolik dílků za tu hodinu naplní?", ["2 dílky", "6 dílků", "1 dílek"], "12 : 6 = 2. Druhý přívod naplní za hodinu 12 : 12 = 1.", "Všech 12 dílků rozděl na 6 hodin."], stavy: [st(2, 1), st(2, 1, [[0, 2]])], radky: [{ vypocet: "12 : 6 = 2", poznamka: "1. přívod" }, { vypocet: "12 : 12 = 1", poznamka: "2. přívod" }] },
      { text: "Zjisti, kolik dílků v 9:00 zbývá.", pocet: pocet("12 − 2", "10 dílků", st(2, 1, [[0, 2]]), st(2, 1, [[0, 2]]), "zbývá") },
      { text: "Od 9:00 tečou oba, za hodinu 2 + 1 = 3 dílky. Třetina hodiny je 20 minut.", pocet: pocet("10 : 3", "3 h 20 min", st(2, 1, [[0, 2]]), st(2, 1, [[0, 2], [0, 2], [1, 1], [0, 2], [1, 1], [0, 2], [1, 1], [0, 1]]), "oba přívody") },
      { text: "Přičti dobu k deváté hodině.", pocet: pocet("9:00 + 3 h 20 min", "v 12:20", st(2, 1, [[0, 2], [0, 2], [1, 1], [0, 2], [1, 1], [0, 2], [1, 1], [0, 1]])) },
    ],
    ptaSe: "V kolik je bazén plný?", odpoved: "Bazén je plný ve 12:20.", zkouska: [{ vypocet: "2 + 10 = 12", poznamka: "kontrola: dílky" }],
    rada: "Spočítej, co nateče do 9:00. Zbytek už plní oba přívody.", pozor: "Oba přívody tečou až od 9:00, ne od 8:00.",
  });
};
const pekari = (): Vysledek => {
  const pek = (n: number) => sklon(n, "pekař", "pekaři", "pekařů"), prv = mriz(8, 6, pek(8), hodin(6)), dru = mriz(5, 8, pek(5), hodin(8));
  return slozit(PRACE, {
    nazev: "Pekaři a housky", kroky: [
      { text: "Každý řádek je pekař, každý sloupec hodina. Políčko je práce jednoho pekaře za hodinu.", stavy: [prv] },
      { text: "Dohromady upekli 480 housek.", otazka: ["Na kolik políček se rozdělí?", ["48 políček", "14 políček", "8 políček"], "8 · 6 = 48.", "Spočítej políčka v mřížce: 8 řádků po 6."], stavy: [prv], radky: [{ vypocet: "480 : 48 = 10", poznamka: "jedno políčko" }] },
      { text: "Nově je to 5 pekařů a 8 hodin.", pocet: pocet("5 · 8", "40 políček", dru, dru, "nová práce") },
      { text: "Každé políčko je 10 housek.", pocet: pocet("40 · 10", "400", dru) },
    ],
    ptaSe: "Kolik housek upečou?", odpoved: "Upečou 400 housek.", zkouska: [{ vypocet: "400 : 5 : 8 = 10", poznamka: "kontrola: jeden za hodinu" }],
    rada: "Zjisti, kolik housek upeče jeden pekař za jednu hodinu.", pozor: "Mění se pekaři i hodiny. Proto jdi přes jednoho pekaře a jednu hodinu.",
  });
};
const vlakTretiny = (): Vysledek => {
  const st = (a: string, b: string, pod = "360 km"): Stav => silnice(360, [{ jm: "vlak", od: 0, useky: [{ km: 120, t: a }, { km: 240, t: b }] }], { mezera: { od: 0, do: 360, t: pod } });
  return slozit(CESTA, {
    nazev: "Průměrná rychlost", kroky: [
      { text: "Délku trasy si můžeš zvolit. Vezmi 360 km, půjde dobře dělit.", stavy: [st("120 km", "240 km")] },
      { text: "První třetinu jede vlak 90 km/h, zbytek 120 km/h.", otazka: ["Stačí udělat průměr z rychlostí?", ["nestačí", "stačí průměr 90 a 120", "stačí vzít vyšší"], "Každou rychlostí jede jinou dobu. Potřebuješ celou dráhu a celý čas.", "Každou rychlostí jede jinou dobu. Průměrná rychlost je celá dráha děleno celý čas."], stavy: [st("? min", "? min")] },
      { text: "První úsek má 120 km. Čas v minutách jsou hodiny krát 60.", pocet: pocet("120 : 90 · 60", "80 min", st("? min", "? min"), st("80 min", "? min"), "1. úsek") },
      { text: "Druhý úsek má 240 km.", pocet: pocet("240 : 120 · 60", "120 min", st("80 min", "? min"), st("80 min", "120 min"), "2. úsek") },
      { text: "Sečti oba časy.", pocet: pocet("80 + 120", "200 min", st("80 min", "120 min"), st("80 min", "120 min", "360 km za 200 min"), "celý čas") },
      { text: "Celou dráhu vyděl celým časem a vynásob 60, ať vyjdou kilometry za hodinu.", pocet: pocet("360 : 200 · 60", "108 km/h", st("80 min", "120 min", "360 km za 200 min")) },
    ],
    ptaSe: "Jaká je průměrná rychlost?", odpoved: "Průměrná rychlost je 108 km/h.", zkouska: [{ vypocet: "90 < 108 < 120", poznamka: "leží mezi nimi" }],
    rada: "Zvol si délku trasy a spočítej čas každého úseku.", pozor: "Průměr rychlostí neplatí, protože časy úseků jsou různé.",
  });
};
const roboti12 = (): Vysledek => {
  const st = (k: number) => R([d(24, k > 0 ? "24" : "?")], [d(24, k > 1 ? "24" : "?")], [d(24, k > 2 ? "24" : "?", { navic: true })]);
  return pasky(["A přidá", "B přidá", "C odebere"], 24, {
    nazev: "Každý robot zvlášť", kroky: [
      { text: "Za 12 sekund spočítej každého robota zvlášť. A přidá každou sekundu 2 kuličky.", pocet: pocet("12 · 2", "24", st(0), st(1), "robot A") },
      { text: "Robot B přidá v každé třetí sekundě 6 kuliček.", otazka: ["Kolikrát to za 12 sekund bude?", ["4krát", "12krát", "6krát"], "Ve 3., 6., 9. a 12. sekundě.", "Počítej třetí sekundy: 3., 6., 9., 12."], stavy: [st(2)], radky: [{ vypocet: "4 · 6 = 24", poznamka: "robot B" }] },
      { text: "Robot C odebere 8 kuliček ve 4., 8. a 12. sekundě.", pocet: pocet("3 · 8", "24", st(2), st(3), "robot C") },
      { text: "A a B přidávají, C odebírá.", pocet: pocet("24 + 24 − 24", "24", st(3)) },
    ],
    ptaSe: "Kolik kuliček v nádobě zbylo?", odpoved: "V nádobě je 24 kuliček.", zkouska: [{ vypocet: "12 · 2 + 4 · 6 − 3 · 8 = 24", poznamka: "kontrola najednou" }],
    rada: "Zjisti, kolikrát za 12 sekund pracuje každý robot.", pozor: "Patří sem i 12. sekunda, pracují v ní všichni tři.",
  });
};
const roboti30 = (): Vysledek => {
  const st = (...v: string[]) => R([d(24, "24")], v[0] ? [d(26, v[0])] : [], v[1] ? [d(28, v[1])] : [], v[2] ? [nav(36, v[2])] : []);
  return pasky(["12. s", "13. s", "14. s", "15. s"], 36, {
    nazev: "Sekundu po sekundě", kroky: [
      { text: "Do 12. sekundy v nádobě nikdy není víc než 24 kuliček a na konci 12. sekundy jich je právě 24. Pokračuj dál.", stavy: [st()] },
      { text: "B pracuje v každé třetí a C v každé čtvrté sekundě.", otazka: ["Kdo pracuje ve 13. sekundě?", ["jen A", "A i B", "A i C"], "13 nejde dělit třemi ani čtyřmi. Stejné je to i ve 14. sekundě.", "Zkus 13 vydělit třemi a čtyřmi. Ani jedno nevyjde."], stavy: [st("26"), st("26", "28")], radky: [{ vypocet: "24 + 2 + 2 = 28", poznamka: "po 14. sekundě" }] },
      { text: "Další sekundu přidává A i B.", pocet: pocet("28 + 2 + 6", "36", st("26", "28", "?"), st("26", "28", "36"), "víc než 30") },
      { text: "Je to třetí sekunda po dvanácté.", pocet: pocet("12 + 3", "15", st("26", "28", "36")) },
    ],
    ptaSe: "Kolikátá sekunda to je?", odpoved: "Poprvé je to v 15. sekundě.", zkouska: [{ vypocet: "28 < 30 < 36", poznamka: "14. a 15. sekunda" }],
    rada: "Začni od 12. sekundy, kdy je v nádobě 24 kuliček, a přidávej po sekundách.", pozor: "Ve 14. sekundě je kuliček 28, to ještě nestačí.",
  });
};

const osob = (n: number) => cz(n), BEZ: Otazka = ["Kolik je trojnásobek?", ["3x", "x + 3", "x : 3"], "Trojnásobek jsou tři stejné dílky.", "Trojnásobek není o 3 víc. Násobí se."];
const POLOVINA = (o: number, q: number, rady: Dil[][], text: string, jmena?: string[]): KrokDilku => ({ text, otazka: ["Kolik je jedna délka a jedna šířka?", [`${q} cm`, `${o} cm`, `${q / 2} cm`], `Polovina obvodu: ${o} : 2 = ${q}.`, "Každá strana je v obvodu dvakrát. Vezmi polovinu obvodu."], pred: { rady, jmena }, stavy: [{ rady, jmena }], radky: [{ vypocet: `${o} : 2 = ${q} cm`, poznamka: "délka a šířka" }] });

const ULOHY: Record<string, () => Vysledek> = {
  // rovnováha
  G08_14: () => strany({ jmena: ["číslo a 9", "výsledek"], L: [1, 9], P: [0, 20], t: kus, uvod: [zacni("Neznámé číslo je jeden dílek x.", X(), [])], sestav: { text: "Když k němu přičteš 9, dostaneš 20.", otazka: ["Jak se dostaneš zpátky k x?", ["odečtu 9", "přičtu 9", "vydělím 9"], "Přičítání vrátí zpátky odečítání.", "Devítka se přičetla. Zpátky se dostaneš opakem, tedy odečítáním."] }, ptaSe: "Jaké je číslo x?", odpoved: "Číslo x je 11.", zkouska: [{ vypocet: "11 + 9 = 20", poznamka: "kontrola" }], pozor: "Devítku odečítáš, nepřičítáš." }),
  G05_61: () => strany({ jmena: ["nákup", "celkem"], L: [1, 15], P: [0, 42], t: kc, uvod: [zacni("Cenu sešitu neznáš. Označ ji x.", X(), [])], sestav: { text: "Přidej propisku za 15 Kč. Celý nákup stojí 42 Kč.", otazka: ["Jak se dostaneš k ceně sešitu?", ["odečtu propisku", "přičtu propisku", "vydělím dvěma"], "Od celého nákupu odečteš 15 Kč.", "V nákupu je propiska navíc. Odečti ji."] }, ptaSe: "Kolik stál sešit?", odpoved: "Sešit stál 27 Kč.", zkouska: [{ vypocet: "27 + 15 = 42", poznamka: "kontrola: celý nákup" }], pozor: "Obě věci nestojí stejně, proto nejde dělit dvěma." }),
  G08_15: () => strany({ jmena: ["čtyřnásobek", "výsledek"], L: [4, 0], P: [0, 28], t: kus, uvod: [zacni("Neznámé číslo je jeden dílek x.", X(), [])], sestav: { text: "Čtyřnásobek čísla je 28.", otazka: ["Jak zapíšeš čtyřnásobek?", ["4x", "x + 4", "x : 4"], "Čtyři stejné dílky.", "Čtyřnásobek není o 4 víc. Násobí se."] }, ptaSe: "Jaké je číslo x?", odpoved: "Číslo x je 7.", zkouska: [{ vypocet: "4 · 7 = 28", poznamka: "kontrola" }], rada: "28 rozděl na 4 stejné dílky.", pozor: "Násobení vrátí zpátky dělení, ne odečítání." }),
  G05_62: () => strany({ jmena: ["trojnásobek", "18 a 6"], L: [3, 0], P: [0, 24], kusy: [18, 6], t: kus, uvod: [{ text: "Neznámé číslo označ x a nakresli jeho trojnásobek.", otazka: BEZ, pred: R(X(), []), stavy: [R(X(3), [])] }], sestav: { text: "Když trojnásobek zmenšíš o 6, zbude 18. Před zmenšením to bylo o 6 víc.", otazka: ["Kolik je celý trojnásobek?", ["24", "12", "18"], "18 + 6 = 24.", "Šestku, která se odečetla, musíš k 18 vrátit."], radky: [{ vypocet: "18 + 6 = 24", poznamka: "trojnásobek" }, { vypocet: "3x = 24", poznamka: "rovnice" }] }, ptaSe: "Které je to číslo?", odpoved: "Hledané číslo je 8.", zkouska: [{ vypocet: "3 · 8 − 6 = 18", poznamka: "kontrola" }], rada: "Nejdřív vrať odečtenou šestku, pak děl třemi.", pozor: "Šestka se k 18 přičítá, protože se od trojnásobku odečetla." }),
  G05_64: () => strany({ jmena: ["nákup", "celkem"], L: [3, 240], P: [0, 330], t: kc, uvod: [zacni("Cenu jedné záložky označ x. Záložky jsou tři.", X(3), [])], sestav: { text: "Přidej knihu za 240 Kč. Celý nákup stojí 330 Kč.", otazka: ["Co odečteš nejdřív?", ["cenu knihy", "cenu záložky", "nic, rovnou dělím"], "Když knihu škrtneš, zbydou jen záložky.", "Dělit můžeš jen stejné věci. Kniha mezi záložky nepatří."] }, ptaSe: "Kolik stála jedna záložka?", odpoved: "Jedna záložka stála 30 Kč.", zkouska: [{ vypocet: "240 + 3 · 30 = 330", poznamka: "kontrola: celý nákup" }], pozor: "90 Kč stojí všechny tři záložky dohromady." }),
  ROV_037: () => strany({ jmena: ["číslo a 15", "dvojnásobek"], L: [1, 15], P: [2, 0], t: kus, uvod: [zacni("Neznámé číslo je jeden dílek x.", X(), [])], sestav: { text: "Číslo zvětšené o 15 je stejně jako dvojnásobek čísla.", otazka: ["Jak zapíšeš dvojnásobek?", ["2x", "x + 2", "x + 15"], "Dva stejné dílky.", "Dvojnásobek není o 2 víc. Násobí se."] }, ptaSe: "Jaké je to číslo?", odpoved: "Hledané číslo je 15.", zkouska: [{ vypocet: "15 + 15 = 2 · 15", poznamka: "kontrola: obě strany" }], pozor: "Škrtnout smíš jen to, co je v obou řádcích." }),
  ROV3_18: () => strany({ jmena: ["3 · (x + 4)", "5x + 6"], L: [3, 12], P: [5, 6], t: kus, uvod: [zacni("Myšlené číslo je x. Zvětšené o 4 je x + 4.", [...X(), nav(0.7, "4")], []), { text: "Výsledek vynásob třemi.", otazka: ["Kolik je trojnásobek x + 4?", ["3x + 12", "3x + 4", "x + 12"], "Třikrát se bere x i čtyřka.", "Třemi se násobí celé x + 4, tedy i čtyřka."], stavy: [R([...X(3), nav(2.7, "12")], [])] }], sestav: { text: "Je to o 6 víc než pětinásobek čísla." }, ptaSe: "Které číslo to je?", odpoved: "Myšlené číslo je 3.", zkouska: [{ vypocet: "3 · (3 + 4) = 5 · 3 + 6", poznamka: "kontrola: obě strany" }], pozor: "Šestka patří k pětinásobku. Ten je menší, proto se k němu přičítá." }),
  ROV3_16: () => strany({ nazev: "Obvod a obsah obdélníku", jmena: ["obě strany", "polovina"], L: [3, 2], P: [0, 20], t: (n) => `${cz(n)} cm`, uvod: [POLOVINA(40, 20, [[...X(), nav(0.7, "3")], [...X(), d(0.8, "x − 1")]], "Obvod 40 cm jsou dvě délky a dvě šířky.", ["x + 3", "2x − 1"])], sestav: { text: "Sečti obě strany, x + 3 a 2x − 1.", otazka: ["Kolik to je dohromady?", ["3x + 2", "3x + 4", "2x + 2"], "x a 2x jsou 3x, 3 − 1 = 2.", "Zvlášť sečti x a zvlášť čísla: 3 − 1 = 2."] }, konec: [{ text: "Dosaď x = 6 do první strany, x + 3.", l: "6 + 3", v: "9 cm", poznamka: "1. strana" }, { text: "Dosaď i do druhé, 2x − 1.", l: "2 · 6 − 1", v: "11 cm", poznamka: "2. strana" }, { text: "Obsah obdélníku je délka krát šířka.", l: "9 · 11", v: "99 cm²" }], ptaSe: "Jaký je obsah?", odpoved: "Obsah obdélníku je 99 cm².", zkouska: [{ vypocet: "2 · (9 + 11) = 40", poznamka: "kontrola: obvod" }], rada: "Nejdřív z obvodu zjisti x, pak obě strany a nakonec obsah.", pozor: "Úloha se neptá na x ani na strany, ale na obsah." }),
  ROV_039: () => strany({ nazev: "Obvod obdélníku", jmena: ["dvě délky", "polovina a 4"], L: [2, 0], P: [0, 20], kusy: [16, 4], t: (n) => `${cz(n)} cm`, vice: true, uvod: [POLOVINA(32, 16, [X(2)], "Obvod 32 cm jsou dvě délky a dvě šířky.")], sestav: { text: "Šířka je o 4 cm kratší. Kdyby byla stejná jako délka, bylo by to dohromady o 4 cm víc.", otazka: ["Kolik by byly dvě délky?", ["20 cm", "16 cm", "12 cm"], "16 + 4 = 20.", "Ke kratší šířce chybějící 4 cm přidáváš."], radky: [{ vypocet: "16 + 4 = 20 cm", poznamka: "dvě délky" }] }, ptaSe: "Jak dlouhý je obdélník?", odpoved: "Délka je 10 cm. Šířka je o 4 cm menší.", zkouska: [{ vypocet: "10 + 10 − 4 = 16", poznamka: "kontrola: polovina obvodu" }], rada: "Vezmi polovinu obvodu a dorovnej šířku na délku.", pozor: "Polovinu obvodu nejde rovnou dělit dvěma, strany nejsou stejné." }),
  ROV_049: () => strany({ nazev: "Věk a rovnice", jmena: ["otec", "3 · syn"], L: [5, 9], P: [3, 27], t: let_, vice: true, uvod: [{ text: "Věk syna teď označ x. Otec má pětkrát tolik.", stavy: [{ rady: [X(5), X()], jmena: ["otec", "syn"] }] }, { text: "Za 9 let přibude oběma stejně.", otazka: ["Kolik let pak bude synovi?", ["x + 9", "9x", "x"], "Otci bude 5x + 9.", "I synovi přibude 9 let, ne devětkrát víc."], stavy: [{ rady: [[...X(5), nav(0.7, "9")], [...X(), nav(0.7, "9")]], jmena: ["otec", "syn"] }] }], sestav: { text: "Otec pak bude třikrát starší. Trojnásobek věku syna je 3x a k tomu 27." }, ptaSe: "Kolik let je synovi teď?", odpoved: "Synovi je teď 9 let. Otci je pětkrát víc.", zkouska: [{ vypocet: "5 · 9 + 9 = 3 · (9 + 9)", poznamka: "kontrola: za 9 let" }], pozor: "Třikrát se bere celý věk syna za 9 let, tedy i těch 9 let navíc." }),
  G05_67: () => strany({ nazev: "Kdo komu dal", jmena: ["Jana", "2 · Petr"], L: [1, 39], P: [2, 0], kusy: [25, 14], zbytek: "25 + 14", t: kc, uvod: [{ text: "Jana má x korun, Petr x + 18. Petr dá Janě 25 Kč.", otazka: ["Kolik zbude Petrovi?", ["x − 7", "x + 7", "x − 25"], "x + 18 − 25 = x − 7. Jana bude mít x + 25.", "Petr měl x + 18. Od toho odečti 25."], pred: { rady: [X(), [...X(), nav(0.5, "18")]], jmena: ["Jana", "Petr"] }, stavy: [{ rady: [[...X(), nav(0.64, "25")], X()], jmena: ["Jana", "Petr + 7"] }], radky: [{ vypocet: "x + 18 − 25 = x − 7", poznamka: "Petr potom" }] }], sestav: { text: "Jana pak má dvakrát víc než Petr, tedy 2x − 14. Přidej na obě strany 14.", radky: [{ vypocet: "x + 25 = 2x − 14", poznamka: "rovnice" }] }, ptaSe: "Kolik korun má Jana?", odpoved: "Jana má 39 Kč.", zkouska: [{ vypocet: "39 + 25 = 2 · (39 + 18 − 25)", poznamka: "kontrola: dvakrát víc" }], pozor: "Petrovi peněz ubude a Janě přibude. Změní se obě částky." }),
  SLD3_08: () => strany({ nazev: "Půjčovna kol", jmena: ["Eva a Jana", "zaplatily"], L: [2, 240], P: [0, 1360], koef: 80, t: hodin, uvod: [{ text: "Každá hodina stojí 80 Kč, jen ta první je o 40 Kč dražší.", otazka: ["Kolik zaplatí Eva za x hodin?", ["80x + 40", "120x", "80x + 120"], "80 Kč za každou hodinu a jednou 40 Kč navíc.", "Za všech x hodin je to 80x. První hodina přidá jen 40 Kč navíc."], pred: { rady: [[{ t: "x hodin" }], []], jmena: ["Eva", "Jana"] }, stavy: [{ rady: [[{ t: "80x" }, nav(0.7, "40")], []], jmena: ["Eva", "Jana"] }] }, { text: "Jana jela o 2 hodiny déle, to je o 160 Kč víc: 160 + 40 = 200.", stavy: [{ rady: [[{ t: "80x" }, nav(0.7, "40")], [{ t: "80x" }, nav(1, "200")]], jmena: ["Eva", "Jana"] }], radky: [{ vypocet: "80 · (x + 2) + 40 = 80x + 200", poznamka: "Jana" }] }], sestav: { text: "Dohromady zaplatily 1 360 Kč." }, ptaSe: "Kolik hodin to je?", odpoved: "Eva si kolo půjčila na 7 hodin.", zkouska: [{ vypocet: "80 · 7 + 80 · 9 + 80 = 1 360", poznamka: "kontrola" }], pozor: "Dražší první hodinu platí obě, proto je 40 Kč v ceně dvakrát." }),
  SLO3_30: () => strany({ nazev: "Člen klubu a návštěvník", jmena: ["Lucie", "Tomáš a 700"], L: [5, 0], P: [3, 1500], koef: 30, kusy: [800, 700], t: kus, uvod: [{ text: "Počet vstupů označ x. Lucie platí 150 Kč za vstup, tedy 150x. Nakresli to jako 5 dílků po 30x.", stavy: [{ rady: [N(5, "30x"), []], jmena: ["Lucie", "Tomáš"] }] }, { text: "Tomáš platí 90 Kč za vstup a k tomu roční poplatek.", otazka: ["Kolik Tomáš zaplatí?", ["90x + 800", "890x", "800x + 90"], "Poplatek 800 Kč je jen jednou za rok.", "Poplatek se platí jen jednou, s počtem vstupů se nenásobí."], stavy: [{ rady: [N(5, "30x"), [...N(3, "30x"), nav(1.05, "800")]], jmena: ["Lucie", "Tomáš"] }] }], sestav: { text: "Lucie zaplatila o 700 Kč víc. Když je přidáš Tomášovi, budou řádky stejné.", radky: [{ vypocet: "150x = 90x + 800 + 700", poznamka: "rovnice" }] }, ptaSe: "Kolik vstupů to je?", odpoved: "Mají za sebou 25 vstupů.", zkouska: [{ vypocet: "150 · 25 − 700 = 90 · 25 + 800", poznamka: "kontrola: Tomáš" }], pozor: "700 Kč přidej Tomášovi. Lucie zaplatila víc." }),
  ROV4_07: () => strany({ nazev: "Obdélník a čtverec", jmena: ["navíc a 8", "chybí a 8"], L: [4, 0], P: [2, 8], t: (n) => `${cz(n)} cm`, vice: true, uvod: [{ text: "Stranu čtverce označ x. Obdélník byl o 4 cm delší a o 2 cm užší.", otazka: ["Jaké měl strany?", ["x + 4 a x − 2", "x − 4 a x + 2", "4x a 2x"], "Délka se zkrátila o 4, takže byla x + 4. Šířka se prodloužila o 2, takže byla x − 2.", "Jdi pozpátku: délka se zkracovala, předtím byla větší. Šířka se prodlužovala, předtím byla menší."], pred: { rady: [X(), X()], jmena: ["délka", "šířka"] }, stavy: [{ rady: [[...X(), nav(1, "+ 4")], [d(0.85, "x − 2")]], jmena: ["délka", "šířka"] }] }, { text: "Obdélník má proti čtverci navíc pruh 4 krát (x − 2), to je 4x − 8. Chybí mu pruh 2 krát x.", stavy: [{ rady: [X(4), X(2)], jmena: ["navíc", "chybí"] }] }], sestav: { text: "Obsahy jsou stejné, takže 4x − 8 = 2x. Přidej na obě strany 8." }, ptaSe: "Jak dlouhá je strana čtverce?", odpoved: "Strana čtverce měří 4 cm.", zkouska: [{ vypocet: "(4 + 4) · (4 − 2) = 4 · 4", poznamka: "kontrola: stejný obsah" }], rada: "Porovnej, jaký pruh má obdélník navíc a jaký mu chybí. Oba mají stejný obsah.", pozor: "Jdi pozpátku od čtverce. Obdélník byl delší a užší." }),
  ROV3_24: dveTretiny, TN2_01: dvojnasobekBezCtyr, ROV_055: polovinaATretina, PRO_054: noviChlapci, TN2_13: brigada,
  // součet a násobek
  ROV_036: () => nasobky({ jmena: ["syn", "otec"], d: [1, 3], S: 48, prvni: "Syn je třikrát mladší, takže otec je třikrát starší. Věk syna označ x.", text: "Nakresli i věk otce.", otazka: ["Kolik let je otci?", ["3x", "x + 3", "x : 3"], "Tři stejné dílky.", "Třikrát starší není o 3 roky. Násobí se."], celkem: "Dohromady mají 48 let.", rovnice: "x + 3x", ptaSe: "Kolik let je synovi?", odpoved: "Synovi je", pozor: "Dílky jsou dohromady 4, nezapomeň na dílek syna.", t: let_ }),
  ROV_040: () => nasobky({ jmena: ["modré", "červené"], d: [1, 3], S: 48, prvni: "Modrých je míň. Jejich počet označ x.", text: "Červených je třikrát víc.", otazka: ["Kolik je červených?", ["3x", "x + 3", "x : 3"], "Tři stejné dílky.", "Třikrát víc není o 3 víc. Násobí se."], celkem: "Dohromady je 48 kuliček.", rovnice: "x + 3x", ptaSe: "Kolik je modrých?", odpoved: "Modrých kuliček je", pozor: "Nedělí se třemi, ale čtyřmi. Patří sem i dílek modrých.", t: osob }),
  ROV1_06: () => nasobky({ jmena: ["číslo", "trojnásobek"], d: [1, 3], S: 36, prvni: "Hledané číslo označ x.", text: "Nakresli i jeho trojnásobek.", otazka: BEZ, celkem: "Součet čísla a trojnásobku je 36.", rovnice: "x + 3x", ptaSe: "Které číslo to je?", odpoved: "Hledané číslo je", pozor: "Dílky jsou dohromady 4, patří sem i samotné číslo.", t: kus }),
  ROV1_11: () => soucet({ jmena: ["Eva", "Pavel"], navic: [0, 5], S: 31, j: "let", fj: let_, coJeX: "věk Evy", druhy: ["Pavel je o 5 let starší.", ["x + 5", "5x", "x − 5"]], celkem: "Dohromady mají 31 let.", ptaSe: "Kolik let je Evě?", odpoved: "Evě je", pozor: "31 nejde rovnou dělit dvěma. Nejdřív odečti 5 let." }),
  ROV_038: () => soucet({ jmena: ["menší", "větší"], navic: [0, 1], S: 25, j: "", fj: kus, vice: true, coJeX: "menší číslo", druhy: ["Čísla jdou hned po sobě.", ["x + 1", "2x", "x + 2"]], celkem: "Součet je 25.", ptaSe: "Jaké je menší číslo?", odpoved: "Větší je hned to další. Menší číslo je", pozor: "25 nejde rozdělit na půl. Nejdřív odečti jedničku, o kterou je druhé číslo větší." }),
  ROV_054: () => soucet({ jmena: ["nejmenší", "prostřední", "největší"], navic: [0, 2, 4], S: 51, j: "", fj: kus, vice: true, coJeX: "nejmenší číslo", druhy: ["Lichá čísla jdou po dvou. Podívej se na největší z nich.", ["x + 4", "x + 2", "x + 3"]], celkem: "Součet je 51.", ptaSe: "Jaké je nejmenší číslo?", odpoved: "Další lichá čísla jsou vždy o 2 větší. Nejmenší je", pozor: "Mezi sousedními lichými čísly je rozdíl 2, ne 1." }),
  G05_63: () => soucet({ jmena: ["šířka", "délka"], navic: [0, 4], S: 12, j: "cm", uvod: POLOVINA(24, 12, [X(), [...X(), nav(1, "+ 4")]], "Obvod 24 cm jsou dvě délky a dvě šířky."), coJeX: "šířka", druhy: ["Délka je o 4 cm větší.", ["x + 4", "4x", "x − 4"]], celkem: "Délka a šířka mají dohromady 12 cm.", ptaSe: "Jak široký je obdélník?", odpoved: "Šířka je", pozor: "Obvod 24 cm jsou všechny čtyři strany. Nejdřív vezmi polovinu." }),
  ROV4_08: () => soucet({ jmena: ["čepice", "bunda"], navic: [0, 1000], S: 1100, j: "Kč", coJeX: "cena čepice", druhy: ["Bunda je o 1 000 Kč dražší.", ["x + 1 000", "1 000x", "1 000"]], celkem: "Dohromady stojí 1 100 Kč.", ptaSe: "Kolik stojí čepice?", odpoved: "Čepice stojí", pozor: "100 Kč za čepici je častá chyba. Bunda by pak byla dražší jen o 900 Kč." }),
  G05_65: () => vekPosun({ mladsi: "Tereza", mladsiho: "Terezy", starsi: "Martin", a: 12, b: 26, n: 2, smer: 1 }), ROV4_01: maminkaDcera,
  // výměna
  SLO_076: () => vymena({ jmena: ["samé děti", "skutečnost"], kdyby: "Představ si, že všech 60 vstupenek je dětských po 30 Kč.", l: "60 · 30", zaklad: 1800, S: 2400, t: kc, rozdilText: "Ve skutečnosti vybrali 2 400 Kč. Zjisti rozdíl.", vymen: ["Vyměň jednu dětskou vstupenku za dospělou.", ["O kolik korun se vybere víc?", ["o 20 Kč", "o 50 Kč", "o 30 Kč"], "50 − 30 = 20.", "Dětská za 30 Kč zmizí a přibude dospělá za 50 Kč."]], zaKus: 20, posledni: "Každá výměna přidá 20 Kč a potřebuješ přidat 600 Kč.", v: "30", ptaSe: "Kolik je dospělých?", odpoved: "Dospělých je 30.", zkouska: [{ vypocet: "30 · 50 + 30 · 30 = 2 400", poznamka: "kontrola: tržba" }], pozor: "600 nedělíš 50. Jedna výměna změní tržbu jen o 20 Kč." }),
  TN2_20: () => vymena({ jmena: ["samé slepice", "skutečnost"], kdyby: "Představ si, že všech 22 zvířat jsou slepice se dvěma nohama.", l: "22 · 2", zaklad: 44, S: 60, t: (n) => `${n} nohou`, rozdilText: "Ve skutečnosti mají 60 nohou. Zjisti rozdíl.", vymen: ["Vyměň jednu slepici za ovci.", ["Kolik nohou přibude?", ["2", "4", "6"], "Ovce má 4 nohy, slepice 2. Přibydou 2.", "Slepice se svýma dvěma nohama zmizí, proto nepřibudou celé čtyři."]], zaKus: 2, posledni: "Každá ovce přidá 2 nohy a potřebuješ přidat 16.", v: "8", ptaSe: "Kolik je ovcí?", odpoved: "Na dvoře je 8 ovcí.", zkouska: [{ vypocet: "8 · 4 + 14 · 2 = 60", poznamka: "kontrola: nohy" }], pozor: "16 nedělíš čtyřmi. Výměna slepice za ovci přidá jen 2 nohy." }),
  SLO_078: () => vymena({ jmena: ["samé dívky", "skutečnost"], uvod: { text: "Průměr 7,2 bodu znamená, že všech 30 žáků má dohromady 30krát tolik.", pocet: pocet("30 · 7,2", "216 bodů", R([], [d(216, "?")]), R([], [d(216, "216 bodů")]), "skutečný součet") }, kdyby: "Představ si, že jsou to samé dívky po 7,5 bodu.", l: "30 · 7,5", zaklad: 225, S: 216, t: (n) => `${cz(n)} bodů`, rozdilText: "Skutečný součet je menší. Zjisti rozdíl.", vymen: ["Vyměň jednu dívku za chlapce.", ["O kolik bodů součet klesne?", ["o 0,5", "o 7", "o 7,5"], "7,5 − 7 = 0,5.", "Dívka se 7,5 bodu zmizí, ale přibude chlapec se 7 body."]], zaKus: 0.5, posledni: "Každá výměna ubere půl bodu a potřebuješ ubrat 9.", v: "18", ptaSe: "Kolik je chlapců?", odpoved: "Chlapců je 18.", zkouska: [{ vypocet: "18 · 7 + 12 · 7,5 = 216", poznamka: "kontrola: součet bodů" }], pozor: "Dělit půlkou znamená násobit dvěma. Vyjde větší číslo než 9." }),
  SLO_018: () => vymena({ jmena: ["levnější čaj", "směs"], vice: true, uvod: { text: "Směs má 200 g a stojí 95 Kč za 100 g.", pocet: pocet("2 · 95", "190 Kč", R([], [d(190, "?")]), R([], [d(190, "190 Kč")]), "cena směsi") }, kdyby: "Představ si 200 g jen z levnějšího čaje. Ten stojí 80 Kč za 100 g.", l: "2 · 80", zaklad: 160, S: 190, t: kc, rozdilText: "Směs má být dražší. Zjisti, o kolik.", vymen: ["Vyměň 1 gram levnějšího čaje za dražší. Na 100 g je rozdíl 40 Kč.", ["O kolik se směs zdraží?", ["o 0,40 Kč", "o 40 Kč", "o 1,20 Kč"], "40 : 100 = 0,40.", "40 Kč je rozdíl na 100 gramů. Na jeden gram je stokrát menší."]], zaKus: 0.4, posledni: "Každý vyměněný gram přidá 0,40 Kč a potřebuješ přidat 30 Kč.", v: "75 g", ptaSe: "Kolik gramů bude dražšího čaje?", odpoved: "Dražšího čaje bude 75 g. Zbytek do 200 g je levnější.", zkouska: [{ vypocet: "160 + 75 · 0,4 = 190", poznamka: "kontrola: cena" }], pozor: "Cena 95 Kč je na 100 g, směsi je ale 200 g." }),
  SLO_019: () => vymena({ jmena: ["jen 80%", "slitina"], vice: true, kdyby: "Představ si 100 g jen z druhé slitiny, která má 80 % mědi.", l: "100 : 100 · 80", zaklad: 80, S: 50, t: (n) => `${n} g mědi`, rozdilText: "Mědi má být jen 50 g. Zjisti, o kolik je jí moc.", vymen: ["Vyměň 1 gram druhé slitiny za první. Ta má jen 20 % mědi.", ["O kolik mědi bude méně?", ["o 0,6 g", "o 0,2 g", "o 0,8 g"], "0,8 − 0,2 = 0,6.", "Ubude 0,8 g mědi, ale 0,2 g zase přibude."]], zaKus: 0.6, posledni: "Každý vyměněný gram ubere 0,6 g mědi a potřebuješ ubrat 30 g.", v: "50 g", ptaSe: "Kolik gramů první slitiny to je?", odpoved: "První slitiny bude 50 g. Zbytek do 100 g je druhá.", zkouska: [{ vypocet: "50 · 0,2 + 50 · 0,8 = 50", poznamka: "kontrola: měď" }], pozor: "Dělí se rozdílem obou slitin (0,6), ne celým podílem mědi." }),
  // součiny
  SLO_064: () => dvojice({ P: 40, a: [1, 2, 4, 5], uvod: "x² + 3x je totéž jako x krát (x + 3). Hledáš tedy dvě čísla se součinem 40. Tady jsou všechny dvojice.", otazka: ["Jedno číslo je x a druhé x + 3.", ["Jak poznáš správnou dvojici?", ["liší se o 3", "liší se o 40", "jsou stejná"], "Porovnej rozdíly ve všech řádcích.", "Druhé číslo je o 3 větší než první. Podle toho dvojici poznáš."]], posledni: ["Rozdíl sedí u dvojice, kde je větší číslo 8. Menší je x.", "8 − 3", "5"], ptaSe: "Jaké je x?", odpoved: "Hledané číslo je 5.", zkouska: [{ vypocet: "5 · 5 + 3 · 5 = 40", poznamka: "kontrola: součet" }], rada: "Hledej dvě čísla, která se liší o 3 a mají součin 40.", pozor: "Čtverec čísla je číslo krát totéž číslo, ne dvojnásobek." }),
  SLO_065: () => dvojice({ P: 120, a: [5, 6, 8, 10], uvod: "Zvětšená zahrada má obsah 120 m². Hledáš dvě strany se součinem 120. Tady jsou některé dvojice.", otazka: ["Jedna strana se prodloužila o 4 m, druhá o 2 m.", ["Jak spočítáš, o kolik se nové strany liší?", ["4 − 2", "4 + 2", "4 · 2"], "Předtím byly stejné, teď se liší o 2 m.", "Předtím byly stejné. Jedna získala 4 m, druhá jen 2 m, liší se o rozdíl."]], posledni: ["Rozdíl sedí u stran 10 m a 12 m. Kratší strana je o 2 m delší než původní.", "10 − 2", "8 m"], ptaSe: "Jaká byla původní strana?", odpoved: "Původní strana měřila 8 m.", zkouska: [{ vypocet: "(8 + 4) · (8 + 2) = 120", poznamka: "kontrola: obsah" }], rada: "Hledej dvě strany se součinem 120, které se liší o 2.", pozor: "Úloha se ptá na původní stranu, ne na zvětšenou." }),
  // peníze a směsi
  SLO_036: triDruhy, SLO_046: jablkaHrusky, ROV_067: jablkaHruskyKila, SLO_050: materialPrace, SLO2_17: kolo, SLO2_18: zaloha, SLD1_08: sesityTuzky, SLD1_10: kapesne, SLO_073: pridejCukr, SLO_017: smichejRoztoky, SLO3_19: hala, ROV4_02: sud, ROV4_10: darek,
  // práce a pohyb
  SLO2_10: triTrubky, TN2_21: druhyPrivod, SLD3_02: pekari, SLO2_08: vlakTretiny, SLO3_27: roboti12, SLO3_28: roboti30,
  G06_55: () => zbytekSam(3, 6, { a: "Filip", b: "Klára", co: "celý byt" }, 1),
  SLO2_15: () => lideADny(10, 12, { dny: 8 }, { ...naDny(delnici), koho: "dělníků", zmena: "Hotovo má být o 4 dny dříve, tedy za 12 − 4 = 8 dní." }),
  ROV_050: () => dohani({ v: 18, w: 24, l: "18 : 2", zaDobu: "18 km/h půl hodiny", naskok: 9, pozdeji: "o 30 minut později", a: "kolo A", b: "kolo B", odPrvniho: ["Kolo A vyjelo o půl hodiny dřív a úloha se ptá od jeho výjezdu.", "1,5 + 0,5", "2 hodiny"] }),
  t08_20: () => dohani({ v: 90, w: 120, l: "1,5 · 90", zaDobu: "1,5 hodiny po 90 km/h", naskok: 135, pozdeji: "o hodinu a půl později", a: "auto", b: "motorka", odjezd: 10.5 }),
};

/** Porovnává se první číslo odpovědi; u nabídky („V 15:00, 540 km“) se pak hlídá, že výsledek je jen v jedné možnosti. */
export const scenarSlovnichRovnic = (id: string, odpoved: string): Scenar | null => overeny(ULOHY[id]?.(), id === "t08_20" ? odpoved.split(",")[0] : odpoved);
/** Úlohy, které mají mít plátno (hlídá test). */
export const SLOVNI_ROVNICE_IDS = Object.keys(ULOHY);
