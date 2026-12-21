import type { Scenar } from "./typy";
import { sestavDilky, type Dil, type KrokDilku, type Stav } from "./dilky";

/**
 * Slovní úlohy se zlomky (9. třída, Karel 21. 12. 2026): celek je pásek rozdělený na stejné dílky.
 * Co se z celku odebere, se škrtne; zbytek dopočítá žák; nakonec kontrola, že části dají celek.
 * Typy: části jednoho celku (zbytek / dohromady, i s počtem kusů), část ze zbytku, zlomek z čísla, jaká část.
 * Co neodpovídá žádnému typu nebo nevyjde stejně jako uložená odpověď, vrátí null.
 */

type Q = [number, number];
const nsd = (a: number, b: number): number => (b ? nsd(b, a % b) : Math.abs(a));
const nsn = (a: number, b: number) => (a / nsd(a, b)) * b;
const zkrat = ([c, j]: Q): Q => { const g = nsd(c, j) || 1; return [c / g, j / g]; };
const zt = ([c, j]: Q) => (j === 1 ? String(c) : `${c}/${j}`);
const CITATELE: Record<string, number> = { jedna: 1, jednu: 1, dvě: 2, tři: 3, čtyři: 4, pět: 5, šest: 6, sedm: 7, osm: 8, devět: 9 };
const JMENOVATELE: Record<string, number> = { polovin: 2, půlk: 2, třetin: 3, čtvrtin: 4, pětin: 5, šestin: 6, sedmin: 7, osmin: 8, devítin: 9, desetin: 10, dvanáctin: 12 };
/** Slovní zlomky: „dvě pětiny“, „třetinu“, „desetina“ (ne „čtvrt hodiny“). */
const SLOVNI_ZLOMEK = new RegExp(`(?<!\\p{L})(?:(${Object.keys(CITATELE).join("|")}) )?(${Object.keys(JMENOVATELE).join("|")})\\p{L}*`, "giu");

interface Rozbor { text: string; zlomky: Q[]; cislo?: number; jednotka?: string }
function rozeber(zadani: string): Rozbor {
  let t = zadani.replace(/\\[dt]?frac\{(\d+)\}\{(\d+)\}/g, "$1/$2").replace(/\$/g, "").replace(/\s+/g, " ");
  // slovní zlomky na čísla (pozor na pořadí: „dvě třetiny“ před „třetinu“)
  const zlomky: { i: number; q: Q }[] = [];
  for (const m of t.matchAll(/(\d+)\/(\d+)/g)) zlomky.push({ i: m.index!, q: [Number(m[1]), Number(m[2])] });
  for (const m of t.matchAll(SLOVNI_ZLOMEK)) zlomky.push({ i: m.index!, q: [m[1] ? CITATELE[m[1].toLowerCase()] : 1, JMENOVATELE[m[2].toLowerCase()]] });
  zlomky.sort((a, b) => a.i - b.i);
  t = t.replace(/(\d+)\/(\d+)/g, "Z");
  const c = t.match(/(\d+(?: \d{3})*)\s*(stran|litrů|l\b|kg|Kč|korun|žáků|dětí|koláčů|m\b|km)?/);
  return { text: zadani, zlomky: zlomky.map((z) => z.q), ...(c ? { cislo: Number(c[1].replace(/ /g, "")), jednotka: c[2] } : {}) };
}

function prectiOdpoved(o: string): { q: Q; jednotka: string } | null {
  const s = o.replace(/\$/g, "").replace(/[−–]/g, "-").replace(/ /g, " ").trim();
  let m = s.match(/^(-?\d+)\/(\d+)$/);
  if (m) return { q: zkrat([Number(m[1]), Number(m[2])]), jednotka: "" };
  m = s.match(/^(-?\d+(?: \d{3})*)\s*([^\d\s].*)?$/);
  return m ? { q: [Number(m[1].replace(/ /g, "")), 1], jednotka: m[2] ?? "" } : null;
}

/** Pásek z kousků: [počet dílků, popis, škrtnutý?, zvýrazněný?]. */
const pasek = (kusy: [number, string?, boolean?, boolean?][]): Dil[] => kusy.flatMap(([w, t, pryc, navic]) => (w > 0 ? [{ w, ...(t ? { t } : {}), ...(pryc ? { pryc: true } : {}), ...(navic ? { navic: true } : {}) }] : []));
const dilky = (n: number) => Array.from({ length: n }, (): Dil => ({ w: 1 }));
const dilku = (n: number) => `${n} ${n === 1 ? "dílek" : n < 5 ? "dílky" : "dílků"}`;
/** 2. pád: „z 3 dílků“. */
const dilkuZ = (n: number) => `${n} ${n === 1 ? "dílku" : "dílků"}`;
const stejnych = (n: number) => `${n} ${n < 5 ? "stejné dílky" : "stejných dílků"}`;
const jsou = (n: number) => (n >= 2 && n <= 4 ? "jsou" : "je");
const JEDNOTKY: Record<string, string> = { l: "litrů", kg: "kilogramů", m: "metrů", km: "kilometrů", "Kč": "korun" };
const kolik = (j: string, sloveso: string) => `Kolik ${j ? `${JEDNOTKY[j] ?? j} ` : ""}${sloveso}?`;
const otazkaJmenovatel = (zlomky: Q[], D: number): KrokDilku["otazka"] => {
  const j = zlomky.map((z) => z[1]);
  const spatne = [j.reduce((a, b) => a * b, 1), j.reduce((a, b) => a + b, 0), Math.max(...j), 2 * D].filter((x, i, a) => x !== D && a.indexOf(x) === i).slice(0, 2);
  return [`Na kolik stejných dílků rozdělíš pásek, aby šly vyznačit ${zlomky.map(zt).join(" i ")}?`, [String(D), ...spatne.map(String)], `${D} jde vydělit ${j.join(" i ")}, takže každý zlomek bude celý počet dílků.`, `Potřebuješ nejmenší číslo, které jde vydělit ${j.join(" i ")}. To je ${D}.`];
};

export function scenarSlovnichZlomku(zadani: string, odpoved?: string, p5 = false): Scenar | null {
  if (odpoved === undefined) return null;
  const o = prectiOdpoved(odpoved);
  if (!o) return null;
  const r = rozeber(zadani);
  const t = zadani.toLowerCase();
  if (/^\s*vypo[čc]/.test(t) || /dolije|dolila|přileje|potrubí|rovnic|průměr|porovnej|seřaď|uprostřed|o \d+ (víc|méně|větší|menší)|x/.test(t.replace(/\\[a-z]+/g, ""))) return null;
  const zeZbytku = /ze zbývající|ze zbytku|zbývajících|ze zbylé|toho, co/.test(t);
  const zbytek = /zbývá|zbude|zbyde|zbyla|zbylo|zbytek|zůstal|zůstane|dočíst|zbývající|dobrých/.test(t);
  const dohromady = /dohromady|celkem/.test(t);
  const naCelek = /cel(á|ý|é|ou|kem)|na začátku|původn|měl(a|o)? na/.test(t.split(/[.?!]\s/).pop() ?? "");
  const zmena = /(zvětš|zmenš|sníž|zvýš|zdraž|zlevn|přilil|přidal|přibyl|ubral|odlil)\S*|(?<!\p{L})o \S+ (víc|více|méně|větší|menší)/u.test(t);
  const minus = /(zmenš|sníž|zlevn|ubral|odlil|méně|menší)/.test(t);
  const kandidati: (() => Scenar | null)[] = [];
  if (/jak(á|ou) část/.test(t) && !r.zlomky.length) kandidati.push(() => jakaCastScenar(zadani, o));
  else if (r.cislo && r.zlomky.length) {
    if (zmena && r.zlomky.length === 1) kandidati.push(() => zmenaCisla(r, o, minus, p5), () => zvetseneO(r, o, minus));
    else if (zeZbytku && r.zlomky.length === 2) kandidati.push(() => castZeZbytku(r, o), () => castZeZbytkuPozpatku(r, o));
    else {
      if (naCelek && r.zlomky.length === 1) kandidati.push(() => celekZCasti(r, o));
      const zbyvaCast = /(zbývá|zbude|zůstane)[^.]*?(polovin|třetin|čtvrtin|pětin|šestin|osmin|\d+\/\d+)/.test(t);
      if (naCelek && r.zlomky.length >= 2 && !zbyvaCast) kandidati.push(() => castiCelkuPozpatku(r, o));
      if (zbytek && !naCelek) kandidati.push(() => castiCelku(r, o, "zbytek", p5));
      if (dohromady && !naCelek && r.zlomky.length >= 2) kandidati.push(() => castiCelku(r, o, "dohromady", p5));
      if (!zbytek && !naCelek && r.zlomky.length <= 2) kandidati.push(() => zlomekZCisla(r, o));
      // záloha (rozhodne shoda s uloženou odpovědí): „Tři pětiny žáků jsou dívky. Chlapců je 80. Kolik žáků má škola?“
      if (!naCelek && !zbyvaCast) kandidati.push(() => castiCelkuPozpatku(r, o), () => castiCelku(r, o, "zbytek", p5));
    }
  } else if (!r.cislo && r.zlomky.length >= 2 && (zbytek || dohromady)) kandidati.push(() => castiCelku(r, o, zbytek ? "zbytek" : "dohromady", p5));
  for (const k of kandidati) { const sc = k(); if (sc) return sc; }
  return null;
}

function castiCelku(r: Rozbor, o: { q: Q; jednotka: string }, co: "zbytek" | "dohromady", p5 = false): Scenar | null {
  const z = r.zlomky.map(zkrat), D = z.reduce((a, q) => nsn(a, q[1]), 1);
  if (D > 24) return null;
  const kusy = z.map((q) => (q[0] * D) / q[1]), soucet = kusy.reduce((a, b) => a + b, 0);
  if (soucet > D || (co === "zbytek" && soucet === D)) return null;
  const vysledekDilku = co === "zbytek" ? D - soucet : soucet;
  const sCislem = !!r.cislo && o.q[1] === 1 && o.jednotka !== undefined && !/\//.test(String(o.q));
  const naDilek = sCislem ? r.cislo! / D : 0;
  if (sCislem && !Number.isInteger(naDilek)) return null;
  const vysledek: Q = sCislem ? [vysledekDilku * naDilek, 1] : zkrat([vysledekDilku, D]);
  if (vysledek[0] !== o.q[0] || vysledek[1] !== o.q[1]) return null;
  if (p5 && sCislem) return castiCelkuP5(r.cislo!, r.zlomky, kusy, D, co, o);
  const jed = o.jednotka ? ` ${o.jednotka}` : "";

  const celek: Stav = { rady: [[{ w: D, t: sCislem ? `celek = ${r.cislo}${jed}` : "celek = 1" }]], celek: true };
  const rozdeleny: Stav = { rady: [dilky(D)], celek: true };
  const casti = (skrtnout: boolean): Dil[] => [...pasek(kusy.map((k): [number, string, boolean, boolean] => [k, zt([k, D]), skrtnout, !skrtnout])), ...(co === "zbytek" ? dilky(D - soucet) : dilky(D - soucet))];
  const vyznaceno: Stav = { rady: [casti(co === "zbytek")], celek: true };
  const svorkaOd = co === "zbytek" ? kusy.length : 0, svorkaDo = co === "zbytek" ? kusy.length + (D - soucet) - 1 : kusy.length - 1;
  const prevody = z.map((q, i) => (q[1] === D ? `${zt(q)} = ${dilku(kusy[i])}` : `${zt(q)} = ${zt([kusy[i], D])}, tedy ${dilku(kusy[i])}`)).join(", ");

  const kroky: KrokDilku[] = [
    { text: `Celek${sCislem ? ` (${r.cislo}${jed})` : ""} nakresli jako pásek. Části ze zadání z něj ${co === "zbytek" ? "odebereš a zbytek je odpověď" : "vyznačíš a sečteš"}.`, stavy: [celek] },
    { text: "Pásek rozděl na stejné dílky, aby šly vyznačit všechny zlomky.", otazka: otazkaJmenovatel(z, D), stavy: [rozdeleny] },
    { text: `${prevody}. ${co === "zbytek" ? "Tyhle dílky škrtni, ty už nezbudou." : "Vyznač je."}`, stavy: [vyznaceno], radky: [{ vypocet: [z.map(zt).join(" + "), ...(z.every((q) => q[1] === D) ? [] : [kusy.map((k) => zt([k, D])).join(" + ")]), zt([soucet, D])].join(" = "), poznamka: co === "zbytek" ? "odebráno" : "vyznačeno" }] },
  ];
  if (sCislem) {
    kroky.push({ text: `Celek ${r.cislo}${jed} má ${dilku(D)}. Kolik je jeden dílek?`, pocet: { l: `${r.cislo} : ${D}`, v: `${naDilek}${jed}`, poznamka: "1 dílek", kde: { ...vyznaceno }, po: vyznaceno } });
  }
  const zbyva = { rady: vyznaceno.rady, celek: true, svorka: [svorkaOd, svorkaDo] as [number, number] };
  kroky.push({
    text: co === "zbytek" ? `Neškrtnuté dílky jsou zbytek: ${dilku(D - soucet)} z ${D}.` : `Vyznačené dílky: ${dilku(soucet)} z ${D}.`,
    pocet: sCislem ? { l: `${vysledekDilku} · ${naDilek}`, v: `${vysledek[0]}${jed}`, kde: zbyva, po: zbyva } : { l: co === "zbytek" ? `${D}/${D} − ${soucet}/${D}` : kusy.map((k) => `${k}/${D}`).join(" + "), v: zt(vysledek), kde: zbyva, po: zbyva },
  });
  return sestavDilky({
    nazev: "Slovní úloha se zlomky",
    plan: { jmena: [""], sirka: D },
    kroky,
    ptaSe: co === "zbytek" ? (sCislem ? kolik(o.jednotka, "zbývá") : "Jaká část zbývá? Výsledek zkrať.") : sCislem ? "Kolik je to dohromady?" : "Jaká část je to dohromady? Výsledek zkrať.",
    odpoved: co === "zbytek" ? `Zbývá ${zt(vysledek)}${sCislem ? jed : ""}.` : `Dohromady ${zt(vysledek)}${sCislem ? jed : ""}.`,
    zkouska: co === "zbytek" ? [{ vypocet: `Kontrola: ${[...kusy, D - soucet].map((k) => `${k}/${D}`).join(" + ")} = 1`, poznamka: "celek" }] : [],
    rada: "Celek je 1 (celý pásek). Zlomky převeď na stejné dílky, pak je můžeš sčítat a odčítat.",
    pozor: co === "zbytek" ? "Odpověď je zbytek, ne to, co se odebralo. Části od celku odečti." : "Než zlomky sečteš, převeď je na stejné dílky (společný jmenovatel).",
  });
}

function castZeZbytku(r: Rozbor, o: { q: Q; jednotka: string }, pozpatku = false): Scenar | null {
  if (pozpatku) return castZeZbytkuPozpatku(r, o);
  const [[a, b], [c, d]] = r.zlomky.map(zkrat), N = r.cislo!;
  // nejmenší počet dílků T: dělitelný b a zbytek po první části dělitelný d
  let T = 0;
  for (let k = 1; k <= 12 && !T; k++) if (((b - a) * k) % d === 0) T = b * k;
  if (!T || T > 24 || N % T) return null;
  const prvni = (a * T) / b, zbytek1 = T - prvni, druha = (c * zbytek1) / d, konec = zbytek1 - druha, naDilek = N / T;
  if (konec * naDilek !== o.q[0] || o.q[1] !== 1) return null;
  const jed = o.jednotka ? ` ${o.jednotka}` : "";
  const celek: Stav = { rady: [[{ w: T, t: `${N}${jed}` }]], celek: true };
  const rozdeleny: Stav = { rady: [dilky(T)], celek: true };
  const po1: Stav = { rady: [[...pasek([[prvni, zt([a, b]), true]]), ...dilky(zbytek1)]], celek: true };
  const po2: Stav = { rady: [[...pasek([[prvni, zt([a, b]), true], [druha, zt([c, d]), true]]), ...dilky(konec)]], celek: true };
  const zbyva = { ...po2, svorka: [2, 2 + konec - 1] as [number, number] };
  return sestavDilky({
    nazev: "Část ze zbytku",
    plan: { jmena: [""], sirka: T },
    kroky: [
      { text: `Celek ${N}${jed} nakresli jako pásek. Pozor: druhá část se bere ze zbytku, ne z celku.`, stavy: [celek] },
      { text: `Pásek rozděl na ${dilku(T)}: ${zt([a, b])} ${jsou(prvni)} ${dilku(prvni)} a zbytek ${dilku(zbytek1)} jde rozdělit na ${d} stejné části.`, stavy: [rozdeleny], pocet: { l: `${N} : ${T}`, v: `${naDilek}${jed}`, poznamka: "1 dílek", kde: rozdeleny, po: rozdeleny } },
      { text: `Nejdřív ${zt([a, b])} celku: škrtni ${dilku(prvni)}. Zbytek má ${dilku(zbytek1)}.`, stavy: [po1], radky: [{ vypocet: `${zt([a, b])} z ${dilkuZ(T)} = ${prvni}`, poznamka: "první část" }] },
      {
        text: `Pak ${zt([c, d])} ze zbytku: zbytek ${dilku(zbytek1)} rozděl na ${d} části, jedna část je ${dilku(zbytek1 / d)}. Škrtni ${dilku(druha)}.`,
        otazka: [`Z čeho se bere ${zt([c, d])}?`, [`ze zbytku (${dilkuZ(zbytek1)})`, `z celku (${dilkuZ(T)})`], "„Ze zbývající“ znamená ze zbytku po první části.", `V zadání je „ze zbývající“. Bere se ze zbytku, tedy z ${dilkuZ(zbytek1)}.`],
        stavy: [po2], radky: [{ vypocet: `${zt([c, d])} z ${dilkuZ(zbytek1)} = ${druha}`, poznamka: "ze zbytku" }],
      },
      { text: `Na konci ${konec >= 2 && konec <= 4 ? "zbývají" : "zbývá"} ${dilku(konec)} a jeden dílek je ${naDilek}${jed}.`, pocet: { l: `${konec} · ${naDilek}`, v: `${konec * naDilek}${jed}`, kde: zbyva, po: zbyva } },
    ],
    ptaSe: kolik(o.jednotka, "zůstalo"),
    odpoved: `Zůstalo ${konec * naDilek}${jed}.`,
    zkouska: [{ vypocet: `Kontrola: ${prvni * naDilek} + ${druha * naDilek} + ${konec * naDilek} = ${N}`, poznamka: "sedí" }],
    rada: "Rozliš „z celku“ a „ze zbytku“. Ze zbytku se počítá až po odebrání první části.",
    pozor: "„Třetina ze zbývající“ je třetina zbytku, ne třetina celku.",
  });
}

function zlomekZCisla(r: Rozbor, o: { q: Q; jednotka: string }): Scenar | null {
  // „a/b ze c/d z N“: nejdřív c/d z N (poslední zmíněný zlomek), pak a/b z výsledku
  const poradi = [...r.zlomky].reverse().map(zkrat);
  let N = r.cislo!;
  const kroky: KrokDilku[] = [];
  const jed = o.jednotka ? ` ${o.jednotka}` : "";
  poradi.forEach(([a, b], i) => {
    const dilek = N / b, posledni = i === poradi.length - 1;
    if (!Number.isInteger(dilek) || b > 24) { N = NaN; return; }
    const cele: Stav = { rady: [[{ w: b, t: `${N}${jed}` }]], celek: true };
    const rozd: Stav = { rady: [pasek([...Array.from({ length: b }, (): [number, string?] => [1, b <= 10 ? String(dilek) : undefined])])], celek: true };
    const vyzn: Stav = { rady: [[...pasek([[a, zt([a, b]), false, true]]), ...dilky(b - a)]], celek: true, svorka: [0, 0] };
    kroky.push({ text: `${i === 0 ? "" : "Teď "}${zt([a, b])} z ${N}${jed}: jmenovatel ${b} říká, na kolik dílků celek rozdělíš.`, stavy: [cele] });
    kroky.push({ text: `${N} rozděl na ${stejnych(b)}. Jeden dílek je ${N} : ${b} = ${dilek}.`, stavy: [rozd], radky: [{ vypocet: `${N} : ${b} = ${dilek}`, poznamka: "1 dílek" }] });
    kroky.push({ text: `Čitatel ${a} říká, kolik dílků vezmeš.`, pocet: { l: `${a} · ${dilek}`, v: `${a * dilek}${posledni ? jed : ""}`, poznamka: `${zt([a, b])} z ${N}`, kde: vyzn, po: vyzn } });
    N = a * dilek;
  });
  if (!Number.isInteger(N) || N !== o.q[0] || o.q[1] !== 1) return null;
  return sestavDilky({
    nazev: "Zlomek z čísla",
    plan: { jmena: [""], sirka: Math.max(...poradi.map((q) => q[1])) },
    kroky,
    ptaSe: "Kolik to je?",
    odpoved: `Výsledek je ${N}${jed}.`,
    zkouska: [],
    rada: "Zlomek z čísla: vyděl jmenovatelem a vynásob čitatelem.",
    pozor: "Nejdřív děl jmenovatelem (jeden dílek), teprve pak násob čitatelem.",
  });
}

function jakaCastScenar(zadani: string, o: { q: Q; jednotka: string }): Scenar | null {
  const t = zadani.replace(/\$/g, "");
  let cast: number, celek: number;
  const m = t.match(/z (\d+) je (\d+)/);
  if (m) { celek = Number(m[1]); cast = Number(m[2]); }
  else {
    // „má 8 stejných dílků… snědla 3 dílky“, „20 dětí a 5 z nich“, „1 díl a brácha 2 díly“
    const cisla = [...t.matchAll(/\d+/g)].map((x) => Number(x[0]));
    if (cisla.length < 2 || cisla.length > 3) return null;
    celek = cisla[0];
    cast = cisla.slice(1).reduce((a, b) => a + b, 0);
  }
  if (!(cast > 0 && cast < celek)) return null;
  const v = zkrat([cast, celek]);
  if (v[0] !== o.q[0] || v[1] !== o.q[1]) return null;
  if (celek > 24) return jakaCastVelka(cast, celek, v);
  const rozd: Stav = { rady: [dilky(celek)], celek: true };
  const vyzn: Stav = { rady: [[...pasek([[cast, String(cast), false, true]]), ...dilky(celek - cast)]], celek: true, svorka: [0, 0] };
  return sestavDilky({
    nazev: "Jaká část",
    plan: { jmena: [""], sirka: celek },
    kroky: [
      { text: `Celek má ${dilku(celek)}. To bude jmenovatel.`, stavy: [rozd] },
      { text: `Vyznač ${dilku(cast)}, na které se ptá úloha. To bude čitatel.`, stavy: [vyzn], radky: [{ vypocet: `část = ${cast}/${celek}`, poznamka: "čitatel/jmenovatel" }] },
      { text: `Část je ${cast}/${celek}.${nsd(cast, celek) > 1 ? " Zlomek ještě zkrať." : ""}`, pocet: { l: `${cast}/${celek}`, v: zt(v), kde: vyzn, po: vyzn } },
    ],
    ptaSe: "Jaká je to část?",
    odpoved: `Je to ${zt(v)} celku.`,
    zkouska: [],
    rada: "Čitatel je, kolik dílků bereš. Jmenovatel je, na kolik dílků je celek rozdělený.",
    pozor: "Do jmenovatele patří celek, ne zbytek.",
  });
}

/** Velký celek (60): dílky po NSD, např. 60 = 4 dílky po 15, 45 = 3 dílky. */
function jakaCastVelka(cast: number, celek: number, v: Q): Scenar | null {
  const g = celek / v[1];
  if (v[1] > 12) return null;
  const rozd: Stav = { rady: [Array.from({ length: v[1] }, (): Dil => ({ w: 1, t: String(g) }))], celek: true };
  const vyzn: Stav = { rady: [[...Array.from({ length: v[0] }, (): Dil => ({ w: 1, t: String(g), navic: true })), ...Array.from({ length: v[1] - v[0] }, (): Dil => ({ w: 1, t: String(g) }))]], celek: true, svorka: [0, v[0] - 1] };
  const deli = [g, ...[5, 10, 3, 2].filter((x) => x !== g && cast % x === 0 && celek % x === 0)].slice(0, 3);
  return sestavDilky({
    nazev: "Jaká část",
    plan: { jmena: [""], sirka: v[1] },
    kroky: [
      { text: `Část zapiš jako zlomek: kolik ze kolika. Část ${cast} je čitatel, celek ${celek} je jmenovatel.`, radky: [{ vypocet: `část = ${cast}/${celek}`, poznamka: "část/celek" }] },
      { text: `${celek} i ${cast} rozděl na stejné dílky po ${g}.`, otazka: [`Jakým největším číslem jde vydělit ${cast} i ${celek}?`, deli.map(String), `${cast} = ${v[0]} · ${g} a ${celek} = ${v[1]} · ${g}.`, `Zkus větší číslo: ${g} jde vydělit ${cast} i ${celek}.`], stavy: [rozd], radky: [{ vypocet: `${celek} : ${g} = ${v[1]}`, poznamka: "dílků v celku" }] },
      { text: `Část ${cast} jsou vyznačené dílky.`, pocet: { l: `${cast}/${celek}`, v: zt(v), poznamka: `zkráceno ${g}`, kde: vyzn, po: vyzn } },
    ],
    ptaSe: "Jaká je to část?",
    odpoved: `${cast} z ${celek} jsou ${zt(v)}.`,
    zkouska: [{ vypocet: `Kontrola: ${celek} : ${v[1]} · ${v[0]} = ${cast}`, poznamka: "sedí" }],
    rada: "Jaká část: část dej do čitatele, celek do jmenovatele a zkrať.",
    pozor: "Nezapomeň zlomek zkrátit na základní tvar.",
  });
}

/** „Číslo zvětšené o svou polovinu je 15“: číslo = b dílků, přidá se a dílků, dohromady b + a dílků. */
function zvetseneO(r: Rozbor, o: { q: Q; jednotka: string }, zmensene: boolean): Scenar | null {
  const [a, b] = zkrat(r.zlomky[0]), N = r.cislo!, dilku2 = zmensene ? b - a : b + a, dilek = N / dilku2;
  if (!Number.isInteger(dilek) || dilku2 <= 0 || b > 12 || b * dilek !== o.q[0] || o.q[1] !== 1) return null;
  const cislo: Stav = { rady: [dilky(b)], celek: true };
  const zmena: Stav = { rady: [zmensene ? [...dilky(b - a), ...Array.from({ length: a }, (): Dil => ({ w: 1, pryc: true }))] : [...dilky(b), ...Array.from({ length: a }, (): Dil => ({ w: 1, navic: true }))]] };
  const hotovo: Stav = { ...zmena, svorka: [0, dilku2 - 1] };
  const sDilky = (t: Stav): Stav => ({ ...t, rady: t.rady.map((rada) => rada.map((d) => (d.pryc ? d : { ...d, t: String(dilek) }))) });
  return sestavDilky({
    nazev: zmensene ? "Číslo zmenšené o část" : "Číslo zvětšené o část",
    plan: { jmena: [""], sirka: b + (zmensene ? 0 : a) },
    kroky: [
      { text: `Hledané číslo nakresli jako pásek z ${dilkuZ(b)} (jmenovatel ${b}).`, stavy: [cislo] },
      { text: `${zmensene ? "Ubereš" : "Přidáš"} ${zt([a, b])} čísla, to je ${dilku(a)}.`, otazka: [`Kolik dílků ${zmensene ? "ubereš" : "přidáš"}?`, [String(a), String(b), String(a + b)], `${zt([a, b])} z ${dilkuZ(b)} ${jsou(a)} ${dilku(a)}.`, `${zt([a, b])} znamená ${a} z ${dilkuZ(b)}.`], stavy: [zmena] },
      { text: `${zmensene ? "Zbylé" : dilku2 <= 4 ? "Všechny" : "Všech"} ${dilku(dilku2)} ${jsou(dilku2)} dohromady ${N}.`, pocet: { l: `${N} : ${dilku2}`, v: dilek, poznamka: "1 dílek", kde: hotovo, po: sDilky(hotovo) } },
      { text: `Hledané číslo má ${dilku(b)}.`, pocet: { l: `${b} · ${dilek}`, v: b * dilek, kde: { ...sDilky(zmena), svorka: [0, b - 1] }, po: sDilky(zmena) } },
    ],
    ptaSe: "Jaké je hledané číslo?",
    odpoved: `Hledané číslo je ${b * dilek}.`,
    zkouska: [{ vypocet: `Kontrola: ${b * dilek} ${zmensene ? "−" : "+"} ${a * dilek} = ${N}`, poznamka: "sedí" }],
    rada: "Neznámé číslo je celý pásek. Jeho část jsou dílky z toho pásku.",
    pozor: `${N} není hledané číslo, ale číslo ${zmensene ? "zmenšené" : "zvětšené"} o ${zt([a, b])}.`,
  });
}

/** „První den 2/5, druhý den 1/3 ze zbytku a třetí den posledních 18 kg. Kolik bylo na začátku?“ */
function castZeZbytkuPozpatku(r: Rozbor, o: { q: Q; jednotka: string }): Scenar | null {
  const [[a, b], [c, d]] = r.zlomky.map(zkrat), N = r.cislo!;
  let T = 0;
  for (let k = 1; k <= 12 && !T; k++) if (((b - a) * k) % d === 0) T = b * k;
  if (!T || T > 24) return null;
  const prvni = (a * T) / b, zbytek1 = T - prvni, druha = (c * zbytek1) / d, konec = zbytek1 - druha, dilek = N / konec;
  if (!Number.isInteger(dilek) || T * dilek !== o.q[0]) return null;
  const jed = o.jednotka ? ` ${o.jednotka}` : "";
  const rozd: Stav = { rady: [dilky(T)], celek: true };
  const po1: Stav = { rady: [[...pasek([[prvni, zt([a, b]), true]]), ...dilky(zbytek1)]], celek: true };
  const po2: Stav = { rady: [[...pasek([[prvni, zt([a, b]), true], [druha, zt([c, d]), true]]), ...pasek([[konec, `${N}${jed}`, false, true]])]], celek: true };
  const sDilky: Stav = { rady: [Array.from({ length: T }, (): Dil => ({ w: 1, t: String(dilek) }))], celek: true };
  return sestavDilky({
    nazev: "Část ze zbytku pozpátku",
    plan: { jmena: [""], sirka: T },
    kroky: [
      { text: `Celek nakresli jako pásek. Rozděl ho na ${dilku(T)}: ${zt([a, b])} ${jsou(prvni)} ${dilku(prvni)} a zbytek ${dilku(zbytek1)} jde rozdělit na ${d} části.`, stavy: [rozd] },
      { text: `Nejdřív ${zt([a, b])} celku: škrtni ${dilku(prvni)}.`, stavy: [po1] },
      {
        text: `Pak ${zt([c, d])} ze zbytku: ${zbytek1} : ${d} = ${zbytek1 / d}, škrtni ${dilku(druha)}.`,
        otazka: [`Z čeho se bere ${zt([c, d])}?`, [`ze zbytku (${dilkuZ(zbytek1)})`, `z celku (${dilkuZ(T)})`], "Ze zbytku po prvním dni.", `V zadání je „ze zbytku“. Bere se ze zbytku, tedy z ${dilkuZ(zbytek1)}.`],
        stavy: [po2], radky: [{ vypocet: `${zt([c, d])} z ${dilkuZ(zbytek1)} = ${druha}`, poznamka: "ze zbytku" }],
      },
      { text: `Zbylé ${dilku(konec)} ${jsou(konec)} posledních ${N}${jed}.`, pocet: { l: `${N} : ${konec}`, v: `${dilek}${jed}`, poznamka: "1 dílek", kde: { ...po2, svorka: [2, 2] }, po: sDilky } },
      { text: `Na začátku bylo všech ${T} dílků.`, pocet: { l: `${T} · ${dilek}`, v: `${T * dilek}${jed}`, kde: { ...sDilky, svorka: [0, T - 1] }, po: sDilky } },
    ],
    ptaSe: "Kolik bylo na začátku?",
    odpoved: `Na začátku bylo ${T * dilek}${jed}.`,
    zkouska: [{ vypocet: `Kontrola: ${prvni * dilek} + ${druha * dilek} + ${N} = ${T * dilek}`, poznamka: "sedí" }],
    rada: "Kresli od celku: odeber části v pořadí ze zadání. Co zbude, je známé množství.",
    pozor: "Druhá část se bere ze zbytku, ne z celku.",
  });
}

const NAZVY: Record<string, string> = { "1/2": "polovina", "1/3": "třetina", "2/3": "dvě třetiny", "1/4": "čtvrtina", "3/4": "tři čtvrtiny", "1/5": "pětina", "2/5": "dvě pětiny", "3/5": "tři pětiny", "4/5": "čtyři pětiny", "1/6": "šestina", "5/6": "pět šestin", "1/8": "osmina", "3/8": "tři osminy", "5/8": "pět osmin", "7/8": "sedm osmin", "1/10": "desetina" };
const nazev = (q: Q) => NAZVY[zt(q)] ?? zt(q);
const Velke = (t: string) => t.charAt(0).toUpperCase() + t.slice(1);
const jed = (o: { jednotka: string }) => (o.jednotka ? ` ${o.jednotka}` : "");
/** Část čísla bez sčítání zlomků (5. třída): N : b · a. */
const castCisla = (N: number, [a, b]: Q) => (a === 1 ? `${N} : ${b}` : `${N} : ${b} · ${a}`);
const castHodnota = (N: number, [a, b]: Q) => (N / b) * a;

/** 5. třída: „Eva měla 120 korun. Třetinu utratila za sešity a čtvrtinu za pití. Kolik jí zbylo?“ – každá část zvlášť, pak odečíst. */
function castiCelkuP5(N: number, z: Q[], kusy: number[], D: number, co: "zbytek" | "dohromady", o: { q: Q; jednotka: string }): Scenar | null {
  const hodnoty = z.map((q) => castHodnota(N, q));
  if (!hodnoty.every(Number.isInteger)) return null;
  const j = jed(o), naDilek = N / D;
  const celek: Stav = { rady: [[{ w: D, t: `${N}${j}` }]], celek: true };
  const vyzn = (k: number): Stav => ({ rady: [[...pasek(kusy.slice(0, k).map((w, i): [number, string, boolean, boolean] => [w, String(hodnoty[i]), co === "zbytek", co !== "zbytek"])), ...dilky(D - kusy.slice(0, k).reduce((a, b) => a + b, 0))]], celek: true });
  const soucet = kusy.reduce((a, b) => a + b, 0);
  const vysledek = co === "zbytek" ? N - hodnoty.reduce((a, b) => a + b, 0) : hodnoty.reduce((a, b) => a + b, 0);
  const hotovo: Stav = { ...vyzn(z.length), svorka: co === "zbytek" ? [z.length, z.length + D - soucet - 1] : [0, z.length - 1] };
  const kroky: KrokDilku[] = [{ text: `Celek ${N}${j} nakresli jako pásek. ${co === "zbytek" ? "Části, které ubyly, z něj škrtneš. Co zbude, je odpověď." : "Části vyznačíš a sečteš."}`, stavy: [celek] }];
  z.forEach((q, i) => {
    const spatne = [N * q[0] + (q[1] === 1 ? 1 : 0), N - hodnoty[i], N / q[0] + 1].filter((x) => Number.isInteger(x) && x !== hodnoty[i]);
    kroky.push({
      text: `${Velke(nazev(q))} z ${N}: vyděl ${q[1]}${q[0] > 1 ? ` a vynásob ${q[0]}` : ""}. ${castCisla(N, q)} = ${hodnoty[i]}.`,
      ...(i === 0 ? { otazka: [`Kolik ${q[0] > 1 ? "jsou" : "je"} ${nazev(q)} z ${N}?`, [String(hodnoty[i]), ...[...new Set(spatne)].slice(0, 2).map(String)], `${castCisla(N, q)} = ${hodnoty[i]}.`, `${Velke(nazev(q))} z ${N} je ${castCisla(N, q)} = ${hodnoty[i]}.`] as KrokDilku["otazka"] } : {}),
      stavy: [vyzn(i + 1)], radky: [{ vypocet: `${castCisla(N, q)} = ${hodnoty[i]}`, poznamka: nazev(q) }],
    });
  });
  kroky.push({
    text: co === "zbytek" ? `Od celku odečti ${z.length === 1 ? "tuto část" : z.length === 2 ? "obě části" : "všechny části"}.` : "Sečti části.",
    pocet: { l: co === "zbytek" ? [N, ...hodnoty].join(" − ") : hodnoty.join(" + "), v: `${vysledek}${j}`, kde: hotovo, po: hotovo },
  });
  void naDilek;
  return sestavDilky({
    nazev: "Části celku",
    plan: { jmena: [""], sirka: D },
    kroky,
    ptaSe: co === "zbytek" ? kolik(o.jednotka, "zbylo") : "Kolik je to dohromady?",
    odpoved: co === "zbytek" ? `Zbylo ${vysledek}${j}.` : `Dohromady ${vysledek}${j}.`,
    zkouska: co === "zbytek" ? [{ vypocet: `Kontrola: ${[...hodnoty, vysledek].join(" + ")} = ${N}`, poznamka: "sedí" }] : [],
    rada: "Část z čísla: vyděl jmenovatelem a vynásob čitatelem. Každou část spočítej zvlášť.",
    pozor: co === "zbytek" ? "Odpověď je to, co zbylo, ne to, co ubylo." : "Každou část počítej z celku.",
  });
}

/** „Pětina knihy má 14 stran. Kolik stran má celá kniha?“ */
function celekZCasti(r: Rozbor, o: { q: Q; jednotka: string }): Scenar | null {
  const [a, b] = zkrat(r.zlomky[0]), N = r.cislo!, dilek = N / a;
  if (!Number.isInteger(dilek) || b > 12 || b * dilek !== o.q[0] || o.q[1] !== 1 || a >= b) return null;
  const j = jed(o);
  const rozd: Stav = { rady: [dilky(b)], celek: true };
  const cast: Stav = { rady: [[...pasek([[a, `${N}${j}`, false, true]]), ...dilky(b - a)]], celek: true };
  const sDilky: Stav = { rady: [Array.from({ length: b }, (_, i): Dil => ({ w: 1, t: String(dilek), ...(i < a ? { navic: true } : {}) }))], celek: true };
  return sestavDilky({
    nazev: "Celek z části",
    plan: { jmena: [""], sirka: b },
    kroky: [
      { text: `${Velke(nazev([1, b]))} znamená, že celek rozdělíš na ${dilku(b)}. Nakresli ho jako pásek.`, stavy: [rozd] },
      { text: `${Velke(nazev([a, b]))} ${a === 1 ? "je 1 dílek" : `${jsou(a)} ${dilku(a)}`} a to je ${N}${j}.`, otazka: [`Kolik dílků je ${nazev([a, b])}?`, [String(a), String(b), String(b - a)].filter((x, i, p) => p.indexOf(x) === i), `${nazev([a, b])} je ${a} z ${dilkuZ(b)}.`, `${zt([a, b])}: jmenovatel ${b} jsou všechny dílky, čitatel ${a} je ta část.`], stavy: [cast] },
      ...(a > 1 ? [{ text: `Jeden dílek: ${N} rozděl na ${a}.`, pocet: { l: `${N} : ${a}`, v: `${dilek}${j}`, poznamka: "1 dílek", kde: { ...cast, svorka: [0, 0] as [number, number] }, po: sDilky } }] : [{ text: `Jeden dílek je ${N}${j}. Každý dílek je stejně velký.`, stavy: [sDilky] }]),
      { text: `Celek má ${dilku(b)}.`, pocet: { l: `${b} · ${dilek}`, v: `${b * dilek}${j}`, kde: { ...sDilky, svorka: [0, b - 1] }, po: sDilky } },
    ],
    ptaSe: "Kolik je celek?",
    odpoved: `Celek je ${b * dilek}${j}.`,
    zkouska: [{ vypocet: `Kontrola: ${castCisla(b * dilek, [a, b])} = ${N}`, poznamka: "sedí" }],
    rada: "Známá část jsou dílky. Najdi jeden dílek a pak celý pásek.",
    pozor: `${N} není celek, ale jen ${nazev([a, b])} z něj.`,
  });
}

/** „Petr ušel pětinu cesty a dvě pětiny cesty, zbývá mu 12 km. Jak dlouhá je cesta?“ */
function castiCelkuPozpatku(r: Rozbor, o: { q: Q; jednotka: string }): Scenar | null {
  const z = r.zlomky.map(zkrat), D = z.reduce((a, q) => nsn(a, q[1]), 1);
  if (D > 24) return null;
  const kusy = z.map((q) => (q[0] * D) / q[1]), soucet = kusy.reduce((a, b) => a + b, 0), zbyva = D - soucet, N = r.cislo!;
  if (zbyva <= 0 || N % zbyva || (N / zbyva) * D !== o.q[0] || o.q[1] !== 1) return null;
  const dilek = N / zbyva, j = jed(o);
  const rozd: Stav = { rady: [dilky(D)], celek: true };
  const skrt: Stav = { rady: [[...pasek(kusy.map((w, i): [number, string, boolean] => [w, zt(z[i]), true])), ...pasek([[zbyva, `${N}${j}`, false, true]])]], celek: true };
  const sDilky: Stav = { rady: [Array.from({ length: D }, (): Dil => ({ w: 1, t: String(dilek) }))], celek: true };
  return sestavDilky({
    nazev: "Celek ze zbytku",
    plan: { jmena: [""], sirka: D },
    kroky: [
      { text: `Celek nakresli jako pásek z ${dilkuZ(D)}, aby šly vyznačit ${z.map(zt).join(" i ")}.`, stavy: [rozd] },
      { text: `Škrtni části ze zadání: ${z.map((q, i) => `${zt(q)} = ${dilku(kusy[i])}`).join(", ")}. Zbylé ${dilku(zbyva)} ${jsou(zbyva)} ${N}${j}.`, otazka: [`Kolik dílků zbývá?`, [String(zbyva), String(soucet), String(D)].filter((x, i, p) => p.indexOf(x) === i), `${D} − ${soucet} = ${zbyva}.`, `Od všech ${dilkuZ(D)} odečti škrtnuté: ${D} − ${soucet} = ${zbyva}.`], stavy: [skrt] },
      { text: `Jeden dílek: ${N} rozděl na ${zbyva}.`, pocet: { l: `${N} : ${zbyva}`, v: `${dilek}${j}`, poznamka: "1 dílek", kde: { ...skrt, svorka: [z.length, z.length] }, po: sDilky } },
      { text: `Celek má ${dilku(D)}.`, pocet: { l: `${D} · ${dilek}`, v: `${D * dilek}${j}`, kde: { ...sDilky, svorka: [0, D - 1] }, po: sDilky } },
    ],
    ptaSe: "Kolik je celek?",
    odpoved: `Celek je ${D * dilek}${j}.`,
    zkouska: [{ vypocet: `Kontrola: ${[...kusy.map((k) => k * dilek), N].join(" + ")} = ${D * dilek}`, poznamka: "sedí" }],
    rada: "Zbytek jsou dílky, které nikdo nevzal. Z nich zjistíš jeden dílek a pak celek.",
    pozor: `${N} je jen zbytek, ne celek.`,
  });
}

/** „V nádrži bylo 60 l. Přilili ještě třetinu původního množství. Kolik je v nádrži?“ / „Cenu 240 Kč snížili o čtvrtinu.“ */
function zmenaCisla(r: Rozbor, o: { q: Q; jednotka: string }, minus: boolean, p5: boolean): Scenar | null {
  const [a, b] = zkrat(r.zlomky[0]), N = r.cislo!, dilek = N / b;
  if (!Number.isInteger(dilek) || b > 12) return null;
  const vysledek = minus ? N - a * dilek : N + a * dilek;
  if (vysledek !== o.q[0] || o.q[1] !== 1) return null;
  const j = jed(o);
  const cele: Stav = { rady: [[{ w: b, t: `${N}${j}` }]], celek: true };
  const sDilky: Stav = { rady: [Array.from({ length: b }, (): Dil => ({ w: 1, t: String(dilek) }))], celek: true };
  const zmeneno: Stav = { rady: [minus ? Array.from({ length: b }, (_, i): Dil => ({ w: 1, t: String(dilek), ...(i >= b - a ? { pryc: true } : {}) })) : [...sDilky.rady[0], ...Array.from({ length: a }, (): Dil => ({ w: 1, t: String(dilek), navic: true }))]] };
  const hotovo: Stav = { ...zmeneno, svorka: [0, minus ? b - a - 1 : b + a - 1] };
  return sestavDilky({
    nazev: minus ? "Zmenšení o část" : "Zvětšení o část",
    plan: { jmena: [""], sirka: minus ? b : b + a },
    kroky: [
      { text: `Původních ${N}${j} nakresli jako pásek. ${Velke(nazev([a, b]))} se počítá z původního množství.`, stavy: [cele] },
      { text: `Rozděl ho na ${dilku(b)}. Jeden dílek je ${N} : ${b} = ${dilek}.`, otazka: [`Kolik je ${nazev([1, b])} z ${N}?`, [String(dilek), String(N * b), String(N - b)].filter((x, i, p) => p.indexOf(x) === i), `${N} : ${b} = ${dilek}.`, `${Velke(nazev([1, b]))} je jeden z ${dilkuZ(b)}: ${N} : ${b} = ${dilek}.`], stavy: [sDilky], radky: [{ vypocet: `${N} : ${b} = ${dilek}`, poznamka: "1 dílek" }] },
      { text: `${minus ? "Ubere" : "Přidá"} se ${nazev([a, b])}, to ${a === 1 ? `je 1 dílek (${dilek})` : `${jsou(a)} ${dilku(a)}`}.`, stavy: [zmeneno], radky: a === 1 ? [] : [{ vypocet: `${a} · ${dilek} = ${a * dilek}`, poznamka: minus ? "ubylo" : "přibylo" }] },
      { text: minus ? `Zbývá ${dilku(b - a)}.` : `Teď ${jsou(b + a)} tu ${dilku(b + a)}.`, pocet: { l: minus ? `${N} − ${a * dilek}` : `${N} + ${a * dilek}`, v: `${vysledek}${j}`, kde: hotovo, po: hotovo } },
    ],
    ptaSe: "Kolik je to teď?",
    odpoved: `Teď je to ${vysledek}${j}.`,
    zkouska: [],
    rada: p5 ? "Nejdřív spočítej, kolik je ta část. Pak ji přičti nebo odečti." : "Část počítej z původního množství, pak ji přičti nebo odečti.",
    pozor: `${minus ? "Odečítá" : "Přičítá"} se ${nazev([a, b])} z ${N}, ne číslo ${b}.`,
  });
}
