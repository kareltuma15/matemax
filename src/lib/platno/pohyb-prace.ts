import type { Scenar } from "./typy";
import { sestavDilky, type KrokDilku, type Plan, type Stav, type ZadaniScenare } from "./dilky";
import { obrazPasku } from "./procenta";
import { obrazSceny, type Jezdec, type Scena, type Usek } from "./sceny";

/**
 * Slovní úlohy 9. třídy o pohybu, společné práci a úměře. Pohyb: silnice a vozidla, každá hodina je jeden úsek. Práce:
 * celá práce je rozdělená na tolik dílků, aby každý za hodinu udělal celý počet (nemusí se sčítat zlomky). Typ a údaje
 * úlohy jsou zapsané ručně podle id (ULOHY dole) a scénář platí jen tehdy, když vyjde stejně jako uložená odpověď.
 */
const kulate = (x: number) => Number(x.toFixed(6));
export const cz = (x: number) => { const [c, d] = String(kulate(x)).split("."); return c.replace(/\B(?=(\d{3})+(?!\d))/g, " ") + (d ? `,${d}` : ""); };
export const jine = (spravna: string, ...dalsi: string[]) => [spravna, ...dalsi.filter((x, i, p) => x !== spravna && p.indexOf(x) === i)].slice(0, 3);
export const sklon = (n: number, a: string, b: string, c: string) => `${cz(n)} ${n === 1 ? a : n > 1 && n < 5 || !Number.isInteger(n) ? b : c}`;
export const hodin = (n: number) => sklon(n, "hodina", "hodiny", "hodin"), dni = (n: number) => sklon(n, "den", "dny", "dní");
export const dilku = (n: number) => sklon(n, "dílek", "dílky", "dílků");
export const velke = (x: string) => x[0].toUpperCase() + x.slice(1);
const nsn = (a: number, b: number): number => { let x = a; while (x % b) x += a; return x; };
/** Hodiny na hodiny a minuty: 1,2 → „1 h 12 min“. */
const hMin = (h: number) => { const m = Math.round(h * 60), c = Math.floor(m / 60); return [c ? `${c} h` : "", m % 60 ? `${m % 60} min` : ""].filter(Boolean).join(" "); };
const naHodinach = (h: number) => { const m = Math.round(h * 60); return `${Math.floor(m / 60)}:${String(m % 60).padStart(2, "0")}`; };

export interface Vysledek { sc: Scenar; /** výsledek tak, jak ho plátno ukáže */ v: string }
type Zbytek = Omit<ZadaniScenare, "plan">;
export const slozit = (plan: Plan, z: Zbytek): Vysledek => ({ v: String(z.kroky[z.kroky.length - 1].pocet!.v), sc: sestavDilky({ obraz: obrazSceny, ...z, plan }) });
/** Výpočet, který obrázek jen doprovází (předtím i potom), nebo ho změní na `po`. */
export const pocet = (l: string, v: string, kde: Stav, po: Stav = kde, poznamka?: string) => ({ l, v, kde, po, ...(poznamka ? { poznamka } : {}) });

// ── pohyb ───────────────────────────────────────────────────────────────────
export const CESTA: Plan = { jmena: [], sirka: 0, pod: true };
type Cesta = Extract<Scena, { typ: "cesta" }>;
export const silnice = (delka: number, jezdci: Jezdec[], dalsi: Partial<Cesta> = {}): Stav => ({ rady: [], scena: { typ: "cesta", delka, jezdci, ...dalsi } });
export const useky = (n: number, km: number, t?: string): Usek[] => Array.from({ length: n }, () => ({ km, t }));
export const km = (x: number) => `${cz(x)} km`;
export const svorka = (od: number, doo: number, t: string) => ({ mezera: { od, do: doo, t } });

/** Dráha = rychlost · čas, čas v celých hodinách. */
function draha(v: number, t: number, kdo = "auto"): Vysledek {
  const D = v * t, st = (n: number, kolik = "?") => silnice(D, [{ jm: kdo, od: 0, useky: useky(n, v, km(v)) }], svorka(0, D, kolik));
  return slozit(CESTA, {
    nazev: "Jak daleko dojede", kroky: [
      { text: `Rychlost ${cz(v)} km/h znamená: za každou hodinu ${km(v)}. To je jeden úsek cesty.`, stavy: [st(0), st(1)] },
      { text: `Cesta trvá ${hodin(t)}. Každou hodinu přibude stejný úsek.`, otazka: ["Jak spočítáš celou dráhu?", jine(`${cz(v)} · ${t}`, `${cz(v)} : ${t}`, `${cz(v)} + ${t}`), `Každou hodinu přibude ${km(v)}, proto se násobí.`, `Kolik hodin, tolik úseků po ${km(v)}. Stejné úseky se násobí.`], stavy: [st(t)] },
      { text: "Dráha = rychlost krát čas.", pocet: pocet(`${cz(v)} · ${t}`, km(D), st(t), st(t, km(D))) },
    ],
    ptaSe: "Jak dlouhá je cesta?", odpoved: `Ujede ${km(D)}.`, zkouska: [{ vypocet: `${cz(D)} : ${t} = ${cz(v)}`, poznamka: "kontrola: rychlost" }],
    rada: "Kolik ujede za jednu hodinu, už víš. Násob to počtem hodin.", pozor: "Dráha = rychlost · čas. Za víc než hodinu musí vyjít víc kilometrů, než je rychlost.",
  });
}

/** Rychlost = dráha : čas. */
function rychlost(D: number, t: number, kdo: string): Vysledek {
  const v = D / t, st = (co?: string) => silnice(D, [{ jm: kdo, od: 0, useky: co ? useky(t, v, co) : [] }], svorka(0, D, km(D)));
  return slozit(CESTA, {
    nazev: "Jaká je rychlost", kroky: [
      { text: `Rychlost říká, kolik kilometrů připadne na 1 hodinu. Celá cesta má ${km(D)}.`, stavy: [st()] },
      { text: `Cesta trvala ${hodin(t)}. Rozděl ji na stejné úseky, každý je jedna hodina.`, otazka: ["Jak zjistíš délku jednoho úseku?", jine(`${cz(D)} : ${t}`, `${cz(D)} · ${t}`, `${t} : ${cz(D)}`), "Celá cesta se dělí na stejné díly.", "Celou cestu děl počtem hodin. Jeden úsek musí být kratší než celá cesta."], stavy: [st("? km")] },
      { text: "Rychlost = dráha děleno čas.", pocet: pocet(`${cz(D)} : ${t}`, `${cz(v)} km/h`, st("? km"), st(km(v))) },
    ],
    ptaSe: "Kolik kilometrů je jeden úsek?", odpoved: `Rychlost je ${cz(v)} km/h.`, zkouska: [{ vypocet: `${cz(v)} · ${t} = ${cz(D)}`, poznamka: "kontrola: celá cesta" }],
    rada: "Celou dráhu vyděl počtem hodin.", pozor: "Rychlost = dráha : čas. Je to délka cesty za jednu jedinou hodinu.",
  });
}

/** Čas = dráha : rychlost. */
function cas(D: number, v: number, kdo: string): Vysledek {
  const t = D / v, zbytek = D % v, st = (n: number) => silnice(D, [{ jm: kdo, od: 0, useky: [...useky(Math.floor(n), v, km(v)), ...(n === t && zbytek ? [{ km: zbytek, t: km(zbytek) }] : [])] }], svorka(0, D, km(D)));
  return slozit(CESTA, {
    nazev: "Jak dlouho to trvá", kroky: [
      { text: `Celá cesta má ${km(D)}.`, stavy: [st(0)] },
      { text: `Za první hodinu ujede ${km(v)}. Každou další hodinu stejně.`, otazka: ["Jak zjistíš, kolik hodin cesta trvá?", jine(`${cz(D)} : ${cz(v)}`, `${cz(D)} · ${cz(v)}`, `${cz(D)} − ${cz(v)}`), "Zjišťuješ, kolikrát se hodinový úsek vejde do celé cesty.", `Zjišťuješ, kolikrát se úsek ${km(v)} vejde do celé cesty. Na to je dělení.`], pred: st(0), stavy: [st(1)] },
      { text: "Čas = dráha děleno rychlost.", pocet: pocet(`${cz(D)} : ${cz(v)}`, `${cz(t)} h`, st(1), st(t)) },
    ],
    ptaSe: "Kolik úseků se na cestu vejde?", odpoved: `Trvá to ${hodin(t).replace("hodina", "hodinu")}.`, zkouska: [{ vypocet: `${cz(v)} · ${cz(t)} = ${cz(D)}`, poznamka: "kontrola: celá cesta" }],
    rada: "Spočítej, kolikrát se dráha za jednu hodinu vejde do celé cesty.", pozor: "Čas = dráha : rychlost.",
  });
}

/** Čas rozdělený na stejné kousky (čtvrthodiny, půlhodiny): `D` km za `n` kousků, hledá se `m` kousků. */
function kousky(D: number, n: number, m: number, kousek: string, casZnamy: string, casHledany: string, kdo: string, j = "km", pozor?: string): Vysledek {
  const jeden = kulate(D / n), v = kulate(jeden * m), delka = Math.max(D, v);
  const st = (k: number, t: string, pod: string) => silnice(delka, [{ jm: kdo, od: 0, useky: useky(k, jeden, t) }], svorka(0, k * jeden || D, pod));
  const male = m > 5 ? cz(jeden) : km(jeden);
  return slozit(CESTA, {
    nazev: "Čas po stejných kouscích", kroky: [
      { text: `Víš, že za ${casZnamy} je to ${km(D)}.`, stavy: [st(0, "", km(D))] },
      { text: `Hodiny a minuty se špatně počítají dohromady. Rozděl čas na kousky: ${kousek}.`, otazka: [`Kolikrát se ${kousek} vejde do ${casZnamy === "1 hodinu" ? "1 hodiny" : casZnamy}?`, jine(`${n}krát`, `${n + 1}krát`, `${n - 1 || n + 2}krát`), "Na plátně je každý kousek zvlášť.", `Celá hodina má ${kousek.startsWith("15") ? "čtyři kousky" : "dva kousky"}.`], stavy: [st(n, "?", km(D))] },
      { text: `Zjisti, kolik je to za ${kousek}.`, pocet: pocet(`${cz(D)} : ${n}`, km(jeden), st(n, "?", km(D)), st(n, n > 5 ? cz(jeden) : km(jeden), km(D)), `za ${kousek}`) },
      { text: `${casHledany[0].toUpperCase()}${casHledany.slice(1)}: to je ${m}krát ${kousek}.`, stavy: [st(m, male, "?")], pocet: pocet(`${m} · ${cz(jeden)}`, `${cz(v)} ${j}`, st(m, male, "?"), st(m, male, km(v))) },
    ],
    ptaSe: j === "km" ? "Kolik je to kilometrů?" : "Kolik kilometrů je to za hodinu?", odpoved: j === "km" ? `Za ${casHledany} je to ${km(v)}.` : `Rychlost je ${cz(v)} km/h.`,
    zkouska: [{ vypocet: `${n} · ${cz(jeden)} = ${cz(D)}`, poznamka: `kontrola: ${casZnamy}` }],
    rada: `Spočítej nejdřív, kolik je to za ${kousek}.`, pozor: pozor ?? "45 minut není 0,45 hodiny. Hodina má 60 minut, ne 100.".replace(/^45 minut není 0,45 hodiny/, casZnamy.includes("30 min") ? "2 h 30 min není 2,3 hodiny" : "45 minut není 0,45 hodiny"),
  });
}

interface CilSetkani { /** výsledek je vzdálenost od prvního */ kde?: boolean; /** čas odjezdu, výsledek je čas na hodinách */ odjezd?: number; /** úloha má víc otázek, plátno dovede k první */ vice?: boolean }
/** Dva proti sobě: `v` a `w` km/h, mezi nimi `D` km. */
function vstric(D: number, v: number, w: number, a: string, b: string, cil: CilSetkani = {}): Vysledek {
  const spolu = v + w, t = kulate(D / spolu), cele = Math.floor(t);
  const st = (h: number, pod?: [number, number, string], cara?: number) => silnice(D, [
    { jm: a, od: 0, useky: h === t ? [{ km: v * t, t: cil.kde || cil.vice ? "?" : km(v * t) }] : useky(h, v, km(v)) }, { jm: b, od: D, smer: -1, useky: h === t ? [{ km: w * t, t: cil.vice ? "?" : km(w * t) }] : useky(h, w, km(w)) },
  ], { ...(pod ? svorka(...pod) : {}), ...(cara !== undefined ? { cara } : {}) });
  const zacatek = st(0, [0, D, km(D)]), hodina = cele < 1 || t === 1 ? zacatek : st(1, [v, D - w, "zbývá"]), setkani = st(t, undefined, v * t);
  const kroky: KrokDilku[] = [
    { text: `Jedou proti sobě a na začátku je mezi nimi ${km(D)}.`.replace("Jedou", a === "chodec 1" ? "Jdou" : "Jedou"), stavy: [zacatek] },
    { text: "Podívej se, co se stane za první hodinu.", otazka: ["O kolik kilometrů se za hodinu přiblíží?", jine(km(spolu), km(Math.abs(v - w)), km(Math.max(v, w))), "Z cesty ukrajují oba, proto se rychlosti sčítají.", "Z cesty ukrajují oba najednou, každý ze své strany. Rychlosti sečti."], stavy: [hodina], radky: [{ vypocet: `${cz(v)} + ${cz(w)} = ${km(spolu)}`, poznamka: "za 1 hodinu" }] },
    { text: `Každou hodinu ubude ${km(spolu)}. Zjisti, kolikrát se to vejde do celé vzdálenosti.`, pocet: pocet(`${cz(D)} : ${cz(spolu)}`, `${cz(t)} h`, hodina, setkani, "čas do setkání") },
  ];
  let ptaSe = "Za kolik hodin se potkají?", odpoved = `Potkají se za ${hodin(t)}.`;
  const zkouska = [{ vypocet: cil.vice ? `${cz(spolu)} · ${cz(t)} = ${cz(D)}` : `${cz(v * t)} + ${cz(w * t)} = ${cz(D)}`, poznamka: "kontrola: celá cesta" }];
  if (cil.kde) {
    kroky.push({ text: `Místo setkání je tam, kam za ${hodin(t)} dojede ${a}.`, pocet: pocet(`${cz(v)} · ${cz(t)}`, km(v * t), setkani, silnice(D, [{ jm: a, od: 0, useky: [{ km: v * t, t: km(v * t) }] }, (setkani.scena as Cesta).jezdci[1]], { cara: v * t })) });
    ptaSe = "Jak daleko je to?"; odpoved = `Potkají se ${km(v * t)} od prvního města.`;
  }
  if (cil.odjezd !== undefined) {
    kroky.push({ text: `Převeď ${cz(t)} hodiny na hodiny a minuty. Desetinnou část vynásob 60.`, otazka: [`Kolik minut je ${cz(t - cele)} hodiny?`, jine(`${Math.round((t - cele) * 60)} minut`, `${Math.round((t - cele) * 100)} minut`, `${Math.round((t - cele) * 10)} minuty`), `${cz(t - cele)} · 60 = ${Math.round((t - cele) * 60)}.`, "Hodina má 60 minut, ne 100. Desetinnou část násob 60."], stavy: [setkani], radky: [{ vypocet: `${cz(t)} h = ${hMin(t)}`, poznamka: "čas do setkání" }] });
    kroky.push({ text: `Vyjeli v ${naHodinach(cil.odjezd)}. Přičti čas jízdy.`, pocet: pocet(`${naHodinach(cil.odjezd)} + ${hMin(t)}`, naHodinach(cil.odjezd + t), setkani) });
    ptaSe = "V kolik hodin se potkají?"; odpoved = `Potkají se v ${naHodinach(cil.odjezd + t)}.`;
  }
  return slozit(CESTA, { nazev: "Proti sobě", viceOtazek: cil.vice, kroky, ptaSe, odpoved, zkouska, rada: "Proti sobě: rychlosti sečti a celou vzdálenost tím vyděl.", pozor: "Když se blíží oba, rychlosti se sčítají. Odečítají se jen tehdy, když jeden druhého dohání." });
}

/** Opačnými směry ze stejného místa. */
function odSebe(D: number, v: number, w: number, a: string, b: string, vice = false): Vysledek {
  const spolu = v + w, t = D / spolu, start = w * t;
  const st = (h: number, pod: string, popis = true) => silnice(D, [{ jm: a, od: start, useky: useky(h, v, popis ? (v * 330 / D > 46 ? km(v) : cz(v)) : undefined) }, { jm: b, od: start, smer: -1, useky: useky(h, w, w * 330 / D > 46 ? km(w) : cz(w)) }], h ? svorka(start - w * h, start + v * h, pod) : {});
  return slozit(CESTA, {
    nazev: "Od sebe", viceOtazek: vice, kroky: [
      { text: "Vyrazí ze stejného místa, každý na jinou stranu.", stavy: [st(0, "")] },
      { text: "Podívej se, co se stane za první hodinu.", otazka: ["O kolik kilometrů se za hodinu vzdálí?", jine(km(spolu), km(Math.abs(v - w)), km(Math.max(v, w))), "Vzdalují se oba, proto se rychlosti sčítají.", "Vzdalují se oba, každý na svou stranu. Rychlosti sečti."], stavy: [st(1, km(spolu))], radky: [{ vypocet: `${cz(v)} + ${cz(w)} = ${km(spolu)}`, poznamka: "za 1 hodinu" }] },
      { text: `Každou hodinu přibude mezi nimi ${km(spolu)}. Má jich být ${cz(D)}.`, pocet: pocet(`${cz(D)} : ${cz(spolu)}`, `${cz(t)} h`, st(1, km(spolu)), st(t, km(D))) },
    ],
    ptaSe: "Kolik hodin to trvá?", odpoved: `Trvá to ${hodin(t)}.`, zkouska: [{ vypocet: vice ? `${cz(spolu)} · ${cz(t)} = ${cz(D)}` : `${cz(v * t)} + ${cz(w * t)} = ${cz(D)}`, poznamka: "kontrola: vzdálenost" }],
    rada: "Od sebe: rychlosti sečti a vzdálenost tím vyděl.", pozor: "Opačným směrem se rychlosti sčítají, stejně jako proti sobě.",
  });
}

interface Nahaneni { v: number; w: number; /** výpočet náskoku, např. „75 : 3“ */ l: string; /** jak k němu přijít */ zaDobu: string; naskok: number; pozdeji: string; a: string; b: string; cil?: "minuty" | "dráha" | "hodina"; odjezd?: number; /** čas od výjezdu prvního: text, výpočet, výsledek */ odPrvniho?: [string, string, string] }
/** `b` vyjede později a dohání `a`. */
export function dohani({ v, w, l, zaDobu, naskok, pozdeji, a, b, cil, odjezd, odPrvniho }: Nahaneni): Vysledek {
  // čas nemusí vyjít na celé hodiny, poslední úsek je pak kratší
  const jizda = (h: number, r: number, t?: string): Usek[] => [...useky(Math.floor(h), r, t), ...(h % 1 ? [{ km: r * (h % 1), ...((r * (h % 1)) / delka < 0.12 ? {} : { t: t === "?" ? "?" : km(r * (h % 1)) }) }] : [])];
  const rozdil = w - v, t = kulate(naskok / rozdil), delka = w * Math.max(t, 1) >= naskok * 1.05 && t >= 1 ? w * t : Math.max(naskok * 1.25, w * t);
  const st = (h: number, pod?: [number, number, string], cara?: number, druhy?: string) => silnice(delka, [{ jm: a, od: 0, useky: [{ km: naskok, t: "náskok" }, ...(h ? (h === t && t < 1 ? [{ km: v * t }] : jizda(h, v, km(v))) : [])] }, { jm: b, od: 0, useky: h ? (h === t && t < 1 ? [{ km: w * t, t: km(w * t) }] : jizda(h, w, druhy ?? km(w))) : [] }], { ...(pod ? svorka(...pod) : {}), ...(cara !== undefined ? { cara } : {}) });
  const zacatek = st(0, [0, naskok, km(naskok)]), hodina = t > 1 ? st(1, [w, naskok + v, km(naskok - rozdil)]) : zacatek, konec = cil === "dráha" ? st(t, undefined, w * t, "?") : st(t, undefined, w * t);
  const nic = silnice(delka, [{ jm: a, od: 0, useky: [] }, { jm: b, od: 0, useky: [] }]);
  const kroky: KrokDilku[] = [
    { text: `Napřed vyráží ${a}, ${pozdeji} ${b}.`, stavy: [nic, st(0, [0, naskok, "?"])] },
    { text: `Za tu dobu vznikne náskok. Spočítej ho: ${zaDobu}.`, pocet: pocet(l, km(naskok), st(0, [0, naskok, "?"]), zacatek, "náskok") },
    { text: "Teď jedou oba. Náskok se zmenšuje.", otazka: rozdil === naskok ? ["Jak zjistíš, o kolik se náskok za hodinu zmenší?", [`${cz(w)} − ${cz(v)}`, `${cz(w)} + ${cz(v)}`, `${cz(w)} : 2`], "Oba jedou stejným směrem, proto se rychlosti odečítají.", "Ten první mezitím ujíždí taky, takže nestačí jen rychlost druhého. Odečti je."] : ["O kolik kilometrů se náskok zmenší za 1 hodinu?", jine(km(rozdil), km(w), km(v + w)), "Oba jedou stejným směrem, proto se rychlosti odečítají.", "Ten první mezitím ujíždí taky, takže nestačí jen rychlost druhého. Odečti je."], stavy: [hodina], radky: [{ vypocet: `${cz(w)} − ${cz(v)} = ${km(rozdil)}`, poznamka: "za 1 hodinu" }] },
    { text: `Náskok je ${km(naskok)} a každou hodinu ubude ${km(rozdil)}.`, pocet: pocet(`${cz(naskok)} : ${cz(rozdil)}`, `${cz(t)} h`, hodina, konec, "čas do dohnání") },
  ];
  let ptaSe = "Za jak dlouho náskok zmizí?", odpoved = `Dožene ho za ${hodin(t).replace("hodina", "hodinu")}.`;
  if (cil === "minuty") { kroky.push({ text: "Hodina má 60 minut.", pocet: pocet(`${cz(t)} · 60`, `${cz(t * 60)} min`, konec) }); ptaSe = "Kolik je to minut?"; odpoved = `Dojíždění trvá ${cz(t * 60)} minut.`; }
  if (cil === "dráha") { kroky.push({ text: `Místo, kde se potkají, najdeš podle druhého vozu. Jel ${hodin(t).replace("hodina", "hodinu")}.`, pocet: pocet(`${cz(w)} · ${cz(t)}`, km(w * t), konec, st(t, undefined, w * t)) }); ptaSe = "Jak daleko od začátku to je?"; odpoved = `Je to ${km(w * t)} od města A.`; }
  if (odPrvniho) { kroky.push({ text: odPrvniho[0], pocet: pocet(odPrvniho[1], odPrvniho[2], konec) }); ptaSe = "Jak dlouho to trvá?"; odpoved = `Od výjezdu prvního to trvá ${odPrvniho[2]}.`; }
  if (odjezd !== undefined) { kroky.push({ text: `Ten druhý vyjel v ${naHodinach(odjezd)}. Přičti čas jízdy.`, pocet: pocet(`${naHodinach(odjezd)} + ${cz(t)} h`, naHodinach(odjezd + t), konec) }); ptaSe = "Kolik bude hodin?"; odpoved = `Dožene ho v ${naHodinach(odjezd + t)}.`; }
  return slozit(CESTA, {
    nazev: "Dohánění", kroky, ptaSe, odpoved, zkouska: [{ vypocet: `${cz(naskok)} + ${cz(v * t)} = ${cz(w * t)}`, poznamka: "oba ujeli stejně" }],
    rada: "Spočítej náskok a vyděl ho rozdílem rychlostí.", pozor: "Stejným směrem se rychlosti odečítají. Čas se počítá od chvíle, kdy vyjel ten druhý.",
  });
}

/** Tam a zpět různou rychlostí: průměr přes celkový čas v minutách. */
function tamAZpet(D: number, v: number, w: number): Vysledek {
  const t1 = D / v * 60, t2 = Math.round(D / w * 60), T = t1 + t2, prumer = kulate(2 * D / T * 60);
  const st = (a?: string, b?: string, pod?: string): Stav => silnice(D, [{ jm: "tam", od: 0, useky: [{ km: D, t: a ?? km(D) }] }, { jm: "zpět", od: D, smer: -1, useky: b !== undefined ? [{ km: D, t: b }] : [] }], pod ? svorka(0, D, pod) : {});
  return slozit(CESTA, {
    nazev: "Průměrná rychlost", kroky: [
      { text: `Průměrná rychlost = celá dráha děleno celý čas. Tam je to ${km(D)} a zpět taky.`, stavy: [st(), st(undefined, km(D))] },
      { text: `Dráha je stejná, ale rychlost ne: nejdřív ${cz(v)} km/h, potom ${cz(w)} km/h.`, otazka: ["Která cesta trvala déle?", ["cesta tam", "cesta zpět", "obě stejně"], `Pomalejší cesta trvá déle. Proto nestačí udělat průměr z ${cz(v)} a ${cz(w)}.`, "Dráha je stejná, ale pomalejší cesta trvá déle."], stavy: [st("trvá déle", "trvá kratší dobu")] },
      { text: "Cesta tam, čas v minutách (hodiny krát 60).", pocet: pocet(`${cz(D)} : ${cz(v)} · 60`, `${cz(t1)} min`, st("? min", "? min"), st(`${cz(t1)} min`, "? min"), "tam") },
      { text: "Stejně spočítej cestu zpět.", pocet: pocet(`${cz(D)} : ${cz(w)} · 60`, `${cz(t2)} min`, st(`${cz(t1)} min`, "? min"), st(`${cz(t1)} min`, `${cz(t2)} min`), "zpět") },
      { text: "Sečti oba časy.", pocet: pocet(`${cz(t1)} + ${cz(t2)}`, `${cz(T)} min`, st(`${cz(t1)} min`, `${cz(t2)} min`), st(`${cz(t1)} min`, `${cz(t2)} min`, `${cz(2 * D)} km za ${cz(T)} min`), "celý čas") },
      { text: `Celá dráha je ${km(2 * D)} a trvá ${cz(T)} minut. Vyděl je a vynásob 60, ať vyjdou kilometry za hodinu.`, pocet: pocet(`${cz(2 * D)} : ${cz(T)} · 60`, `${cz(prumer)} km/h`, st(`${cz(t1)} min`, `${cz(t2)} min`, `${cz(2 * D)} km za ${cz(T)} min`)) },
    ],
    ptaSe: "Jaká je průměrná rychlost?", odpoved: `Průměrná rychlost je ${cz(prumer)} km/h.`, zkouska: [{ vypocet: `${cz(v)} < ${cz(prumer)} < ${cz(w)}`, poznamka: "leží mezi nimi" }],
    rada: "Spočítej celou dráhu a celý čas. Teprve pak děl.", pozor: `Průměr ${cz(v)} a ${cz(w)} je ${cz((v + w) / 2)}, ale ten tu neplatí: pomalou rychlostí jelo auto delší dobu.`,
  });
}

/** O kolik je jeden rychlejší, stejná dráha. */
function rozdilRychlosti(D: number, t1: number, t2: number, a: string, b: string): Vysledek {
  const v = D / t1, w = D / t2, st = (x: string, y: string) => silnice(D, [{ jm: a, od: 0, useky: useky(t1, v, x) }, { jm: b, od: 0, useky: useky(t2, w, y) }], svorka(0, D, km(D)));
  return slozit(CESTA, {
    nazev: "Rozdíl rychlostí", kroky: [
      { text: `Oba ujedou ${km(D)}, každý za jinou dobu. Jeden úsek je jedna hodina.`, stavy: [st("?", "?")] },
      { text: `${a[0].toUpperCase()}${a.slice(1)} to ujede za ${hodin(t1)}.`, otazka: [`Jak zjistíš jeho rychlost?`, jine(`${cz(D)} : ${t1}`, `${cz(D)} · ${t1}`, `${cz(D)} − ${t1}`), "Rychlost je dráha za jednu hodinu.", "Rychlost je dráha za jednu hodinu. Celou cestu děl počtem hodin."], pocet: pocet(`${cz(D)} : ${t1}`, `${cz(v)} km/h`, st("?", "?"), st(cz(v), "?"), a) },
      { text: `${b[0].toUpperCase()}${b.slice(1)} potřebuje ${hodin(t2)}.`, pocet: pocet(`${cz(D)} : ${t2}`, `${cz(w)} km/h`, st(cz(v), "?"), st(cz(v), cz(w)), b) },
      { text: "Porovnej obě rychlosti.", pocet: pocet(`${cz(v)} − ${cz(w)}`, `${cz(v - w)} km/h`, st(cz(v), cz(w))) },
    ],
    ptaSe: "O kolik km/h je první rychlejší?", odpoved: `Je rychlejší o ${cz(v - w)} km/h.`, zkouska: [{ vypocet: `${cz(w)} + ${cz(v - w)} = ${cz(v)}`, poznamka: "kontrola" }],
    rada: "Spočítej každou rychlost zvlášť a pak je odečti.", pozor: "Časy neodečítej. Úloha se ptá na rozdíl rychlostí.",
  });
}

/** Loď po proudu a proti proudu. */
function proud(po: number, proti: number): Vysledek {
  const p = (po - proti) / 2, r2 = [{ w: proti, t: cz(proti) }];
  const st = (t?: string, dva = false): Stav => ({ rady: [[{ w: proti, t: cz(proti) }, ...(t === undefined ? [{ w: 2 * p, t: "?" }] : dva ? [{ w: p, t, navic: true }, { w: p, t, navic: true }] : [{ w: 2 * p, t, navic: true }])], r2] });
  const cely: Stav = { rady: [[{ w: po, t: cz(po) }], r2] };
  return slozit({ jmena: ["po proudu", "proti"], sirka: po }, {
    nazev: "Loď a proud", obraz: obrazPasku, kroky: [
      { text: `Po proudu pluje loď ${cz(po)} km/h, proti proudu ${cz(proti)} km/h. Nakresli to pod sebe.`, stavy: [cely] },
      { text: "Po proudu proud lodi přidává, proti proudu stejně ubírá.", otazka: ["Kolikrát je rychlost proudu v rozdílu obou rychlostí?", ["2krát", "1krát", "4krát"], "Jednou se přičetla a jednou odečetla, rozdíl je dvakrát proud.", "Po proudu se přičetla, proti proudu odečetla. Rozdíl je proto dvojnásobný."], stavy: [st("?")] } as KrokDilku,
      { text: "Spočítej rozdíl.", pocet: pocet(`${cz(po)} − ${cz(proti)}`, `${cz(2 * p)} km/h`, st("?"), st(cz(2 * p)), "dvakrát proud") },
      { text: `Rozdíl ${cz(2 * p)} km/h je proud dvakrát.`, pocet: pocet(`${cz(2 * p)} : 2`, `${cz(p)} km/h`, st("?", true), st(cz(p), true)) },
    ],
    ptaSe: "Jak rychlý je proud?", odpoved: `Proud má rychlost ${cz(p)} km/h.`, zkouska: [{ vypocet: `${cz(proti + p)} + ${cz(p)} = ${cz(po)}`, poznamka: "loď a proud" }, { vypocet: `${cz(proti + p)} − ${cz(p)} = ${cz(proti)}`, poznamka: "proti proudu" }],
    rada: "Odečti obě rychlosti a výsledek vyděl dvěma.", pozor: "Rozdíl rychlostí není ještě proud, je to proud dvakrát.",
  });
}

const kolo = (): Vysledek => {
  const st = (n: number, pod = "10 km"): Stav => silnice(10, [{ jm: "kolo", od: 0, useky: useky(n, 2, "2 m") }], svorka(0, 10, pod));
  return slozit(CESTA, {
    nazev: "Otáčky kola", kroky: [
      { text: "Kolo se jednou otočí a popojede přesně o svůj obvod, tady o 2 m.", stavy: [st(0), st(1)] },
      { text: "Trasa je v kilometrech, obvod v metrech. Převeď ji na metry.", otazka: ["Kolik metrů je 10 km?", ["10 000 m", "1 000 m", "100 m"], "1 km je 1 000 m, takže 10 km je desetkrát víc.", "1 km je 1 000 m. Vynásob to deseti."], stavy: [st(1, "10 000 m")], radky: [{ vypocet: "10 · 1 000 = 10 000 m", poznamka: "celá trasa" }] },
      { text: "Zjisti, kolikrát se 2 m vejdou do celé trasy.", pocet: pocet("10 000 : 2", "5 000 otáček", st(1, "10 000 m"), st(5, "10 000 m")) },
    ],
    ptaSe: "Kolikrát se kolo otočí?", odpoved: "Kolo udělá 5 000 otáček.", zkouska: [{ vypocet: "5 000 · 2 = 10 000", poznamka: "kontrola: metry" }],
    rada: "Převeď trasu na metry a vyděl ji obvodem kola.", pozor: "Než začneš dělit, musí být obojí ve stejných jednotkách.",
  });
};

const most = (): Vysledek => {
  const st = (u: Usek[], pod?: [number, number, string]): Stav => silnice(700, [{ jm: "vlak", od: 100, useky: u }], pod ? svorka(...pod) : {});
  return slozit(CESTA, {
    nazev: "Vlak na mostě", kroky: [
      { text: "Most má 500 m. Štítek ukazuje začátek vlaku, za ním je ještě 100 m vlaku.", stavy: [st([], [100, 600, "most 500 m"])] },
      { text: "Vlak přejel most, až když je z něj i poslední vagon.", otazka: ["Kolik metrů musí ujet začátek vlaku?", ["600 m", "500 m", "400 m"], "Přejede most a ještě celou svou délku.", "Nestačí jen most. Ještě musí vyjet celý vlak, to je dalších 100 m."], stavy: [st([{ km: 500, t: "most 500 m" }, { km: 100, t: "100 m" }], [100, 700, "600 m"])], radky: [{ vypocet: "500 + 100 = 600 m", poznamka: "most a vlak" }] },
      { text: "60 km za hodinu je 60 000 m za 60 minut, tedy 1 000 m za 60 sekund. Zjisti čas na 100 m.", pocet: pocet("60 : 10", "6 s", st(useky(6, 100, "100 m"), [100, 700, "600 m"]), st(useky(6, 100, "6 s"), [100, 700, "600 m"]), "na 100 m") },
      { text: "600 m je šestkrát 100 m.", pocet: pocet("6 · 6", "36 s", st(useky(6, 100, "6 s"), [100, 700, "600 m"])) },
    ],
    ptaSe: "Kolik sekund to trvá?", odpoved: "Vlak přejede most za 36 sekund.", zkouska: [{ vypocet: "36 : 60 · 1 000 = 600", poznamka: "kontrola: metry" }],
    rada: "K délce mostu přičti délku vlaku.", pozor: "Vlak má svou délku. Most opustí, až z něj sjede poslední vagon.",
  });
};

const odjezdNaKole = (): Vysledek => {
  const st = (n: number, t: string, pod: string): Stav => silnice(15, [{ jm: "kolo", od: 0, useky: useky(n, 5, t) }], svorka(0, 15, pod));
  return slozit(CESTA, {
    nazev: "Kdy vyjet", kroky: [
      { text: "Rychlost 15 km/h znamená 15 km za 60 minut.", stavy: [st(0, "", "15 km za 60 min")] },
      { text: "Ty jedeš jen 5 km.", otazka: ["Jaká část z 15 km je 5 km?", ["třetina", "polovina", "pětina"], "15 km jsou tři úseky po 5 km.", "Spočítej, kolikrát se 5 km vejde do 15 km."], stavy: [st(3, "5 km", "15 km za 60 min")] },
      { text: "Na třetinu cesty stačí třetina času.", pocet: pocet("60 : 3", "20 min", st(3, "5 km", "15 km za 60 min"), st(1, "20 min", "15 km za 60 min"), "cesta trvá") },
      { text: "Na místě chceš být v 9:55. Vyjet musíš o 20 minut dřív.", pocet: pocet("9:55 − 20 min", "9:35", st(1, "20 min", "15 km za 60 min")) },
    ],
    ptaSe: "V kolik vyjedeš?", odpoved: "Vyjet musíš v 9:35.", zkouska: [{ vypocet: "9:35 + 20 min = 9:55", poznamka: "kontrola" }],
    rada: "Zjisti, jak dlouho cesta trvá, a odečti to od 9:55.", pozor: "Nájemce přijde v 10:00, ale ty chceš být na místě už v 9:55.",
  });
};

const petrAJana = (): Vysledek => {
  const st = (p: Usek[], j: Usek[], pod?: [number, number, string]): Stav => silnice(13.5, [{ jm: "Petr", od: 1.5, useky: p }, { jm: "Jana", od: 0, useky: j }], pod ? svorka(...pod) : {});
  const pul = st([{ km: 6, t: "6 km" }], [{ km: 7.5, t: "?" }], [7.5, 13.5, "zbývá 6 km"]), vime = st([{ km: 6, t: "6 km" }], [{ km: 7.5, t: "7,5 km" }], [7.5, 13.5, "zbývá 6 km"]);
  return slozit(CESTA, {
    nazev: "Stejně do cíle", kroky: [
      { text: "Cíl je vpravo. Petr má trasu 12 km, Jana 13,5 km.", stavy: [st([], [])] },
      { text: "Petr dojede za 60 minut. Podívej se, kde je v polovině času.", otazka: ["Kolik km zbývá Petrovi po 30 minutách?", ["6 km", "12 km", "3 km"], "Za polovinu času ujede polovinu trasy. Janě zbývá stejně.", "30 minut je polovina z 60, takže ujede polovinu z 12 km."], stavy: [pul], radky: [{ vypocet: "12 : 2 = 6 km", poznamka: "zbývá oběma" }] },
      { text: "Janě zbývá taky 6 km. Zjisti, kolik už ujela.", pocet: pocet("13,5 − 6", "7,5 km", pul, vime, "Jana za 30 minut") },
      { text: "Jana ujela 7,5 km za 30 minut. Zjisti čas na 1 km.", pocet: pocet("30 : 7,5", "4 min", vime, vime, "na 1 km") },
      { text: "Celá Janina trasa má 13,5 km, každý kilometr trvá 4 minuty.", pocet: pocet("13,5 · 4", "54 min", vime, st([{ km: 6, t: "6 km" }], [{ km: 7.5, t: "7,5 km" }, { km: 6, t: "6 km" }])) },
    ],
    ptaSe: "Za kolik minut Jana dojela?", odpoved: "Jana dojela za 54 minut.", zkouska: [{ vypocet: "30 + 6 · 4 = 54", poznamka: "kontrola: zbytek cesty" }],
    rada: "Nejdřív zjisti, kolik kilometrů zbývá po 30 minutách.", pozor: "Stejně jim zbývá do cíle. Ujeli ale každý jinou vzdálenost.",
  });
};

const klice = (): Vysledek => {
  const st = (u: Usek[], zpet?: Usek[], pod?: [number, number, string]): Stav => silnice(24, [{ jm: "Eva", od: 0, useky: u }, ...(zpet ? [{ jm: "zpět", od: 20, smer: -1 as const, useky: zpet }] : [])], pod ? svorka(...pod) : {});
  const vse = st([{ km: 20, t: "20 dílků" }], [{ km: 5, t: "5 dílků" }], [15, 24, "9 dílků = 9 km"]);
  return slozit(CESTA, {
    nazev: "Cesta po dílcích", kroky: [
      { text: "Délku stezky neznáš. Rozděl si ji na 24 stejných dílků, z těch jde vzít šestina i čtvrtina cesty.", stavy: [st([], undefined, [0, 24, "24 dílků"])] },
      { text: "Eva ušla pět šestin stezky.", otazka: ["Kolik dílků z 24 je pět šestin?", ["20 dílků", "4 dílky", "19 dílků"], "Šestina z 24 jsou 4 dílky, pětkrát 4 je 20.", "Šestina z 24 jsou 4 dílky. Pět šestin je pětkrát víc."], stavy: [st([{ km: 20, t: "20 dílků" }])], radky: [{ vypocet: "24 : 6 · 5 = 20", poznamka: "ke studánce" }] },
      { text: "Zpátky se vrátila o čtvrtinu toho, co už ušla.", pocet: pocet("20 : 4", "5 dílků", st([{ km: 20, t: "20 dílků" }], []), st([{ km: 20, t: "20 dílků" }], [{ km: 5, t: "5 dílků" }]), "zpět ke klíčům") },
      { text: "Zjisti, kolik dílků odtud zbývá k rozhledně. Podle zadání je to 9 km.", pocet: pocet("24 − 20 + 5", "9 dílků", st([{ km: 20, t: "20 dílků" }], [{ km: 5, t: "5 dílků" }], [15, 24, "? dílků"]), vse, "zbývá 9 km"), radky: [{ vypocet: "9 : 9 = 1 km", poznamka: "jeden dílek" }] },
      { text: "Jeden dílek je 1 km. Sečti všechno, co Eva ušla: ke studánce, zpět a znovu k rozhledně.", pocet: pocet("20 + 5 + 9", "34 km", vse) },
    ],
    ptaSe: "Kolik kilometrů to bylo?", odpoved: "Eva ušla celkem 34 km.", zkouska: [{ vypocet: "24 + 2 · 5 = 34", poznamka: "stezka a cesta navíc" }],
    rada: "Rozděl stezku na 24 dílků a zjisti, kolik dílků je 9 km.", pozor: "Čtvrtina se bere z cesty, kterou už Eva ušla, ne z celé stezky.",
  });
};

// ── společná práce ──────────────────────────────────────────────────────────
export const PRACE: Plan = { jmena: [], sirka: 0 };
type Prace = Extract<Scena, { typ: "prace" }>;
interface Dvojice { a: string; b: string; /** „h“ nebo „den“ */ cas?: "h" | "den"; /** druhý ubírá (odtok) */ minus?: boolean; /** co se dělá, např. „celá nádrž“ */ co?: string; /** na kolik dílků, když nestačí nejmenší společný násobek */ N?: number }

function pomucky(ca: number, cb: number, d: Dvojice) {
  const N = d.N ?? nsn(ca, cb), a = N / ca, b = N / cb, z = d.minus ? -1 : 1, den = d.cas === "den", jednotka = den ? "za den" : "za 1 h";
  const st = (na: number | null, nb: number | null, plne: [number, number][] = [], dalsi: Partial<Prace> = {}): Stav => ({ rady: [], scena: { typ: "prace", celkem: N, jednotka, kdo: [{ jm: d.a, n: na }, { jm: d.b, n: nb, minus: d.minus }], plne, ...(d.co ? { co: d.co } : {}), ...dalsi } });
  /** Dílky po h hodinách společné práce, střídají se barvy obou. */
  const po = (h: number): [number, number][] => d.minus ? [[0, (a - b) * h]] : Array.from({ length: h }, () => [[0, a], [1, b]] as [number, number][]).flat();
  const doba = den ? dni : hodin, v1 = den ? "den" : "hodinu", j = den ? "dní" : "h";
  const uvod: KrokDilku[] = [
    { text: `Rozděl si ${d.co ? d.co.replace("celá ", "celou ") : "celou práci"} na ${dilku(N)}. To číslo jde dělit ${ca} i ${cb}, takže vyjdou celé dílky.`, stavy: [st(null, null)] },
    { text: `${velke(d.a)}: ${d.co ?? "celá práce"} za ${doba(ca).replace("hodina", "hodinu")}.`, otazka: [`Kolik dílků z ${N} to je za 1 ${v1}?`, jine(dilku(a), dilku(ca), dilku(N - ca || a + 2), dilku(a + 1)), `${N} : ${ca} = ${a}.`, `Všech ${N} dílků rozděl na ${doba(ca)}.`], stavy: [st(a, null)], radky: [{ vypocet: `${N} : ${ca} = ${a}`, poznamka: d.a }] },
    { text: `${velke(d.b)}: ${N} : ${cb} = ${b}. ${d.minus ? `Tyhle dílky ale ubývají, proto odečítej.` : "Spolu se dílky sčítají."}`, pocet: pocet(`${a} ${d.minus ? "−" : "+"} ${b}`, dilku(a + z * b), st(a, b), st(a, b, po(1)), d.minus ? `přibude za ${v1}` : `spolu za ${v1}`) },
  ];
  return { N, a, b, spolu: a + z * b, st, po, doba, v1, j, den, uvod };
}

interface CilPrace { /** část práce: [čitatel, jmenovatel, slovy] */ cast?: [number, number, string]; minuty?: boolean; hMin?: boolean }
/** Oba (nebo přítok a odtok) pracují od začátku do konce. */
function spolu(ca: number, cb: number, d: Dvojice, cil: CilPrace = {}): Vysledek {
  const p = pomucky(ca, cb, d), { N, a, b, st } = p, [q, r, slovy] = cil.cast ?? [1, 1, "celá"], M = N * q / r, t = kulate(M / p.spolu);
  const hotovo = st(a, b, d.minus ? [[0, M]] : [...p.po(Math.floor(t)), ...(Number.isInteger(t) ? [] : [[0, Math.min(a, M - Math.floor(t) * p.spolu)], [1, Math.max(0, M - Math.floor(t) * p.spolu - a)]] as [number, number][])], cil.cast ? { cil: M } : {});
  const prvni = st(a, b, p.po(1), cil.cast ? { cil: M } : {});
  const kroky = [...p.uvod];
  if (cil.cast) kroky.push({ text: `Hotové mají být jen ${slovy}.`, pocet: pocet(`${N} : ${r} · ${q}`, dilku(M), st(a, b, p.po(1)), prvni, slovy) });
  kroky.push({ text: `${cil.cast ? "Potřebuješ" : `${velke(d.co ?? "celá práce")} má`} ${dilku(M)}, za každou ${p.v1 === "den" ? "směnu" : "hodinu"} ${p.spolu === 1 ? "přibude 1" : `přibudou ${p.spolu}`}.`.replace("přibudou 5", "přibude 5"), pocet: pocet(`${M} : ${p.spolu}`, `${cz(t)} h`, prvni, hotovo, "potřebný čas") });
  if (cil.minuty) kroky.push({ text: "Převeď hodiny na minuty.", pocet: pocet(`${cz(t)} · 60`, `${cz(t * 60)} min`, hotovo) });
  if (cil.hMin) kroky.push({ text: "Celé hodiny nech a desetinnou část vynásob 60, vyjdou minuty.", pocet: pocet(`${cz(t)} h`, hMin(t), hotovo) });
  return slozit(PRACE, {
    nazev: d.minus ? "Přitéká a odtéká" : "Společná práce", kroky, ptaSe: cil.minuty ? "Kolik je to minut?" : cil.hMin ? "Kolik hodin a minut to je?" : "Kolik hodin to trvá?", odpoved: `Trvá to ${cil.minuty ? `${cz(t * 60)} minut` : cil.hMin ? hMin(t) : hodin(t)}.`,
    zkouska: [{ vypocet: `${p.spolu} · ${cz(t)} = ${M}`, poznamka: "kontrola: dílky" }],
    rada: d.minus ? "Rozděl nádrž na dílky. Co odtéká, odečti od toho, co přitéká." : "Rozděl práci na dílky a spočítej, kolik jich udělají spolu za hodinu.",
    pozor: d.minus ? "Odtok práci zpomaluje, proto to musí trvat déle než jen s přítokem." : `Časy se nesčítají ani neprůměrují. Ve dvou to musí trvat kratší dobu než ${hodin(Math.min(ca, cb))}.`,
  });
}

/** Nejdřív oba, zbytek dokončí první sám. `celkem` = ptá se na celou dobu. */
export function zbytekSam(ca: number, cb: number, d: Dvojice, doba: number, celkem = false): Vysledek {
  const p = pomucky(ca, cb, d), { N, a, b, st } = p, H = p.spolu * doba, Z = N - H, t = Z / a;
  const po = st(a, b, p.po(doba)), konec = st(a, b, [...p.po(doba), [0, Z]]), bez = d.cas === "den" ? "dny" : "h", sc = (x: number) => (d.cas === "den" ? dni(x) : `${cz(x)} h`);
  const kroky: KrokDilku[] = [...p.uvod];
  if (doba > 1) kroky.push({ text: `Spolu pracují ${p.doba(doba)}.`, pocet: pocet(`${doba} · ${p.spolu}`, dilku(H), st(a, b, p.po(1)), po, "hotovo") });
  kroky.push({ text: `Hotových dílků je ${H} z ${N}. Zjisti, kolik jich ještě zbývá.`, pocet: pocet(`${N} − ${H}`, dilku(Z), po, po, "zbývá") });
  kroky.push({ text: `Zbytek dělá jen ${d.a}, za 1 ${p.v1} ${dilku(a)}.`, pocet: pocet(`${Z} : ${a}`, sc(t), po, konec, "dokončení") });
  if (celkem) kroky.push({ text: `Úloha se ptá na celou dobu. Nejdřív to ${doba === 1 ? "byla" : "byly"} ${p.doba(doba)} společně, pak ${p.doba(t)}.`, pocet: pocet(`${doba} + ${t}`, sc(doba + t), konec) });
  return slozit(PRACE, {
    nazev: "Zbytek dodělá jeden", kroky, ptaSe: celkem ? "Jak dlouho to trvalo celé?" : `Kolik ${bez === "h" ? "hodin" : "dnů"} to ještě trvá?`, odpoved: celkem ? `Celé to trvalo ${p.doba(doba + t)}.` : `Zbytek trvá ${p.doba(t)}.`,
    zkouska: [{ vypocet: `${H} + ${Z} = ${N}`, poznamka: "kontrola: všechny dílky" }],
    rada: "Zjisti, kolik dílků je hotových, když jeden skončí. Zbytek vyděl tím, co udělá druhý sám.", pozor: celkem ? "Nezapomeň přičíst dobu, kdy pracovali společně." : "Úloha se ptá jen na další dobu, společnou práci už nepřičítej.",
  });
}

const zahradnik = (): Vysledek => {
  const st = (p: number | null, plne: [number, number][]): Stav => ({ rady: [], scena: { typ: "prace", celkem: 4, jednotka: "za 1 h", kdo: [{ jm: "zahradník", n: 1 }, { jm: "pomoc", n: p }], plne } });
  return slozit(PRACE, {
    nazev: "Jak rychlá je pomoc", kroky: [
      { text: "Zahradník sám potřebuje 4 hodiny. Rozděl louku na 4 dílky, za hodinu udělá jeden.", stavy: [st(null, [])] },
      { text: "První hodinu pracuje sám.", pocet: pocet("4 − 1", "3 dílky", st(null, [[0, 1]]), st(null, [[0, 1]]), "zbývá") },
      { text: "Zbylé 3 dílky udělají spolu za jedinou hodinu.", otazka: ["Kolik z nich udělá pomocník?", ["2 dílky", "3 dílky", "1 dílek"], "Jeden dílek udělá zahradník, zbytek pomocník.", "I v té druhé hodině udělá zahradník svůj 1 dílek. Zbytek je na pomocníkovi."], stavy: [st(2, [[0, 1], [0, 1], [1, 2]])], radky: [{ vypocet: "3 − 1 = 2 dílky", poznamka: "pomocník za hodinu" }] },
      { text: "Celá louka má 4 dílky, pomocník udělá 2 za hodinu.", pocet: pocet("4 : 2", "2 h", st(2, [[0, 1], [0, 1], [1, 2]]), st(2, [[1, 4]])) },
    ],
    ptaSe: "Za jak dlouho by ji pokosil sám?", odpoved: "Pomocník by to sám zvládl za 2 hodiny.", zkouska: [{ vypocet: "1 + 1 + 2 = 4", poznamka: "kontrola: dílky louky" }],
    rada: "Rozděl louku na 4 dílky. Zahradník udělá každou hodinu jeden.", pozor: "Druhou hodinu pracují oba. Nezapomeň na dílek, který udělá zahradník.",
  });
};

const trikratRychlejsi = (): Vysledek => {
  const st = (a: number | null, b: number | null, plne: [number, number][] = [], neznamy = false): Stav => ({ rady: [], scena: { typ: "prace", neznamy, celkem: 12, jednotka: "za 1 h", kdo: [{ jm: "A", n: a }, { jm: "B", n: b }], plne } });
  const h = (n: number): [number, number][] => Array.from({ length: n }, () => [[0, 3], [1, 1]] as [number, number][]).flat();
  return slozit(PRACE, {
    nazev: "Třikrát rychlejší", kroky: [
      { text: "B udělá za hodinu jeden dílek práce.", stavy: [st(null, 1, [], true)] },
      { text: "A pracuje třikrát rychleji.", otazka: ["Kolik dílků udělají za hodinu spolu?", ["4 dílky", "3 dílky", "2 dílky"], "3 dílky udělá A a jeden B.", "A udělá 3 dílky. K nim přičti dílek od B."], stavy: [st(3, 1, [], true), st(3, 1, h(1), true)], radky: [{ vypocet: "3 + 1 = 4 dílky", poznamka: "spolu za hodinu" }] },
      { text: "Práci dokončí za 3 hodiny.", pocet: pocet("3 · 4", "12 dílků", st(3, 1, h(1), true), st(3, 1, h(3)), "celá práce") },
      { text: "B zvládne jeden dílek za hodinu a dílků je 12.", pocet: pocet("12 : 1", "12 h", st(3, 1, h(3)), st(3, 1, [[1, 12]])) },
    ],
    ptaSe: "Jak dlouho by práce trvala jen B?", odpoved: "B by práci dokončil sám za 12 hodin.".replace("dokončil sám", "samostatně dokončil"), zkouska: [{ vypocet: "12 : 3 = 4", poznamka: "A sám za 4 hodiny" }],
    rada: "B udělá za hodinu 1 dílek, A 3 dílky. Zjisti, kolik dílků má celá práce.", pozor: "Nenásob jen třemi. Za společnou hodinu se udělají 4 dílky.",
  });
};

const pomocnikDum = (): Vysledek => {
  const st = (s: number | null, p: number | null, x: number | null, plne: [number, number][] = []): Stav => ({ rady: [], scena: { typ: "prace", celkem: 240, jednotka: "za den", kdo: [{ jm: "spolu", n: s }, { jm: "stavitel", n: p }, { jm: "pomocník", n: x }], plne } });
  return slozit(PRACE, {
    nazev: "Kolik zvládne pomocník", kroky: [
      { text: "Rozděl stavbu na 240 dílků. To číslo jde dělit 120 i 80.", stavy: [st(null, null, null)] },
      { text: "Ve dvou je dům hotový za 80 dní.", otazka: ["Kolik dílků z 240 udělají spolu za den?", ["3 dílky", "80 dílků", "2 dílky"], "240 : 80 = 3.", "Všech 240 dílků rozděl na 80 dní."], stavy: [st(3, null, null)], radky: [{ vypocet: "240 : 80 = 3", poznamka: "spolu za den" }] },
      { text: "Stavitel sám potřebuje 120 dní.", pocet: pocet("240 : 120", "2 dílky", st(3, null, null), st(3, 2, null), "stavitel za den") },
      { text: "Co chybí do společných 3 dílků, udělá pomocník.", pocet: pocet("3 − 2", "1 dílek", st(3, 2, null), st(3, 2, 1), "pomocník za den") },
      { text: "Pomocník udělá 1 dílek denně a dílků je 240.", pocet: pocet("240 : 1", "240 dní", st(3, 2, 1), st(3, 2, 1, [[2, 240]])) },
    ],
    ptaSe: "Jak dlouho by to trvalo jen pomocníkovi?", odpoved: "Pomocník sám by stavěl 240 dní.", zkouska: [{ vypocet: "2 + 1 = 3", poznamka: "kontrola: spolu za den" }],
    rada: "Rozděl stavbu na 240 dílků a zjisti, kolik dílků denně přidá pomocník.", pozor: "Dny se neodečítají (120 − 80). Odečítá se práce za jeden den.",
  });
};

const pracovnikC = (): Vysledek => {
  const st = (a: number | null, b: number | null, c: number | null, plne: [number, number][] = []): Stav => ({ rady: [], scena: { typ: "prace", celkem: 24, jednotka: "za den", kdo: [{ jm: "A", n: a }, { jm: "B", n: b }, { jm: "C", n: c }], plne } });
  const h = (n: number): [number, number][] => Array.from({ length: n }, () => [[0, 2], [1, 4]] as [number, number][]).flat();
  return slozit(PRACE, {
    nazev: "Kolik zvládne třetí", kroky: [
      { text: "Rozděl práci na 24 dílků. To číslo jde dělit 12 i 6.", stavy: [st(null, null, null)] },
      { text: "A potřebuje na celou práci 12 dní, B jen 6 dní.", otazka: ["Kolik dílků z 24 udělají spolu za den?", ["6 dílků", "18 dílků", "3 dílky"], "24 : 12 = 2 a 24 : 6 = 4, dohromady 6.", "Spočítej každého zvlášť (24 : 12 a 24 : 6) a pak to sečti."], stavy: [st(2, 4, null), st(2, 4, null, h(1))], radky: [{ vypocet: "24 : 12 + 24 : 6 = 6", poznamka: "A a B za den" }] },
      { text: "Spolu pracovali 3 dny.", pocet: pocet("3 · 6", "18 dílků", st(2, 4, null, h(1)), st(2, 4, null, h(3)), "hotovo") },
      { text: "Zbytek práce dokončí C.", pocet: pocet("24 − 18", "6 dílků", st(2, 4, null, h(3)), st(2, 4, null, [...h(3), [2, 6]]), "udělá C") },
      { text: "C na to potřebuje 2 dny.", pocet: pocet("6 : 2", "3 dílky", st(2, 4, null, [...h(3), [2, 6]]), st(2, 4, 3, [...h(3), [2, 6]]), "C za den") },
      { text: "Celá práce má 24 dílků, C udělá 3 za den.", pocet: pocet("24 : 3", "8 dní", st(2, 4, 3, [...h(3), [2, 6]]), st(2, 4, 3, [[2, 24]])) },
    ],
    ptaSe: "Jak dlouho by celá práce trvala jen C?", odpoved: "Jen C by práci dělal 8 dní.".replace("Jen C by práci dělal", "C by na celou práci potřeboval"), zkouska: [{ vypocet: "18 + 2 · 3 = 24", poznamka: "kontrola: dílky" }],
    rada: "Rozděl práci na 24 dílků a zjisti, kolik jich zbylo na C.", pozor: "2 dny trval jen zbytek práce, ne celá práce.",
  });
};

/** Jakou část práce udělá za `n` hodin, když celá trvá `T`. */
function castPrace(T: number, n: number, jm: string, jednotka: string, zaJednu: string, j: (n: number) => string): Vysledek {
  const st = (k: number, r: number | null = 1): Stav => ({ rady: [], scena: { typ: "prace", celkem: T, jednotka: zaJednu, kdo: [{ jm, n: r }], plne: k ? [[0, k]] : [] } });
  const d = n === 1 ? 1 : n, kr = T / d;
  return slozit(PRACE, {
    nazev: "Část práce", kroky: [
      { text: `Celá práce trvá ${j(T)}. Rozděl ji na ${dilku(T)}.`, stavy: [st(0, null)] },
      { text: "Pracuje pořád stejně rychle.", otazka: [`Kolik dílků je hotových za 1 ${jednotka}?`, jine("1 dílek", dilku(2), dilku(T)), `Dílků je stejně jako času, na jeden vyjde 1 dílek.`, `Všechny dílky (${T}) zaberou ${j(T)}. Na jeden ${jednotka === "den" ? "den" : "díl času"} zbude jeden.`], stavy: n === 1 ? [st(0)] : [st(1)] },
      ...(n > 1 ? [{ text: `Za ${j(n)} je hotových ${dilku(n)} z ${T}. Zapiš to zlomkem a zkrať ho.`, stavy: [st(n)], pocet: pocet(`${n}/${T}`, `1/${kr}`, st(n)) }] : [{ text: `Hotový je 1 dílek z ${T}. Zapiš to zlomkem.`, stavy: [st(1)], pocet: pocet(`1 : ${T}`, `1/${T}`, st(1)) }]),
    ],
    ptaSe: "Jaká část práce to je?", odpoved: `Hotová je 1/${kr} práce.`, zkouska: [{ vypocet: `${kr} · ${n} = ${T}`, poznamka: "kontrola: celá práce" }],
    rada: `Rozděl celou práci na ${T} stejných dílků.`, pozor: "Dole ve zlomku jsou všechny dílky, nahoře ty hotové.",
  });
}

// ── lidé a dny (nepřímá úměra) ──────────────────────────────────────────────
type Mriz = Extract<Scena, { typ: "mrizka" }>;
export const mriz = (r: number, s: number, jmR: string, jmS: string, pryc?: number): Stav => ({ rady: [], scena: { typ: "mrizka", r, s, jmR, jmS, ...(pryc ? { pryc } : {}) } as Mriz });
interface Lide { /** sklon počtu lidí */ kdo: (n: number) => string; cas: (n: number) => string; /** jeden políček */ kus: string; j: string; /** co je celá mřížka (výchozí „celá práce“) */ celek?: string; /** „víc …“ (výchozí lidí) */ koho?: string; /** co se změní (výchozí „Teď nastoupí …“) */ zmena?: string }

/** r lidí za s dní, kolik dní (`lidi`) nebo kolik lidí (`dny`) potom. */
export function lideADny(r: number, s: number, nove: { lidi?: number; dny?: number }, o: Lide): Vysledek {
  const P = r * s, R = nove.lidi ?? P / nove.dny!, S = nove.dny ?? P / nove.lidi!, hledaLidi = nove.dny !== undefined;
  const puvodni = mriz(r, s, o.kdo(r), o.cas(s)), hledani = hledaLidi ? mriz(1, S, `? ${o.koho ?? "lidí"}`, o.cas(S)) : mriz(R, 1, o.kdo(R), "?"), po = mriz(R, S, o.kdo(R), o.cas(S)), vic = hledaLidi ? S < s : R > r;
  return slozit({ jmena: [], sirka: 0 }, {
    nazev: "Lidé a čas", kroky: [
      { text: `Každý řádek je ${o.kdo(1).replace("1 ", "")}, každý sloupec ${o.j}. Políčko je ${o.kus}.`, stavy: [puvodni] },
      { text: `Spočítej, kolik políček má ${o.celek ?? "celá práce"}.`, pocet: pocet(`${r} · ${s}`, `${P} políček`, puvodni, puvodni, o.celek ?? "celá práce") },
      { text: o.zmena ? o.zmena : hledaLidi ? `Teď má být hotovo za ${o.cas(S)}.` : `Teď má pracovat ${o.kdo(R)}.`.replace("má pracovat", "nastoupí"), otazka: hledaLidi ? [`Bude potřeba víc ${o.koho ?? "lidí"}, nebo míň?`, vic ? ["víc", "míň", "stejně"] : ["míň", "víc", "stejně"], "Políček je pořád stejně, jen se jinak rozdělí.", `Políček je pořád stejně. Za kratší dobu je musí zvládnout víc ${o.koho ?? "lidí"}.`] : [o.celek ? "Vystačí teď déle, nebo kratší dobu?" : "Bude to trvat déle, nebo kratší dobu?", vic ? ["kratší dobu", "déle", "stejně"] : ["déle", "kratší dobu", "stejně"], "Políček je pořád stejně, jen se jinak rozdělí.", "Políček je pořád stejně. Čím víc lidí, tím dřív dojdou."], stavy: [hledani] },
      { text: hledaLidi ? `Všech ${P} políček rozděl na ${o.cas(S)}.` : `Všech ${P} políček se teď rozdělí jinak: ${R === 1 ? "řádek" : "řádků"} je ${R}.`, pocet: pocet(`${P} : ${hledaLidi ? S : R}`, hledaLidi ? o.kdo(R) : o.cas(S), hledani, po) },
    ],
    ptaSe: hledaLidi ? "Kolik jich musí být?" : o.celek ? "Na jak dlouho vystačí?" : "Jak dlouho to bude trvat?", odpoved: hledaLidi ? `Potřeba je ${o.kdo(R)}.`.replace("Potřeba je", "Potřebný počet:") : `${o.celek ? "Vystačí na" : "Bude to trvat"} ${o.cas(S).replace("hodina", "hodinu")}.`,
    zkouska: [{ vypocet: `${cz(R)} · ${cz(S)} = ${P}`, poznamka: "kontrola: stejně políček" }],
    rada: `Spočítej všechna políčka (${r} · ${s}) a rozděl je znovu.`, pozor: `Víc ${o.koho ?? "lidí"} znamená kratší čas, míň delší. Počet políček se nemění.`,
  });
}

/** r lidí na s dní, po `po` dnech se počet změní na R. */
function zmenaLidi(r: number, s: number, po: number, R: number, o: Lide, zprava: string, ptaSe: string): Vysledek {
  const P = r * s, H = r * po, Z = P - H, S = Z / R, zac = mriz(r, s, o.kdo(r), o.cas(s)), skrt = mriz(r, s, o.kdo(r), o.cas(s), po), ted = mriz(R, 1, o.kdo(R), "?");
  return slozit({ jmena: [], sirka: 0 }, {
    nazev: "Změna během práce", kroky: [
      { text: `Jedno políčko je ${o.kus}. Řádky: ${o.kdo(r)}, sloupce: ${o.cas(s)}.`, stavy: [zac] },
      { text: "Spočítej všechna políčka.", pocet: pocet(`${r} · ${s}`, `${P} políček`, zac, zac, "celkem") },
      { text: `Uplynulo ${o.cas(po)}. Ty škrtni.`.replace(/Uplynulo (\d \S+y)\./, "Uplynuly $1."), otazka: ["Kolik políček zbývá?", jine(cz(Z), cz(H), cz(P - po)), `${r} · ${po} = ${H} je pryč, ${P} − ${H} = ${Z} zbývá.`, `Škrtnutých je ${r} · ${po} = ${H}. Odečti je od ${P}.`], stavy: [skrt], radky: [{ vypocet: `${P} − ${r} · ${po} = ${Z}`, poznamka: "zbývá" }] },
      { text: `${zprava} Zbylá políčka (${Z}) rozděl znovu.`, pocet: pocet(`${Z} : ${R}`, o.cas(S), ted, mriz(R, S, o.kdo(R), o.cas(S))) },
    ],
    ptaSe: ptaSe, odpoved: `Zbývá ${o.cas(S)}.`, zkouska: [{ vypocet: `${H} + ${R} · ${S} = ${P}`, poznamka: "kontrola: všechna políčka" }],
    rada: `Od celku (${r} · ${s}) odečti, co už je pryč (${r} · ${po}).`, pozor: "Dělí se jen zbytek, ne celé množství od začátku.",
  });
}

const strojeKusy = (): Vysledek => slozit({ jmena: [], sirka: 0 }, {
  nazev: "Stroje a kusy", kroky: [
    { text: "Každý řádek je stroj, každý sloupec hodina. Políčko je práce jednoho stroje za hodinu.", stavy: [mriz(3, 5, "3 stroje", "5 hodin")] },
    { text: "Tři stroje za 5 hodin vyrobí 300 kusů.", otazka: ["Na kolik políček se 300 kusů rozdělí?", ["15", "8", "5"], "3 · 5 = 15 políček.", "Spočítej políčka v mřížce: 3 řádky po 5."], pocet: pocet("300 : 15", "20 kusů", mriz(3, 5, "3 stroje", "5 hodin"), mriz(3, 5, "3 stroje", "5 hodin"), "stroj za hodinu") },
    { text: "Nově se pracuje jen 4 hodiny. Zjisti, kolik za tu dobu vyrobí jeden stroj.", pocet: pocet("4 · 20", "80 kusů", mriz(1, 4, "1 stroj", "4 hodiny"), mriz(1, 4, "1 stroj", "4 hodiny"), "stroj za 4 hodiny") },
    { text: "Potřeba je 400 kusů, jeden stroj udělá 80.", pocet: pocet("400 : 80", "5 strojů", mriz(1, 4, "? strojů", "4 hodiny"), mriz(5, 4, "5 strojů", "4 hodiny")) },
  ],
  ptaSe: "Kolik strojů to musí být?", odpoved: "Je potřeba 5 strojů.", zkouska: [{ vypocet: "5 · 4 · 20 = 400", poznamka: "kontrola: kusy" }],
  rada: "Zjisti, kolik kusů vyrobí jeden stroj za jednu hodinu.", pozor: "Mění se kusy i čas. Proto jdi přes jeden stroj a jednu hodinu.",
});

const naklady = (): Vysledek => slozit({ jmena: [], sirka: 0 }, {
  nazev: "Odpracované hodiny", kroky: [
    { text: "Každý řádek je člověk, každý sloupec hodina. Jedno políčko stojí 250 Kč.", stavy: [mriz(6, 8, "6 lidí", "8 hodin")] },
    { text: "Zaplatit je potřeba každou hodinu každého člověka.", otazka: ["Kolik hodin se zaplatí celkem?", ["48", "14", "8"], "6 · 8 = 48.", "Každý ze 6 lidí odpracuje 8 hodin. To se násobí, ne sčítá."], stavy: [mriz(6, 8, "6 lidí", "8 hodin")], radky: [{ vypocet: "6 · 8 = 48 hodin", poznamka: "celkem" }] },
    { text: "Za každou z nich se platí 250 Kč.", pocet: pocet("48 · 250", "12 000 Kč", mriz(6, 8, "6 lidí", "8 hodin")) },
  ],
  ptaSe: "Kolik korun to stojí?", odpoved: "Celkové náklady jsou 12 000 Kč.", zkouska: [{ vypocet: "6 · 2 000 = 12 000", poznamka: "jeden člověk: 2 000 Kč" }],
  rada: "Spočítej všechny odpracované hodiny a vynásob je 250 Kč.", pozor: "250 Kč je za hodinu a jednoho člověka. Násobí se lidmi i hodinami.",
});

const chleba = (): Vysledek => slozit({ jmena: [], sirka: 0 }, {
  nazev: "Děti a dny", kroky: [
    { text: "Každý řádek je dítě, každý sloupec den. Políčko je jídlo pro jedno dítě na den.", stavy: [mriz(15, 3, "15 dětí", "3 dny")] },
    { text: "Všechen chléb v zadání stačil právě na tahle políčka.", otazka: ["Kolik políček tu je?", ["45", "18", "15"], "15 · 3 = 45.", "Násob počet dětí počtem dní: 15 · 3."], pocet: pocet("45 : 45", "1 kg", mriz(15, 3, "15 dětí", "3 dny"), mriz(15, 3, "15 dětí", "3 dny"), "jedno políčko") },
    { text: "Nově je dětí 20 a dní 6. Na každé políčko připadne 1 kg.", stavy: [mriz(20, 6, "20 dětí", "6 dní")], pocet: pocet("20 · 6 · 1", "120 kg", mriz(20, 6, "20 dětí", "6 dní")) },
  ],
  ptaSe: "Kolik kilogramů chleba spotřebují?", odpoved: "Spotřebují 120 kg chleba.", zkouska: [{ vypocet: "120 : 20 : 6 = 1", poznamka: "kontrola: dítě na den" }],
  rada: "Zjisti, kolik chleba sní jedno dítě za jeden den.", pozor: "Mění se počet dětí i počet dní. Proto jdi přes jedno dítě a jeden den.",
});

// ── přímá úměra přes jednotku ───────────────────────────────────────────────
/** `a` věcí je `A`, kolik je `b` věcí. */
function umera(a: number, A: number, b: number, j: string | ((n: number) => string), jA: string, ptaSe: string, w: { veta?: string; jedna?: string; uvod?: KrokDilku } = {}): Vysledek {
  const x = kulate(A / a), v = kulate(x * b), t = (n: number) => `${cz(n)}${jA ? ` ${jA}` : ""}`, jm = (n: number) => (typeof j === "function" ? j(n) : `${cz(n)} ${j}`);
  const st = (p: string, q: string, r?: string): Stav => ({ rady: [[{ w: a, t: p }], q ? [{ w: 1, t: q, navic: true }] : [], r ? [{ w: b, t: r }] : []] });
  return slozit({ jmena: [jm(a), jm(1), jm(b)], sirka: Math.max(a, b) * 1.02 }, {
    nazev: "Přes jeden kus", obraz: obrazPasku, kroky: [
      { text: w.veta ?? `${jm(a)} odpovídá ${t(A)}. Hledáš, kolik odpovídá ${jm(b)}.`, stavy: [st(t(A), "", "?")] },
      ...(w.uvod ? [w.uvod] : []),
      { text: `Nejdřív zjisti, kolik připadá na ${w.jedna ?? jm(1)}.`, otazka: ["Jak to spočítáš?", jine(`${cz(A)} : ${cz(a)}`, `${cz(a)} : ${cz(A)}`, `${cz(A)} · ${cz(a)}`), "Celek se rozdělí na stejné kousky.", `Na ${jm(a)} je ${t(A)}. Rozděl to na ${cz(a)} stejných kousků.`], pocet: pocet(`${cz(A)} : ${cz(a)}`, t(x), st(t(A), "?", "?"), st(t(A), t(x), "?"), jm(1)) },
      { text: `${jm(b)} je ${cz(b)}krát víc než ${jm(1)}.`, pocet: pocet(`${cz(b)} · ${cz(x)}`, t(v), st(t(A), t(x), "?"), st(t(A), t(x), t(v))) },
    ],
    ptaSe, odpoved: `Vyjde ${t(v)}.`, zkouska: [{ vypocet: `${cz(v)} : ${cz(b)} = ${cz(x)}`, poznamka: `kontrola: ${jm(1)}` }],
    rada: `Zjisti, kolik připadá na ${w.jedna ?? jm(1)}, a pak násob.`, pozor: `Zkontroluj velikost: ${jm(b)} je víc než ${jm(a)}, proto musí vyjít víc než ${t(A)}.`,
  });
}

/** Kolikrát se kratší doba vejde do delší (pokoje, trávníky). */
function kolikrat(T: number, c: number, co: string, ptaSe: string): Vysledek {
  const n = T / c, st = (k: number): Stav => silnice(T, [{ jm: "čas", od: 0, useky: useky(k, c, `${c} h`) }], svorka(0, T, `${T} h`));
  return slozit(CESTA, {
    nazev: "Kolikrát se to stihne", kroky: [
      { text: `Čara je čas, celkem ${hodin(T)}.`, stavy: [st(0)] },
      { text: `${co} zabere ${hodin(c)}. Pak začíná další.`, otazka: ["Co zjišťuješ?", [`kolikrát se ${c} h vejde do ${T} h`, `kolik je ${T} h bez ${c} h`], "Na to je dělení.", "Po prvním začne hned další, a tak pořád dál. Nestačí odečíst jen jednou."], stavy: [st(1)] },
      { text: "Vyděl celý čas dobou na jeden.", pocet: pocet(`${T} : ${c}`, `${n}`, st(1), st(n)) },
    ],
    ptaSe, odpoved: `Stihne se to ${n}krát.`, zkouska: [{ vypocet: `${n} · ${c} = ${T}`, poznamka: "kontrola: celý čas" }],
    rada: `Zjisti, kolikrát se ${c} vejde do ${T}.`, pozor: "Pracuje se pořád stejně rychle, takže každý zabere stejnou dobu.",
  });
}

const kusyZaHodinu = (): Vysledek => {
  const st = (n: number, pod = "?"): Stav => silnice(60, [{ jm: "kusy", od: 0, useky: useky(n, 15, "15 kusů") }], svorka(0, 60, pod));
  return slozit(CESTA, {
    nazev: "Kusy za hodinu", kroky: [
      { text: "Za první hodinu přibude 15 kusů.", stavy: [st(0), st(1)] },
      { text: "Práce trvá 4 hodiny a pořád stejně rychle.", otazka: ["Jak spočítáš všechny kusy?", ["15 · 4", "15 : 4", "15 + 4"], "Každou hodinu přibude stejný počet, proto se násobí.", "Každou hodinu přibude dalších 15 kusů, ne jen jeden."], stavy: [st(4)] },
      { text: "Kusy za hodinu krát počet hodin.", pocet: pocet("15 · 4", "60 kusů", st(4), st(4, "60 kusů")) },
    ],
    ptaSe: "Kolik kusů to je?", odpoved: "Za 4 hodiny je hotových 60 kusů.", zkouska: [{ vypocet: "60 : 4 = 15", poznamka: "kontrola: za hodinu" }],
    rada: "Kusy za jednu hodinu násob počtem hodin.", pozor: "Za víc hodin musí být víc kusů.",
  });
};

const vyletPesky = (): Vysledek => {
  const st = (n: number, t: number): Stav => silnice(12, [{ jm: "výlet", od: 0, useky: useky(n, t, km(t)) }], svorka(0, 12, n ? "12 km" : "?"));
  return slozit(CESTA, {
    nazev: "Stejná cesta, jiná rychlost", kroky: [
      { text: "Délka výletu v zadání není, ale jde spočítat.", stavy: [st(0, 4)] },
      { text: "Rychlostí 4 km/h to trvá 3 hodiny.", otazka: ["Jak dlouhý je výlet?", ["12 km", "7 km", "4 km"], "4 · 3 = 12.", "Každou hodinu ujdeš 4 km a hodiny jsou tři. Násob."], pred: st(0, 4), stavy: [st(3, 4)], radky: [{ vypocet: "4 · 3 = 12 km", poznamka: "celá cesta" }] },
      { text: "Cesta je pořád stejná: 12 km. Teď se jde 6 km/h.", pocet: pocet("12 : 6", "2 h", st(1, 6), st(2, 6)) },
    ],
    ptaSe: "Jak dlouho výlet trvá?", odpoved: "Výlet trvá 2 hodiny.", zkouska: [{ vypocet: "6 · 2 = 12", poznamka: "kontrola: celá cesta" }],
    rada: "Nejdřív spočítej, jak je výlet dlouhý.", pozor: "Rychleji znamená kratší dobu. Musí vyjít míň než 3 hodiny.",
  });
};

const kratsiCesta = (): Vysledek => {
  const st = (u1: Usek[], u2: Usek[], pod: string): Stav => silnice(240, [{ jm: "80 km/h", od: 0, useky: u1 }, { jm: "100 km/h", od: 0, useky: u2 }], svorka(0, 240, pod));
  const a = useky(3, 80, "1 h"), b = [...useky(2, 100, "1 h"), { km: 40, t: "0,4 h" }];
  return slozit(CESTA, {
    nazev: "O kolik procent kratší", kroky: [
      { text: "Rychlostí 80 km/h trvá cesta 3 hodiny.", stavy: [st(a, [], "?")] },
      { text: "Nejdřív zjisti, jak je cesta dlouhá.", otazka: ["Kolik kilometrů má?", ["240 km", "83 km", "160 km"], "80 · 3 = 240.", "Každou hodinu přibude 80 km a hodiny jsou tři."], stavy: [st(a, [], "240 km")], radky: [{ vypocet: "80 · 3 = 240 km", poznamka: "celá cesta" }] },
      { text: "Stejná cesta rychlostí 100 km/h.", pocet: pocet("240 : 100", "2,4 h", st(a, [{ km: 100, t: "1 h" }], "240 km"), st(a, b, "240 km"), "nový čas") },
      { text: "Porovnej oba časy.", pocet: pocet("3 − 2,4", "0,6 h", st(a, b, "240 km"), st(a, b, "240 km"), "ušetřený čas") },
      { text: "Původní čas 3 hodiny je 100 %. Ušetřený čas vyděl třemi a vynásob 100.", pocet: pocet("0,6 : 3 · 100", "20 %", st(a, b, "240 km")) },
    ],
    ptaSe: "O kolik procent je cesta kratší?", odpoved: "Doba cesty se zkrátí o 20 %.", zkouska: [{ vypocet: "3 · 0,8 = 2,4", poznamka: "kontrola: 80 % z 3 h" }],
    rada: "Spočítej délku cesty, pak nový čas a porovnej ho s původním.", pozor: "Rychlost vzrostla o 25 %, ale čas se zkrátí jen o 20 %. Procenta se berou z původního času.",
  });
};

const bDodela = (): Vysledek => {
  const st = (a: number | null, b: number | null, plne: [number, number][] = []): Stav => ({ rady: [], scena: { typ: "prace", celkem: 12, jednotka: "za 1 h", kdo: [{ jm: "A", n: a }, { jm: "B", n: b }], plne } });
  return slozit(PRACE, {
    nazev: "Jak rychle pracuje druhý", kroky: [
      { text: "A by dílo dokončil sám za 12 hodin. Rozděl ho na 12 dílků.", stavy: [st(null, null)] },
      { text: "A pracuje 4 hodiny a pak odejde.", otazka: ["Kolik dílků za tu dobu udělá?", ["4 dílky", "8 dílků", "3 dílky"], "Za hodinu jeden dílek, za 4 hodiny čtyři.", "12 dílků za 12 hodin je 1 dílek za hodinu. Pracuje 4 hodiny."], stavy: [st(1, null), st(1, null, [[0, 4]])], radky: [{ vypocet: "4 · 1 = 4 dílky", poznamka: "udělá A" }] },
      { text: "Všechno ostatní udělá B.", pocet: pocet("12 − 4", "8 dílků", st(1, null, [[0, 4]]), st(1, null, [[0, 4], [1, 8]]), "udělá B") },
      { text: "B pracuje celých 8 hodin.", pocet: pocet("8 : 8", "1 dílek", st(1, null, [[0, 4], [1, 8]]), st(1, 1, [[0, 4], [1, 8]]), "B za hodinu") },
      { text: "Celé dílo má 12 dílků, B udělá za hodinu jeden.", pocet: pocet("12 : 1", "12 h", st(1, 1, [[0, 4], [1, 8]]), st(1, 1, [[1, 12]])) },
    ],
    ptaSe: "Jak dlouho by dílo trvalo jen B?", odpoved: "Jen B by na dílo potřeboval 12 hodin.", zkouska: [{ vypocet: "4 · 1 + 8 · 1 = 12", poznamka: "kontrola: dílky" }],
    rada: "Zjisti, kolik dílků zbylo na B a za jak dlouho je udělá.", pozor: "8 hodin trvala jen část díla, ne celé dílo.",
  });
};

const nejdrivA = (): Vysledek => {
  const st = (a: number | null, b: number | null, plne: [number, number][] = []): Stav => ({ rady: [], scena: { typ: "prace", celkem: 24, jednotka: "za 1 h", kdo: [{ jm: "pumpa A", n: a }, { jm: "pumpa B", n: b }], plne, co: "celá nádrž" } });
  const plna: [number, number][] = [[0, 6], [0, 3], [1, 2], [0, 3], [1, 2], [0, 3], [1, 2], [0, 3]];
  return slozit(PRACE, {
    nazev: "Nejdřív jedna, pak obě", kroky: [
      { text: "Rozděl si celou nádrž na 24 dílků. To číslo jde dělit 8 i 12.", stavy: [st(null, null)] },
      { text: "Pumpa A naplní nádrž za 8 hodin, pumpa B za 12 hodin.", otazka: ["Kolik dílků naplní A za hodinu?", ["3 dílky", "8 dílků", "2 dílky"], "24 : 8 = 3. Pumpa B naplní 24 : 12 = 2.", "Všech 24 dílků rozděl na 8 hodin. Pumpa B naplní 24 : 12 = 2."], stavy: [st(3, 2)], radky: [{ vypocet: "24 : 8 = 3", poznamka: "pumpa A" }] },
      { text: "První 2 hodiny pracuje jen A.", pocet: pocet("2 · 3", "6 dílků", st(3, 2), st(3, 2, [[0, 6]]), "naplněno") },
      { text: "Zjisti, kolik dílků zbývá.", pocet: pocet("24 − 6", "18 dílků", st(3, 2, [[0, 6]]), st(3, 2, [[0, 6]]), "zbývá") },
      { text: "Zbytek plní obě, za hodinu 3 + 2 = 5 dílků.", pocet: pocet("18 : 5", "3,6 h", st(3, 2, [[0, 6]]), st(3, 2, plna), "obě spolu") },
      { text: "Úloha se ptá na celou dobu. Přičti první 2 hodiny.", pocet: pocet("2 + 3,6", "5,6 h", st(3, 2, plna)) },
    ],
    ptaSe: "Jak dlouho to trvá celé?", odpoved: "Nádrž se naplní za 5,6 hodiny.", zkouska: [{ vypocet: "5,6 · 3 + 3,6 · 2 = 24", poznamka: "kontrola: dílky" }],
    rada: "Spočítej, kolik dílků naplní A za první 2 hodiny. Zbytek už plní obě.", pozor: "Nezapomeň přičíst 2 hodiny, kdy pracovala jen pumpa A.",
  });
};

const pomerVykonu = (): Vysledek => {
  const st = (a: number | null, b: number | null): Stav => ({ rady: [], scena: { typ: "prace", celkem: 12, jednotka: "za 1 h", kdo: [{ jm: "1. kohoutek", n: a }, { jm: "2. kohoutek", n: b }], plne: [], co: "celá nádrž" } });
  return slozit(PRACE, {
    nazev: "Poměr výkonů", kroky: [
      { text: "Výkon říká, kolik se naplní za hodinu. Rozděl nádrž na 12 dílků, to jde dělit 4 i 3.", stavy: [st(null, null)] },
      { text: "Nádrž se prvním kohoutkem plní 4 hodiny, tím dalším 3 hodiny.", otazka: ["Který naplní za hodinu víc?", ["druhý", "první", "oba stejně"], "Je dřív hotový, takže za hodinu naplní víc.", "Kdo potřebuje méně času, naplní za hodinu víc."], stavy: [st(3, null)], radky: [{ vypocet: "12 : 4 = 3", poznamka: "1. kohoutek" }] },
      { text: "Spočítej i druhý kohoutek.", pocet: pocet("12 : 3", "4 dílky", st(3, null), st(3, 4), "2. kohoutek") },
      { text: "První naplní za hodinu čtvrtinu nádrže, druhý třetinu. Zapiš poměr dílků, první kohoutek patří na první místo.", pocet: pocet("1/4 : 1/3", "3 : 4", st(3, 4)) },
    ],
    ptaSe: "V jakém poměru jsou výkony?", odpoved: "Výkony jsou v poměru 3 : 4.", zkouska: [{ vypocet: "3 · 4 = 12", poznamka: "1. kohoutek za 4 hodiny" }, { vypocet: "4 · 3 = 12", poznamka: "2. kohoutek za 3 hodiny" }],
    rada: "Spočítej, kolik dílků naplní každý kohoutek za hodinu.", pozor: "Poměr časů je 4 : 3, ale výkony jsou obráceně: pomalejší kohoutek naplní za hodinu méně.",
  });
};

const vlakAChodec = (): Vysledek => {
  const st = (u: Usek[], pod: string): Stav => silnice(200, [{ jm: "vlak", od: 0, useky: u }], svorka(0, 200, pod));
  return slozit(CESTA, {
    nazev: "Vlak předjíždí chodce", kroky: [
      { text: "Vlak musí chodce předjet celou svou délkou.", stavy: [st([], "200 m")] },
      { text: "Trvá to 18 sekund. Za tu dobu vlak získá proti chodci 200 m.", otazka: ["Kolikrát se 18 sekund vejde do hodiny?", ["200krát", "18krát", "60krát"], "Hodina má 3 600 sekund a 3 600 : 18 = 200.", "Hodina má 3 600 sekund. Vyděl je 18."], stavy: [st([{ km: 200, t: "18 sekund" }], "200 m")], radky: [{ vypocet: "3 600 : 18 = 200", poznamka: "v jedné hodině" }] },
      { text: "Za hodinu tedy vlak získá 200krát 200 metrů.", pocet: pocet("200 · 200", "40 000 m", st([{ km: 200, t: "18 sekund" }], "200 m"), st([{ km: 200, t: "1 hodina" }], "40 km"), "náskok za hodinu") },
      { text: "Vlak je o 40 km/h rychlejší než chodec a chodec jde 4 km/h.", pocet: pocet("40 + 4", "44 km/h", st([{ km: 200, t: "1 hodina" }], "40 km")) },
    ],
    ptaSe: "Jak rychle jede vlak?", odpoved: "Vlak jede 44 km/h.", zkouska: [{ vypocet: "44 − 4 = 40", poznamka: "kontrola: rozdíl rychlostí" }],
    rada: "Zjisti, o kolik je vlak rychlejší než chodec, a přičti rychlost chodce.", pozor: "Chodec jde také, proto 40 km/h je jen rozdíl rychlostí.",
  });
};

export const delnici = (n: number) => sklon(n, "dělník", "dělníci", "dělníků"), kopaci = (n: number) => sklon(n, "kopáč", "kopáči", "kopáčů"), maliri = (n: number) => sklon(n, "malíř", "malíři", "malířů"), pracovnici = (n: number) => sklon(n, "člověk", "lidé", "lidí"), cerpadla = (n: number) => sklon(n, "čerpadlo", "čerpadla", "čerpadel"), turiste = (n: number) => sklon(n, "turista", "turisté", "turistů");
export const naDny = (kdo: (n: number) => string): Lide => ({ kdo, cas: dni, kus: "práce jednoho za den", j: "den" }), naHodiny = (kdo: (n: number) => string): Lide => ({ kdo, cas: hodin, kus: "práce jednoho za hodinu", j: "hodina" });

const vojaci = (n: number) => sklon(n, "voják", "vojáci", "vojáků"), kravy = (n: number) => sklon(n, "kráva", "krávy", "krav"), tkadleny = (n: number) => sklon(n, "tkadlena", "tkadleny", "tkadlen"), porce = (n: number) => sklon(n, "porce", "porce", "porcí");

const ULOHY: Record<string, () => Vysledek> = {
  // dráha, rychlost, čas
  SLO_001: () => draha(80, 2, "vlak"), SLO_031: () => draha(40, 3), G06_49: () => draha(18, 3, "kolo"),
  SLO_002: () => rychlost(45, 3, "kolo"), G06_51: () => rychlost(12, 2, "běžec"),
  SLO_003: () => cas(120, 60, "auto"), SLO_051: () => cas(90, 30, "kočár"), G06_50: () => cas(120, 60, "vlak"),
  SLO_037: () => kousky(800, 4, 3, "15 minut", "1 hodinu", "45 minut", "letadlo"), SLO_007: () => kousky(3, 3, 8, "15 minut", "45 minut", "2 hodiny", "chodec"),
  SLO_038: () => kousky(160, 5, 2, "30 minut", "2 h 30 min", "1 hodina", "vlak", "km/h"),
  SLO_067: () => rozdilRychlosti(360, 3, 6, "vlak", "autobus"), SLO_006: () => tamAZpet(200, 80, 120), SLO_008: () => proud(40, 24),
  SLO_026: kolo, SLO_027: most, SLO_041: odjezdNaKole, SLO3_24: petrAJana, SLO3_26: klice, SLD1_05: vyletPesky, SLD3_03: kratsiCesta,
  t08_01: () => kousky(18, 2, 5, "30 minut", "1 hodinu", "2,5 hodiny", "kolo", "km", "2,5 hodiny je 2 h 30 min, ne 2 h 5 min."), t08_02: () => cas(120, 80, "auto"),
  t08_03: () => kousky(210, 7, 2, "30 minut", "3,5 hodiny", "1 hodina", "vlak", "km/h", "3,5 hodiny je 3 h 30 min. Půlhodin je v nich sedm."), t08_14: () => tamAZpet(180, 60, 90), t08_16: vlakAChodec,
  // proti sobě, od sebe, dohánění
  SLO_009: () => vstric(300, 60, 90, "vlak A", "vlak B", { vice: true }), t08_06: () => vstric(24, 4, 2, "chodec 1", "chodec 2"), t08_11: () => vstric(350, 80, 60, "vlak A", "vlak B", { vice: true }),
  t08_18: () => odSebe(32, 5, 3, "chodec 1", "chodec 2", true),
  t08_09: () => dohani({ v: 5, w: 15, l: "5 · 1", zaDobu: "5 km/h celou hodinu", naskok: 5, pozdeji: "o hodinu později", a: "chodec", b: "kolo", odjezd: 9 }),
  SLO_005: () => vstric(15, 4, 6, "chodec 1", "chodec 2"), SLO_066: () => vstric(90, 25, 20, "kolo 1", "kolo 2"), SLO_053: () => vstric(360, 80, 100, "vlak 1", "vlak 2", { kde: true }),
  SLO_032: () => vstric(180, 90, 60, "auto z A", "auto z B", { odjezd: 9 }), SLO_057: () => odSebe(50, 20, 5, "kolo", "chodec"), SLO_069: () => odSebe(300, 35, 25, "loď 1", "loď 2"),
  SLO_004: () => dohani({ v: 100, w: 150, l: "100 · 1", zaDobu: "100 km/h celou hodinu", naskok: 100, pozdeji: "o hodinu později", a: "vlak 1", b: "vlak 2", odjezd: 9 }),
  SLO_042: () => dohani({ v: 6, w: 66, l: "6 · 1", zaDobu: "6 km/h celou hodinu", naskok: 6, pozdeji: "o hodinu později", a: "výletníci", b: "auto", cil: "minuty" }),
  SLO_068: () => dohani({ v: 80, w: 120, l: "80 : 2", zaDobu: "za půl hodiny polovina z 80 km", naskok: 40, pozdeji: "o půl hodiny později", a: "auto", b: "motorka" }),
  TN2_14: () => dohani({ v: 75, w: 100, l: "75 : 3", zaDobu: "za třetinu hodiny třetina ze 75 km", naskok: 25, pozdeji: "o 20 minut (třetinu hodiny) později", a: "náklaďák", b: "osobák", cil: "minuty" }),
  TN2_15: () => dohani({ v: 75, w: 100, l: "75 : 3", zaDobu: "za třetinu hodiny třetina ze 75 km", naskok: 25, pozdeji: "o 20 minut (třetinu hodiny) později", a: "náklaďák", b: "osobák", cil: "dráha" }),
  // společná práce
  t08_05: () => spolu(6, 3, { a: "Adam", b: "Bořek" }), t08_12: () => spolu(6, 4, { a: "čerpadlo A", b: "čerpadlo B", co: "celá nádrž" }), t08_08: pomerVykonu, t08_15: bDodela, t08_19: nejdrivA,
  SLO_012: () => spolu(4, 6, { a: "A", b: "B" }, { minuty: true }),
  SLO_033: () => spolu(6, 4, { a: "čerpadlo A", b: "čerpadlo B", co: "celý bazén" }, { cast: [3, 4, "tři čtvrtiny"], minuty: true }),
  SLO_013: () => spolu(3, 5, { a: "kohoutek", b: "výpust", minus: true, co: "celá nádrž" }), SLO_071: () => spolu(8, 12, { a: "čerpadlo A", b: "čerpadlo B", minus: true, co: "celá nádrž" }),
  SLO2_11: () => zbytekSam(12, 20, { a: "truhlář", b: "pomocník", cas: "den" }, 5), SLD3_09: () => zbytekSam(6, 12, { a: "čerpadlo 1", b: "čerpadlo 2", co: "celý bazén" }, 2, true), G06_56: () => zbytekSam(6, 3, { a: "čerpadlo 1", b: "čerpadlo 2", co: "celá nádrž" }, 1, true),
  SLO_028: zahradnik, SLO_015: trikratRychlejsi, SLO_058: pomocnikDum, SLD3_10: pracovnikC,
  SLO_011: () => castPrace(6, 1, "dělník", "den", "za den", dni), SLD1_13: () => castPrace(12, 3, "kohoutek", "minutu", "za 1 min", (n) => sklon(n, "minutu", "minuty", "minut")), G06_53: () => castPrace(8, 2, "Petr", "hodinu", "za 1 h", hodin),
  SLD1_11: () => kolikrat(18, 6, "Jeden pokoj", "Kolik pokojů to je?"), G06_54: () => kolikrat(12, 4, "Jeden trávník", "Kolik trávníků to je?"), SLO_052: kusyZaHodinu,
  // lidé a čas
  t01_16: () => lideADny(6, 8, { lidi: 4 }, naDny(delnici)), t08_04: () => lideADny(5, 12, { lidi: 1 }, naDny(delnici)), t08_10: () => lideADny(1, 8, { dny: 2 }, naDny(tkadleny)),
  t08_13: () => lideADny(12, 30, { lidi: 18 }, { ...naDny(vojaci), kus: "jídlo pro jednoho na den", celek: "celá zásoba", zmena: "Přišlo 6 nových, takže jich teď je 12 + 6 = 18." }), t08_17: () => lideADny(10, 12, { dny: 6 }, { ...naDny(kravy), kus: "tráva pro jednu krávu na den", celek: "celá louka", koho: "krav", zmena: "Louka má být spasená za 6 dní." }),
  SLO_014: () => lideADny(5, 8, { lidi: 4 }, naDny(delnici)), SLO_043: () => lideADny(15, 10, { dny: 6 }, naDny(delnici)), SLD1_12: () => lideADny(2, 10, { lidi: 1 }, naDny(pracovnici)),
  SLD1_14: () => lideADny(3, 4, { lidi: 6 }, naHodiny(kopaci)), G06_52: () => lideADny(1, 6, { lidi: 2 }, naHodiny(maliri)), SLD1_03: () => lideADny(4, 6, { lidi: 8 }, naDny(delnici)), SLD2_04: () => lideADny(15, 8, { dny: 5 }, naDny(kopaci)),
  SLD2_02: () => zmenaLidi(6, 10, 4, 4, naHodiny(cerpadla), "Dvě čerpadla se porouchala, zbývají čtyři.", "Jak dlouho to ještě potrvá?"), SLD3_01: () => zmenaLidi(12, 15, 3, 18, { ...naDny(turiste), kus: "voda pro jednoho na den" }, "Šest turistů přišlo, teď je jich 18.", "Na kolik dní to ještě vystačí?"),
  SLO_039: strojeKusy, SLO_049: naklady, SLO2_14: chleba,
  // přímá úměra
  t08_07: () => umera(100, 7, 350, "km", "l", "Kolik litrů to je?"), t01_06: () => umera(4, 60, 7, "h", "", "Kolik výrobků to je?", { veta: "Za 4 hodiny je 60 výrobků. Hledáš, kolik jich bude za 7 hodin.", jedna: "1 hodinu" }),
  t01_07: () => umera(4, 320, 6, porce, "g", "Kolik gramů mouky to je?", { jedna: "jednu porci" }), t01_13: () => umera(2, 80, 7.5, "h", "ks", "Kolik kusů to je?", { jedna: "1 hodinu" }),
  SLD1_01: () => umera(3, 84, 5, "kg", "Kč", "Kolik korun to stojí?"), G06_48: () => umera(3, 90, 5, "ks", "Kč", "Kolik korun to stojí?", { jedna: "jeden sešit" }),
  SLD1_02: () => umera(100, 6, 250, "km", "l", "Kolik litrů to je?"), SLD1_04: () => umera(12, 300, 20, "ks", "g", "Kolik gramů šunky to je?", { jedna: "jeden sendvič" }),
  SLD2_03: () => umera(75, 30, 200, "dkg", "", "Kolik koláčů to je?", { veta: "Ze 75 dkg mouky je 30 koláčů. Hledáš, kolik jich bude ze 2 kg.", uvod: { text: "Jednotky musí být stejné, proto jsou 2 kg na plátně v dekagramech.", radky: [{ vypocet: "2 · 100 = 200 dkg", poznamka: "2 kg mouky" }] } }),
};

/** Číslo a jednotka zůstanou na jednom řádku. */
const NB = "\u00a0", JEDN = "km/h|km|kg|dkg|min|minut|minuty|hodin|hodiny|hodinu|hodina|dní|dny|den|Kč|ks|kusů|dílků|dílky|dílek|let|výrobků|porcí|porce|cm|m²|políček|sekund|otáček|litrů|dělníků|kopáčů|%|h|m|s|l|g";
const drz = (t: string) => t.replace(/(\d) (?=\d{3}(?!\d))/g, `$1${NB}`).replace(new RegExp(`([\\d?]) (?=(?:${JEDN})(?![\\p{L}/]))`, "gu"), `$1${NB}`);
export const drzScenar = (sc: Scenar): Scenar => ({ ...sc, rada: drz(sc.rada), pozor: drz(sc.pozor), kroky: sc.kroky.map((k) => ({
  ...k, text: k.druh === "reseni" ? drz(k.text).replace(/\u00a0=\u00a0/g, ` =${NB}`) : drz(k.text),
  ...(k.otazka ? { otazka: { otazka: drz(k.otazka.otazka), moznosti: k.otazka.moznosti.map(drz), ok: drz(k.otazka.ok), chyba: drz(k.otazka.chyba) } } : {}),
})) });

/** „2 h 24 min“, „1,5 hodiny“, „10:12“, „1/4“, „5 000 otáček“ → čísla za sebou, aby šel porovnat výsledek s uloženou odpovědí. */
export const cisla = (o: string) => (o.replace(/(\d)[\s\u00a0](?=\d{3}(?!\d))/g, "$1").match(/\d+(?:,\d+)?/g) ?? []).map((x) => Number(x.replace(",", "."))).join(";");

/** Scénář platí, jen když vyjde jako uložená odpověď; u úlohy s více výsledky jako první z nich. */
export const overeny = (u: Vysledek | undefined, odpoved: string): Scenar | null => (u && cisla(u.v) === cisla(String(odpoved).split(";")[0]) ? drzScenar(u.sc) : null);
export const scenarPohybuAPrace = (id: string, odpoved: string): Scenar | null => overeny(ULOHY[id]?.(), odpoved);
/** Úlohy, které mají mít plátno (hlídá test). */
export const POHYB_PRACE_IDS = Object.keys(ULOHY);
