import type { KrokPlatna, Merit, OtazkaPlatna, RadekPlatna, Scenar, Snimek } from "./typy";
import { oblouk, podklad, rozloz, stredClenu, svg, svorka, text, vyraz, type Clen as Tok, type Rozlozeni } from "./kresleni";

/**
 * Scénář „lineární rovnice“ pro 9. třídu (styl schválený Karlem 16. 12. 2026 podle rozboru s Hexíkem):
 * závorka se roznásobí šipkami ke každému členu, převod přes rovná se = šipka a opačné znaménko (xka doleva, čísla doprava),
 * každá strana se sečte zvlášť, poslední výpočet (dělení) zbude na žákovi, na konci zkouška dosazením.
 * Rovnici scénář přečte ze zadání sám; co neumí (zlomky, víc závorek v sobě, jiná písmena), vrátí null a zůstane textová nápověda.
 */

interface Clen { k: number; x: boolean; id: string }
interface Zav { k: number; uvnitr: Clen[]; id: string }
/** Zlomek k · (čitatel) / jm. */
interface Zl { k: number; cit: Clen[]; jm: number; id: string }
type Polozka = Clen | Zav | Zl;
type Strana = Polozka[];
interface Rovnice { L: Strana; P: Strana }
const jeZav = (p: Polozka): p is Zav => "uvnitr" in p;
const jeZl = (p: Polozka): p is Zl => "jm" in p;
const jeClen = (p: Polozka): p is Clen => "x" in p;
const nsd = (a: number, b: number): number => (b ? nsd(b, a % b) : a);

const zaokr = (x: number) => Math.round(x * 1e9) / 1e9;
/** Číslo česky bez znaménka: pevná mezera po tisících, desetinná čárka. */
const abs = (x: number) => { const [c, d] = String(zaokr(Math.abs(x))).split("."); return c.replace(/\B(?=(\d{3})+(?!\d))/g, " ") + (d ? `,${d}` : ""); };
const cislo = (x: number) => (x < 0 ? "−" : "") + abs(x);
/** Záporné číslo za znaménkem do závorky: 24 : (−6). */
const zaZnamenkem = (x: number) => (x < 0 ? `(${cislo(x)})` : cislo(x));
const telo = (c: Pick<Clen, "k" | "x">) => (c.x ? (Math.abs(c.k) === 1 ? "x" : `${abs(c.k)}x`) : abs(c.k));
/** Člen i se znaménkem, jak stojí v rovnici („+ 5“, „− 2x“, na začátku „−2x“). */
const sZnamenkem = (c: Pick<Clen, "k" | "x">, prvni: boolean) => (prvni ? (c.k < 0 ? "−" : "") + telo(c) : `${c.k < 0 ? "−" : "+"} ${telo(c)}`);

// ───── čtení rovnice ze zadání ─────

/** Rovnice ze zadání jako text („3(x + 2) − 5 = 2x + 8“), nebo null. */
export function rovniceZeZadani(zadani: string): string | null {
  const s = zadani.replace(/\$/g, "").replace(/\\left|\\right/g, "").replace(/\\cdot/g, "·").replace(/\{,\}/g, ",").replace(/\\[,;!]|~/g, " ")
    .replace(/[-–]/g, "−").replace(/\*/g, "·").replace(/\s+/g, " ").trim();
  const z = s.replace(/\\[dt]?frac\{([^{}]+)\}\{(\d+)\}/g, "[$1|$2]").replace(/\(([^()[\]]+)\)\/(\d+)/g, "[$1|$2]").replace(/(\d*(?:,\d+)?x|\d+(?:,\d+)?)\/(\d+)/g, "[$1|$2]");
  const m = z.match(/^(?:Vyřeš|Řešte|Řeš)(?: rovnici)?\s*:?\s*(.+?)\.?$/);
  if (!m || !/^[\dx\s,·+−()=[\]|]+$/.test(m[1]) || m[1].split("=").length !== 2 || !m[1].includes("x")) return null;
  return m[1].trim();
}

function prectiStranu(t: string[], id: () => string): Strana | null {
  const out: Strana = [];
  let i = 0;
  while (i < t.length) {
    let zn = 1;
    if (t[i] === "+" || t[i] === "−") { zn = t[i] === "−" ? -1 : 1; i++; } else if (out.length) return null;
    let k: number | null = null;
    if (/^\d/.test(t[i] ?? "")) { k = Number(t[i].replace(",", ".")); i++; if (t[i] === "·" && t[i + 1] === "(") i++; }
    if (t[i] === "x") { out.push({ k: zn * (k ?? 1), x: true, id: id() }); i++; }
    else if (t[i] === "(") {
      const konec = t.indexOf(")", i);
      if (konec < 0) return null;
      const uvnitr = prectiStranu(t.slice(i + 1, konec), id);
      if (!uvnitr || uvnitr.length < 2 || uvnitr.some(jeZav)) return null;
      out.push({ k: zn * (k ?? 1), uvnitr: uvnitr as Clen[], id: id() });
      i = konec + 1;
    } else if (t[i]?.startsWith("[")) {
      const [a, b] = t[i].slice(1, -1).split("|"), cit = prectiStranu(rozdel(a), id);
      if (!cit || cit.some((p) => !jeClen(p))) return null;
      out.push({ k: zn * (k ?? 1), cit: cit as Clen[], jm: Number(b), id: id() });
      i++;
    } else if (k !== null) out.push({ k: zn * k, x: false, id: id() });
    else return null;
    if (i < t.length && t[i] !== "+" && t[i] !== "−") return null;
  }
  return out.length ? out : null;
}

const rozdel = (text: string): string[] => text.match(/\[[^\]]*\|\d+\]|\d+(?:,\d+)?|x|[·+−()=]/g) ?? [];
export function prectiRovnici(text: string, id: () => string): Rovnice | null {
  const t = rozdel(text);
  if (t.join("").replace(/\s/g, "") !== text.replace(/\s/g, "")) return null;
  const r = t.indexOf("=");
  const L = prectiStranu(t.slice(0, r), id), P = prectiStranu(t.slice(r + 1), id);
  return L && P ? { L, P } : null;
}

const hodnota = (s: Strana, x: number): number =>
  s.reduce((h, p) => h + (jeZav(p) ? p.k * hodnota(p.uvnitr, x) : jeZl(p) ? (p.k * hodnota(p.cit, x)) / p.jm : p.x ? p.k * x : p.k), 0);

// ───── zápis rovnice ─────

function tokenyClenu(o: Tok[], c: Clen, prvni: boolean) {
  if (prvni) o.push({ t: sZnamenkem(c, true), id: c.k < 0 ? `${c.id}-` : c.id });
  else { o.push({ t: c.k < 0 ? "−" : "+", id: `${c.id}s${c.k < 0 ? "-" : "+"}` }); o.push({ t: telo(c), id: c.id }); }
}
function tokenyStrany(s: Strana): Tok[] {
  const o: Tok[] = [];
  s.forEach((p, i) => {
    if (jeClen(p)) return tokenyClenu(o, p, i === 0);
    const a = Math.abs(p.k), minus = p.k < 0;
    if (jeZl(p)) {
      if (i > 0 || minus) o.push({ t: minus ? "−" : "+", id: `${p.id}s${minus ? "-" : "+"}` });
      if (a !== 1) o.push({ t: abs(a), id: `${p.id}k` });
      const cit = zapis(tokenyStrany(p.cit), true);
      o.push({ t: p.cit.length > 1 ? `(${cit})/${p.jm}` : `${cit}/${p.jm}`, id: p.id, z: [cit, String(p.jm)] });
      return;
    }
    if (i > 0) o.push({ t: minus ? "−" : "+", id: `${p.id}s${minus ? "-" : "+"}` });
    const pred = i === 0 && minus ? "−" : "";
    if (a !== 1) o.push({ t: pred + abs(a), id: `${p.id}k` });
    else if (pred) o.push({ t: "−", id: `${p.id}k` });
    o.push({ t: "(", id: `${p.id}(` });
    p.uvnitr.forEach((u, j) => tokenyClenu(o, u, j === 0));
    o.push({ t: ")", id: `${p.id})` });
  });
  return o;
}
const tokeny = (r: Rovnice): Tok[] => [...tokenyStrany(r.L), { t: "=", id: "=" }, ...tokenyStrany(r.P)];
/** Text z členů; `pevne` = bez místa na zalomení (v bublině a na tlačítku). */
const zapis = (t: Tok[], pevne = false) =>
  t.map((x, i) => (["+", "−", "=", "·"].includes(x.t) ? `${i ? " " : ""}${x.t}${pevne ? " " : " "}` : x.t)).join("").trim();
const zapisStrany = (s: Strana) => zapis(tokenyStrany(s), true);

/** Za x dosadí číslo (zkouška). */
function dosazeni(s: Strana, v: number): string {
  const vx = v < 0 ? `(${cislo(v)})` : cislo(v);
  const clen = (c: Clen, prvni: boolean) => {
    const znak = prvni ? (c.k < 0 ? "−" : "") : c.k < 0 ? " − " : " + ";
    return znak + (!c.x ? abs(c.k) : Math.abs(c.k) === 1 ? vx : `${abs(c.k)} · ${vx}`);
  };
  return s.map((p, i) => {
    if (jeClen(p)) return clen(p, i === 0);
    if (jeZl(p)) { const cit = p.cit.map((u, j) => clen(u, j === 0)).join(""); return (i === 0 ? (p.k < 0 ? "−" : "") : p.k < 0 ? " − " : " + ") + (p.cit.length > 1 ? `(${cit})` : cit) + `/${p.jm}`; }
    const znak = i === 0 ? (p.k < 0 ? "−" : "") : p.k < 0 ? " − " : " + ";
    return znak + (Math.abs(p.k) === 1 ? "" : `${abs(p.k)} · `) + `(${p.uvnitr.map((u, j) => clen(u, j === 0)).join("")})`;
  }).join("");
}

// ───── úpravy ─────

const pridej = (s: Strana, c: Clen): Strana => (s.length === 1 && jeClen(s[0]) && !s[0].x && s[0].k === 0 ? [c] : [...s, c]);
const odeber = (s: Strana, pryc: Set<string>, id: () => string): Strana => { const z = s.filter((p) => !pryc.has(p.id)); return z.length ? z : [{ k: 0, x: false, id: id() }]; };
function secti(s: Strana, id: () => string): Strana {
  const xs = s.filter((p) => jeClen(p) && p.x) as Clen[], cs = s.filter((p) => jeClen(p) && !p.x) as Clen[];
  const out: Strana = [];
  const kx = zaokr(xs.reduce((a, c) => a + c.k, 0)), kc = zaokr(cs.reduce((a, c) => a + c.k, 0));
  if (kx !== 0) out.push(xs.length === 1 ? xs[0] : { k: kx, x: true, id: id() });
  if (kc !== 0 || !out.length) out.push(cs.length === 1 ? cs[0] : { k: kc, x: false, id: id() });
  return out;
}
const potrebaSecist = (s: Strana) => s.filter((p) => jeClen(p) && p.x).length > 1 || s.filter((p) => jeClen(p) && !p.x).length > 1;

/** Kde v rozložení je člen / skupina (podle id). */
const kde = (r: Rozlozeni, id: string) => r.cleny.findIndex((c) => c.id === id || c.id === `${id}-`);
function rozsahPolozky(r: Rozlozeni, p: Polozka): [number, number] {
  const ids = jeZl(p) ? [`${p.id}s+`, `${p.id}s-`, `${p.id}k`, p.id] : jeZav(p) ? [`${p.id}s+`, `${p.id}s-`, `${p.id}k`, `${p.id}(`] : [`${p.id}s+`, `${p.id}s-`, `${p.id}-`, p.id];
  const od = Math.min(...ids.map((i) => r.cleny.findIndex((c) => c.id === i)).filter((i) => i >= 0));
  const doo = jeZl(p) ? kde(r, p.id) : jeZav(p) ? r.cleny.findIndex((c) => c.id === `${p.id})`) : kde(r, p.id);
  return [od, doo];
}
const rozsahStrany = (r: Rozlozeni, levá: boolean): [number, number] => {
  const rovno = r.cleny.findIndex((c) => c.id === "=");
  return levá ? [0, rovno - 1] : [rovno + 1, r.cleny.length - 1];
};

// ───── scénář ─────

export function scenarRovnice(zadani: string, odpoved?: string): Scenar | null {
  const textRovnice = rovniceZeZadani(zadani);
  if (!textRovnice) return null;
  let n = 0;
  const id = () => `c${n++}`;
  const zacatek = prectiRovnici(textRovnice, id);
  if (!zacatek) return null;

  /** Stavy rovnice za sebou; podle nejdelšího se určí výška plátna. */
  const stavy: Tok[][] = [tokeny(zacatek)];
  const radku = (m: Merit) => Math.max(...stavy.map((t) => rozloz(t, m, () => 0).radku));
  const zlomky = [...zacatek.L, ...zacatek.P].some(jeZl), dz = zlomky ? 22 : 0;
  const vyska = (m: Merit) => (radku(m) === 2 ? 214 + 2 * dz : 150 + dz);
  const misto = (t: Tok[], m: Merit) => rozloz(t, m, (r, z) => (z === 2 ? (r === 0 ? 74 + dz : 160 + 2 * dz) : radku(m) === 2 ? 118 + dz : 80 + dz));
  const obraz = (f: (m: Merit) => string): Snimek => (m) => svg(vyska(m), f(m));
  const poznamkaDole = (t: string, m: Merit, d = 1) => text(180, vyska(m) - 12, t, { s: 17, trida: "pl-cervena pl-objev", styl: `--d:${d}s` });

  const kroky: KrokPlatna[] = [];
  let r = zacatek, otazek = 0, otazkaPrevod = false;
  const druh = () => (kroky.length === 0 ? "kam" : kroky.length === 1 ? "krok" : "postup") as KrokPlatna["druh"];
  const radek = (x: Rovnice, poznamka?: string): RadekPlatna => ({ vypocet: zapis(tokeny(x), true), poznamka });
  const posun = (pred: Tok[], po: Tok[], barvy: Record<string, string> = {}): Snimek => obraz((m) => vyraz(misto(po, m), misto(pred, m), barvy));

  // úvodní krok: kam se podívat
  const prvniZav = [...zacatek.L, ...zacatek.P].find(jeZav);
  const t0 = tokeny(zacatek);
  {
    let co: string, rozsah: (l: Rozlozeni) => [number, number];
    if (zlomky) {
      co = "V rovnici jsou zlomky. Nejdřív se jich zbavíme: celou rovnici vynásobíme jedním číslem tak, aby se všechny jmenovatele zkrátily.";
      rozsah = (l) => [0, l.cleny.length - 1];
    } else if (prvniZav) {
      co = prvniZav.k < 0 ? "Před závorkou je minus. Dokud tam závorka je, nic na druhou stranu nepřeváděj." : "Je tu závorka a před ní číslo. Dokud tam závorka je, nic na druhou stranu nepřeváděj.";
      rozsah = (l) => rozsahPolozky(l, prvniZav);
    } else if (potrebaSecist(zacatek.L) || potrebaSecist(zacatek.P)) {
      const levá = potrebaSecist(zacatek.L);
      co = `${levá ? "Vlevo" : "Vpravo"} je víc xek nebo víc čísel. Nejdřív je sečti, ať je rovnice kratší.`;
      rozsah = (l) => rozsahStrany(l, levá);
    } else if (zacatek.L.length === 1 && zacatek.P.length === 1 && jeClen(zacatek.L[0]) && zacatek.L[0].x && jeClen(zacatek.P[0]) && !zacatek.P[0].x) {
      co = "Xka jsou vlevo a číslo vpravo. Zbývá zjistit, kolik je jedno x.";
      rozsah = (l) => rozsahStrany(l, true);
    } else {
      co = "Chceme mít x samotné. Xka dáme na levou stranu, čísla na pravou.";
      rozsah = (l) => rozsahStrany(l, true);
    }
    kroky.push({ druh: "kam", text: co, snimky: [obraz((m) => { const l = misto(t0, m), [a, b] = rozsah(l); return podklad(l, a, b) + vyraz(l); })] });
  }

  // 0) zlomky: celou rovnici · společný jmenovatel
  if (zlomky) {
    const jm = [...new Set([...r.L, ...r.P].filter(jeZl).map((p) => p.jm))];
    const N = jm.reduce((a, b) => (a * b) / nsd(a, b));
    const krat = (p: Polozka): Polozka[] => {
      if (jeClen(p)) return [{ ...p, k: zaokr(p.k * N), id: id() }];
      if (jeZav(p)) return [{ ...p, k: zaokr(p.k * N), uvnitr: p.uvnitr.map((u) => ({ ...u, id: id() })), id: id() }];
      const f = zaokr((p.k * N) / p.jm);
      if (p.cit.length === 1) return [{ k: zaokr(f * p.cit[0].k), x: p.cit[0].x, id: id() }];
      if (f === 1) return p.cit.map((u) => ({ ...u, id: id() }));
      return [{ k: f, uvnitr: p.cit.map((u) => ({ ...u, id: id() })), id: id() }];
    };
    const dalsi: Rovnice = { L: r.L.flatMap(krat), P: r.P.flatMap(krat) };
    const puv = r;
    const pred = tokeny(r), po = tokeny(dalsi);
    stavy.push(po);
    let otazka: OtazkaPlatna | undefined;
    if (jm.length > 1) {
      const soucin = jm.reduce((a, b) => a * b), nej = Math.max(...jm);
      const moznosti = [N, soucin, N * 2, Math.min(...jm), jm.reduce((a, b) => a + b), nej].filter((x, j, v) => v.indexOf(x) === j).slice(0, 3).map(String);
      otazka = {
        otazka: `Jakým nejmenším číslem vynásobíš celou rovnici, aby zmizely všechny zlomky?`, moznosti,
        ok: `${N} jde vydělit ${jm.join(" i ")}. Menší takové číslo není.`,
        chyba: `Hledáš nejmenší číslo, které jde vydělit ${jm.join(" i ")}. To je ${N}.`,
      };
      otazek++;
    }
    // x/4 = 3: po vynásobení zbude rovnou x = 12, to je poslední výpočet a ten patří žákovi
    const hotovo = dalsi.L.length === 1 && dalsi.P.length === 1 && jeClen(dalsi.L[0]) && dalsi.L[0].x && dalsi.L[0].k === 1 && jeClen(dalsi.P[0]) && !dalsi.P[0].x;
    if (hotovo && !otazka) {
      kroky.push({
        druh: kroky[kroky.length - 1].druh,
        dopocitej: true,
        text: `Vynásob obě strany číslem ${N}. Vlevo zbude samotné x. Kolik vyjde vpravo? Výsledek napiš do políčka.`,
        snimky: [obraz((m) => {
          const l = misto(pred, m), h = l.velikost * 1.3 + 10, [a, b] = rozsahStrany(l, false);
          return vyraz(l) + [...puv.L, ...puv.P].map((p, j) => {
            const [od, doo] = rozsahPolozky(l, p), x = (l.mista[od].x + l.mista[doo].x + l.mista[doo].w) / 2;
            return text(x, l.mista[od].y - h, `·\u00A0${N}`, { s: 17, trida: "pl-modra pl-hop", styl: `--d:${(0.2 + j * 0.3).toFixed(1)}s` });
          }).join("") + svorka(l, a, b, "?", m, "cervena", 1);
        })],
      });
      r = dalsi;
    } else kroky.push({
      druh: druh(),
      text: otazka ? "Najdi číslo, které jde vydělit všemi jmenovateli."
        : `Vynásob celou rovnici číslem ${N}. Každý člen na obou stranách, i ten bez zlomku.`,
      ...(otazka ? { otazka, pred: obraz((m) => vyraz(misto(pred, m))) } : {}),
      snimky: [
        obraz((m) => {
          const l = misto(pred, m), h = l.velikost * 1.3 + 10;
          // nad každým členem „· N“
          const nad = [...puv.L, ...puv.P].map((p, j) => {
            const [od, doo] = rozsahPolozky(l, p), x = (l.mista[od].x + l.mista[doo].x + l.mista[doo].w) / 2;
            return text(x, l.mista[od].y - h, `·\u00A0${N}`, { s: 17, trida: "pl-modra pl-hop", styl: `--d:${(0.2 + j * 0.3).toFixed(1)}s` });
          }).join("");
          return vyraz(l) + nad;
        }),
        posun(pred, po),
      ],
      radky: [radek(dalsi, `vše · ${N}`)],
    });
    r = dalsi;
  }
  let uzHotovo = !!kroky[kroky.length - 1].dopocitej;

  // 1) závorky
  let prvniZavorka = true;
  for (const levá of [true, false]) {
    for (;;) {
      const s = levá ? r.L : r.P, i = s.findIndex(jeZav);
      if (i < 0) break;
      const z = s[i] as Zav, nove: Clen[] = z.uvnitr.map((u) => ({ k: zaokr(z.k * u.k), x: u.x, id: id() }));
      const dalsi: Rovnice = levá ? { ...r, L: [...s.slice(0, i), ...nove, ...s.slice(i + 1)] } : { ...r, P: [...s.slice(0, i), ...nove, ...s.slice(i + 1)] };
      const pred = tokeny(r), po = tokeny(dalsi);
      stavy.push(po);
      const vysl = nove.map((c, j) => sZnamenkem(c, j === 0)).join(" ");
      const puvodni = zapis(tokenyStrany([{ ...z }]), true);
      const a = Math.abs(z.k), minus = z.k < 0;
      const soucin = z.uvnitr.map((u) => `${cislo(z.k)} · ${u.k < 0 ? `(${sZnamenkem(u, true)})` : telo(u)} = ${sZnamenkem({ k: z.k * u.k, x: u.x }, true)}`).join(" a ");
      let otazka: OtazkaPlatna | undefined;
      if (prvniZavorka && otazek < 2) {
        const [u0, u1] = z.uvnitr;
        const spatne = [
          [{ k: z.k * u0.k, x: u0.x }, u1, ...z.uvnitr.slice(2)], // násobí jen první člen
          minus ? [{ k: z.k * u0.k, x: u0.x }, { k: -z.k * u1.k, x: u1.x }, ...z.uvnitr.slice(2).map((u) => ({ k: z.k * u.k, x: u.x }))] // znaménko u druhého
            : [u0, { k: z.k * u1.k, x: u1.x }, ...z.uvnitr.slice(2)], // násobí jen druhý člen
        ].map((cs) => cs.map((c, j) => sZnamenkem(c, j === 0)).join(" ").replace(/ /g, " "));
        const spravne = vysl.replace(/ /g, " ");
        const moznosti = [spravne, ...spatne.filter((x, j, v) => x !== spravne && v.indexOf(x) === j)];
        if (moznosti.length >= 2) {
          otazka = {
            otazka: `Kolik je ${puvodni}?`, moznosti,
            ok: minus ? `Minus před závorkou otočí znaménko u každého členu: ${soucin}.` : `Číslo ${abs(a)} násobí každý člen v závorce: ${soucin}.`,
            chyba: minus ? `Násobí se každý člen a minus otočí každé znaménko: ${soucin}.` : `Násobí se oba členy: ${soucin}.`,
          };
          otazek++;
        }
      }
      kroky.push({
        druh: druh(),
        text: otazka ? (minus ? "Minus před závorkou násobí každý člen uvnitř." : `Číslo ${abs(a)} násobí celou závorku.`)
          : prvniZavorka ? `Roznásob závorku: ${soucin}.` : minus ? "Stejně roznásob i další závorku. Pozor, je před ní minus, otočí znaménka." : "Stejně roznásob i další závorku.",
        ...(otazka ? { otazka, pred: obraz((m) => vyraz(misto(pred, m))) } : {}),
        snimky: [
          obraz((m) => {
            const l = misto(pred, m), [od, doo] = rozsahPolozky(l, z), kdo = stredClenu(l, l.cleny.findIndex((c) => c.id === `${z.id}k` || c.id === `${z.id}(`));
            const sipky = z.uvnitr.map((u, j) => oblouk(kdo, stredClenu(l, kde(l, u.id)), "modra", 0.2 + j * 0.5)).join("");
            return podklad(l, od, doo) + vyraz(l) + sipky + svorka(l, od, doo, vysl, m, "modra", 0.4 + z.uvnitr.length * 0.5);
          }),
          posun(pred, po),
        ],
        radky: [radek(dalsi, minus ? "minus otočí znaménka" : "každý člen")],
      });
      prvniZavorka = false;
      r = dalsi;
    }
  }

  // 2) sečíst, co jde, na každé straně
  if (potrebaSecist(r.L) || potrebaSecist(r.P)) {
    const dalsi: Rovnice = { L: potrebaSecist(r.L) ? secti(r.L, id) : r.L, P: potrebaSecist(r.P) ? secti(r.P, id) : r.P };
    const pred = tokeny(r), po = tokeny(dalsi);
    stavy.push(po);
    const strany = ([true, false] as const).filter((l) => potrebaSecist(l ? r.L : r.P));
    // vyjde rovnou x = číslo → tohle je poslední výpočet a patří žákovi
    const hotovo = dalsi.L.length === 1 && dalsi.P.length === 1 && jeClen(dalsi.L[0]) && dalsi.L[0].x && dalsi.L[0].k === 1 && jeClen(dalsi.P[0]) && !dalsi.P[0].x;
    const kde2 = strany.length === 2 ? "Na každé straně sečti" : `${strany[0] ? "Vlevo" : "Vpravo"} sečti`;
    kroky.push({
      druh: hotovo ? kroky[kroky.length - 1].druh : druh(),
      ...(hotovo ? { dopocitej: true } : {}),
      text: hotovo ? `${kde2} xka s xky a čísla s čísly. Vlevo zbude samotné x. Kolik je to? Výsledek napiš do políčka.` : `${kde2} xka s xky a čísla s čísly.`,
      snimky: [
        obraz((m) => {
          const l = misto(pred, m);
          return strany.map((s) => { const [a, b] = rozsahStrany(l, s); return podklad(l, a, b); }).join("") + vyraz(l)
            + strany.map((s, j) => { const [a, b] = rozsahStrany(l, s); return hotovo && !s ? svorka(l, a, b, "?", m, "cervena", 0.4 + j * 0.6) : svorka(l, a, b, zapisStrany(s ? dalsi.L : dalsi.P), m, "modra", 0.4 + j * 0.6); }).join("");
        }),
        ...(hotovo ? [] : [posun(pred, po)]),
      ],
      ...(hotovo ? {} : { radky: [radek(dalsi, "sečteno")] }),
    });
    if (hotovo) uzHotovo = true;
    r = dalsi;
  }

  // 3) xka jen vpravo → prohodit strany
  const maX = (s: Strana) => s.some((p) => jeClen(p) && p.x);
  if (!maX(r.L) && maX(r.P)) {
    const dalsi: Rovnice = { L: r.P, P: r.L }, pred = tokeny(r), po = tokeny(dalsi);
    stavy.push(po);
    kroky.push({ druh: druh(), text: "Xka jsou jen vpravo. Strany rovnice můžeš prohodit, rovnost platí dál.", snimky: [posun(pred, po)], radky: [radek(dalsi, "strany prohozené")] });
    r = dalsi;
  }

  // 4) převody: xka doleva, čísla doprava
  for (const xka of [true, false]) {
    const odkud = xka ? r.P : r.L, presun = odkud.filter((p) => jeClen(p) && p.x === xka && p.k !== 0) as Clen[];
    if (!presun.length) continue;
    const pryc = new Set(presun.map((c) => c.id)), otocene = presun.map((c) => ({ ...c, k: -c.k }));
    const dalsi: Rovnice = xka
      ? { L: otocene.reduce(pridej, r.L), P: odeber(r.P, pryc, id) }
      : { L: odeber(r.L, pryc, id), P: otocene.reduce(pridej, r.P) };
    const pred = tokeny(r), po = tokeny(dalsi);
    stavy.push(po);
    const barvy: Record<string, string> = {};
    for (const c of presun) for (const k of [c.id, `${c.id}-`, `${c.id}s+`, `${c.id}s-`]) barvy[k] = "pl-cervena";
    const c0 = presun[0], stary = sZnamenkem(c0, false), novy = sZnamenkem({ ...c0, k: -c0.k }, false);
    const popis = presun.map((c) => `${sZnamenkem(c, false)} → ${sZnamenkem({ ...c, k: -c.k }, false)}`.replace(/ /g, " ")).join(", ");
    let otazka: OtazkaPlatna | undefined;
    if (!otazkaPrevod && otazek < 2) {
      otazkaPrevod = true;
      otazka = {
        otazka: `Co bude z ${stary.replace(" ", " ")} na druhé straně?`,
        moznosti: [novy, stary, "zmizí"].map((x) => x.replace(" ", " ")),
        ok: "Přes rovná se přechází člen s opačným znaménkem.",
        chyba: `Na druhé straně má opačné znaménko: ${novy.replace(" ", " ")}.`,
      };
      otazek++;
    }
    kroky.push({
      druh: druh(),
      text: otazka ? (xka ? "Všechna xka chceme vlevo." : "Čísla chceme vpravo.")
        : presun.length === 1 ? `Převeď ${telo(c0)} ${xka ? "doleva" : "doprava"} s opačným znaménkem: ${popis}.`
          : `${xka ? "Xka převeď doleva" : "Čísla převeď doprava"}, každé s opačným znaménkem: ${popis}.`,
      ...(otazka ? { otazka, pred: obraz((m) => vyraz(misto(pred, m), undefined, barvy)) } : {}),
      snimky: [
        obraz((m) => {
          // šipka vede přes rovná se: xka těsně před něj, čísla za konec pravé strany
          const l = misto(pred, m), rovno = l.cleny.findIndex((t) => t.id === "="), konec = l.mista[l.cleny.length - 1];
          const cil = xka ? { x: l.mista[rovno].x - 8, y: stredClenu(l, rovno).y } : { x: Math.min(350, konec.x + konec.w + 10), y: stredClenu(l, l.cleny.length - 1).y };
          const sipky = presun.map((c, j) => oblouk(stredClenu(l, kde(l, c.id)), cil, "cervena", 0.2 + j * 0.4)).join("");
          return vyraz(l, undefined, barvy) + sipky + poznamkaDole("opačné znaménko", m);
        }),
        posun(pred, po, barvy),
      ],
      radky: [radek(dalsi, xka ? "xka doleva" : "čísla doprava")],
    });
    r = dalsi;
  }

  // 5) sečíst strany a vydělit
  const e = zaokr((r.L as Clen[]).filter((c) => c.x).reduce((a, c) => a + c.k, 0));
  const g = zaokr((r.P as Clen[]).filter((c) => !c.x).reduce((a, c) => a + c.k, 0));
  if (r.L.some((p) => !jeClen(p)) || r.P.some((p) => !jeClen(p)) || r.L.some((c) => !(c as Clen).x) || r.P.some((c) => (c as Clen).x) || e === 0) return null;
  const v = zaokr(g / e);
  // výsledek s víc než dvěma desetinnými místy zůstane zlomkem (19/3), zkouška se pak vynechá
  const pekne = Math.abs(v * 100 - Math.round(v * 100)) < 1e-9;
  let vText = cislo(v);
  if (!pekne) {
    const nas = 10 ** Math.max(...[g, e].map((q) => (String(q).split(".")[1] ?? "").length)), G = Math.round(g * nas), E = Math.round(e * nas), d = nsd(Math.abs(G), Math.abs(E)) * Math.sign(E);
    if (Math.abs(G / E - v) > 1e-9 || Math.abs(E / d) > 99) return null;
    vText = `${cislo(G / d)}/${abs(E / d)}`;
  }
  if (Math.abs(hodnota(zacatek.L, v) - hodnota(zacatek.P, v)) > 1e-9) return null;
  if (odpoved !== undefined) {
    const o = odpoved.replace(/\$|\\,|\s/g, "").replace(/^x=/, "").replace(/[−–]/g, "-").replace(",", ".");
    const ov = /^-?\d+\/\d+$/.test(o) ? Number(o.split("/")[0]) / Number(o.split("/")[1]) : Number(o);
    if (!Number.isFinite(ov) || Math.abs(ov - v) > 1e-9) return null;
  }

  const ex: Rovnice = { L: [{ k: e, x: true, id: "ex" }], P: [{ k: g, x: false, id: "g" }] };
  const secistStrany = !uzHotovo && (r.L.length > 1 || r.P.length > 1);
  if (secistStrany) {
    const pred = tokeny(r), po = tokeny(ex), konec = e === 1;
    stavy.push(po);
    const strany = ([true, false] as const).filter((l) => (l ? r.L : r.P).length > 1);
    const popisStrany = (l: boolean) => (konec && !l ? "?" : zapisStrany(l ? ex.L : ex.P));
    kroky.push({
      druh: konec ? kroky[kroky.length - 1].druh : druh(),
      dopocitej: konec || undefined,
      text: konec ? `Vlevo zbude jedno x. Kolik je vpravo? Spočítej to a výsledek napiš do políčka.` : "Teď spočítej každou stranu zvlášť.",
      snimky: [
        obraz((m) => {
          const l = misto(pred, m);
          return strany.map((s) => { const [a, b] = rozsahStrany(l, s); return podklad(l, a, b); }).join("") + vyraz(l)
            + strany.map((s, j) => { const [a, b] = rozsahStrany(l, s); return svorka(l, a, b, popisStrany(s), m, konec && !s ? "cervena" : "modra", 0.4 + j * 0.6); }).join("");
        }),
        ...(konec ? [] : [posun(pred, po)]),
      ],
      ...(konec ? {} : { radky: [radek(ex, "každá strana zvlášť")] }),
    });
    r = ex;
  }
  if (e !== 1 && !uzHotovo) {
    const t = tokeny(ex);
    kroky.push({
      druh: kroky[kroky.length - 1].druh,
      dopocitej: true,
      text: e === -1 ? `Minus x je ${cislo(g)}. Kolik je samotné x? Výsledek napiš do políčka.`
        : e < 0 ? `Vyděl obě strany číslem ${cislo(e)}. Pozor, dělíš záporným číslem. Výsledek napiš do políčka.`
          : `${abs(e)} xka jsou dohromady ${cislo(g)}. Kolik je jedno x? Vyděl obě strany číslem ${abs(e)} a výsledek napiš do políčka.`,
      snimky: [obraz((m) => {
        const l = misto(t, m), [a1, b1] = rozsahStrany(l, true), [a2, b2] = rozsahStrany(l, false);
        return vyraz(l) + svorka(l, a1, b1, `: ${zaZnamenkem(e)}`, m, "modra", 0.3) + svorka(l, a2, b2, `: ${zaZnamenkem(e)}`, m, "cervena", 0.8);
      })],
    });
  }

  const hz = hodnota(zacatek.L, v), zkNice = pekne && Math.abs(hz * 100 - Math.round(hz * 100)) < 1e-9;
  const zk = zkNice ? cislo(hz) : "", dl = dosazeni(zacatek.L, v), dp = dosazeni(zacatek.P, v);
  const zkouska = (strana: "L" | "P", d: string): RadekPlatna => ({ vypocet: d.length <= 24 && d !== zk ? `${strana} = ${d} = ${zk}` : `${strana} = ${zk}`, ...(strana === "P" ? { poznamka: "sedí" } : {}) });
  kroky.push({
    druh: "reseni",
    text: `x = ${e === 1 ? "" : `${cislo(g)} : ${zaZnamenkem(e)} = `}${vText}.${zkNice ? ` Zkouška: když za x dosadíš ${cislo(v)}, vyjde levá i pravá strana ${zk}.` : pekne ? ` Zkouška: když za x dosadíš ${cislo(v)}, vyjde levá i pravá strana stejně.` : " Výsledek nech jako zlomek, dělení nevychází beze zbytku."}`.replace(/(\S) ([:=]) /g, "$1 $2 "),
    snimky: [obraz((m) => text(180, vyska(m) / 2 + 16, `x = ${vText}`, { s: 44, trida: "pl-zelena pl-hop" }))],
    radky: [{ vypocet: `x = ${e === 1 ? "" : `${cislo(g)} : ${zaZnamenkem(e)} = `}${vText}`, vysledek: true }, ...(zkNice ? [zkouska("L", dl), zkouska("P", dp)] : [])],
  });

  if (kroky.length < 3) return null;
  const maZavorku = !!prvniZav, minusPredZavorkou = [...zacatek.L, ...zacatek.P].some((p) => jeZav(p) && p.k < 0);
  return {
    nazev: "Rovnice",
    // se zlomky zůstane původní zadání (zlomky pod sebou), jinak krátký zápis nad plátnem
    ...(zlomky ? {} : { zadani: { pokyn: "Vyřeš rovnici:", vyraz: zapis(tokeny(zacatek), true).replace(/ = /, " = ") } }),
    kroky,
    rada: "Dosaď svůj výsledek za x do zadání. Když levá a pravá strana nevyjdou stejně, hledej chybu ve znaménku.",
    pozor: minusPredZavorkou ? "Minus před závorkou otočí znaménko u každého členu. Přes rovná se přechází člen s opačným znaménkem."
      : maZavorku ? "Číslo před závorkou násobí každý člen v závorce. Přes rovná se přechází člen s opačným znaménkem."
        : e < 0 ? "Přes rovná se přechází člen s opačným znaménkem. Při dělení záporným číslem se otočí znaménko výsledku."
          : "Přes rovná se přechází člen s opačným znaménkem.",
  };
}

/** Pro testy: platí rovnice zapsaná v řádku nápovědy pro dané x? null = řádek není rovnice. */
export function platiRovnice(radek: string, x: number): boolean | null {
  const t = rovniceZeZadani(`Vyřeš: ${radek.replace(/ /g, " ")}`);
  let n = 0;
  const r = t ? prectiRovnici(t, () => `t${n++}`) : null;
  return r ? Math.abs(hodnota(r.L, x) - hodnota(r.P, x)) < 1e-9 : null;
}
