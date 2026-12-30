import type { RadekPlatna, Scenar } from "./typy";
import { cesky, dilku, sestavDilky, type Dil, type KrokDilku, type Stav, type ZadaniScenare } from "./dilky";

/**
 * Slovní úlohy 5. třídy s dílky. Postup kreslení je pro typ úlohy společný (násobek, o kolik víc, věk, váhy, části celku),
 * u každé úlohy jsou jen její čísla a slova ve správném pádu. Výsledky, čísla ze zadání i rovnosti hlídá e2e/platno-dilky.spec.ts.
 */

type Otazka = NonNullable<KrokDilku["otazka"]>;
const N = (n: number, t?: string): Dil[] => Array.from({ length: n }, () => (t ? { t } : {}));
type Zbytek = Pick<ZadaniScenare, "ptaSe" | "odpoved" | "zkouska" | "pozor" | "vyber" | "viceOtazek">;
const sedi = (vypocet: string, proc = "sedí"): RadekPlatna => ({ vypocet, poznamka: proc });

// ───── 1. Násobek: „čtyřikrát starší, dohromady 50“, „pětkrát tolik, o 720 dražší“, „o polovinu víc“ ─────
interface Nasobek extends Zbytek {
  jmena: string[];
  /** Počet dílků v řádcích; u rozdílu a známého řádku je nejdelší poslední. */
  d: number[];
  /** Co je známé: součet všech řádků, rozdíl posledního a prvního, nebo celý poslední řádek. */
  zname: "soucet" | "rozdil" | "radek";
  c: number;
  /** Na který řádek se úloha ptá. */
  ptame: number;
  prvni: { text: string; otazka: Otazka };
  /** Další řádky: jak vznikne počet dílků. */
  dalsi: { text: string; otazka: Otazka }[];
  /** Kolik dílků je známé číslo. */
  pocitam: { text: string; otazka: Otazka };
  jeden: string;
  /** Text kroku „počet dílků krát jeden dílek“, když se úloha neptá na jeden dílek. */
  krat?: string;
  potom?: KrokDilku[];
}
function nasobek(u: Nasobek): Scenar {
  const rady = (t?: string, kolik = u.d.length) => u.d.map((n, r) => (r < kolik ? N(n, t) : []));
  const last = u.d[u.d.length - 1], m = u.zname === "soucet" ? u.d.reduce((a, b) => a + b, 0) : u.zname === "rozdil" ? last - u.d[0] : last;
  const v = u.c / m, k = u.d[u.ptame];
  const oznac: Omit<Stav, "rady"> = u.zname === "soucet" ? { celek: true } : { svorka: [u.zname === "rozdil" ? u.d[0] : 0, last - 1] };
  const kroky: KrokDilku[] = [
    { ...u.prvni, stavy: [{ rady: rady(undefined, 1) }] },
    ...u.dalsi.map((x, i) => ({ ...x, stavy: [{ rady: rady(undefined, i + 2) }] })),
    { ...u.pocitam, stavy: [{ rady: rady(), ...oznac, dole: { t: `${dilku(m)} = ${cesky(u.c)}` } }] },
    { text: u.jeden, pocet: { l: `${cesky(u.c)} : ${m}`, v, poznamka: "jeden dílek", kde: { rady: rady(), ...oznac }, po: { rady: rady(cesky(v)), ...(k === 1 && !u.potom ? { ptame: u.ptame } : {}) } } },
  ];
  if (u.krat) kroky.push({ text: u.krat, pocet: { l: `${k} · ${cesky(v)}`, v: k * v, kde: { rady: rady(cesky(v)), ptame: u.ptame }, po: { rady: rady(cesky(v)), ptame: u.ptame } } });
  kroky.push(...(u.potom ?? []));
  return sestavDilky({ ...u, nazev: "Dílky", plan: { jmena: u.jmena, sirka: Math.max(...u.d) }, kroky, rada: "Zkontroluj, kolik dílků patří ke známému číslu a na co se úloha ptá." });
}

// ───── 2. O kolik víc a dohromady: „dohromady 340, hruška o 40 víc“ ─────
interface Soucet extends Zbytek {
  jmena: string[];
  /** Kousky navíc proti nejmenšímu řádku. */
  navic: number[];
  s: number;
  ptame: number;
  prvni: { text: string; otazka: Otazka };
  dalsi: { text: string; otazka: Otazka }[];
  /** „Dohromady je to 340 gramů.“ */
  dohromady: string;
  jeden: string;
  /** Text kroku „dílek plus kousek navíc“, když se úloha neptá na nejmenší řádek nebo se s ním počítá dál. */
  plus?: string;
  potom?: (rady: Dil[][]) => KrokDilku[];
}
function soucetRozdil(u: Soucet): Scenar {
  const p = u.jmena.length, extra = u.navic.reduce((a, b) => a + b, 0), zb = u.s - extra, d = zb / p, sirka = 0.55;
  const rady = (o: { t?: string; pryc?: boolean; kolik?: number } = {}) => u.navic.map((n, r): Dil[] =>
    r >= (o.kolik ?? p) ? [] : [{ t: o.t }, ...(n ? [{ w: sirka, navic: true, t: String(n), pryc: o.pryc }] : [])]);
  const odecet = `${cesky(u.s)} − ${u.navic.filter(Boolean).join(" − ")}`;
  const kolik = p === 2 ? "dva stejné dílky" : "tři stejné dílky", v = d + u.navic[u.ptame];
  const kroky: KrokDilku[] = [
    { ...u.prvni, stavy: [{ rady: rady({ kolik: 1 }) }] },
    ...u.dalsi.map((x, i) => ({ ...x, stavy: [{ rady: rady({ kolik: i + 2 }) }] })),
    {
      text: `${u.dohromady} To jsou ${kolik} a ${p === 2 ? "kousek" : "dva kousky"} navíc.`,
      otazka: [`Kolik zbude na ${kolik}?`, [cesky(zb), cesky(u.s), cesky(u.s + extra)], `Co je navíc, škrtneme: ${odecet} = ${cesky(zb)}.`, `Co je navíc, do stejných dílků nepatří. Škrtni to: ${odecet} = ${cesky(zb)}.`],
      stavy: [{ rady: rady(), celek: true, dole: { t: `dohromady ${cesky(u.s)}` } }, { rady: rady({ pryc: true }), celek: true, dole: { t: `${odecet} = ${cesky(zb)}`.replace(/ /g, " ") } }],
      radky: [{ vypocet: `${odecet} = ${cesky(zb)}`.replace(/ /g, " "), poznamka: p === 2 ? "bez kousku navíc" : "bez kousků navíc" }],
    },
    { text: u.jeden, pocet: { l: `${cesky(zb)} : ${p}`, v: d, poznamka: "jeden dílek", kde: { rady: rady({ pryc: true }) }, po: { rady: rady({ t: cesky(d), pryc: !u.plus }), ...(u.plus ? {} : { ptame: u.ptame }) } } },
  ];
  if (u.plus) kroky.push({ text: u.plus, pocet: { l: `${cesky(d)} + ${u.navic[u.ptame]}`, v, kde: { rady: rady({ t: cesky(d) }), ptame: u.ptame }, po: { rady: rady({ t: cesky(d) }), ptame: u.ptame } } });
  kroky.push(...(u.potom?.(rady({ t: cesky(d) })) ?? []));
  return sestavDilky({ ...u, nazev: "Dílky", plan: { jmena: u.jmena, sirka: 1 + sirka }, kroky, rada: "Zkontroluj, jestli jsou dílky, které dělíš, opravdu stejné." });
}

// ───── 3. Věk: rozdíl věků se nemění ─────
interface Vek extends Zbytek {
  jmena: [string, string];
  rozdil: number;
  nas: number;
  prvni: { text: string; otazka: Otazka; radky?: RadekPlatna[] };
  druhy: { text: string; otazka: Otazka };
  jeden: string;
  posledni: { text: string; l: string; v: number };
}
function vek(u: Vek): Scenar {
  const m = u.nas - 1, v = u.rozdil / m, t = String(v);
  const hotovo: Stav = { rady: [N(1, t), N(u.nas, t)] };
  return sestavDilky({
    ...u, nazev: "Dílky", plan: { jmena: u.jmena, sirka: u.nas }, rada: "Rozdíl věků se nemění. Zkontroluj, kolika dílkům se rovná.",
    kroky: [
      { ...u.prvni, stavy: [{ rady: [N(1), [{}, { w: m, navic: true, t: `o ${u.rozdil} víc` }]] }] },
      { ...u.druhy, stavy: [{ rady: [N(1), N(u.nas)], svorka: [1, m], dole: { t: `${dilku(m)} = ${u.rozdil}` } }] },
      { text: u.jeden, pocet: { l: `${u.rozdil} : ${m}`, v, poznamka: "jeden dílek", kde: { rady: [N(1), N(u.nas)], svorka: [1, m] }, po: hotovo } },
      { text: u.posledni.text, pocet: { l: u.posledni.l, v: u.posledni.v, kde: { ...hotovo, ptame: 0 }, po: { ...hotovo, ptame: 0 } } },
    ],
  });
}

// ───── 4. Váhy v rovnováze: stejné věci jdou z obou misek pryč ─────
function vahy(u: { a: number; b: number; g: number; /** 2. pád: koulí */ ceho: string; jedna: string; proti: string } & Pick<Zbytek, "ptaSe" | "odpoved">): Scenar {
  const m = u.b - u.a, v = u.g / m, g: Dil = { w: m, navic: true, t: `${u.g} g` };
  const pryc = (n: number): Dil[] => N(n).map(() => ({ pryc: true }));
  const bez: Dil[][] = [[...pryc(u.a), g], [...pryc(u.a), ...N(m)]];
  return sestavDilky({
    ...u, nazev: "Dílky", plan: { jmena: ["1. miska", "2. miska"], sirka: u.b },
    kroky: [
      { text: `Jeden dílek je ${u.jedna}. Váhy jsou v rovnováze.`, otazka: ["Jak dlouhé budou oba řádky?", ["stejně", "horní delší", "spodní delší"], "Rovnováha znamená, že na obou miskách je stejně.", "Rovnováha znamená, že na obou miskách je stejně. Řádky budou stejně dlouhé."],
        stavy: [{ rady: [[...N(u.a), g], N(u.b)] }] },
      { text: "Když z obou misek sundáme totéž, rovnováha zůstane.", otazka: [`Kolik ${u.ceho} sundáme z každé misky?`, [String(u.a), String(u.b), String(m)], `${u.a} nahoře a ${u.a} dole. Váhy jsou pořád v rovnováze.`, `Na první misce jich je jen ${u.a}. Sundáme ${u.a} nahoře a ${u.a} dole.`],
        stavy: [{ rady: bez }], radky: [{ vypocet: `${u.b} − ${u.a} = ${m}`, poznamka: "zbylo na 2. misce" }] },
      { text: `Proti ${u.proti} ${u.g} gramů teď leží jen to, co zbylo dole.`, otazka: [`Kolik ${u.ceho} váží ${u.g} gramů?`, [String(m), String(u.b), String(u.a + u.b)], `${u.b} − ${u.a} = ${m}. Tolik jich zbylo.`, `Ty škrtnuté už na váze neleží. Zbylo ${u.b} − ${u.a} = ${m}.`],
        stavy: [{ rady: bez, svorka: [u.a, u.b - 1], dole: { t: `${dilku(m)} = ${u.g} gramů` } }] },
      { text: "Dílky jsou stejné.", pocet: { l: `${u.g} : ${m}`, v, kde: { rady: bez, svorka: [u.a, u.b - 1] }, po: { rady: [[...N(u.a, String(v)), g], N(u.b, String(v))] } } },
    ],
    zkouska: [sedi(`${u.a} · ${v} + ${u.g} = ${u.a * v + u.g}`, "1. miska"), sedi(`${u.b} · ${v} = ${u.b * v}`, "2. miska, sedí")],
    rada: "Nejdřív sundej z obou misek totéž. Pak se podívej, co zbylo.", pozor: "Z obou misek musíš sundat stejně, jinak by rovnováha neplatila.",
  });
}

// ───── Úlohy ─────
const p = (t: string): Dil => ({ pryc: true, t });
const SCENARE: Record<string, () => Scenar> = {
  P5_SLO_23: () => nasobek({
    jmena: ["Syn", "Otec"], d: [1, 4], zname: "soucet", c: 50, ptame: 0,
    prvni: { text: "Otec je čtyřikrát starší. Vyplatí se začít tím, komu je méně.", otazka: ["Komu je méně let?", ["synovi", "otci", "oběma stejně"], "Synův věk bude jeden dílek.", "Otec je starší. Méně let je synovi, jeho věk bude jeden dílek."] },
    dalsi: [{ text: "Zkus malé číslo: kdyby synovi bylo 5 let, otci by bylo 4 · 5 = 20. S dílky je to stejné.", otazka: ["Kolik dílků bude otec?", ["4", "5", "1"], "Čtyřikrát starší jsou 4 stejné dílky.", "Čtyřikrát starší jsou přesně 4 stejné dílky."] }],
    pocitam: { text: "Dohromady mají 50 let. To jsou oba řádky.", otazka: ["Kolik je to dílků?", ["5", "4", "50"], "1 + 4 = 5. Počítá se i ten synův.", "Patří sem i synův dílek: 1 + 4 = 5."] },
    jeden: "Pět stejných dílků je 50 let. Jeden dílek je věk syna.", ptaSe: "Kolik je to?", odpoved: "Synovi je 10 let. Zkontrolujeme obě věty ze zadání.",
    zkouska: [sedi("4 · 10 = 40", "otec, čtyřikrát víc"), sedi("10 + 40 = 50", "dohromady, sedí")], pozor: "Dohromady je o jeden dílek víc, než kolikrát je otec starší. Nezapomeň na synův dílek.",
  }),
  P5_SLV_27: () => nasobek({
    jmena: ["Žlutí", "Zelení", "Modří"], d: [1, 3, 6], zname: "soucet", c: 240, ptame: 2,
    prvni: { text: "Zelení mají víc než Žlutí a Modří ještě víc než Zelení.", otazka: ["Kdo má nejméně?", ["Žlutí", "Zelení", "Modří"], "Žlutí budou jeden dílek.", "Nejméně mají Žlutí. Ti budou jeden dílek."] },
    dalsi: [
      { text: "Zelení mají třikrát tolik co Žlutí. Kdyby Žlutí měli 10 bodů, Zelení by měli 30.", otazka: ["Kolik dílků budou Zelení?", ["3", "4", "2"], "Třikrát tolik jsou 3 dílky.", "Třikrát tolik jsou přesně 3 dílky."] },
      { text: "Modří mají dvakrát tolik co Zelení.", otazka: ["Kolik dílků budou Modří?", ["6", "2", "5"], "Dvakrát 3 dílky je 6 dílků.", "Zelení mají 3 dílky, dvakrát tolik je 2 · 3 = 6 dílků."] },
    ],
    pocitam: { text: "Všichni dohromady mají 240 bodů.", otazka: ["Kolik je to dílků?", ["10", "9", "6"], "1 + 3 + 6 = 10.", "Počítají se všechny tři řádky: 1 + 3 + 6 = 10."] },
    jeden: "Deset stejných dílků je 240 bodů. Spočítáme jeden.", krat: "Modří mají 6 dílků po 24 bodech.", ptaSe: "Kolik bodů to je?", odpoved: "Modří získali 144 bodů.",
    zkouska: [sedi("3 · 24 = 72", "Zelení"), sedi("2 · 72 = 144", "dvakrát víc, sedí"), sedi("24 + 72 + 144 = 240", "dohromady, sedí")], pozor: "Modří se počítají ze Zelených, ne ze Žlutých. Proto mají 6 dílků, ne 2.",
  }),
  P5_SLV_30: () => nasobek({
    jmena: ["Penál", "Batoh"], d: [1, 5], zname: "rozdil", c: 720, ptame: 1,
    prvni: { text: "Batoh stojí pětkrát tolik co penál.", otazka: ["Co stojí méně?", ["penál", "batoh", "stojí stejně"], "Cena penálu bude jeden dílek.", "Batoh je dražší. Méně stojí penál, jeho cena bude jeden dílek."] },
    dalsi: [{ text: "Kdyby penál stál 10 korun, batoh by stál 50.", otazka: ["Kolik dílků bude batoh?", ["5", "6", "4"], "Pětkrát tolik je 5 stejných dílků.", "Pětkrát tolik je přesně 5 stejných dílků."] }],
    pocitam: { text: "Batoh je o 720 korun dražší. To je kus, o který je spodní řádek delší.", otazka: ["Kolik je to dílků?", ["4", "5", "6"], "5 − 1 = 4. Jeden dílek mají oba řádky stejný.", "Jeden dílek mají oba řádky stejný. Delší je o 5 − 1 = 4 dílky."] },
    jeden: "Čtyři stejné dílky jsou 720 korun. Spočítáme jeden, to je cena penálu.", krat: "Batoh má 5 dílků po 180 korunách.", ptaSe: "Kolik stojí batoh?", odpoved: "Batoh stojí 900 korun.",
    zkouska: [sedi("900 : 180 = 5", "pětkrát tolik, sedí"), sedi("900 − 180 = 720", "o 720 víc, sedí")], pozor: "720 korun není cena batohu, je to rozdíl. Proto patří ke 4 dílkům, ne k 5.",
  }),
  P5_SLO_35: () => nasobek({
    jmena: ["Hrušně", "Jabloně"], d: [2, 3], zname: "radek", c: 36, ptame: 0,
    prvni: { text: "Jabloní je o polovinu víc než hrušní.", otazka: ["Z čeho se bere ta polovina?", ["z hrušní", "z jabloní", "ze všech stromů"], "Hrušně rozdělíme na dvě poloviny, to jsou 2 dílky.", "Porovnáváme s hrušněmi, proto půlíme hrušně. Budou to 2 dílky."] },
    dalsi: [{ text: "Zkus malé číslo: kdyby hrušní bylo 10, jabloní by bylo 10 + 5 = 15.", otazka: ["Kolik dílků budou jabloně?", ["3", "4", "1"], "Stejně jako hrušní a ještě polovina: 2 + 1 = 3.", "Stejně jako hrušní jsou 2 dílky a polovina navíc je 1 dílek: 2 + 1 = 3."] }],
    pocitam: { text: "Jabloní je 36.", otazka: ["Kolik dílků je 36 stromů?", ["3", "2", "5"], "Jabloně mají 3 dílky.", "36 je jen jabloní, a ty mají 3 dílky."] },
    jeden: "Tři stejné dílky jsou 36 stromů. Spočítáme jeden.", krat: "Hrušně mají 2 dílky po 12 stromech.", ptaSe: "Kolik je to hrušní?", odpoved: "V sadu roste 24 hrušní.",
    zkouska: [sedi("24 : 2 = 12", "polovina hrušní"), sedi("24 + 12 = 36", "o polovinu víc, sedí")], pozor: "Polovina se bere z hrušní, ne z jabloní. Nestačí vydělit 36 dvěma.",
  }),
  P5_TN2_15: () => nasobek({
    jmena: ["3 lůžka", "2 lůžka"], d: [1, 2], zname: "soucet", c: 180, ptame: 1, vyber: true,
    prvni: { text: "Na třílůžkových pokojích je poloviční počet hostů oproti dvoulůžkovým.", otazka: ["Kde bydlí méně hostů?", ["na třílůžkových", "na dvoulůžkových", "všude stejně"], "Hosté na třílůžkových pokojích budou jeden dílek.", "Poloviční počet je na třílůžkových pokojích. Ti hosté budou jeden dílek."] },
    dalsi: [{ text: "Kdyby na třílůžkových bylo 30 hostů, na dvoulůžkových by jich bylo 60.", otazka: ["Kolik dílků je hostů na dvoulůžkových?", ["2", "3", "1"], "Dvakrát víc, tedy 2 dílky.", "Polovina je 1 dílek, celek jsou tedy 2 dílky."] }],
    pocitam: { text: "Všech hostů je 180.", otazka: ["Kolik je to dílků?", ["3", "2", "5"], "1 + 2 = 3.", "Počítají se hosté na všech pokojích: 1 + 2 = 3 dílky."] },
    jeden: "Tři stejné dílky jsou 180 hostů. Spočítáme jeden.", krat: "Na dvoulůžkových pokojích jsou 2 dílky po 60 hostech.",
    potom: [{ text: "Na dvoulůžkových pokojích je 120 hostů a na každém bydlí dva.", pocet: { l: "120 : 2", v: 60, kde: { rady: [N(1, "60"), N(2, "60")], ptame: 1 }, po: { rady: [N(1, "60"), N(2, "60")], ptame: 1 } } }],
    ptaSe: "Kolik je to pokojů?", odpoved: "Hotel má 60 dvoulůžkových pokojů.",
    zkouska: [sedi("60 · 2 = 120", "hosté na dvoulůžkových"), sedi("120 + 60 = 180", "všichni hosté, sedí")], pozor: "Dílky jsou hosté, ne pokoje. Nakonec musíš hosty rozdělit po dvou.",
  }),
  P5_TN2_14: () => nasobek({
    jmena: ["Malé", "Velké"], d: [3, 9], zname: "soucet", c: 480, ptame: 0, vyber: true,
    prvni: { text: "Plechovek je 9 a velkých je dvakrát více než malých. Cena jedné malé bude jeden dílek.", otazka: ["Kolik je kterých?", ["3 malé a 6 velkých", "6 malých a 3 velké", "4 malé a 5 velkých"], "3 + 6 = 9 a 6 je dvakrát více než 3. Malé stojí 3 dílky.", "Velkých je dvakrát více: 3 malé a 6 velkých. Malé stojí 3 dílky."] },
    dalsi: [{ text: "Dvě velké stojí stejně jako tři malé, tedy 3 dílky.", otazka: ["Kolik dílků stojí 6 velkých?", ["9", "6", "12"], "6 velkých jsou tři dvojice a 3 · 3 = 9.", "6 velkých jsou tři dvojice a každá stojí 3 dílky: 3 · 3 = 9."] }],
    pocitam: { text: "Všechno dohromady stálo 480 korun.", otazka: ["Kolik je to dílků?", ["12", "9", "6"], "3 + 9 = 12.", "Počítají se oba řádky: 3 + 9 = 12 dílků."] },
    jeden: "Dvanáct stejných dílků je 480 korun.", ptaSe: "Kolik stojí jedna malá plechovka, tedy jeden dílek?", odpoved: "Malá plechovka stojí 40 korun.",
    // ptáme se na jeden dílek, ne na celý řádek
    potom: [], zkouska: [sedi("3 · 40 = 120", "tři malé"), sedi("9 · 40 = 360", "šest velkých"), sedi("120 + 360 = 480", "dohromady, sedí")], pozor: "Nestačí vydělit 480 devíti, malá a velká plechovka nestojí stejně.",
  }),

  P5_SLO_07: () => soucetRozdil({
    jmena: ["Jablko", "Hruška"], navic: [0, 40], s: 340, ptame: 0,
    prvni: { text: "Hruška váží o 40 gramů víc.", otazka: ["Co váží méně?", ["jablko", "hruška", "váží stejně"], "Jablko bude jeden dílek.", "Hruška je těžší. Méně váží jablko, to bude jeden dílek."] },
    dalsi: [{ text: "Kdyby jablko vážilo 100 gramů, hruška by vážila 100 + 40 = 140.", otazka: ["Jak nakreslíme hrušku?", ["dílek a k tomu 40", "40 dílků", "dva dílky"], "Stejný dílek jako jablko a k tomu kousek 40.", "O 40 víc znamená stejný dílek a k němu kousek 40."] }],
    dohromady: "Dohromady váží 340 gramů.", jeden: "Zbyly dva stejné dílky, dohromady 300 gramů. Jeden dílek je jablko.", ptaSe: "Kolik váží?", odpoved: "Jablko váží 150 gramů.",
    zkouska: [sedi("150 + 40 = 190", "hruška, o 40 víc"), sedi("150 + 190 = 340", "dohromady, sedí")], pozor: "Nejdřív odečti, co je navíc, a teprve potom děl dvěma.",
  }),
  P5_SLV_41: () => soucetRozdil({
    jmena: ["Spacák", "Batoh"], navic: [0, 400], s: 2600, ptame: 0,
    prvni: { text: "Batoh je o 400 gramů těžší než spacák.", otazka: ["Co váží méně?", ["spacák", "batoh", "váží stejně"], "Spacák bude jeden dílek.", "Batoh je těžší. Méně váží spacák, ten bude jeden dílek."] },
    dalsi: [{ text: "Kdyby spacák vážil 1 000 gramů, batoh by vážil 1 400.", otazka: ["Jak nakreslíme batoh?", ["dílek a k tomu 400", "400 dílků", "dva dílky"], "Stejný dílek jako spacák a k tomu kousek 400.", "O 400 víc znamená stejný dílek a k němu kousek 400."] }],
    dohromady: "Dohromady váží 2 600 gramů.", jeden: "Zbyly dva stejné dílky, dohromady 2 200 gramů. Jeden dílek je spacák.", ptaSe: "Kolik váží?", odpoved: "Spacák váží 1 100 gramů.",
    zkouska: [sedi("1 100 + 400 = 1 500", "batoh, o 400 víc"), sedi("1 100 + 1 500 = 2 600", "dohromady, sedí")], pozor: "Nejdřív odečti, co je navíc, a teprve potom děl dvěma.",
  }),
  P5_SLO_25: () => soucetRozdil({
    jmena: ["Chlapci", "Dívky"], navic: [0, 4], s: 24, ptame: 0, vyber: true,
    prvni: { text: "Dívek je o 4 víc než chlapců.", otazka: ["Koho je méně?", ["chlapců", "dívek", "je jich stejně"], "Chlapci budou jeden dílek.", "Dívek je víc. Méně je chlapců, ti budou jeden dílek."] },
    dalsi: [{ text: "Kdyby chlapců bylo 5, dívek by bylo 5 + 4 = 9.", otazka: ["Jak nakreslíme dívky?", ["dílek a k tomu 4", "4 dílky", "dva dílky"], "Stejný dílek jako chlapci a k tomu kousek 4.", "O 4 víc není čtyřikrát víc. Je to stejný dílek a k němu kousek 4."] }],
    dohromady: "Ve třídě je 24 žáků.", jeden: "Zbyly dva stejné dílky, dohromady 20 žáků. Jeden dílek jsou chlapci.", ptaSe: "Kolik jich je?", odpoved: "Ve třídě je 10 chlapců.",
    zkouska: [sedi("10 + 4 = 14", "dívky, o 4 víc"), sedi("10 + 14 = 24", "všichni, sedí")], pozor: "Polovina z 24 nestačí, dívek a chlapců není stejně. Nejdřív odečti 4.",
  }),
  P5_SLV_26: () => soucetRozdil({
    jmena: ["Matyáš", "Laura"], navic: [0, 120], s: 640, ptame: 1,
    prvni: { text: "Laura má o 120 korun více než Matyáš.", otazka: ["Kdo má méně?", ["Matyáš", "Laura", "mají stejně"], "Matyáš bude jeden dílek.", "Laura má více. Méně má Matyáš, ten bude jeden dílek."] },
    dalsi: [{ text: "Kdyby Matyáš měl 100 korun, Laura by měla 100 + 120 = 220.", otazka: ["Jak nakreslíme Lauřiny peníze?", ["dílek a k tomu 120", "120 dílků", "dva dílky"], "Stejný dílek jako Matyáš a k tomu kousek 120.", "O 120 více znamená stejný dílek a k němu kousek 120."] }],
    dohromady: "Dohromady mají 640 korun.", jeden: "Zbyly dva stejné dílky, dohromady 520 korun. Jeden dílek má Matyáš.", plus: "Laura má dílek 260 a k tomu 120 navíc.", ptaSe: "Kolik korun má Laura?", odpoved: "Laura má 380 korun.",
    zkouska: [sedi("380 − 260 = 120", "o 120 více, sedí"), sedi("260 + 380 = 640", "dohromady, sedí")], pozor: "Jeden dílek má Matyáš. Úloha se ptá na Lauru, proto nezapomeň přičíst 120.",
  }),
  P5_G07_05: () => soucetRozdil({
    jmena: ["1. poločas", "2. poločas"], navic: [0, 16], s: 84, ptame: 1, vyber: true,
    prvni: { text: "V prvním poločase dal tým o 16 bodů méně než ve druhém.", otazka: ["Kdy dal méně bodů?", ["v prvním", "ve druhém", "stejně"], "První poločas bude jeden dílek.", "Méně bodů bylo v prvním poločase. Ten bude jeden dílek."] },
    dalsi: [{ text: "Když je v prvním o 16 méně, je ve druhém o 16 víc. Kdyby první byl 10, druhý by byl 26.", otazka: ["Jak nakreslíme druhý poločas?", ["dílek a k tomu 16", "16 dílků", "dva dílky"], "Stejný dílek a k tomu kousek 16.", "O 16 víc znamená stejný dílek a k němu kousek 16."] }],
    dohromady: "Za celý zápas je to 84 bodů.", jeden: "Zbyly dva stejné dílky, dohromady 68 bodů. Jeden dílek je první poločas.", plus: "Druhý poločas je dílek 34 a k tomu 16 navíc.", ptaSe: "Kolik bodů to je?", odpoved: "Ve druhém poločase dal tým 50 bodů.",
    zkouska: [sedi("50 − 16 = 34", "o 16 méně, sedí"), sedi("34 + 50 = 84", "dohromady, sedí")], pozor: "Jeden dílek je první poločas. Úloha se ptá na druhý, proto přičti 16.",
  }),
  P5_SLV_14: () => soucetRozdil({
    jmena: ["Menší", "Větší"], navic: [0, 60], s: 460, ptame: 1,
    prvni: { text: "Větší pekárna upeče denně o 60 chlebů více.", otazka: ["Co bude jeden dílek?", ["menší pekárna", "větší pekárna", "obě dohromady"], "Začínáme tím, čeho je méně.", "Začínáme tím, čeho je méně. Jeden dílek bude menší pekárna."] },
    dalsi: [{ text: "Kdyby menší upekla 100 chlebů, větší by upekla 160.", otazka: ["Jak nakreslíme větší pekárnu?", ["dílek a k tomu 60", "60 dílků", "dva dílky"], "Stejný dílek a k tomu kousek 60.", "O 60 více znamená stejný dílek a k němu kousek 60."] }],
    dohromady: "Za jeden den upečou dohromady 460 chlebů.", jeden: "Zbyly dva stejné dílky, dohromady 400 chlebů. Jeden dílek upeče menší pekárna.", plus: "Větší pekárna má dílek 200 a k tomu 60 navíc. To je její jeden den.",
    potom: (rady) => [{ text: "Větší pekárna upeče 260 chlebů za jeden den.", pocet: { l: "4 · 260", v: 1040, kde: { rady, ptame: 1 }, po: { rady, ptame: 1 } } }],
    ptaSe: "Kolik jich upeče za 4 dny?", odpoved: "Za 4 dny upeče větší pekárna 1 040 chlebů.",
    zkouska: [sedi("200 + 260 = 460", "za den dohromady, sedí"), sedi("260 − 200 = 60", "o 60 více, sedí")], pozor: "Zadání mluví o jednom dni, otázka o čtyřech. Nakonec nezapomeň násobit čtyřmi.",
  }),
  P5_SLO_24: () => soucetRozdil({
    jmena: ["Karel", "Petr", "Jana"], navic: [0, 5, 15], s: 65, ptame: 1, vyber: true,
    prvni: { text: "Jana má víc než Petr a Karel má méně než Petr.", otazka: ["Kdo má nejméně?", ["Karel", "Petr", "Jana"], "Karel bude jeden dílek.", "Nejméně má Karel, o 5 korun míň než Petr. Bude jeden dílek."] },
    dalsi: [
      { text: "Karel má o 5 korun míň než Petr.", otazka: ["Jak nakreslíme Petrovy peníze?", ["dílek a k tomu 5", "dílek bez 5", "5 dílků"], "Když má Karel o 5 míň, má Petr o 5 víc.", "Když má Karel o 5 míň, má Petr o 5 víc. Je to dílek a k němu kousek 5."] },
      { text: "Jana má o 10 korun víc než Petr.", otazka: ["O kolik má víc než Karel?", ["o 15", "o 10", "o 5"], "Petr má o 5 víc než Karel a Jana ještě o 10: 5 + 10 = 15.", "Těch 10 je proti Petrovi. Proti Karlovi je to 5 + 10 = 15."] },
    ],
    dohromady: "Dohromady mají 65 korun.", jeden: "Zbyly tři stejné dílky, dohromady 45 korun. Jeden dílek má Karel.", plus: "Petr má dílek 15 a k tomu 5 navíc.", ptaSe: "Kolik korun má Petr?", odpoved: "Petr má 20 korun.",
    zkouska: [sedi("20 + 10 = 30", "Jana, o 10 víc"), sedi("20 − 5 = 15", "Karel, o 5 míň"), sedi("15 + 20 + 30 = 65", "dohromady, sedí")], pozor: "Jeden dílek má Karel. Úloha se ptá na Petra, ten má o 5 víc.",
  }),
  P5_TN2_05: () => soucetRozdil({
    jmena: ["4 tužky", "3 sešity"], navic: [0, 15], s: 63, ptame: 1,
    prvni: { text: "Za všechny sešity zaplatil o 15 korun více než za všechny tužky.", otazka: ["Za co zaplatil méně?", ["za tužky", "za sešity", "stejně"], "Všechny tužky budou jeden dílek.", "Sešity stály více. Jeden dílek budou všechny tužky dohromady."] },
    dalsi: [{ text: "Kdyby všechny tužky stály 10 korun, všechny sešity by stály 10 + 15 = 25.", otazka: ["Jak nakreslíme sešity?", ["dílek a k tomu 15", "15 dílků", "3 dílky"], "Stejný dílek a k tomu kousek 15.", "O 15 více znamená stejný dílek a k němu kousek 15."] }],
    dohromady: "Celkem zaplatil 63 korun.", jeden: "Zbyly dva stejné dílky, dohromady 48 korun. Jeden dílek jsou všechny tužky.", plus: "Všechny sešity stály 24 a k tomu 15.",
    potom: (rady) => [
      { text: "Teď cenu jednoho kusu. Tužky jsou 4 a stály 24 korun, sešity jsou 3 a stály 39 korun.", pocet: { l: "24 : 4", v: 6, poznamka: "jedna tužka", kde: { rady, ptame: 0 }, po: { rady } }, radky: [{ vypocet: "39 : 3 = 13", poznamka: "jeden sešit" }] },
      { text: "Jeden sešit stojí 13 korun a jedna tužka 6 korun.", pocet: { l: "13 − 6", v: 7, kde: { rady }, po: { rady } } },
    ],
    ptaSe: "O kolik korun je sešit dražší?", odpoved: "Sešit je o 7 korun dražší než tužka.",
    zkouska: [sedi("4 · 6 + 3 · 13 = 63", "celý nákup, sedí"), sedi("39 − 24 = 15", "o 15 více, sedí")], pozor: "Těch 15 korun je rozdíl za všechny sešity a všechny tužky, ne za jeden kus.",
  }),

  P5_SLO_13: () => vek({
    jmena: ["Syn", "Tatínek"], rozdil: 28, nas: 3,
    prvni: { text: "Tatínek je o 28 let starší. Oba stárnou stejně rychle.", otazka: ["O kolik let bude starší za 4 roky?", ["o 28", "o 32", "o 24"], "Rozdíl věků se nikdy nemění.", "Za 4 roky přibydou 4 roky oběma. Rozdíl zůstane 28."] },
    druhy: { text: "Za 4 roky bude tatínek třikrát starší: syn 1 dílek, tatínek 3 dílky. Kdyby synovi bylo 12, tatínkovi by bylo 36.", otazka: ["Kolik dílků je těch 28 let navíc?", ["2", "3", "4"], "3 − 1 = 2. Jeden dílek mají oba stejný.", "Jeden dílek mají oba stejný, navíc jsou 3 − 1 = 2 dílky."] },
    jeden: "Dva stejné dílky jsou 28 let. Jeden dílek je věk syna za 4 roky.", posledni: { text: "Synovi bude 14 let až za 4 roky.", l: "14 − 4", v: 10 }, ptaSe: "Kolik je mu dnes?", odpoved: "Synovi je dnes 10 let.",
    zkouska: [sedi("10 + 28 = 38", "tatínek dnes"), sedi("38 + 4 = 42", "tatínek za 4 roky"), sedi("3 · 14 = 42", "třikrát starší, sedí")], pozor: "Dílek je věk za 4 roky. Úloha se ptá na dnešek, proto ještě odečti 4.",
  }),
  P5_SLV_42: () => vek({
    jmena: ["Štěpán", "Tatínek"], rozdil: 28, nas: 3,
    prvni: { text: "Tatínkovi je 38 a Štěpánovi 10. Tatínek je o 38 − 10 = 28 let starší.", otazka: ["O kolik bude starší, až bude Štěpánovi 12?", ["o 28", "o 30", "o 26"], "Rozdíl věků se nikdy nemění.", "Oba stárnou stejně, tatínkovi bude 40. Rozdíl zůstane 28."], radky: [{ vypocet: "38 − 10 = 28", poznamka: "rozdíl se nemění" }] },
    druhy: { text: "Až bude tatínek třikrát starší, bude Štěpán 1 dílek a tatínek 3 dílky.", otazka: ["Kolik dílků je těch 28 let navíc?", ["2", "3", "4"], "3 − 1 = 2. Jeden dílek mají oba stejný.", "Jeden dílek mají oba stejný, navíc jsou 3 − 1 = 2 dílky."] },
    jeden: "Dva stejné dílky jsou 28 let. Jeden dílek je Štěpánův věk v té době.", posledni: { text: "Štěpánovi bude 14 let. Dnes je mu 10.", l: "14 − 10", v: 4 }, ptaSe: "Za kolik let to bude?", odpoved: "Bude to za 4 roky.",
    zkouska: [sedi("38 + 4 = 42", "tatínek za 4 roky"), sedi("3 · 14 = 42", "třikrát starší, sedí")], pozor: "Dílek je Štěpánův věk, ne počet let. Nakonec ho porovnej s dneškem.",
  }),
  P5_G07_18: () => vek({
    jmena: ["Dcera", "Maminka"], rozdil: 26, nas: 3, vyber: true,
    prvni: { text: "Mamince je 37 a dceři 11. Maminka je o 37 − 11 = 26 let starší.", otazka: ["O kolik bude starší, až bude dceři 20?", ["o 26", "o 35", "o 17"], "Rozdíl věků se nikdy nemění.", "Obě stárnou stejně, mamince bude 46. Rozdíl zůstane 26."], radky: [{ vypocet: "37 − 11 = 26", poznamka: "rozdíl se nemění" }] },
    druhy: { text: "Až bude mít maminka třikrát tolik let, bude dcera 1 dílek a maminka 3 dílky.", otazka: ["Kolik dílků je těch 26 let navíc?", ["2", "3", "4"], "3 − 1 = 2. Jeden dílek mají obě stejný.", "Jeden dílek mají obě stejný, navíc jsou 3 − 1 = 2 dílky."] },
    jeden: "Dva stejné dílky jsou 26 let. Jeden dílek je věk dcery v té době.", posledni: { text: "Dceři bude 13 let. Dnes je jí 11.", l: "13 − 11", v: 2 }, ptaSe: "Za kolik let to bude?", odpoved: "Bude to za 2 roky.",
    zkouska: [sedi("37 + 2 = 39", "maminka za 2 roky"), sedi("3 · 13 = 39", "třikrát tolik, sedí")], pozor: "Dílek je věk dcery, ne počet let. Nakonec ho porovnej s dneškem.",
  }),
  P5_G07_41: () => vek({
    jmena: ["Vnouček", "Dědeček"], rozdil: 60, nas: 7,
    prvni: { text: "Dědečkovi je 72 a vnoučkovi 12. Dědeček je o 72 − 12 = 60 let starší.", otazka: ["O kolik byl starší před 5 lety?", ["o 60", "o 55", "o 65"], "Rozdíl věků se nikdy nemění.", "Před 5 lety bylo oběma o 5 méně. Rozdíl zůstane 60."], radky: [{ vypocet: "72 − 12 = 60", poznamka: "rozdíl se nemění" }] },
    druhy: { text: "Když byl dědeček sedmkrát starší, byl vnouček 1 dílek a dědeček 7 dílků.", otazka: ["Kolik dílků je těch 60 let navíc?", ["6", "7", "8"], "7 − 1 = 6. Jeden dílek mají oba stejný.", "Jeden dílek mají oba stejný, navíc je 7 − 1 = 6 dílků."] },
    jeden: "Šest stejných dílků je 60 let. Jeden dílek je vnoučkův věk v té době.", posledni: { text: "Vnoučkovi tehdy bylo 10 let. Dnes je mu 12.", l: "12 − 10", v: 2 }, ptaSe: "Před kolika lety to bylo?", odpoved: "Bylo to před 2 lety.",
    zkouska: [sedi("72 − 2 = 70", "dědeček před 2 lety"), sedi("7 · 10 = 70", "sedmkrát starší, sedí")], pozor: "60 let není sedm dílků, ale šest. Jeden dílek mají oba stejný.",
  }),
  P5_SLO_28: () => sestavDilky({
    nazev: "Dílky", plan: { jmena: ["Dcera", "Matka"], sirka: 3 },
    kroky: [
      { text: "Třikrát starší byla matka před 5 lety, ne dnes. Dnes je jí 38.", otazka: ["Kolik jí bylo před 5 lety?", ["33", "43", "38"], "38 − 5 = 33. S tím budeme počítat.", "Před 5 lety bylo matce méně: 38 − 5 = 33."],
        stavy: [{ rady: [[], [{ w: 3, navic: true, t: "33" }]] }], radky: [{ vypocet: "38 − 5 = 33", poznamka: "matka před 5 lety" }] },
      { text: "Tehdy byla matka třikrát starší. Kdyby dceři bylo 10, matce by bylo 30.", otazka: ["Na kolik dílků rozdělíme matku?", ["3", "4", "2"], "Dcera je 1 dílek, matka 3 stejné dílky.", "Třikrát starší znamená 3 stejné dílky. Dcera je jen jeden takový dílek."],
        stavy: [{ rady: [N(1), N(3)], svorka: [0, 2], dole: { t: "3 dílky = 33" } }] },
      { text: "Tři stejné dílky jsou 33 let. Jeden dílek je dcera před 5 lety.", pocet: { l: "33 : 3", v: 11, poznamka: "dcera před 5 lety", kde: { rady: [N(1), N(3)], svorka: [0, 2] }, po: { rady: [N(1, "11"), N(3, "11")] } } },
      { text: "Dceři bylo 11 let před 5 lety.", pocet: { l: "11 + 5", v: 16, kde: { rady: [N(1, "11"), N(3, "11")], ptame: 0 }, po: { rady: [[{ t: "11" }, { w: 0.55, navic: true, t: "5" }], N(3, "11")] } } },
    ],
    ptaSe: "Kolik let je jí dnes?", odpoved: "Dceři je dnes 16 let.", zkouska: [sedi("16 − 5 = 11", "dcera před 5 lety"), sedi("3 · 11 = 33", "matka tehdy, sedí")],
    rada: "Zkontroluj, jestli počítáš s věkem před 5 lety, a ne s dnešním.", pozor: "Dnešních 38 let se nedělí třemi. Nejdřív se vrať o 5 let zpátky a nakonec zase dopředu.",
  }),
  P5_SLV_44: () => sestavDilky({
    nazev: "Dílky", plan: { jmena: ["Dcera", "Maminka"], sirka: 3 },
    kroky: [
      { text: "Úloha mluví o době za 5 let. Dnes je jim dohromady 46.", otazka: ["O kolik let to bude za 5 let víc?", ["o 10", "o 5", "o 15"], "Každé přibude 5 let, dohromady 10. Bude to 56.", "Zestárnou obě, každá o 5: 5 + 5 = 10. Dohromady 56."], radky: [{ vypocet: "46 + 10 = 56", poznamka: "dohromady za 5 let" }],
        stavy: [{ rady: [N(1), []] }] },
      { text: "Za 5 let bude maminka třikrát starší než dcera. Dcera je jeden dílek.", otazka: ["Kolik dílků bude maminka?", ["3", "4", "2"], "Třikrát starší jsou 3 stejné dílky.", "Třikrát starší jsou přesně 3 stejné dílky."], stavy: [{ rady: [N(1), N(3)] }] },
      { text: "Za 5 let jim bude dohromady 56.", otazka: ["Kolik je to dílků?", ["4", "3", "5"], "1 + 3 = 4.", "Počítá se i dcera: 1 + 3 = 4 dílky."], stavy: [{ rady: [N(1), N(3)], celek: true, dole: { t: "4 dílky = 56" } }] },
      { text: "Čtyři stejné dílky jsou 56 let. Jeden dílek je dcera za 5 let.", pocet: { l: "56 : 4", v: 14, poznamka: "dcera za 5 let", kde: { rady: [N(1), N(3)], celek: true }, po: { rady: [N(1, "14"), N(3, "14")] } } },
      { text: "Dceři bude 14 let až za 5 let.", pocet: { l: "14 − 5", v: 9, kde: { rady: [N(1, "14"), N(3, "14")], ptame: 0 }, po: { rady: [N(1, "14"), N(3, "14")], ptame: 0 } } },
    ],
    ptaSe: "Kolik let je jí dnes?", odpoved: "Dceři je dnes 9 let.", zkouska: [sedi("3 · 14 = 42", "maminka za 5 let"), sedi("42 − 5 = 37", "maminka dnes"), sedi("9 + 37 = 46", "dohromady dnes, sedí")],
    rada: "Zkontroluj, jestli za 5 let zestárly obě a jestli se úloha ptá na dnešek.", pozor: "Za 5 let přibude 5 let oběma, dohromady tedy 10. A nakonec se vrať k dnešku.",
  }),
  P5_SLO_38: () => sestavDilky({
    nazev: "Dílky", plan: { jmena: ["Dnes", "Za 6 let"], sirka: 2 },
    kroky: [
      { text: "Kolik je Markétě dnes, nevíme. Nakreslíme to jako jeden dílek. Za šest let bude mít dvakrát tolik.", otazka: ["Kolik dílků to bude?", ["2", "6", "3"], "Dvakrát tolik jsou 2 dílky.", "Dvakrát tolik jsou 2 dílky. Šest je počet let, ne dílků."], stavy: [{ rady: [N(1), N(2)] }] },
      { text: "Porovnej oba řádky.", otazka: ["O kolik je spodní delší?", ["o 1 dílek", "o 2 dílky", "o 6 dílků"], "Ten jeden dílek přibyl za šest let.", "První dílek mají oba stejný. Spodní je delší jen o jeden."], stavy: [{ rady: [N(1), N(2)], svorka: [1, 1], dole: { t: "přibylo za 6 let" } }] },
      { text: "Jeden dílek přibyl právě za těch šest let.", pocet: { l: "", v: 6, kde: { rady: [N(1), N(2)], svorka: [1, 1] }, po: { rady: [N(1, "6"), N(2, "6")], ptame: 0 } } },
    ],
    ptaSe: "Kolik let je tedy jeden dílek, dnešní věk Markéty?", odpoved: "Za 6 let přibylo 6 let a to je přesně jeden dílek. Markétě je dnes 6 let.", zkouska: [sedi("6 + 6 = 12", "za 6 let"), sedi("2 · 6 = 12", "dvakrát tolik, sedí")],
    rada: "Podívej se, o kolik dílků je spodní řádek delší.", pozor: "Dvakrát tolik neznamená o 2 víc. Za šest let přibyl celý jeden dílek.",
  }),

  P5_SLO_12: () => vahy({ a: 3, b: 5, g: 200, ceho: "koulí", jedna: "jedna koule", proti: "závaží", ptaSe: "Kolik gramů váží jedna koule?", odpoved: "Jedna koule váží 100 gramů." }),
  P5_SLO_27: () => vahy({ a: 2, b: 5, g: 300, ceho: "závaží", jedna: "jedno z těch stejných závaží", proti: "kostce", ptaSe: "Kolik gramů váží jedno závaží?", odpoved: "Jedno závaží váží 100 gramů." }),

  P5_SLO_14: () => {
    const cas = { w: 3, ...p("časopis") };
    return sestavDilky({
      nazev: "Dílky", plan: { jmena: ["Kapesné"], sirka: 6 },
      kroky: [
        { text: "Polovinu kapesného dala Lenka za časopis. Pak utratila třetinu za sladkosti.", otazka: ["Z čeho byla ta třetina?", ["ze zbytku", "z celého kapesného", "z ceny časopisu"], "Dělí se to, co jí zbylo po časopisu.", "V zadání stojí: z toho, co jí zbylo. Dělí se tedy jen zbytek."], stavy: [{ rady: [[{ w: 3 }, { w: 3 }]] }, { rady: [[cas, { w: 3, t: "zbytek" }]] }] },
        { text: "Zbytek rozdělíme na tři stejné dílky a jeden z nich padl na sladkosti.", otazka: ["Kolik dílků jí nakonec zbylo?", ["2", "3", "1"], "3 − 1 = 2 dílky.", "Jeden ze tří dílků utratila: 3 − 1 = 2."], stavy: [{ rady: [[cas, {}, {}, {}]] }, { rady: [[cas, p(""), {}, {}]], svorka: [2, 3], dole: { t: "2 dílky = 40" } }] },
        { text: "Dva stejné dílky jsou 40 korun. Spočítáme jeden.", pocet: { l: "40 : 2", v: 20, poznamka: "jeden dílek", kde: { rady: [[cas, p(""), {}, {}]], svorka: [2, 3] }, po: { rady: [[cas, p("20"), { t: "20" }, { t: "20" }]] } } },
        { text: "Než si koupila sladkosti, měla všechny tři dílky.", pocet: { l: "3 · 20", v: 60, poznamka: "po časopisu", kde: { rady: [[cas, ...N(3, "20")]], svorka: [1, 3] }, po: { rady: [[cas, { w: 3, t: "60" }]] } } },
        { text: "Po časopisu jí zbylo 60 korun a to je přesně polovina kapesného.", pocet: { l: "2 · 60", v: 120, kde: { rady: [[{ w: 3, t: "60" }, { w: 3, t: "60" }]], svorka: [0, 1] }, po: { rady: [[{ w: 3, t: "60" }, { w: 3, t: "60" }]] } } },
      ],
      ptaSe: "Kolik korun dostala?", odpoved: "Lenka dostala 120 korun.", zkouska: [sedi("120 : 2 = 60", "časopis, zbude 60"), sedi("60 : 3 = 20", "sladkosti"), sedi("60 − 20 = 40", "zbylo, sedí")],
      rada: "Jdi od konce: kolik měla před sladkostmi a kolik před časopisem?", pozor: "Třetina se bere ze zbytku, ne z celého kapesného.",
    });
  },
  P5_SLO_43: () => {
    const zbylo: Dil[] = [p(""), p(""), p(""), {}, {}], cisla: Dil[] = [p("30"), p("30"), p("30"), { t: "30" }, { t: "30" }];
    return sestavDilky({
      nazev: "Dílky", plan: { jmena: ["Nádrž"], sirka: 5 }, vyber: true,
      kroky: [
        { text: "Všechnu vodu na začátku rozdělíme na pět stejných dílků. V pondělí se spotřebovala jedna pětina.", otazka: ["Kolik dílků zbylo po pondělí?", ["4", "5", "3"], "5 − 1 = 4.", "Jedna pětina je jeden dílek z pěti: 5 − 1 = 4."], stavy: [{ rady: [N(5)] }, { rady: [[p(""), ...N(4)]] }] },
        { text: "V úterý se spotřebovala polovina toho, co zbylo po pondělí.", otazka: ["Kolik dílků to bylo?", ["2", "2 a půl", "1"], "Polovina ze 4 dílků jsou 2. Zbyly 2 dílky.", "Půlí se jen 4 dílky, které zbyly. To jsou 2 a další 2 zbudou."], stavy: [{ rady: [zbylo], svorka: [3, 4], dole: { t: "2 dílky = 60 litrů" } }] },
        { text: "Dva stejné dílky jsou 60 litrů. Spočítáme jeden.", pocet: { l: "60 : 2", v: 30, poznamka: "jeden dílek", kde: { rady: [zbylo], svorka: [3, 4] }, po: { rady: [cisla] } } },
        { text: "Na začátku bylo všech 5 dílků po 30 litrech.", pocet: { l: "5 · 30", v: 150, kde: { rady: [N(5, "30")], svorka: [0, 4] }, po: { rady: [N(5, "30")] } } },
      ],
      ptaSe: "Kolik je to litrů?", odpoved: "Na začátku bylo v nádrži 150 litrů.", zkouska: [sedi("150 − 30 = 120", "po pondělí"), sedi("120 : 2 = 60", "po úterý, sedí")],
      rada: "Zkontroluj, z čeho se bere úterní polovina a kolik dílků zbylo.", pozor: "Úterní polovina je z toho, co zbylo, ne z celé nádrže.",
    });
  },
  P5_SLV_28: () => {
    const slu = { w: 3, ...p("sluchátka") }, obed = { w: 1.6, t: "150" }, zb = { w: 1.4, t: "110" };
    return sestavDilky({
      nazev: "Dílky", plan: { jmena: ["Peníze"], sirka: 6 },
      kroky: [
        { text: "Polovinu peněz dal Dominik za sluchátka. Podívej se na druhou polovinu.", otazka: ["Co všechno do ní patří?", ["oběd i to, co zbylo", "jen oběd", "jen to, co zbylo"], "Oběd za 150 korun a 110 korun, které zůstaly.", "Z druhé poloviny zaplatil oběd a ještě mu zůstalo 110 korun. Patří do ní obojí."], stavy: [{ rady: [[{ w: 3 }, { w: 3 }]] }, { rady: [[slu, { w: 3 }]] }, { rady: [[slu, obed, zb]] }] },
        { text: "Sečteme, kolik je druhá polovina.", pocet: { l: "150 + 110", v: 260, poznamka: "druhá polovina", kde: { rady: [[slu, obed, zb]], svorka: [1, 2] }, po: { rady: [[slu, { w: 3, t: "260" }]] } } },
        { text: "Jedna polovina je 260 korun a sluchátka stála stejně.", pocet: { l: "2 · 260", v: 520, kde: { rady: [[{ w: 3, t: "260" }, { w: 3, t: "260" }]], svorka: [0, 1] }, po: { rady: [[{ w: 3, t: "260" }, { w: 3, t: "260" }]] } } },
      ],
      ptaSe: "Kolik korun měl původně?", odpoved: "Dominik měl původně 520 korun.", zkouska: [sedi("520 : 2 = 260", "po sluchátkách"), sedi("260 − 150 = 110", "zůstalo, sedí")],
      rada: "Nejdřív zjisti, kolik je celá druhá polovina.", pozor: "Druhá polovina není jen to, co zůstalo. Patří do ní i oběd.",
    });
  },
  P5_SLV_43: () => {
    const caj: Dil = { w: 2, t: "½ čaje" }, kon: Dil = { w: 2.2, t: "konvice" };
    const obe: Dil[][] = [[caj, caj, kon], [caj, kon]], cisla: Dil[][] = [[{ w: 2, t: "550" }, { w: 2, t: "550" }, kon], [{ w: 2, t: "550" }, kon]];
    return sestavDilky({
      nazev: "Dílky", plan: { jmena: ["Plná", "Potom"], sirka: 6.2, konce: ["1 500", "950"] },
      kroky: [
        { text: "Nahoře je plná konvice. Potom se polovina čaje vypila.", otazka: ["Oč je druhé vážení lehčí?", ["o polovinu čaje", "o všechen čaj", "o konvici"], "Konvice i druhá polovina čaje na váze zůstaly.", "Konvice na váze zůstala a s ní i druhá polovina čaje. Chybí jen polovina čaje."], stavy: [{ rady: obe }] },
        { text: "Rozdíl obou vážení je polovina čaje.", pocet: { l: "1 500 − 950", v: 550, poznamka: "polovina čaje", kde: { rady: [[{ ...caj, pryc: true }, caj, kon], [caj, kon]] }, po: { rady: cisla } } },
        { text: "Dole zbyla konvice a polovina čaje, dohromady 950 gramů.", pocet: { l: "950 − 550", v: 400, kde: { rady: [cisla[0], [{ ...cisla[1][0], pryc: true }, kon]], svorka: [1, 1] }, po: { rady: [cisla[0].map((d, i) => (i === 2 ? { ...d, t: "400" } : d)), [cisla[1][0], { ...kon, t: "400" }]] } } },
      ],
      ptaSe: "Kolik váží prázdná konvice?", odpoved: "Prázdná konvice váží 400 gramů.", zkouska: [sedi("2 · 550 = 1 100", "všechen čaj"), sedi("1 100 + 400 = 1 500", "plná konvice, sedí")],
      rada: "Zjisti, kolik váží polovina čaje, a odečti ji od druhého vážení.", pozor: "950 není prázdná konvice, je v ní ještě polovina čaje.",
    });
  },
  // ── leden 2027: podtéma Úlohy na dílky ──
  P5_DIL_01: () => nasobek({
    jmena: ["Volejbalové", "Fotbalové"], d: [1, 3], zname: "soucet", c: 24, ptame: 0,
    prvni: { text: "Fotbalových míčů je třikrát víc než volejbalových.", otazka: ["Kterých míčů je méně?", ["volejbalových", "fotbalových", "je jich stejně"], "Volejbalové míče budou jeden dílek.", "Fotbalových je víc. Jeden dílek budou volejbalové."] },
    dalsi: [{ text: "Kdyby volejbalových bylo 5, fotbalových by bylo 3 · 5 = 15.", otazka: ["Kolik dílků budou fotbalové?", ["3", "4", "2"], "Třikrát víc jsou 3 stejné dílky.", "Třikrát víc jsou přesně 3 stejné dílky."] }],
    pocitam: { text: "Na hřišti je 24 míčů. To jsou oba řádky.", otazka: ["Kolik je to dílků?", ["4", "3", "24"], "1 + 3 = 4.", "Patří sem i dílek za volejbalové míče: 1 + 3 = 4."] },
    jeden: "Čtyři stejné dílky jsou 24 míčů. Jeden dílek jsou volejbalové míče.", ptaSe: "Kolik jich je?", odpoved: "Volejbalových míčů je 6.",
    zkouska: [sedi("3 · 6 = 18", "fotbalové, třikrát víc"), sedi("6 + 18 = 24", "dohromady, sedí")], pozor: "Nestačí vydělit 24 třemi. Ke třem dílkům patří ještě dílek za volejbalové míče.",
  }),
  P5_DIL_02: () => nasobek({
    jmena: ["Červená", "Modrá"], d: [1, 4], zname: "rozdil", c: 15, ptame: 0,
    prvni: { text: "Modrá stuha je čtyřikrát delší než červená.", otazka: ["Která stuha je kratší?", ["červená", "modrá", "jsou stejné"], "Červená stuha bude jeden dílek.", "Modrá je delší. Jeden dílek bude červená."] },
    dalsi: [{ text: "Kdyby červená měřila 2 metry, modrá by měřila 4 · 2 = 8 metrů.", otazka: ["Kolik dílků bude modrá stuha?", ["4", "5", "3"], "Čtyřikrát delší jsou 4 stejné dílky.", "Čtyřikrát delší jsou přesně 4 stejné dílky."] }],
    pocitam: { text: "Modrá je delší o 15 metrů. To je kus, o který spodní řádek přečnívá.", otazka: ["Kolik je to dílků?", ["3", "4", "5"], "4 − 1 = 3. Jeden dílek mají obě stejný.", "Jeden dílek mají obě stuhy stejný. Navíc jsou 4 − 1 = 3 dílky."] },
    jeden: "Tři stejné dílky jsou 15 metrů. Jeden dílek je červená stuha.", ptaSe: "Kolik metrů měří?", odpoved: "Červená stuha měří 5 metrů.",
    zkouska: [sedi("4 · 5 = 20", "modrá, čtyřikrát delší"), sedi("20 − 5 = 15", "o 15 metrů delší, sedí")], pozor: "15 metrů není délka modré stuhy, je to rozdíl. Patří ke 3 dílkům, ne ke 4.",
  }),
  P5_DIL_03: () => nasobek({
    jmena: ["Malý", "Velký"], d: [1, 3], zname: "radek", c: 12, ptame: 0,
    prvni: { text: "Do velkého kbelíku se vejde třikrát víc než do malého.", otazka: ["Který kbelík bude jeden dílek?", ["malý", "velký", "oba"], "Do malého se vejde méně, bude jeden dílek.", "Začínáme tím, čeho je méně. Jeden dílek bude malý kbelík."] },
    dalsi: [{ text: "Kdyby se do malého vešly 2 litry, do velkého by se vešlo 3 · 2 = 6.", otazka: ["Kolik dílků bude velký kbelík?", ["3", "4", "2"], "Třikrát víc jsou 3 stejné dílky.", "Třikrát víc jsou přesně 3 stejné dílky."] }],
    pocitam: { text: "Do velkého kbelíku se vejde 12 litrů.", otazka: ["Kolik dílků je 12 litrů?", ["3", "4", "1"], "12 litrů je jen velký kbelík, ten má 3 dílky.", "12 litrů je jen velký kbelík, a ten má 3 dílky."] },
    jeden: "Tři stejné dílky jsou 12 litrů. Jeden dílek je malý kbelík.",
    potom: [{ text: "Do malého kbelíku se vejdou 4 litry a do velkého 12.", pocet: { l: "4 + 12", v: 16, kde: { rady: [N(1, "4"), N(3, "4")], celek: true }, po: { rady: [N(1, "4"), N(3, "4")], celek: true } } }],
    ptaSe: "Kolik litrů se vejde do obou dohromady?", odpoved: "Do obou kbelíků se vejde 16 litrů.",
    zkouska: [sedi("3 · 4 = 12", "velký, třikrát víc, sedí")], pozor: "Slovo třikrát tady nevede k násobení. 12 litrů už je ten větší kbelík, malý má méně.",
  }),
  P5_DIL_04: () => nasobek({
    jmena: ["Adam", "Bára", "Cyril"], d: [1, 1, 2], zname: "soucet", c: 40, ptame: 2,
    prvni: { text: "Adam a Bára mají stejně, Cyril má víc.", otazka: ["Kdo bude jeden dílek?", ["Adam", "Cyril", "všichni dohromady"], "Adamovy kaštany budou jeden dílek.", "Začínáme tím, kdo má méně. Jeden dílek bude Adam."] },
    dalsi: [
      { text: "Bára má stejně jako Adam.", otazka: ["Kolik dílků bude mít Bára?", ["1", "2", "3"], "Stejně, tedy také 1 dílek.", "Má stejně jako Adam, tedy také jen 1 dílek."] },
      { text: "Cyril má dvakrát víc než Adam.", otazka: ["Kolik dílků bude mít Cyril?", ["2", "3", "4"], "Dvakrát víc jsou 2 dílky.", "Porovnáváme jen s Adamem, ne s oběma. Jsou to 2 dílky."] },
    ],
    pocitam: { text: "Všichni tři nasbírali 40 kaštanů.", otazka: ["Kolik je to dílků?", ["4", "3", "2"], "1 + 1 + 2 = 4.", "Počítají se všechny tři řádky: 1 + 1 + 2 = 4."] },
    jeden: "Čtyři stejné dílky jsou 40 kaštanů. Spočítáme jeden.", krat: "Cyril má 2 dílky po 10 kaštanech.", ptaSe: "Kolik kaštanů má Cyril?", odpoved: "Cyril má 20 kaštanů.",
    zkouska: [sedi("10 + 10 + 20 = 40", "dohromady, sedí")], pozor: "Jeden dílek je Adam. Úloha se ptá na Cyrila, ten má dílky dva.",
  }),
  P5_DIL_05: () => nasobek({
    jmena: ["Kratší", "Delší"], d: [1, 2], zname: "soucet", c: 27, ptame: 1,
    prvni: { text: "Jeden kus provazu je dvakrát delší než druhý.", otazka: ["Který kus bude jeden dílek?", ["kratší", "delší", "celý provaz"], "Kratší kus bude jeden dílek.", "Začínáme tím, čeho je méně. Jeden dílek bude kratší kus."] },
    dalsi: [{ text: "Kdyby kratší měřil 4 metry, delší by měřil 8.", otazka: ["Kolik dílků bude delší kus?", ["2", "3", "1"], "Dvakrát delší jsou 2 stejné dílky.", "Dvakrát delší jsou přesně 2 stejné dílky."] }],
    pocitam: { text: "Celý provaz měří 27 metrů.", otazka: ["Kolik je to dílků?", ["3", "2", "4"], "1 + 2 = 3.", "Celý provaz jsou oba kusy: 1 + 2 = 3 dílky."] },
    jeden: "Tři stejné dílky jsou 27 metrů. Spočítáme jeden.", krat: "Delší kus má 2 dílky po 9 metrech.", ptaSe: "Kolik metrů měří?", odpoved: "Delší kus měří 18 metrů.",
    zkouska: [sedi("9 + 18 = 27", "celý provaz, sedí")], pozor: "Dva kusy nejsou stejné, proto provaz nepůlíme. Jsou to tři stejné dílky.",
  }),
  P5_DIL_06: () => nasobek({
    jmena: ["Ota", "Nela"], d: [2, 3], zname: "soucet", c: 45, ptame: 1,
    prvni: { text: "Nela má o polovinu víc známek než Ota.", otazka: ["Z čeho se bere ta polovina?", ["z Otových známek", "z Neliných známek", "ze všech známek"], "Otovy známky rozdělíme na dvě poloviny, to jsou 2 dílky.", "Porovnáváme s Otou, proto půlíme jeho známky. Budou to 2 dílky."] },
    dalsi: [{ text: "Kdyby Ota měl 10 známek, Nela by měla 10 + 5 = 15.", otazka: ["Kolik dílků bude mít Nela?", ["3", "4", "1"], "Stejně jako Ota a ještě polovina: 2 + 1 = 3.", "Stejně jako Ota jsou 2 dílky a polovina navíc je 1 dílek: 2 + 1 = 3."] }],
    pocitam: { text: "Dohromady mají 45 známek.", otazka: ["Kolik je to dílků?", ["5", "3", "2"], "2 + 3 = 5.", "Počítají se oba řádky: 2 + 3 = 5 dílků."] },
    jeden: "Pět stejných dílků je 45 známek. Spočítáme jeden.", krat: "Nela má 3 dílky po 9 známkách.", ptaSe: "Kolik známek má Nela?", odpoved: "Nela má 27 známek.",
    zkouska: [sedi("2 · 9 = 18", "Ota"), sedi("18 + 9 = 27", "o polovinu víc"), sedi("18 + 27 = 45", "dohromady, sedí")], pozor: "O polovinu víc není dvakrát víc. K Otovým dvěma dílkům přibude jen jeden.",
  }),
  P5_DIL_07: () => nasobek({
    jmena: ["1. autobus", "2. autobus"], d: [3, 2], zname: "soucet", c: 75, ptame: 1,
    prvni: { text: "Ve druhém autobuse jede o třetinu míň lidí než v prvním.", otazka: ["Z čeho se bere ta třetina?", ["z prvního autobusu", "z druhého autobusu", "ze všech lidí"], "První autobus rozdělíme na třetiny, to jsou 3 dílky.", "Porovnáváme s prvním autobusem, ten rozdělíme na 3 dílky."] },
    dalsi: [{ text: "Kdyby v prvním jelo 30 lidí, ve druhém by jelo 30 − 10 = 20.", otazka: ["Kolik dílků bude druhý autobus?", ["2", "1", "4"], "O jednu třetinu míň: 3 − 1 = 2.", "Ze tří dílků jeden ubude: 3 − 1 = 2."] }],
    pocitam: { text: "V obou autobusech jede 75 lidí.", otazka: ["Kolik je to dílků?", ["5", "3", "2"], "3 + 2 = 5.", "Počítají se oba autobusy: 3 + 2 = 5 dílků."] },
    jeden: "Pět stejných dílků je 75 lidí. Spočítáme jeden.", krat: "Druhý autobus má 2 dílky po 15 lidech.", ptaSe: "Kolik lidí v něm jede?", odpoved: "Ve druhém autobuse jede 30 lidí.",
    zkouska: [sedi("3 · 15 = 45", "první autobus"), sedi("45 − 15 = 30", "o třetinu míň"), sedi("45 + 30 = 75", "dohromady, sedí")], pozor: "O třetinu míň neznamená třetina. Dva dílky ze tří zůstaly.",
  }),
  P5_DIL_08: () => sestavDilky({
    nazev: "Dílky", plan: { jmena: ["Pátek", "Sobota"], sirka: 5 },
    kroky: [
      { text: "V sobotu přišlo o čtvrtinu víc lidí než v pátek.", otazka: ["Z čeho se bere ta čtvrtina?", ["z pátku", "ze soboty", "z obou dnů"], "Pátek rozdělíme na čtvrtiny, to jsou 4 dílky.", "Porovnáváme s pátkem, proto na čtvrtiny dělíme pátek. Budou to 4 dílky."], stavy: [{ rady: [N(4), []] }] },
      { text: "Kdyby v pátek přišlo 40 lidí, v sobotu by jich přišlo 40 + 10 = 50.", otazka: ["Kolik dílků bude sobota?", ["5", "4", "8"], "Stejně jako v pátek a ještě čtvrtina: 4 + 1 = 5.", "Stejně jako v pátek jsou 4 dílky a čtvrtina navíc je 1 dílek: 4 + 1 = 5."], stavy: [{ rady: [N(4), N(5)] }] },
      { text: "V sobotu přišlo o 60 lidí víc.", otazka: ["Kolik dílků je 60 lidí?", ["1", "4", "5"], "5 − 4 = 1. Navíc je přesně jeden dílek.", "60 je jen to, co má sobota navíc: 5 − 4 = 1 dílek."], stavy: [{ rady: [N(4), N(5)], svorka: [4, 4], dole: { t: "1 dílek = 60" } }, { rady: [N(4, "60"), N(5, "60")] }] },
      { text: "Sobota má 5 dílků po 60 lidech.", pocet: { l: "5 · 60", v: 300, kde: { rady: [N(4, "60"), N(5, "60")], ptame: 1 }, po: { rady: [N(4, "60"), N(5, "60")], ptame: 1 } } },
    ],
    ptaSe: "Kolik lidí přišlo v sobotu?", odpoved: "V sobotu přišlo 300 lidí.",
    zkouska: [sedi("4 · 60 = 240", "pátek"), sedi("300 − 240 = 60", "o 60 víc, sedí")], rada: "Zkontroluj, kolik dílků má sobota navíc. Tolik je těch 60 lidí.", pozor: "60 lidí je čtvrtina pátku, ne celý pátek.",
  }),
  P5_DIL_09: () => {
    const r = (t?: string, pryc?: boolean): Dil[][] => [N(1, t), [...N(2, t), { w: 0.6, navic: true, t: "3", pryc }]];
    return sestavDilky({
      nazev: "Dílky", plan: { jmena: ["Hugo", "Tereza"], sirka: 2.6 },
      kroky: [
        { text: "Tereza má dvakrát víc pastelek než Hugo a k tomu ještě 3.", otazka: ["Kdo bude jeden dílek?", ["Hugo", "Tereza", "oba dohromady"], "Hugo má méně, bude jeden dílek.", "Tereza má víc. Jeden dílek bude Hugo."], stavy: [{ rady: [N(1), []] }] },
        { text: "Kdyby Hugo měl 10 pastelek, Tereza by měla 20 a ještě 3.", otazka: ["Jak nakreslíme Terezu?", ["dva dílky a k tomu 3", "pět dílků", "tři dílky"], "Dva stejné dílky a k tomu kousek 3.", "Dvakrát víc jsou 2 dílky. Ty 3 pastelky navíc jsou jen malý kousek, ne dílky."], stavy: [{ rady: r() }] },
        { text: "Dohromady mají 39 pastelek. To jsou tři stejné dílky a kousek navíc.", otazka: ["Kolik zbude na tři stejné dílky?", ["36", "39", "42"], "Co je navíc, škrtneme: 39 − 3 = 36.", "Kousek 3 do stejných dílků nepatří. Škrtni ho: 39 − 3 = 36."],
          stavy: [{ rady: r(), celek: true, dole: { t: "dohromady 39" } }, { rady: r(undefined, true), celek: true, dole: { t: "39 − 3 = 36" } }], radky: [{ vypocet: "39 − 3 = 36", poznamka: "bez kousku navíc" }] },
        { text: "Zbyly tři stejné dílky, dohromady 36 pastelek. Jeden dílek má Hugo.", pocet: { l: "36 : 3", v: 12, kde: { rady: r(undefined, true) }, po: { rady: r("12", true), ptame: 0 } } },
      ],
      ptaSe: "Kolik pastelek má Hugo?", odpoved: "Hugo má 12 pastelek.",
      zkouska: [sedi("2 · 12 + 3 = 27", "Tereza"), sedi("12 + 27 = 39", "dohromady, sedí")], rada: "Zkontroluj, jestli jsou dílky, které dělíš, opravdu stejné.", pozor: "Nejdřív odečti 3 pastelky navíc a teprve potom děl třemi.",
    });
  },
  P5_DIL_10: () => {
    const r = (t?: string): Dil[][] => [N(1, t), N(3, t)];
    return sestavDilky({
      nazev: "Dílky", plan: { jmena: ["Dan", "Lukáš + 4"], sirka: 3 },
      kroky: [
        { text: "Představ si, že Lukáš ty 4 kuličky dostal. Potom by měl přesně třikrát víc než Dan.", otazka: ["Kdo bude jeden dílek?", ["Dan", "Lukáš", "oba dohromady"], "Dan má méně, bude jeden dílek.", "Lukáš by měl víc. Jeden dílek bude Dan."], stavy: [{ rady: [N(1), []] }] },
        { text: "Lukáš i s těmi 4 kuličkami má třikrát víc než Dan.", otazka: ["Kolik dílků to bude?", ["3", "4", "2"], "Třikrát víc jsou 3 stejné dílky.", "Třikrát víc jsou přesně 3 stejné dílky."], stavy: [{ rady: r() }] },
        { text: "Dohromady mají 36 kuliček, ale na obrázku má Lukáš ještě 4 navíc.", otazka: ["Kolik kuliček je na obrázku?", ["40", "36", "32"], "Přidali jsme 4 kuličky: 36 + 4 = 40.", "Lukášovi jsme 4 kuličky přidali, proto je jich víc: 36 + 4 = 40."], stavy: [{ rady: r(), celek: true, dole: { t: "36 + 4 = 40" } }], radky: [{ vypocet: "36 + 4 = 40", poznamka: "i s přidanými kuličkami" }] },
        { text: "Čtyři stejné dílky jsou 40 kuliček. Jeden dílek má Dan.", pocet: { l: "40 : 4", v: 10, kde: { rady: r(), celek: true }, po: { rady: r("10"), ptame: 0 } } },
      ],
      ptaSe: "Kolik kuliček má Dan?", odpoved: "Dan má 10 kuliček.",
      zkouska: [sedi("36 − 10 = 26", "Lukáš"), sedi("26 + 4 = 30", "kdyby měl o 4 víc"), sedi("3 · 10 = 30", "třikrát víc než Dan, sedí")], rada: "Zkontroluj, kolik kuliček je dohromady, když Lukášovi 4 přidáš.", pozor: "Lukáš ty 4 kuličky ve skutečnosti nemá. Když je přidáš jemu, přidej je i do součtu.",
    });
  },
  P5_DIL_11: () => {
    const r = (t?: string): Dil[][] => [N(3, t), N(1, t)];
    return sestavDilky({
      nazev: "Dílky", plan: { jmena: ["1. krabice", "2. krabice"], sirka: 3 },
      kroky: [
        { text: "V první krabici je třikrát víc knih než ve druhé.", otazka: ["Kolik dílků bude první krabice?", ["3", "1", "4"], "Druhá bude 1 dílek, první 3 dílky.", "Třikrát víc jsou 3 dílky. Jeden dílek bude druhá krabice."], stavy: [{ rady: r() }] },
        { text: "Přendáme knihy tak, aby v obou krabicích bylo stejně.", otazka: ["Kolik dílků bude potom v každé?", ["2", "3", "1"], "Dílky jsou 4 a krabice dvě, v každé budou 2.", "Dohromady jsou 4 dílky. Do dvou krabic vyjdou po dvou."], stavy: [{ rady: [[{}, {}, { pryc: true }], [{}, { navic: true }]] }] },
        { text: "Z první krabice jsme přendali 8 knih.", otazka: ["Kolik dílků je 8 knih?", ["1", "2", "3"], "Ze tří dílků zbyly dva, přesunul se jeden.", "V první byly 3 dílky a zbyly 2. Přesunul se tedy 1 dílek."], stavy: [{ rady: [[{}, {}, { pryc: true }], [{}, { navic: true, t: "8" }]], svorka: [1, 1], dole: { t: "1 dílek = 8" } }, { rady: r("8") }] },
        { text: "Na začátku byly v první krabici 3 dílky po 8 knihách.", pocet: { l: "3 · 8", v: 24, kde: { rady: r("8"), ptame: 0 }, po: { rady: r("8"), ptame: 0 } } },
      ],
      ptaSe: "Kolik knih v ní bylo?", odpoved: "V první krabici je 24 knih.",
      zkouska: [sedi("24 − 8 = 16", "první krabice po přendání"), sedi("8 + 8 = 16", "druhá krabice, sedí")], rada: "Zkontroluj, kolik dílků se přesunulo, aby byly řádky stejné.", pozor: "Osm knih není celý rozdíl. V jedné krabici ubudou a ve druhé přibudou.",
    });
  },
  P5_DIL_12: () => nasobek({
    jmena: ["První", "Druhý", "Třetí"], d: [1, 2, 4], zname: "soucet", c: 84, ptame: 2,
    prvni: { text: "Druhý kus je delší než první a třetí je ještě delší.", otazka: ["Který kus je nejkratší?", ["první", "druhý", "třetí"], "První kus bude jeden dílek.", "Nejkratší je první kus. Ten bude jeden dílek."] },
    dalsi: [
      { text: "Druhý kus je dvakrát delší než první.", otazka: ["Kolik dílků bude druhý kus?", ["2", "3", "4"], "Dvakrát delší jsou 2 dílky.", "Dvakrát delší jsou přesně 2 dílky."] },
      { text: "Třetí kus je dvakrát delší než druhý.", otazka: ["Kolik dílků bude třetí kus?", ["4", "2", "3"], "Dvakrát 2 dílky jsou 4 dílky.", "Porovnáváme s druhým, ne s prvním: 2 · 2 = 4 dílky."] },
    ],
    pocitam: { text: "Celý prut měřil 84 cm.", otazka: ["Kolik je to dílků?", ["7", "4", "6"], "1 + 2 + 4 = 7.", "Počítají se všechny tři kusy: 1 + 2 + 4 = 7 dílků."] },
    jeden: "Sedm stejných dílků je 84 cm. Spočítáme jeden.", krat: "Třetí kus má 4 dílky po 12 cm.", ptaSe: "Kolik centimetrů měří nejdelší kus?", odpoved: "Nejdelší kus měří 48 cm.",
    zkouska: [sedi("12 + 24 + 48 = 84", "celý prut, sedí")], pozor: "Třetí kus se porovnává s druhým, ne s prvním.",
  }),
  P5_DIL_13: () => {
    const r = (t?: string, pryc?: boolean): Dil[][] => [N(1, t), [...N(1, t), { w: 0.7, navic: true, t: "12", pryc }], N(3, t)];
    return sestavDilky({
      nazev: "Dílky", plan: { jmena: ["Větrníky", "Laskonky", "Věnečky"], sirka: 3 }, viceOtazek: true,
      kroky: [
        { text: "Laskonky i věnečky se porovnávají s větrníky.", otazka: ["Co bude jeden dílek?", ["větrníky", "laskonky", "věnečky"], "Větrníků je nejméně, budou jeden dílek.", "Laskonek i věnečků je víc než větrníků. Jeden dílek budou větrníky."], stavy: [{ rady: [N(1), [], []] }] },
        { text: "Věnečků je třikrát víc než větrníků a laskonek o 12 víc.", otazka: ["Jak nakreslíme laskonky?", ["dílek a k tomu 12", "12 dílků", "dva dílky"], "Stejný dílek jako větrníky a k tomu kousek 12.", "O 12 víc znamená stejný dílek a k němu kousek 12."], stavy: [{ rady: r() }] },
        { text: "Všech zákusků je 112. To je pět stejných dílků a kousek navíc.", otazka: ["Kolik zbude na pět stejných dílků?", ["100", "112", "124"], "Co je navíc, škrtneme: 112 − 12 = 100.", "Kousek 12 do stejných dílků nepatří. Škrtni ho: 112 − 12 = 100."],
          stavy: [{ rady: r(), celek: true, dole: { t: "dohromady 112" } }, { rady: r(undefined, true), celek: true, dole: { t: "112 − 12 = 100" } }], radky: [{ vypocet: "112 − 12 = 100", poznamka: "bez kousku navíc" }] },
        { text: "Zbylo pět stejných dílků, dohromady 100 zákusků. Jeden dílek jsou větrníky.", pocet: { l: "100 : 5", v: 20, kde: { rady: r(undefined, true) }, po: { rady: r("20"), ptame: 0 } } },
      ],
      ptaSe: "Kolik prodala větrníků?", odpoved: "Větrníků bylo 20. Laskonky i věnečky teď spočítáš z obrázku.",
      zkouska: [sedi("20 + 12 = 32", "laskonky"), sedi("3 · 20 = 60", "věnečky"), sedi("20 + 32 + 60 = 112", "dohromady, sedí")], rada: "Zkontroluj, jestli jsou dílky, které dělíš, opravdu stejné.", pozor: "Nejdřív odečti 12 laskonek navíc a teprve potom děl pěti.",
    });
  },
  P5_DIL_16: () => {
    const r = (t?: string): Dil[][] => [N(2, t), N(3, t), N(6, t)];
    return sestavDilky({
      nazev: "Dílky", plan: { jmena: ["Adéla", "Břeťa", "Celá kniha"], sirka: 6 }, vyber: true,
      kroky: [
        { text: "Adéla přečetla třetinu knihy. Celou knihu nakreslíme jako 6 dílků, ať jdou dobře dělit.", otazka: ["Kolik dílků přečetla Adéla?", ["2", "3", "1"], "Třetina ze 6 dílků jsou 2 dílky.", "Třetina ze 6 je 6 : 3 = 2 dílky."], pred: { rady: [[], [], N(6)] }, stavy: [{ rady: [N(2), [], N(6)] }] },
        { text: "Břeťa přečetl o polovinu víc stran než Adéla.", otazka: ["Kolik dílků přečetl Břeťa?", ["3", "4", "5"], "Dva dílky a ještě polovina z nich: 2 + 1 = 3.", "Polovina se bere z Adéliných dvou dílků, to je 1 dílek: 2 + 1 = 3."], stavy: [{ rady: r() }] },
        { text: "Cyril knihu dočetl, přečetl tedy celou. To je o 90 stran víc než Břeťa.", otazka: ["Kolik dílků je 90 stran?", ["3", "6", "2"], "Celá kniha má 6 dílků, Břeťa 3: 6 − 3 = 3.", "Porovnej celou knihu s Břeťou: 6 − 3 = 3 dílky."], stavy: [{ rady: r(), svorka: [3, 5], dole: { t: "3 dílky = 90" } }] },
        { text: "Tři stejné dílky jsou 90 stran. Spočítáme jeden.", pocet: { l: "90 : 3", v: 30, poznamka: "jeden dílek", kde: { rady: r(), svorka: [3, 5] }, po: { rady: r("30") } } },
        { text: "Celá kniha má 6 dílků po 30 stranách.", pocet: { l: "6 · 30", v: 180, kde: { rady: r("30"), ptame: 2 }, po: { rady: r("30"), ptame: 2 } } },
      ],
      ptaSe: "Kolik stran má celá kniha?", odpoved: "Kniha má 180 stran.",
      zkouska: [sedi("2 · 30 = 60", "Adéla, třetina knihy"), sedi("3 · 30 = 90", "Břeťa, o polovinu víc"), sedi("180 − 90 = 90", "Cyril o 90 víc, sedí")], rada: "Zkontroluj, s kým se Cyril porovnává a kolik dílků mu k celé knize přidáš.", pozor: "90 stran je rozdíl mezi celou knihou a Břeťou, ne mezi Břeťou a Adélou.",
    });
  },
  P5_DIL_17: () => nasobek({
    jmena: ["Králík", "Kočka", "Pes"], d: [1, 2, 6], zname: "rozdil", c: 10, ptame: 0, viceOtazek: true,
    prvni: { text: "Kočka je těžší než králík a pes je těžší než kočka.", otazka: ["Kdo je nejlehčí?", ["králík", "kočka", "pes"], "Králík bude jeden dílek.", "Nejlehčí je králík. Ten bude jeden dílek."] },
    dalsi: [
      { text: "Kočka váží dvakrát víc než králík.", otazka: ["Kolik dílků bude kočka?", ["2", "3", "1"], "Dvakrát víc jsou 2 dílky.", "Dvakrát víc jsou přesně 2 dílky."] },
      { text: "Pes váží třikrát víc než kočka.", otazka: ["Kolik dílků bude pes?", ["6", "3", "5"], "Třikrát 2 dílky je 6 dílků.", "Porovnáváme s kočkou, ta má 2 dílky: 3 · 2 = 6."] },
    ],
    pocitam: { text: "Pes je o 10 kg těžší než králík.", otazka: ["Kolik je to dílků?", ["5", "6", "4"], "6 − 1 = 5. Jeden dílek mají oba stejný.", "Porovnej psa s králíkem: 6 − 1 = 5 dílků."] },
    jeden: "Pět stejných dílků je 10 kg. Jeden dílek je králík.", ptaSe: "Kolik kilogramů váží králík?", odpoved: "Králík váží 2 kg. Psa i kočku teď spočítáš z dílků.",
    zkouska: [sedi("6 · 2 = 12", "pes"), sedi("12 − 2 = 10", "o 10 kg těžší, sedí")], pozor: "10 kg není hmotnost psa, je to rozdíl. Patří k 5 dílkům, ne k 6.",
  }),
  P5_DIL_18: () => {
    const r = (t?: string): Dil[][] => [N(4, t), N(3, t), N(2, t)];
    return sestavDilky({
      nazev: "Dílky", plan: { jmena: ["Ovce", "Krávy", "Kozy"], sirka: 4 }, viceOtazek: true,
      kroky: [
        { text: "Krávy i kozy se porovnávají s ovcemi. Potřebujeme čtvrtinu i polovinu.", otazka: ["Na kolik dílků ovce rozdělíme?", ["na 4", "na 3", "na 5"], "Ze 4 dílků jde udělat čtvrtina i polovina.", "Ze 4 dílků je čtvrtina 1 dílek a polovina 2 dílky."], stavy: [{ rady: [N(4), [], []] }] },
        { text: "Krav je o čtvrtinu míň než ovcí.", otazka: ["Kolik dílků budou krávy?", ["3", "1", "4"], "Ze 4 dílků jeden ubude: 4 − 1 = 3.", "O čtvrtinu míň neznamená čtvrtina: 4 − 1 = 3 dílky."], stavy: [{ rady: [N(4), N(3), []] }] },
        { text: "Koz je polovina z počtu ovcí.", otazka: ["Kolik dílků budou kozy?", ["2", "3", "1"], "Polovina ze 4 dílků jsou 2 dílky.", "Polovina ze 4 dílků je 4 : 2 = 2."], stavy: [{ rady: r() }] },
        { text: "Krav je o 5 víc než koz.", otazka: ["Kolik dílků je 5 zvířat?", ["1", "2", "5"], "3 − 2 = 1. Je to přesně jeden dílek.", "Krávy mají 3 dílky a kozy 2, rozdíl je 3 − 2 = 1 dílek."], stavy: [{ rady: r(), ptame: 1, dole: { t: "1 dílek = 5" } }, { rady: r("5") }] },
        { text: "Ovce mají 4 dílky po 5 zvířatech.", pocet: { l: "4 · 5", v: 20, kde: { rady: r("5"), ptame: 0 }, po: { rady: r("5"), ptame: 0 } } },
      ],
      ptaSe: "Kolik je na louce ovcí?", odpoved: "Ovcí je 20. Další otázky spočítáš ze stejných dílků.",
      zkouska: [sedi("3 · 5 = 15", "krávy"), sedi("2 · 5 = 10", "kozy"), sedi("15 − 10 = 5", "krav o 5 víc, sedí")], rada: "Zkontroluj, o kolik dílků mají krávy víc než kozy.", pozor: "Čtvrtina i polovina se berou z ovcí, ne z krav.",
    });
  },
  P5_DIL_19: () => nasobek({
    jmena: ["3 dětské", "2 dospělé"], d: [3, 4], zname: "soucet", c: 560, ptame: 0, viceOtazek: true,
    prvni: { text: "Dětská vstupenka je levnější, bude jeden dílek. Rodina koupila 3 pro děti.", otazka: ["Kolik dílků stojí 3 dětské vstupenky?", ["3", "1", "6"], "Každá je jeden dílek, dohromady 3.", "Každá dětská vstupenka je jeden dílek, tři jsou 3 dílky."] },
    dalsi: [{ text: "Vstupenka pro dospělého stojí dvakrát víc, tedy 2 dílky. Rodina koupila 2.", otazka: ["Kolik dílků stojí obě dohromady?", ["4", "2", "3"], "Dvě vstupenky po 2 dílcích: 2 · 2 = 4.", "Jedna stojí 2 dílky a jsou dvě: 2 · 2 = 4."] }],
    pocitam: { text: "Za všechny vstupenky rodina zaplatila 560 korun.", otazka: ["Kolik je to dílků?", ["7", "5", "4"], "3 + 4 = 7.", "Počítají se oba řádky: 3 + 4 = 7 dílků."] },
    // ptáme se na jeden dílek, ne na celý řádek
    potom: [], jeden: "Sedm stejných dílků je 560 korun. Jeden dílek je dětská vstupenka.", ptaSe: "Kolik korun stojí?", odpoved: "Vstupenka pro dítě stojí 80 korun. Další otázky spočítáš z ní.",
    zkouska: [sedi("3 · 80 = 240", "děti"), sedi("4 · 80 = 320", "dospělí"), sedi("240 + 320 = 560", "dohromady, sedí")], pozor: "Nestačí vydělit 560 pěti, vstupenky nestojí stejně.",
  }),
  P5_DIL_20: () => nasobek({
    jmena: ["2. zbytek", "1. zbytek"], d: [1, 3], zname: "rozdil", c: 30, ptame: 0, viceOtazek: true,
    prvni: { text: "Z prvního pásku jsme odstřihli 10 cm, z druhého 40 cm. Pásky byly na začátku stejné.", otazka: ["Který zbytek je kratší?", ["z druhého pásku", "z prvního pásku", "jsou stejné"], "Zbytek druhého bude jeden dílek.", "Z druhého jsme odstřihli víc, jeho zbytek je kratší. Bude to jeden dílek."] },
    dalsi: [{ text: "Zbytek prvního pásku je třikrát delší.", otazka: ["Kolik dílků to bude?", ["3", "4", "2"], "Třikrát delší jsou 3 stejné dílky.", "Třikrát delší jsou přesně 3 stejné dílky."] }],
    pocitam: { text: "Z druhého pásku jsme odstřihli o 40 − 10 = 30 cm víc. O tolik se zbytky liší.", otazka: ["Kolik dílků je 30 cm?", ["2", "3", "4"], "3 − 1 = 2. Jeden dílek mají oba stejný.", "Jeden dílek mají oba zbytky stejný, navíc jsou 3 − 1 = 2 dílky."] },
    jeden: "Dva stejné dílky jsou 30 cm. Jeden dílek je zbytek druhého pásku.", ptaSe: "Kolik centimetrů měří?", odpoved: "Zbytek druhého pásku měří 15 cm. Další otázky spočítáš z něj.",
    zkouska: [sedi("3 · 15 = 45", "zbytek prvního"), sedi("45 + 10 = 55", "celý první pásek"), sedi("15 + 40 = 55", "celý druhý pásek, sedí")], pozor: "30 cm není délka zbytku. Je to rozdíl mezi zbytky, tedy 2 dílky.",
  }),
};

/** Úlohy, které mají scénář s dílky (pro testy). */
export const ULOHY_S_DILKY = Object.keys(SCENARE);
export const scenarSlovniDilky = (id: string): Scenar | null => SCENARE[id]?.() ?? null;
