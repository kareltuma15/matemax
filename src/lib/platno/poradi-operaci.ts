import type { KrokPlatna, Merit, OtazkaPlatna, Scenar, Snimek } from "./typy";
import { podklad, rozloz, svg, svorka, text, vyraz, type Clen, type Rozlozeni } from "./kresleni";

/**
 * Scénář „pořadí operací“: z výrazu v zadání („Vypočítej: $5 \cdot (30 - 4 \cdot 3) - 40$“) složí kroky po jedné operaci.
 * Nic se nepíše ručně; když výraz scénář neumí (zlomky, neznámá, záporný mezivýsledek), vrátí null a úloha má textovou nápovědu.
 */

type Operace = "·" | ":" | "+" | "−";
const jeOp = (t: string | undefined): t is Operace => t === "·" || t === ":" || t === "+" || t === "−";
const krat = (t: string | undefined) => t === "·" || t === ":";
const cislo = (t: string) => Number(t.replace(/\s/g, "").replace(",", "."));
const jeCislo = (t: string | undefined) => t !== undefined && /^\d/.test(t);
/** Číslo česky: pevná mezera po tisících, desetinná čárka. */
const cesky = (x: number) => { const [c, d] = String(Math.round(x * 1e6) / 1e6).split("."); return c.replace(/\B(?=(\d{3})+(?!\d))/g, " ") + (d ? `,${d}` : ""); };

/** Výraz ze zadání na členy, nebo null. */
export function clenyZeZadani(zadani: string): string[] | null {
  const m = zadani.match(/^Vypočítej:\s*\$?([^$]+?)\$?\.?$/);
  if (!m) return null;
  const s = m[1].replace(/\\cdot/g, "·").replace(/\\,/g, " ").replace(/\{,\}/g, ",").replace(/×/g, "·").replace(/-/g, "−");
  if (!/^[\d\s,·:+−()[\]]+$/.test(s)) return null;
  return (s.match(/\d{1,3}(?:\s\d{3})+(?!\d)|\d+(?:,\d+)?|[·:+−()[\]]/g) ?? []).map((t) => (jeCislo(t) ? cesky(cislo(t)) : t));
}

interface Dalsi { i: number; a: string; op: Operace; b: string; v: number; zavorka: "(" | "[" | null; smisene: boolean; retez: boolean; hotova: boolean }
/** Operace, která je na řadě: nejvnitřnější závorka, v ní násobení a dělení, jinak zleva. */
export function dalsiOperace(t: string[]): Dalsi | null {
  const konec = t.findIndex((x) => x === ")" || x === "]");
  let od = 0, doo = t.length, zavorka: "(" | "[" | null = null;
  if (konec >= 0) {
    let i = konec;
    while (i >= 0 && t[i] !== "(" && t[i] !== "[") i--;
    if (i < 0) return null;
    zavorka = t[i] as "(" | "["; od = i + 1; doo = konec;
  }
  const cast = t.slice(od, doo), nas = cast.findIndex(krat), p = nas >= 0 ? nas : cast.findIndex(jeOp);
  const a = cast[p - 1], op = cast[p], b = cast[p + 1];
  if (!jeCislo(a) || !jeOp(op) || !jeCislo(b)) return null;
  const x = cislo(a), y = cislo(b), v = op === "·" ? x * y : op === ":" ? x / y : op === "+" ? x + y : x - y;
  const nasobeni = cast.filter(krat).length;
  return { i: od + p, a, op, b, v, zavorka, smisene: nasobeni > 0 && cast.some((c) => c === "+" || c === "−"), retez: nasobeni > 1, hotova: !!zavorka && cast.length === 3 };
}
const popis = (d: Pick<Dalsi, "a" | "op" | "b">) => `${d.a}\u00A0${d.op}\u00A0${d.b}`; // pevné mezery: výpočet se v bublině ani na tlačítku nezalomí

/** Dvojice, které svádějí začít jinde. Nikdy ne taková, kterou by se opravdu dalo začít (56 : 7 + 3 · 5 jde z obou stran). */
export function svodne(t: string[], d: Dalsi): string[] {
  const vedle: string[] = [], presZavorku: string[] = [];
  t.forEach((op, i) => {
    if (!jeOp(op) || i === d.i) return;
    let l = i - 1, p = i + 1;
    const primo = jeCislo(t[l]) && jeCislo(t[p]);
    if (primo) {
      const pred = t[i - 2], po = t[i + 2];
      const smi = krat(op) ? !krat(pred) : !jeOp(pred) && !krat(po);
      // 2 · 3 · 4 a 2 + 3 + 4 vyjde z obou stran stejně
      if (smi || (pred === op && (op === "·" || (op === "+" && !krat(po))))) return;
    }
    while (l >= 0 && !jeCislo(t[l])) l--;
    while (p < t.length && !jeCislo(t[p])) p++;
    const dvojice = popis({ a: t[l], op, b: t[p] });
    if (dvojice !== popis(d) && ![...vedle, ...presZavorku].includes(dvojice)) (primo ? vedle : presZavorku).push(dvojice);
  });
  return [...vedle, ...presZavorku];
}

const NAZEV: Record<Operace, string> = { "·": "násobení", ":": "dělení", "+": "sčítání", "−": "odčítání" };
const UDELEJ: Record<Operace, string> = { "·": "vynásob", ":": "vyděl", "+": "sečti", "−": "odečti" };
const velke = (s: string) => s[0].toUpperCase() + s.slice(1);

function duvod(d: Dalsi, t: string[], prvni: boolean): string {
  const vnorena = d.zavorka === "(" && t.includes("[");
  if (d.zavorka && d.smisene && !prvni) return `V závorce má ${NAZEV[d.op]} přednost.`;
  if (d.zavorka && d.smisene) return `Začíná se v ${vnorena ? "kulaté závorce" : "závorce"} a v ní má ${NAZEV[d.op]} přednost.`;
  if (vnorena) return "Začíná se uvnitř, v kulaté závorce.";
  if (d.zavorka) return "Nejdřív musí být hotová závorka.";
  if (d.retez) return "Násobení a dělení mají přednost a počítají se zleva.";
  return d.smisene ? `${velke(NAZEV[d.op])} má přednost.` : "Počítá se zleva.";
}
const poznamka = (d: Dalsi) => (d.smisene ? `${NAZEV[d.op]} má přednost` : d.hotova ? "závorka je hotová" : d.retez ? "zleva" : d.zavorka ? "nejdřív závorka" : "zleva");

export function scenarPoradiOperaci(zadani: string): Scenar | null {
  const zacatek = clenyZeZadani(zadani);
  if (!zacatek) return null;
  let cleny: Clen[] = zacatek.map((t, i) => ({ t, id: `z${i}` })), poradi = 0;
  const texty = (c: Clen[]) => c.map((x) => x.t);
  const pocetOperaci = zacatek.filter(jeOp).length;
  if (pocetOperaci < 2) return null;

  /** Výška plátna je po celý scénář stejná (podle nejdelšího výrazu), aby tlačítka pod ním neposkakovala. */
  const radku = (merit: Merit) => rozloz(zacatek.map((t, i) => ({ t, id: `z${i}` })), merit, () => 0).radku;
  const vyska = (merit: Merit) => (radku(merit) === 2 ? 178 : 118);
  const misto = (c: Clen[], merit: Merit, d?: Dalsi): Rozlozeni => {
    const v = vyska(merit);
    return rozloz(c, merit, (r, z) => (z === 2 ? (r === 0 ? 42 : 124) : v === 178 ? 84 : 54), d && [d.i - 1, d.i + 1]);
  };
  const obraz = (f: (merit: Merit) => string): Snimek => (merit) => svg(vyska(merit), f(merit));
  const holy = (c: Clen[], d: Dalsi) => obraz((m) => vyraz(misto(c, m, d)));
  const sPodkladem = (c: Clen[], d: Dalsi) => obraz((m) => { const r = misto(c, m, d); return podklad(r, d.i - 1, d.i + 1) + vyraz(r); });
  const seSvorkou = (c: Clen[], d: Dalsi, p: string, barva?: "cervena") =>
    obraz((m) => { const r = misto(c, m, d); return podklad(r, d.i - 1, d.i + 1) + vyraz(r) + svorka(r, d.i - 1, d.i + 1, p, m, barva); });

  const otazka = (c: Clen[], d: Dalsi, prvni: boolean): OtazkaPlatna | undefined => {
    const t = texty(c), jine = svodne(t, d).slice(0, 2);
    if (!jine.length) return undefined;
    // „je to jedno“ jen tam, kde to opravdu jedno není (zbývají dvě operace, jedna má přednost)
    if (jine.length === 1 && t.filter(jeOp).length === 2) jine.push("je to jedno");
    const proc = duvod(d, t, prvni);
    return { otazka: prvni ? "Co spočítáš jako první?" : "Co je teď na řadě?", moznosti: [popis(d), ...jine], ok: proc, chyba: `${proc} Na řadě je ${popis(d)}.` };
  };

  const kroky: KrokPlatna[] = [];
  let d = dalsiOperace(texty(cleny));
  if (!d) return null;
  const prvni = otazka(cleny, d, true);
  kroky.push({
    druh: "kam",
    text: prvni ? "Nepočítej hned zleva. Podívej se, co má přednost." : `${duvod(d, texty(cleny), true)} Začni tady.`,
    ...(prvni ? { otazka: prvni, pred: holy(cleny, d) } : {}),
    snimky: [sPodkladem(cleny, d)],
  });

  let minulaOtazka = true, zavorekHotovo = 0;
  while (texty(cleny).filter(jeOp).length > 1) {
    const ted: Dalsi = d, stare = cleny;
    if (!Number.isInteger(ted.v) || ted.v < 0) return null;
    const nove = [...cleny];
    nove.splice(ted.i - 1, 3, { t: cesky(ted.v), id: `m${poradi}` });
    if (ted.hotova) { nove.splice(ted.i, 1); nove.splice(ted.i - 2, 1); }
    const ptat: OtazkaPlatna | undefined = poradi > 0 && ted.smisene && !minulaOtazka ? otazka(stare, ted, false) : undefined;
    const vypocet = popis(ted);
    kroky.push({
      druh: poradi === 0 ? "krok" : "postup",
      text: ptat ? (texty(stare).some((x) => x === "(" || x === "[") ? "Jdeme dál." : zacatek.includes("(") ? "Závorky jsou pryč." : "Jeden kousek je hotový.")
        : ted.hotova ? (zavorekHotovo++ ? `Teď ${UDELEJ[ted.op]} ${vypocet}. Tím je hotová i tahle závorka.` : `${velke(UDELEJ[ted.op])} ${vypocet}. Ze závorky zbude jediné číslo.`)
        : poradi === 0 ? `${velke(UDELEJ[ted.op])} ${vypocet} a výsledek napiš místo toho kousku.`
        : `Teď ${UDELEJ[ted.op]} ${vypocet}.`,
      ...(ptat ? { otazka: ptat, pred: holy(stare, ted) } : {}),
      snimky: [
        seSvorkou(stare, ted, `${vypocet} = ${cesky(ted.v)}`),
        obraz((m) => vyraz(misto(nove, m), misto(stare, m, ted))),
      ],
      radky: [{ vypocet: `${vypocet} = ${cesky(ted.v)}`, poznamka: poznamka(ted) }],
    });
    minulaOtazka = !!ptat;
    cleny = nove;
    poradi++;
    const dalsi = dalsiOperace(texty(cleny));
    if (!dalsi) return null;
    d = dalsi;
  }

  const posledni: Dalsi = d, konec = cleny;
  if (!Number.isInteger(posledni.v) || posledni.v < 0) return null;
  const vysledek = cesky(posledni.v), vypocet = popis(posledni);
  kroky.push({
    // nic nového neprozradí, proto má stejný stupeň jako předchozí krok
    druh: kroky[kroky.length - 1].druh,
    dopocitej: true,
    text: "Zbývá jediný výpočet a ten je tvůj. Spočítej ho a výsledek napiš do políčka.",
    snimky: [seSvorkou(konec, posledni, "?", "cervena")],
  });
  const cely = zacatek.map((t) => (jeOp(t) ? ` ${t} ` : t)).join("");
  kroky.push({
    druh: "reseni",
    text: `${velke(UDELEJ[posledni.op])} ${vypocet}. Vyjde ${vysledek}.`,
    snimky: [seSvorkou(konec, posledni, `${vypocet} = ${vysledek}`), obraz((m) => text(180, vyska(m) / 2 + 16, vysledek, { s: 46, trida: "pl-zelena pl-hop" }))],
    radky: [{ vypocet: `${cely.length <= 22 ? cely : vypocet} = ${vysledek}`, vysledek: true }],
  });
  const zavorky = zacatek.some((t) => t === "(" || t === "["), nasobeni = zacatek.some(krat), plus = zacatek.some((t) => t === "+" || t === "−");
  // zalomit jen před znaménkem mimo závorku
  let hloubka = 0;
  const vyrazZadani = zacatek.map((t) => {
    if (t === "(" || t === "[") hloubka++;
    if (t === ")" || t === "]") hloubka--;
    return jeOp(t) ? `${hloubka ? "\u00A0" : " "}${t}\u00A0` : t;
  }).join("");
  return {
    nazev: "Pořadí operací",
    zadani: { pokyn: "Vypočítej:", vyraz: vyrazZadani },
    kroky,
    rada: "Zkontroluj, jestli začínáš tím, co má přednost.",
    pozor: zavorky ? "Nejdřív závorka, pak násobení a dělení, až nakonec sčítání a odčítání."
      : nasobeni && plus ? "Násobení a dělení mají přednost před sčítáním a odčítáním." : "Počítá se zleva doprava.",
  };
}
