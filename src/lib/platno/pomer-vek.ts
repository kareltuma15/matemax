import type { Scenar } from "./typy";
import { obrazDilku, type Dil, type KrokDilku, type Plan, type Stav, type ZadaniScenare } from "./dilky";
import { obrazPasku } from "./procenta";
import { CESTA, cz, dilku, jine, km, overeny, pocet, silnice, sklon, slozit, svorka, velke, type Vysledek } from "./pohyb-prace";

/**
 * Slovní úlohy 9. třídy: poměr, měřítko, věk a úlohy „dohromady / o kolik víc“. Poměr jsou stejné dílky, měřítko dvojice
 * řádků mapa–terén, věk a součty pásky s x, pod kterými vzniká rovnice. Úlohy jsou zapsané podle id (ULOHY dole).
 */
type Popis = Omit<ZadaniScenare, "plan">;
export const dilky = (plan: Plan, z: Popis): Vysledek => slozit(plan, { ...z, obraz: z.obraz ?? obrazDilku });
export const N = (n: number, t?: string): Dil[] => Array.from({ length: n }, () => (t ? { t } : {}));
export const let_ = (n: number) => sklon(n, "rok", "roky", "let");

// ── poměr ───────────────────────────────────────────────────────────────────
interface Pomer {
  jmena: string[]; d: number[];
  /** Známé číslo: celek, nebo řádek [index, hodnota]. */
  celek?: number; radek?: [number, number];
  /** Na který řádek se úloha ptá, nebo rozdíl dvou řádků. */
  ptame?: number; rozdil?: [number, number];
  j?: string; vice?: boolean; ptaSe: string; odpoved: string;
  /** Co je celek („celá směs“). */
  co?: string; uvod?: KrokDilku;
}
function pomer(u: Pomer): Vysledek {
  const soucet = u.d.reduce((a, b) => a + b, 0), m = u.radek ? u.d[u.radek[0]] : soucet, c = u.radek?.[1] ?? u.celek!, x = c / m, t = (n: number) => `${cz(n)}${u.j ? ` ${u.j}` : ""}`;
  const k = u.rozdil ? u.d[u.rozdil[0]] - u.d[u.rozdil[1]] : u.d[u.ptame!], v = k * x;
  const rady = (p?: string) => u.d.map((n) => N(n, p)), oznac: Partial<Stav> = u.radek ? {} : { celek: true };
  // u rozdílu jsou dílky navíc červeně
  const konec = (p?: string): Dil[][] => (u.rozdil ? u.d.map((n, r) => N(n, p).map((d, i) => (r === u.rozdil![0] && i >= u.d[u.rozdil![1]] ? { ...d, navic: true } : d))) : rady(p));
  const ram: Partial<Stav> = u.rozdil ? {} : { ptame: u.ptame };
  const popis = Math.max(...u.d) * String(cz(x)).length > 24 ? undefined : cz(x);
  return dilky({ jmena: u.jmena, sirka: Math.max(...u.d) }, {
    nazev: "Poměr po dílcích", viceOtazek: u.vice, kroky: [
      ...(u.uvod ? [u.uvod] : []),
      { text: `Poměr ${u.d.join(" : ")} znamená stejně velké dílky: ${u.jmena.map((n, i) => `${n} ${u.d[i]}`).join(", ")}.`, stavy: [{ rady: rady() }] },
      u.radek
        ? { text: `Ze zadání víš: ${u.jmena[u.radek[0]]} … ${t(c)}.`, otazka: ["Kolik dílků to je?", jine(dilku(m), dilku(soucet), dilku(u.d[u.ptame!])), `Řádek ${u.jmena[u.radek[0]]} má ${dilku(m)}.`, `Podívej se na řádek ${u.jmena[u.radek[0]]}. Má ${dilku(m)}.`], stavy: [{ rady: rady(), ptame: u.radek[0], dole: { t: `${dilku(m)} = ${t(c)}` } }] }
        : { text: `${velke(u.co ?? "celek")} je ${t(c)}.`, otazka: ["Kolik dílků to je?", jine(dilku(soucet), dilku(Math.max(...u.d)), dilku(u.d.length)), `${u.d.join(" + ")} = ${soucet}.`, `Patří sem dílky ze všech řádků: ${u.d.join(" + ")} = ${soucet}.`], stavy: [{ rady: rady(), celek: true, dole: { t: `${dilku(soucet)} = ${t(c)}` } }], radky: [{ vypocet: `${u.d.join(" + ")} = ${dilku(soucet)}`, poznamka: "všechny dílky" }] },
      { text: "Dílky jsou stejné, takže stačí dělit.", pocet: pocet(`${cz(c)} : ${m}`, t(x), { rady: rady(), ...oznac }, { rady: rady(popis), ...(popis ? {} : { dole: { t: `1 dílek = ${t(x)}` } }) }, "jeden dílek") },
      u.rozdil
        ? { text: `${velke(u.jmena[u.rozdil[0]])} má o ${dilku(k)} víc než ${u.jmena[u.rozdil[1]]}.`, pocet: pocet(`${k} · ${cz(x)}`, t(v), { rady: konec(popis) }) }
        : { text: `${velke(u.jmena[u.ptame!])}: ${dilku(k)}.`, pocet: pocet(`${k} · ${cz(x)}`, t(v), { rady: rady(popis), ...ram }) },
    ],
    ptaSe: u.ptaSe, odpoved: `${u.odpoved} ${t(v)}.`, zkouska: [u.radek ? { vypocet: `${cz(x)} · ${m} = ${cz(c)}`, poznamka: "kontrola: známé číslo" } : { vypocet: `${soucet} · ${cz(x)} = ${cz(c)}`, poznamka: "kontrola: celek" }],
    rada: u.radek ? "Zjisti, kolik je jeden dílek. Známé číslo vyděl jeho počtem dílků." : "Sečti všechny dílky a celek tím vyděl. Dostaneš jeden dílek.",
    pozor: u.radek ? "Dělí se počtem dílků známého řádku, ne všemi dílky." : `Celek se nedělí číslem ${Math.max(...u.d)}, ale všemi dílky dohromady (${soucet}).`,
  });
}

/** Zkrácení poměru: a : b, společný dělitel s. */
function zkrat(a: number, b: number, s: number, ja: string, jb: string, uvod: string): Vysledek {
  const rady = (t?: string): Dil[][] => [N(a / s, t), N(b / s, t)], cele: Dil[][] = [[{ w: a / s, t: cz(a) }], [{ w: b / s, t: cz(b) }]];
  const spatny = [2, 3, 4, 5, 7].find((x) => a % x || b % x)!;
  return dilky({ jmena: [ja, jb], sirka: Math.max(a, b) / s }, {
    nazev: "Poměr v základním tvaru", kroky: [
      { text: uvod, stavy: [{ rady: cele }] },
      { text: "Obě čísla rozděl na stejně velké dílky, co největší.", otazka: [`Jaké největší číslo dělí ${a} i ${b}?`, jine(String(s), String(s === 3 ? 1 : s / 2), String(spatny === s ? s * 2 : s * 2)), `${a} : ${s} i ${b} : ${s} vyjde beze zbytku.`, `Zkus násobilku čísla ${s}: patří do ní ${a} i ${b}.`], stavy: [{ rady: rady(String(s)) }] },
      { text: "Spočítej dílky v každém řádku, pořadí nech stejné jako v zadání.", pocet: pocet(`${a} : ${b}`, `${a / s} : ${b / s}`, { rady: rady(String(s)) }) },
    ],
    ptaSe: "Jak vypadá zkrácený poměr?", odpoved: `V základním tvaru je poměr ${a / s} : ${b / s}.`, zkouska: [{ vypocet: `${a / s} · ${s} = ${a}`, poznamka: "kontrola" }, { vypocet: `${b / s} · ${s} = ${b}`, poznamka: "kontrola" }],
    rada: `Obě čísla vyděl stejným číslem. Zkus ${s}.`, pozor: "Obě čísla se dělí stejným číslem a pořadí se nesmí prohodit.",
  });
}

const prestup = (): Vysledek => {
  const pl: Dil = { w: 0.6, t: "+ 3", navic: true }, kon: Dil = { w: 0.6, t: "2", pryc: true };
  return dilky({ jmena: ["chlapci", "dívky"], sirka: 3 }, {
    nazev: "Poměr po změně", kroky: [
      { text: "Poměr 2 : 3 znamená stejně velké dílky. Kolik žáků je v jednom, zatím nevíš.", stavy: [{ rady: [N(2, "x"), N(3, "x")] }] },
      { text: "Přijdou 3 chlapci a 2 dívky odejdou. Pak je jich stejně.", otazka: ["O kolik je teď dívek víc než chlapců?", ["o 5", "o 1", "o 3"], "3 chlapci přibudou a 2 dívky ubudou, rozdíl se vyrovná o 3 + 2.", "Rozdíl vyrovnají obě změny dohromady: 3 přibudou a 2 ubudou."], stavy: [{ rady: [[...N(2, "x"), pl], [...N(2, "x"), { w: 0.6, t: "3" }, { ...kon, w: 0.4 }]] }], radky: [{ vypocet: "2x + 3 = 3x − 2", poznamka: "po změně stejně" }] },
      { text: "Dívky mají o jeden dílek víc. Ten dílek je celý rozdíl.", pocet: pocet("3 + 2", "5 žáků", { rady: [N(2, "x"), [...N(2, "x"), { t: "x", navic: true }]] }, { rady: [N(2, "5"), [...N(2, "5"), { t: "5", navic: true }]] }, "jeden dílek") },
      { text: "Celá třída má 2 + 3 dílky.", pocet: pocet("5 · 5", "25 žáků", { rady: [N(2, "5"), N(3, "5")], celek: true }) },
    ],
    ptaSe: "Kolik žáků je ve třídě teď?", odpoved: "Ve třídě je teď 25 žáků.", zkouska: [{ vypocet: "2 · 5 + 3 = 3 · 5 − 2", poznamka: "po změně je jich stejně" }],
    rada: "Zjisti, o kolik žáků se liší dívky a chlapci. To je jeden dílek.", pozor: "Úloha se ptá na počet teď, před změnou.",
  });
};

const otecASynPomer = (): Vysledek => {
  const ted = (t?: string): Dil[][] => [N(7, t), N(2, t)], pak = (t?: string): Dil[][] => [[...N(7, t), { t, navic: true }], [...N(2, t), { t, navic: true }]];
  return dilky({ jmena: ["otec", "syn"], sirka: 8 }, {
    nazev: "Poměr věků", kroky: [
      { text: "Teď je poměr 7 : 2. Nakresli stejné dílky.", stavy: [{ rady: ted() }] },
      { text: "Za 6 let bude poměr 8 : 3.", otazka: ["Kolik dílků přibude každému?", ["1 dílek", "6 dílků", "2 dílky"], "Ze 7 na 8 i ze 2 na 3 je to jeden. Rozdíl věků je pořád 5 dílků.", "Porovnej: otec měl 7 a bude mít 8 dílků, syn měl 2 a bude mít 3."], stavy: [{ rady: pak() }] },
      { text: "Za 6 let přibude každému 6 let a na plátně jeden dílek.", pocet: pocet("6 : 1", "6 let", { rady: pak() }, { rady: pak("6") }, "jeden dílek") },
      { text: "Otec má teď 7 dílků.", pocet: pocet("7 · 6", "42 let", { rady: ted("6"), ptame: 0 }) },
    ],
    ptaSe: "Kolik let je otci?", odpoved: "Otci je teď 42 let.", zkouska: [{ vypocet: "48 : 6 = 8", poznamka: "otec za 6 let: 8 dílků" }, { vypocet: "18 : 6 = 3", poznamka: "syn za 6 let: 3 dílky" }],
    rada: "Porovnej počet dílků teď a za 6 let. Co přibylo, je 6 let.", pozor: "Dílky teď a za 6 let jsou stejně velké jen proto, že rozdíl je v obou poměrech stejný: 5 dílků.",
  });
};

// ── měřítko ─────────────────────────────────────────────────────────────────
/** Mapa → skutečnost; `M` je měřítko 1 : M. */
function mapa(cm: number, M: number): Vysledek {
  const k = M / 100000, v = cm * k, st = (t?: string): Stav => ({ rady: [N(cm, "1"), t ? N(cm, t) : []] });
  return dilky({ jmena: ["mapa (cm)", "terén (km)"], sirka: cm }, {
    nazev: "Měřítko mapy", kroky: [
      { text: `Měřítko 1 : ${cz(M)} znamená: 1 cm na mapě je ${cz(M)} cm ve skutečnosti.`, stavy: [st()] },
      { text: `Převeď ${cz(M)} cm na kilometry. 1 km je 100 000 cm.`, otazka: ["Kolik kilometrů je 1 cm na mapě?", jine(km(k), km(k * 10), km(k * 100)), `${cz(M)} cm je ${cz(M / 100)} m, a to je ${km(k)}.`, `100 cm je 1 m, takže ${cz(M)} cm je ${cz(M / 100)} m. Kilometr má 1 000 m.`], stavy: [st(cz(k))], radky: [{ vypocet: `${cz(M)} : 100 000 = ${km(k)}`, poznamka: "1 cm na mapě" }] },
      { text: `Na mapě je to ${cz(cm)} cm, každý znamená ${km(k)}.`, pocet: pocet(`${cm} · ${cz(k)}`, km(v), st(cz(k))) },
    ],
    ptaSe: "Jaká je skutečná vzdálenost?", odpoved: `Ve skutečnosti je to ${km(v)}.`, zkouska: [{ vypocet: `${cz(v)} : ${cm} = ${cz(k)}`, poznamka: "kontrola: 1 cm" }],
    rada: "Zjisti, kolik kilometrů je 1 cm na mapě, a násob.", pozor: "Od centimetrů ke kilometrům se dělí číslem 100 000 (nejdřív 100, potom 1 000).",
  });
}

const naMapu = (): Vysledek => {
  const st = (n: number, t?: string): Stav => ({ rady: [n ? N(n, "1") : [], t ? N(6, t) : n ? [{ w: 1, t: "2", navic: true }, { w: 5, t: "zbytek z 12 km" }] : [{ w: 6, t: "12" }]] });
  return dilky({ jmena: ["mapa (cm)", "terén (km)"], sirka: 6 }, {
    nazev: "Skutečnost na mapu", kroky: [
      { text: "Silnice má ve skutečnosti 12 km. Hledáš, kolik je to na mapě.", stavy: [st(0)] },
      { text: "1 cm na mapě je 200 000 cm ve skutečnosti. 1 km je 100 000 cm.", otazka: ["Kolik kilometrů je 1 cm na mapě?", ["2 km", "20 km", "0,2 km"], "200 000 cm je 2 000 m, a to jsou 2 km.", "100 cm je 1 m, takže 200 000 cm je 2 000 m."], stavy: [st(1)], radky: [{ vypocet: "200 000 : 100 000 = 2 km", poznamka: "1 cm na mapě" }] },
      { text: "Zjisti, kolikrát se 2 km vejdou do 12 km.", pocet: pocet("12 : 2", "6 cm", st(1), st(6, "2")) },
    ],
    ptaSe: "Kolik centimetrů to bude na mapě?", odpoved: "Na mapě bude silnice dlouhá 6 cm.", zkouska: [{ vypocet: "6 · 2 = 12", poznamka: "kontrola: kilometry" }],
    rada: "Zjisti, kolik kilometrů je 1 cm na mapě, a celou délku tím vyděl.", pozor: "Ze skutečnosti na mapu se dělí, z mapy do skutečnosti se násobí.",
  });
};

const jedenCentimetr = (): Vysledek => {
  const st = (t?: string): Stav => ({ rady: [N(4, "1"), t ? N(4, t) : [{ w: 4, t: "12" }]] });
  return dilky({ jmena: ["plán (cm)", "terén (km)"], sirka: 4 }, {
    nazev: "Kolik je 1 cm", kroky: [
      { text: "Úsečka dlouhá 4 cm je ve skutečnosti 12 km.", stavy: [st()] },
      { text: "Každý centimetr na plánu znamená stejný kus cesty.", otazka: ["Jak zjistíš jeden centimetr?", ["12 : 4", "4 : 12", "12 · 4"], "12 km rozdělíš na 4 stejné kousky.", "Hledáš kilometry, proto se dělí kilometry: 12 km na 4 stejné kousky."], stavy: [st("?")] },
      { text: "Rozděl skutečnou délku na centimetry plánu.", pocet: pocet("12 : 4", "3 km", st("?"), st("3")) },
    ],
    ptaSe: "Kolik kilometrů je 1 cm?", odpoved: "1 cm na plánu jsou 3 km.", zkouska: [{ vypocet: "4 · 3 = 12", poznamka: "kontrola: kilometry" }],
    rada: "Vyděl kilometry počtem centimetrů.", pozor: "Ptáme se na kilometry v jednom centimetru, ne na centimetry v jednom kilometru.",
  });
};

const fotka = (): Vysledek => {
  const st = (a: string, b: string): Stav => ({ rady: [[{ w: 10, t: "10 cm" }], [{ w: 25, t: a, navic: true }], [{ w: 15, t: "15 cm" }], b ? [{ w: 37.5, t: b, navic: true }] : []] });
  return dilky({ jmena: ["kratší", "nová kratší", "delší", "nová delší"], sirka: 38 }, {
    nazev: "Zvětšení fotky", obraz: obrazPasku, kroky: [
      { text: "Kratší strana se zvětší z 10 cm na 25 cm.", stavy: [st("25 cm", "")] },
      { text: "Fotka si musí zachovat tvar.", otazka: ["Co platí pro delší stranu?", ["zvětší se stejněkrát", "zvětší se o 15 cm", "nezmění se"], "Obě strany se násobí stejným číslem.", "Kdyby se k oběma stranám jen přičetlo, fotka by se zdeformovala. Obě se násobí stejným číslem."], stavy: [st("25 cm", "?")] },
      { text: "Zjisti, kolikrát se kratší strana zvětšila.", pocet: pocet("25 : 10", "2,5", st("25 cm", "?"), st("25 cm", "?"), "zvětšení") },
      { text: "Stejně zvětši i delší stranu.", pocet: pocet("15 · 2,5", "37,5 cm", st("25 cm", "?"), st("25 cm", "37,5 cm")) },
    ],
    ptaSe: "Jak dlouhá bude?", odpoved: "Delší strana bude mít 37,5 cm.", zkouska: [{ vypocet: "37,5 : 25 = 1,5", poznamka: "poměr stran nové fotky" }, { vypocet: "15 : 10 = 1,5", poznamka: "stejný jako předtím" }],
    rada: "Zjisti, kolikrát se zvětšila kratší strana, a stejně vynásob delší.", pozor: "Nepřičítej 15 cm. Poměr stran se zachová jen při násobení.",
  });
};

const budova = (): Vysledek => {
  const st = (t: string, v: string): Stav => ({ rady: [[{ w: 1, t: "9 cm" }], [{ w: 6, t }]], dole: v ? { t: v } : undefined });
  return dilky({ jmena: ["fotka", "budova"], sirka: 6 }, {
    nazev: "Jaké je měřítko", obraz: obrazPasku, kroky: [
      { text: "Budova má 45 m, na fotografii jen 9 cm. Obrázek je jen náčrt, ne přesný poměr.", stavy: [st("45 m", "")] },
      { text: "Měřítko porovnává délky ve stejných jednotkách. Převeď metry na centimetry.", otazka: ["Kolik centimetrů je 45 m?", ["4 500 cm", "450 cm", "45 000 cm"], "1 m je 100 cm, takže 45 · 100.", "1 m má 100 cm. Vynásob 45 stem."], stavy: [st("4 500 cm", "")], radky: [{ vypocet: "45 · 100 = 4 500 cm", poznamka: "budova" }] },
      { text: "Zapiš poměr fotka : budova a zkrať ho tak, aby začínal jedničkou. Obě čísla vyděl 9.", pocet: pocet("9 : 4 500", "1 : 500", st("4 500 cm", "")) },
    ],
    ptaSe: "Jaké je měřítko?", odpoved: "Fotografie má měřítko 1 : 500.", zkouska: [{ vypocet: "9 · 500 = 4 500", poznamka: "kontrola: centimetry" }],
    rada: "Převeď obě délky na centimetry a zapiš je jako poměr.", pozor: "Poměr 9 : 45 neplatí, čísla jsou v různých jednotkách.",
  });
};

/** Obdélník na plánu 6 × 4 cm; metry v 1 cm. */
function plan(M: number, obsah: boolean): Vysledek {
  const k = M / 100, a = 6 * k, b = 4 * k, st = (t?: string, d?: string): Stav => ({ rady: [N(6, t), N(4, d ?? t)] });
  const kroky: KrokDilku[] = [
    { text: `Každý dílek je 1 cm na plánu. Měřítko 1 : ${M} znamená, že ve skutečnosti je to ${M} cm.`, stavy: [st()] },
    { text: "Skutečné rozměry se měří v metrech.", otazka: [`Kolik metrů je ${M} cm?`, jine(`${cz(k)} m`, `${cz(k * 10)} m`, `${cz(k * 100)} m`), `1 m je 100 cm, proto ${M} : 100.`, `1 m má 100 cm. Vyděl ${M} stem.`], stavy: [st(cz(k))], radky: [{ vypocet: `${M} : 100 = ${cz(k)} m`, poznamka: "1 cm na plánu" }] },
    { text: "Na plánu je délka 6 cm.", pocet: pocet(`6 · ${cz(k)}`, `${cz(a)} m`, st(cz(k)), st(cz(k)), "délka") },
  ];
  if (obsah) kroky.push({ text: "Stejně spočítej šířku, na plánu má 4 cm.", pocet: pocet(`4 · ${cz(k)}`, `${cz(b)} m`, st(cz(k)), st(cz(k)), "šířka") }, { text: "Plocha obdélníku je délka krát šířka.", pocet: pocet(`${cz(a)} · ${cz(b)}`, `${cz(a * b)} m²`, { rady: [[{ w: 6, t: `${cz(a)} m` }], [{ w: 4, t: `${cz(b)} m` }]] }) });
  return dilky({ jmena: ["délka", "šířka"], sirka: 6 }, {
    nazev: "Plán a skutečnost", viceOtazek: !obsah, kroky, ptaSe: obsah ? "Jakou má zahrada plochu?" : "Kolik metrů má skutečná délka?", odpoved: obsah ? `Zahrada má plochu ${cz(a * b)} m².` : `Pokoj je dlouhý ${cz(a)} m. Šířku spočítej stejně, na plánu má 4 cm.`,
    zkouska: [{ vypocet: `${cz(a)} : ${cz(k)} = 6`, poznamka: "kontrola: cm na plánu" }],
    rada: "Zjisti, kolik metrů je 1 cm na plánu, a vynásob tím oba rozměry.", pozor: obsah ? "Nejdřív převeď rozměry, teprve pak násob. Plocha se měřítkem nenásobí jen jednou." : "Od centimetrů k metrům se dělí 100.",
  });
}

// ── věk a pásky s x ─────────────────────────────────────────────────────────
interface Posun { mladsi: string; /** 2. pád */ mladsiho: string; starsi: string; a: number; b: number; n: number; smer: 1 | -1 }
/** Za kolik let (před kolika lety) je starší n-krát starší: rozdíl věků se nemění. */
export function vekPosun({ mladsi, mladsiho, starsi, a, b, n, smer }: Posun): Vysledek {
  const r = b - a, m = n - 1, x = r / m, v = Math.abs(x - a), kdy = smer > 0 ? "v té chvíli" : "tehdy";
  const ted: Stav = { rady: [[{ w: a / x, t: cz(a) }], [{ w: a / x, t: cz(a) }, { w: m, navic: true, t: `o ${r} víc` }]] }, s = (t: string): Stav => ({ rady: [N(1, t), N(n, t)] }), rozdil = { svorka: [1, n - 1] as [number, number] };
  return dilky({ jmena: [mladsi, starsi], sirka: Math.max(n, b / x) }, {
    nazev: "Věk a rozdíl věků", kroky: [
      { text: `Porovnej jejich věk: ${mladsi} ${a} let, ${starsi} ${b} let.`, otazka: ["Jak se jejich rozdíl věků změní časem?", ["zůstane stejný", "zvětší se", "zmenší se"], "Každý rok přibude oběma stejně.", "Každý rok přibude oběma jeden rok, takže rozdíl je pořád stejný."], pred: { rady: [[{ w: a / x, t: cz(a) }], [{ w: b / x, t: cz(b) }]] }, stavy: [ted], radky: [{ vypocet: `${b} − ${a} = ${let_(r)}`, poznamka: "rozdíl věků" }] },
      { text: `Věk ${mladsiho} ${kdy} označ x. ${velke(starsi)}: ${n}krát víc, tedy ${n}x.`, otazka: ["Kolik x je rozdíl jejich věků?", jine(m === 1 ? "jedno x" : `${m}x`, `${n}x`, `${n + 1}x`), `${n}x bez jednoho x. A rozdíl je ${r} let.`, `Od ${n}x odečti to jedno x, které je v obou řádcích.`], stavy: [{ ...s("x"), ...rozdil, dole: { t: `${m === 1 ? "x" : `${m}x`} = ${r}` } }], radky: [{ vypocet: `${n}x − x = ${r}`, poznamka: "rozdíl věků" }] },
      { text: m === 1 ? "Rozdíl je právě jedno x." : `Rozdíl je ${m}x. Vyděl ho.`, pocet: pocet(m === 1 ? "x" : `${r} : ${m}`, let_(x), { ...s("x"), ...rozdil }, s(cz(x)), m === 1 ? kdy : `x = věk ${mladsiho}`) },
      { text: `Věk ${mladsiho}: teď ${let_(a)}, ${kdy} ${let_(x)}.`, pocet: pocet(smer > 0 ? `${cz(x)} − ${a}` : `${a} − ${cz(x)}`, let_(v), s(cz(x))) },
    ],
    ptaSe: smer > 0 ? "Za kolik let to bude?" : "Před kolika lety to bylo?", odpoved: smer > 0 ? `Bude to za ${let_(v)}.` : `Bylo to před ${sklon(v, "rokem", "lety", "lety")}.`,
    zkouska: [{ vypocet: `${cz(x)} · ${n} = ${cz(b + smer * v)}`, poznamka: `kontrola: ${starsi}` }],
    rada: "Rozdíl věků se nemění. Zjisti, kolikrát je v něm věk mladšího.", pozor: "Oběma přibude nebo ubude stejně let, nejen jednomu z nich.",
  });
}

interface Soucet { jmena: string[]; navic: number[]; S: number; j: string; coJeX: string; druhy: [string, string[]]; celkem: string; ptaSe: string; odpoved: string; pozor: string; fj?: (n: number) => string; uvod?: KrokDilku; /** víc políček: ostatní čísla neprozradit */ vice?: boolean }
/** Nejmenší = x, ostatní o něco víc, známe součet. Ptáme se na nejmenší. */
export function soucet(u: Soucet): Vysledek {
  const p = u.jmena.length, e = u.navic.reduce((a, b) => a + b, 0), zb = u.S - e, x = zb / p, w = (n: number) => Math.max(0.35, Math.min(1.3, n / x)), t = u.fj ?? ((n: number) => `${cz(n)} ${u.j}`);
  const rady = (c: string, pryc = false, kolik = p): Dil[][] => u.navic.map((n, r) => (r < kolik ? [{ t: c }, ...(n ? [{ w: w(n), t: p === 2 && w(n) > 0.5 ? `+ ${cz(n)}` : cz(n), navic: true, pryc }] : [])] : []));
  return dilky({ jmena: u.jmena, sirka: 1 + Math.max(...u.navic.map((n) => (n ? w(n) : 0))) }, {
    nazev: "Dohromady a o kolik víc", viceOtazek: u.vice, kroky: [
      ...(u.uvod ? [u.uvod] : []),
      { text: `To nejmenší označ x: ${u.coJeX}.`, stavy: [{ rady: rady("x", false, 1) }] },
      { text: u.druhy[0], otazka: ["Jak to zapíšeš?", u.druhy[1], "„O kolik víc“ znamená přičíst.", "„O kolik víc“ není „kolikrát víc“. Přičítá se."], stavy: [{ rady: rady("x") }] },
      { text: `${u.celkem} Škrtni všechno, co je navíc.`, stavy: [{ rady: rady("x"), celek: true, dole: { t: `${p}x + ${cz(e)} = ${cz(u.S)}` } }], pocet: pocet(`${cz(u.S)} − ${cz(e)}`, t(zb), { rady: rady("x", true) }, { rady: rady("x", true) }, `to je ${p}x`), radky: [] },
      { text: `Zbylo ${p} stejných dílků: ${p}x = ${cz(zb)}.`.replace("2 stejných dílků", "2 stejné dílky").replace("3 stejných dílků", "3 stejné dílky").replace("Zbylo 2", "Zbyly 2").replace("Zbylo 3", "Zbyly 3"), pocet: pocet(`${cz(zb)} : ${p}`, t(x), { rady: rady("x", true) }, { rady: rady(cz(x)), ptame: 0 }) },
    ],
    ptaSe: u.ptaSe, odpoved: `${u.odpoved} ${t(x)}.`, zkouska: [{ vypocet: u.vice ? `${p} · ${cz(x)} + ${cz(e)} = ${cz(u.S)}` : `${u.navic.map((n) => cz(x + n)).join(" + ")} = ${cz(u.S)}`, poznamka: "kontrola: dohromady" }],
    rada: "Nejdřív odečti, co je navíc. Zbytek jsou stejné dílky.", pozor: u.pozor,
  });
}

interface Nasobky { jmena: string[]; d: number[]; S: number; prvni: string; otazka: [string, string[], string, string]; text: string; celkem: string; ptaSe: string; odpoved: string; pozor: string; t: (n: number) => string; rovnice: string }
/** Řádky jsou násobky x, známe součet. Ptáme se na x. */
export function nasobky(u: Nasobky): Vysledek {
  const m = u.d.reduce((a, b) => a + b, 0), x = u.S / m, rady = (c: string) => u.d.map((n) => N(n, c));
  return dilky({ jmena: u.jmena, sirka: Math.max(...u.d) }, {
    nazev: "Kolikrát víc a dohromady", kroky: [
      { text: u.prvni, stavy: [{ rady: u.d.map((n) => (n === Math.min(...u.d) ? N(n, "x") : [])) }] },
      { text: u.text, otazka: u.otazka, stavy: [{ rady: rady("x") }] },
      { text: u.celkem, stavy: [{ rady: rady("x"), celek: true, dole: { t: `${m}x = ${cz(u.S)}` } }], radky: [{ vypocet: `${u.rovnice} = ${cz(u.S)}`, poznamka: `to je ${m}x` }] },
      { text: `Všech ${m} dílků je stejných.`, pocet: pocet(`${cz(u.S)} : ${m}`, u.t(x), { rady: rady("x"), celek: true }, { rady: rady(cz(x)) }) },
    ],
    ptaSe: u.ptaSe, odpoved: `${u.odpoved} ${u.t(x)}.`, zkouska: [{ vypocet: `${m} · ${cz(x)} = ${cz(u.S)}`, poznamka: "kontrola: dohromady" }],
    rada: `Sečti všechna x. Dohromady jich je ${m}.`, pozor: u.pozor,
  });
}

const otecSyn = (): Vysledek => {
  const p = (t: string): Dil => ({ t, w: 1, navic: true }), ted: Dil[][] = [N(4, "x"), N(1, "x")];
  const st = (s1: boolean, s2: boolean, t = "x"): Dil[][] => [[...N(3, t).map((d) => ({ ...d, pryc: s1 })), { t }, { ...p("5"), pryc: s2 }], [...N(3, t).map((d) => ({ ...d, pryc: s1 })), { ...p("5"), pryc: s2 }, p("5"), p("5")]];
  return dilky({ jmena: ["otec", "3 · syn"], sirka: 6 }, {
    nazev: "Věk a rovnice", viceOtazek: true, kroky: [
      { text: "Věk syna teď označ x. Otec je čtyřikrát starší, má 4x.", stavy: [{ rady: [ted[0], ted[1]], jmena: ["otec", "syn"] }] },
      { text: "Za 5 let přibude 5 let oběma.", otazka: ["Kolik bude za 5 let synovi?", ["x + 5", "5x", "x"], "Otci bude 4x + 5.", "I synovi přibude 5 let, ne pětkrát víc."], stavy: [{ rady: [[...N(4, "x"), p("5")], [{ t: "x" }, p("5")]], jmena: ["otec", "syn"] }] },
      { text: "Otec pak bude třikrát starší. Trojnásobek věku syna je 3x a k tomu 15.", stavy: [{ rady: st(false, false), dole: { t: "4x + 5 = 3x + 15" } }], radky: [{ vypocet: "4x + 5 = 3x + 15", poznamka: "za 5 let" }] },
      { text: "Řádky jsou stejně dlouhé. Škrtni v obou totéž: 3x a jednu pětku.", stavy: [{ rady: st(true, false) }, { rady: st(true, true) }], pocet: pocet("5 + 5", "10 let", { rady: st(true, true) }) },
    ],
    ptaSe: "Nahoře zbylo jen x. Kolik let je synovi?", odpoved: "Synovi je teď 10 let. Otci je čtyřikrát víc.", zkouska: [{ vypocet: "4 · 10 + 5 = 3 · (10 + 5)", poznamka: "kontrola: za 5 let" }],
    rada: "Zapiš oba věky za 5 let a porovnej je.", pozor: "Třikrát se bere celý věk syna za 5 let, tedy i těch 5 let navíc.",
  });
};

const pavelTomas = (): Vysledek => {
  const st = (t: string): Stav => ({ rady: [N(1, t), N(2, t)] });
  return dilky({ jmena: ["Tomáš", "Pavel"], sirka: 2 }, {
    nazev: "Rozdíl věků", viceOtazek: true, kroky: [
      { text: "Věk Tomáše označ x. Pavel je dvakrát starší, má 2x.", stavy: [st("x")] },
      { text: "Za 4 roky bude Pavel o 8 let starší.", otazka: ["Jaký je rozdíl jejich věků teď?", ["stejný jako za 4 roky", "o 4 roky menší", "o 4 roky větší"], "Oběma přibývá stejně, rozdíl je i teď 8 let.", "Za 4 roky přibude oběma stejně. Rozdíl věků je pořád stejný."], stavy: [{ ...st("x"), svorka: [1, 1], dole: { t: "o 8 let víc" } }], radky: [{ vypocet: "2x − x = 8", poznamka: "rozdíl věků" }] },
      { text: "Rozdíl je právě jedno x.", pocet: pocet("x", "8 let", { ...st("x"), svorka: [1, 1] }, { ...st("?"), rady: [N(1, "8"), N(2, "x")] }) },
    ],
    ptaSe: "Kolik let je Tomášovi?", odpoved: "Tomášovi je 8 let. Pavlovi je dvakrát víc.", zkouska: [{ vypocet: "2 · 8 − 8 = 8", poznamka: "kontrola: rozdíl věků" }],
    rada: "Rozdíl věků je teď stejný jako za 4 roky.", pozor: "4 roky v zadání nepotřebuješ. Rozdíl věků se časem nemění.",
  });
};

const janAPetr = (): Vysledek => {
  const st = (o: { pul?: boolean; t?: string } = {}): Dil[][] => [[{ t: o.t ?? "x" }], [{ t: o.t ?? "x" }, ...(o.pul ? [{ w: 0.5, t: "100", navic: true }, { w: 0.5, t: "100", navic: true }] : [{ t: o.t ?? "x" }])]];
  return dilky({ jmena: ["Petr", "Jan"], sirka: 2 }, {
    nazev: "Kdo komu dal", kroky: [
      { text: "Petr má x korun. Jan má dvakrát víc, tedy 2x.", stavy: [{ rady: st() }] },
      { text: "Jan dá Petrovi 100 Kč a pak mají stejně.", otazka: ["O kolik měl Jan předtím víc?", ["o 200 Kč", "o 100 Kč", "o 50 Kč"], "Jan o 100 Kč přišel a Petr 100 Kč dostal.", "Jednomu 100 Kč ubude a druhému 100 Kč přibude. Rozdíl se zmenší o obojí."], stavy: [{ rady: st({ pul: true }) }], radky: [{ vypocet: "2x − 100 = x + 100", poznamka: "pak mají stejně" }] },
      { text: "Jan měl navíc právě jedno x.", pocet: pocet("100 + 100", "200 Kč", { rady: st({ pul: true }) }, { rady: st({ t: "200" }) }, "x, peníze Petra") },
      { text: "Jan měl 2x.", pocet: pocet("2 · 200", "400 Kč", { rady: st({ t: "200" }), ptame: 1 }) },
    ],
    ptaSe: "Kolik korun to je?", odpoved: "Jan měl 400 Kč.", zkouska: [{ vypocet: "400 − 100 = 200 + 100", poznamka: "kontrola: pak mají stejně" }],
    rada: "Nakresli, o kolik měl Jan víc. Polovinu z toho dal.", pozor: "Když jeden dá a druhý dostane 100 Kč, rozdíl se změní o 200 Kč.",
  });
};

const cisloAPolovina = (): Vysledek => {
  const st = (a: string, b: string): Stav => ({ rady: [[{ t: a }, { t: b, navic: b !== "" }], [{ t: a }]] });
  return dilky({ jmena: ["číslo x", "polovina"], sirka: 2 }, {
    nazev: "Číslo a jeho polovina", kroky: [
      { text: "Hledané číslo x rozděl na dvě poloviny.", stavy: [{ rady: [N(2), N(1)] }] },
      { text: "Číslo je větší než jeho polovina o druhou polovinu.", otazka: ["Kolik je ta druhá polovina?", ["3", "6", "1,5"], "V zadání je, že číslo je o 3 větší.", "„O 3 větší než polovina“ znamená, že druhá polovina je právě to, o co je větší."], stavy: [st("?", "3")], radky: [{ vypocet: "x − x : 2 = 3", poznamka: "druhá polovina" }] },
      { text: "Obě poloviny jsou stejné.", pocet: pocet("2 · 3", "6", st("3", "3")) },
    ],
    ptaSe: "Jaké je celé číslo?", odpoved: "Hledané číslo je 6.", zkouska: [{ vypocet: "6 : 2 + 3 = 6", poznamka: "kontrola" }],
    rada: "Číslo jsou dvě poloviny. Jedna z nich je to, o co je číslo větší.", pozor: "3 je jen polovina čísla, ne celé číslo.",
  });
};

const prostredni = (): Vysledek => {
  const st = (a: string, c: string, b = "?"): Stav => ({ rady: [[{ w: 11, t: a }], [{ w: 14, t: b, navic: true }], [{ w: 17, t: c }]] });
  return dilky({ jmena: ["nejmladší", "prostřední", "nejstarší"], sirka: 18 }, {
    nazev: "Průměr a součet", obraz: obrazPasku, kroky: [
      { text: "Nejmladšímu je 11 let, nejstaršímu o 6 let víc.", stavy: [st("11", "?")], pocet: pocet("11 + 6", "17 let", st("11", "?"), st("11", "17"), "nejstarší") },
      { text: "Průměrný věk tří sourozenců je 14 let.", otazka: ["Kolik let je všem dohromady?", ["42", "28", "31"], "3 · 14 = 42.", "Průměr je součet dělený třemi. Součet je proto třikrát větší než průměr."], stavy: [st("11", "17")], radky: [{ vypocet: "3 · 14 = 42 let", poznamka: "dohromady" }] },
      { text: "Od součtu odečti oba známé věky.", pocet: pocet("42 − 11 − 17", "14 let", st("11", "17"), st("11", "17", "14")) },
    ],
    ptaSe: "Kolik let je prostřednímu?", odpoved: "Prostřednímu sourozenci je 14 let.", zkouska: [{ vypocet: "(11 + 14 + 17) : 3 = 14", poznamka: "kontrola: průměr" }],
    rada: "Průměr vynásob třemi, dostaneš součet všech věků.", pozor: "Prostřední věk nemusí být vždy stejný jako průměr. Tady to jen tak vyšlo.",
  });
};

const prumerRodiny = (): Vysledek => {
  const st: Stav = { rady: [[{ w: 80, t: "80 let" }], [{ w: 30, t: "30 let" }]] };
  return dilky({ jmena: ["2 rodiče", "3 děti"], sirka: 82 }, {
    nazev: "Průměr celé rodiny", obraz: obrazPasku, kroky: [
      { text: "Rodičům je dohromady 80 let, dětem dohromady 30 let.", stavy: [st] },
      { text: "Průměr = součet všech věků děleno počet lidí.", otazka: ["Kolika lidmi budeš dělit?", ["5", "2", "3"], "Dva rodiče a tři děti.", "Patří sem celá rodina: 2 rodiče a 3 děti."], stavy: [st], radky: [{ vypocet: "2 + 3 = 5", poznamka: "lidí v rodině" }] },
      { text: "Sečti všechny věky.", pocet: pocet("80 + 30", "110 let", st, st, "dohromady") },
      { text: "Součet vyděl počtem lidí.", pocet: pocet("110 : 5", "22 let", st) },
    ],
    ptaSe: "Jaký je průměrný věk?", odpoved: "Průměrný věk rodiny je 22 let.", zkouska: [{ vypocet: "5 · 22 = 110", poznamka: "kontrola: součet" }],
    rada: "Sečti všechny věky a vyděl je počtem lidí.", pozor: "Nedělej průměr z 80 a 30. To jsou součty za víc lidí, ne věky.",
  });
};

const turisteTriDny = (): Vysledek => {
  const st = (n: number, posledni = "?", mezera?: [number, number, string]): Stav => silnice(60, [{ jm: "turisté", od: 0, useky: [{ km: 24, t: "1. den" }, { km: 12, t: "2. den" }, { km: 24, t: posledni }].slice(0, n) }], mezera ? svorka(...mezera) : svorka(0, 60, "60 km"));
  return slozit(CESTA, {
    nazev: "Část celku a část zbytku", kroky: [
      { text: "Celá cesta má 60 km.", stavy: [st(0)] },
      { text: "První den ujdou dvě pětiny celé cesty.", pocet: pocet("60 : 5 · 2", "24 km", st(1), st(1, "?", [24, 60, "zbytek"]), "1. den") },
      { text: "Druhý den ujdou třetinu.", otazka: ["Z čeho se ta třetina počítá?", ["ze zbytku", "z celé cesty", "z 1. dne"], "V zadání je třetina zbytku, a ten má 60 − 24 = 36 km.", "Přečti si znovu zadání: je to třetina zbytku. Ten má 60 − 24 = 36 km."], stavy: [st(1, "?", [24, 60, "36 km"])], radky: [{ vypocet: "60 − 24 = 36 km", poznamka: "zbytek" }] },
      { text: "Spočítej třetinu z 36 km.", pocet: pocet("36 : 3", "12 km", st(1, "?", [24, 60, "36 km"]), st(2, "?", [36, 60, "?"]), "2. den") },
      { text: "Ze zbytku 36 km ušli 12 km.", pocet: pocet("36 − 12", "24 km", st(2, "?", [36, 60, "?"]), st(3, "3. den", [36, 60, "24 km"])) },
    ],
    ptaSe: "Kolik kilometrů zbývá na třetí den?", odpoved: "Na třetí den zbývá 24 km.", zkouska: [{ vypocet: "24 + 12 + 24 = 60", poznamka: "kontrola: celá cesta" }],
    rada: "Po každém dni si spočítej, kolik ještě zbývá.", pozor: "Třetina se druhý den bere ze zbytku, ne z celých 60 km.",
  });
};

const Kc = (n: number) => `${cz(n)} Kč`, kg = (n: number) => `${cz(n)} kg`;
const ULOHY: Record<string, () => Vysledek> = {
  // poměr
  SLD1_15: () => pomer({ jmena: ["písek", "štěrk"], d: [2, 3], celek: 20, ptame: 1, j: "kg", co: "celá směs", ptaSe: "Kolik kilogramů štěrku to je?", odpoved: "Štěrku je" }),
  SLD1_17: () => pomer({ jmena: ["chlapci", "dívky"], d: [3, 2], radek: [0, 15], ptame: 1, ptaSe: "Kolik je ve třídě dívek?", odpoved: "Dívek je" }),
  G06_47: () => pomer({ jmena: ["menší část", "větší část"], d: [2, 3], celek: 60, ptame: 0, co: "celý počet jablek", ptaSe: "Kolik jablek to je?", odpoved: "V menší části je jablek" }),
  t01_02: () => pomer({ jmena: ["Petra", "Jan"], d: [1, 3], celek: 120, ptame: 1, j: "Kč", co: "celá částka", ptaSe: "Kolik dostane Jan?", odpoved: "Jan dostane" }),
  t01_10: () => pomer({ jmena: ["voda", "líh"], d: [7, 3], celek: 20, ptame: 1, j: "l", co: "celý roztok", ptaSe: "Kolik litrů lihu to je?", odpoved: "Lihu je" }),
  t01_18: () => pomer({ jmena: ["Pavel", "Radek", "Simona"], d: [3, 5, 7], celek: 180000, rozdil: [2, 0], j: "Kč", co: "celý zisk", ptaSe: "O kolik korun dostane Pavel méně?", odpoved: "Pavel dostane méně o" }),
  SLO_079: () => pomer({ jmena: ["nejmenší", "prostřední", "největší"], d: [2, 3, 5], celek: 80, ptame: 0, co: "součet", vice: true, ptaSe: "Jaké je nejmenší číslo?", odpoved: "Ostatní čísla spočítej stejně. Nejmenší je" }),
  t01_01: () => pomer({ jmena: ["první", "druhá"], d: [2, 3], celek: 90, ptame: 0, co: "celé číslo", vice: true, ptaSe: "Jak velká je první část?", odpoved: "Druhou část spočítej stejně. První je" }),
  t01_11: () => pomer({ jmena: ["Adam", "Bořek", "Cecílie"], d: [2, 3, 4], celek: 360, ptame: 0, j: "Kč", co: "celá částka", vice: true, ptaSe: "Kolik dostane Adam?", odpoved: "Ostatní spočítej stejně. Adam dostane" }),
  t01_14: () => pomer({ jmena: ["délka", "šířka"], d: [5, 3], celek: 40, ptame: 0, j: "cm", co: "délka a šířka dohromady", vice: true, ptaSe: "Jak dlouhý je obdélník?", odpoved: "Šířku spočítej stejně. Délka je", uvod: { text: "Obvod 80 cm jsou dvě délky a dvě šířky.", otazka: ["Kolik je jedna délka a jedna šířka dohromady?", ["40 cm", "80 cm", "20 cm"], "Polovina obvodu: 80 : 2 = 40.", "V obvodu je každá strana dvakrát. Jedna délka a jedna šířka jsou jen polovina."], pred: { rady: [N(5), N(3)] }, stavy: [{ rady: [N(5), N(3)] }], radky: [{ vypocet: "80 : 2 = 40 cm", poznamka: "délka a šířka" }] } }),
  t01_05: () => zkrat(36, 48, 12, "první", "druhé", "Poměr 36 : 48 jsou dvě délky. Hledáš stejný poměr s co nejmenšími čísly."), t01_08: () => zkrat(15, 12, 3, "dívky", "chlapci", "Dívek je 15, chlapců 12. Úloha chce poměr dívek k chlapcům, dívky patří na první místo."),
  SLO3_23: prestup, t01_20: otecASynPomer,
  // měřítko
  SLD1_16: () => mapa(6, 50000), G06_46: () => mapa(4, 50000), GEO_058: () => mapa(3, 50000), t01_03: () => mapa(6, 50000), t01_04: naMapu, SLD1_18: jedenCentimetr, GEO_053: fotka, t01_15: budova, t01_09: () => plan(50, false), t01_19: () => plan(500, true),
  // věk
  SLO_022: () => vekPosun({ mladsi: "dcera", mladsiho: "dcery", starsi: "matka", a: 12, b: 36, n: 2, smer: 1 }), SLO_074: () => vekPosun({ mladsi: "syn", mladsiho: "syna", starsi: "otec", a: 12, b: 42, n: 3, smer: 1 }),
  SLO_024: () => vekPosun({ mladsi: "vnuk", mladsiho: "vnuka", starsi: "babička", a: 12, b: 60, n: 7, smer: -1 }), SLO_035: () => vekPosun({ mladsi: "Adam", mladsiho: "Adama", starsi: "Eva", a: 9, b: 15, n: 2, smer: -1 }),
  SLO_021: otecSyn, SLO_045: pavelTomas, SLO_025: prostredni, SLO_054: prumerRodiny,
  SLO_075: () => nasobky({ jmena: ["vnučka", "babička"], d: [1, 5], S: 72, prvni: "Věk vnučky označ x.", text: "Babičce je pětkrát tolik.", otazka: ["Kolik let je babičce?", ["5x", "x + 5", "x : 5"], "Pětkrát tolik znamená pět stejných dílků.", "Pětkrát tolik není o 5 víc. Násobí se."], celkem: "Dohromady mají 72 let.", rovnice: "x + 5x", ptaSe: "Kolik let je vnučce?", odpoved: "Vnučce je", pozor: "Dohromady je to 6 dílků, nezapomeň na dílek vnučky.", t: let_ }),
  SLO_023: () => soucet({ jmena: ["syn", "otec"], navic: [0, 30], S: 54, j: "let", fj: let_, coJeX: "věk syna", druhy: ["Otec je o 30 let starší.", ["x + 30", "30x", "30 − x"]], celkem: "Dohromady mají 54 let.", ptaSe: "Kolik let je synovi?", odpoved: "Synovi je", pozor: "54 nejde rovnou dělit dvěma. Nejdřív odečti 30 let, o které je otec starší." }),
  // dohromady a o kolik víc
  SLO_056: () => soucet({ jmena: ["1. zápas", "2. zápas"], navic: [0, 1], S: 3, j: "", fj: (n) => sklon(n, "gól", "góly", "gólů"), coJeX: "góly v 1. zápase", druhy: ["V 1. zápase bylo o 1 gól méně. Ve 2. tedy o 1 víc.", ["x + 1", "x − 1", "1 − x"]], celkem: "Dohromady to jsou 3 góly.", ptaSe: "Kolik gólů padlo v 1. zápase?", odpoved: "V 1. zápase tým dal", pozor: "3 góly nejdou rozdělit na půl. Nejdřív odečti ten jeden navíc." }),
  SLO_059: () => soucet({ jmena: ["dítě", "dospělý"], navic: [0, 60], S: 180, j: "Kč", coJeX: "cena pro dítě", druhy: ["Vstupenka pro dospělého je o 60 Kč dražší.", ["x + 60", "60x", "60 − x"]], celkem: "Dohromady stojí 180 Kč.", ptaSe: "Kolik stojí dětská vstupenka?", odpoved: "Dětská vstupenka stojí", pozor: "180 − 60 = 120 jsou ještě dvě dětské ceny, ne jedna." }),
  SLO_060: () => soucet({ jmena: ["1. den", "2. den", "3. den"], navic: [0, 20, 40], S: 480, j: "kg", fj: kg, coJeX: "prodej 1. den", druhy: ["Druhý den prodali o 20 kg víc, třetí zase o 20 kg víc než druhý. Podívej se na třetí den.", ["x + 40", "x + 20", "20x"]], celkem: "Za tři dny to bylo 480 kg.", ptaSe: "Kolik kilogramů prodali první den?", odpoved: "První den prodali", pozor: "Třetí den je proti prvnímu o 40 kg víc, ne o 20 kg." }),
  SLO_047: () => nasobky({ jmena: ["3 děti", "2 dospělí"], d: [3, 4], S: 350, prvni: "Cenu pro dítě označ x. Tři děti zaplatí 3x.", text: "Dospělý platí dvakrát tolik co dítě a dospělí jsou dva.", otazka: ["Kolik zaplatí oba dospělí?", ["4x", "2x", "x + 2"], "Jeden dospělý je 2x, dva jsou 2 · 2x.", "2x je jen jeden dospělý. Dospělí jsou dva."], celkem: "Dohromady zaplatí 350 Kč.", rovnice: "3x + 4x", ptaSe: "Kolik stojí dětská vstupenka?", odpoved: "Dětská vstupenka stojí", pozor: "Nedělí se počtem lidí (5), ale počtem dílků (7).", t: Kc }),
  SLO_077: janAPetr, SLO_061: cisloAPolovina, SLO_030: turisteTriDny,
};

export const scenarPomeruAVeku = (id: string, odpoved: string): Scenar | null => overeny(ULOHY[id]?.(), odpoved);
/** Úlohy, které mají mít plátno (hlídá test). */
export const POMER_VEK_IDS = Object.keys(ULOHY);
