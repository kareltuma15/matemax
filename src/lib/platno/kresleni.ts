import type { Merit } from "./typy";

/** Společné kreslení na plátno: výraz jako řada členů, svorka s mezivýpočtem, podklad. Šířka plátna je vždy 360. */
export const SIRKA = 360;
const OKRAJ = 12;

/** Člen výrazu; `z` = zlomek [čitatel, jmenovatel], kreslí se pod sebou (t je pak jen text pro řádky). */
export interface Clen { t: string; id: string; z?: [string, string] }
const ZL = 0.78; // velikost písma ve zlomku proti řádku
const sirkaClenu = (c: Clen, merit: Merit, s: number) => (c.z ? Math.max(merit(c.z[0], s * ZL), merit(c.z[1], s * ZL)) + 8 : merit(c.t, s));
/** Výška písma nad účařím (zlomek je vyšší). */
export const nahoru = (r: Rozlozeni) => r.velikost * (r.cleny.some((c) => c.z) ? 1.3 : 1);
const dolu = (r: Rozlozeni) => r.velikost * (r.cleny.some((c) => c.z) ? 0.78 : 0.34);
export interface Misto { x: number; y: number; w: number }
export interface Rozlozeni { cleny: Clen[]; mista: Misto[]; velikost: number; radku: number }

const OPERACE = new Set(["·", ":", "+", "−", "="]);
export const jeOperace = (t: string) => OPERACE.has(t);

function radek(cleny: Clen[], merit: Merit, s: number): { x: number[]; w: number[]; sirka: number } {
  const x: number[] = [], w: number[] = [];
  let poz = 0;
  cleny.forEach((c, i) => {
    // kolem znaménka mezera, ale ne na začátku a na konci řádku
    const mezera = jeOperace(c.t) ? s * 0.27 : 0;
    if (i > 0) poz += mezera;
    x.push(poz);
    w.push(sirkaClenu(c, merit, s));
    poz += w[i] + (i < cleny.length - 1 ? mezera : 0);
  });
  return { x, w, sirka: poz };
}

/**
 * Rozloží výraz na jeden řádek, a když by písmo muselo být moc malé, na dva (zlom před znaménkem, co nejméně uvnitř
 * závorky a nikdy uvnitř právě počítané části `drz` = [od, do]).
 */
export function rozloz(cleny: Clen[], merit: Merit, y: (radek: number, radku: number) => number, drz?: [number, number]): Rozlozeni {
  const max = SIRKA - 2 * OKRAJ, NEJVIC = 31, NEJMENE = 23;
  let s = NEJVIC;
  while (s > NEJMENE && radek(cleny, merit, s).sirka > max) s--;
  const jeden = radek(cleny, merit, s);
  if (jeden.sirka <= max) {
    const o = (SIRKA - jeden.sirka) / 2;
    return { cleny, velikost: s, radku: 1, mista: cleny.map((_, i) => ({ x: jeden.x[i] + o, y: y(0, 1), w: jeden.w[i] })) };
  }
  let nej = -1, cena = Infinity, hloubka = 0;
  cleny.forEach((c, i) => {
    if (c.t === "(" || c.t === "[") hloubka++;
    if (c.t === ")" || c.t === "]") hloubka--;
    if (!jeOperace(c.t) || i === 0 || (drz && i > drz[0] && i <= drz[1])) return;
    const delsi = Math.max(radek(cleny.slice(0, i), merit, NEJMENE).sirka, radek(cleny.slice(i), merit, NEJMENE).sirka);
    const k = delsi + hloubka * 45;
    if (k < cena) { cena = k; nej = i; }
  });
  const casti = nej > 0 ? [cleny.slice(0, nej), cleny.slice(nej)] : [cleny];
  s = NEJVIC - 3;
  while (s > 12 && casti.some((c) => radek(c, merit, s).sirka > max)) s--;
  const mista = casti.flatMap((c, r) => {
    const l = radek(c, merit, s), o = (SIRKA - l.sirka) / 2;
    return c.map((_, i) => ({ x: l.x[i] + o, y: y(r, casti.length), w: l.w[i] }));
  });
  return { cleny, velikost: s, radku: casti.length, mista };
}

const n1 = (x: number) => Number(x.toFixed(1));
export function text(x: number, y: number, t: string, o: { s?: number; trida?: string; styl?: string; kotva?: "start" | "middle" } = {}): string {
  return `<text x="${n1(x)}" y="${n1(y)}" font-size="${o.s ?? 20}" text-anchor="${o.kotva ?? "middle"}" class="${o.trida ?? "pl-ink"}"${o.styl ? ` style="${o.styl}"` : ""}>${t}</text>`;
}
/**
 * Výraz; po předání předchozího rozložení členy přijedou ze starého místa a nový mezivýsledek vyskočí modře.
 * `barvy` = třída barvy podle id členu (např. červeně člen, který se převádí).
 */
export function vyraz(r: Rozlozeni, z?: Rozlozeni, barvy: Record<string, string> = {}): string {
  return r.cleny.map((c, i) => {
    const m = r.mista[i], j = z ? z.cleny.findIndex((q) => q.id === c.id) : -1, b = barvy[c.id];
    const [trida, styl] = !z ? [b ?? "pl-ink", undefined] : j < 0 ? [`${b ?? "pl-modra"} pl-hop`, "--d:.5s"]
      : [`${b ?? "pl-ink"} pl-jede`, `--fx:${n1(z.mista[j].x - m.x)}px;--fy:${n1(z.mista[j].y - m.y)}px`];
    if (!c.z) return text(m.x, m.y, c.t, { s: r.velikost, kotva: "start", trida, styl });
    const s = r.velikost, x = m.x + m.w / 2, barva = trida.split(" ")[0];
    return `<g class="${trida}"${styl ? ` style="${styl}"` : ""}>`
      + text(x, m.y - s * 0.5, c.z[0], { s: n1(s * ZL), trida: barva }) + `<rect x="${n1(m.x + 2)}" y="${n1(m.y - s * 0.36)}" width="${n1(m.w - 4)}" height="2.4" class="${barva}"/>`
      + text(x, m.y + s * 0.5, c.z[1], { s: n1(s * ZL), trida: barva }) + "</g>";
  }).join("");
}
/** Střed členu na plátně (x) a horní okraj písma (y). */
export const stredClenu = (r: Rozlozeni, i: number) => ({ x: r.mista[i].x + r.mista[i].w / 2, y: r.mista[i].y - (r.cleny[i].z ? r.velikost * 1.15 : r.velikost * 0.78) });
/** Oblouková šipka nad výrazem z bodu a do bodu b. */
export function oblouk(a: { x: number; y: number }, b: { x: number; y: number }, barva: "modra" | "cervena" = "modra", d = 0.2): string {
  const h = Math.min(46, 16 + Math.abs(b.x - a.x) * 0.12), vrch = Math.min(a.y, b.y) - h;
  return `<path pathLength="1" d="M${n1(a.x)} ${n1(a.y)} Q${n1((a.x + b.x) / 2)} ${n1(vrch)} ${n1(b.x)} ${n1(b.y - 3)}" class="pl-cara-${barva} pl-kresli" style="--d:${d}s"/>`
    + `<path d="M${n1(b.x - 6)} ${n1(b.y - 12)} L${n1(b.x)} ${n1(b.y - 2)} L${n1(b.x + 6)} ${n1(b.y - 12)}" class="pl-cara-${barva} pl-objev" style="--d:${n1(d + 0.6)}s"/>`;
}
const usek = (r: Rozlozeni, od: number, doo: number): [number, number] => [r.mista[od].x - 5, r.mista[doo].x + r.mista[doo].w + 5];
export function podklad(r: Rozlozeni, od: number, doo: number): string {
  const [a, b] = usek(r, od, doo);
  return `<rect x="${n1(a)}" y="${n1(r.mista[od].y - nahoru(r))}" width="${n1(b - a)}" height="${n1(nahoru(r) + dolu(r))}" rx="8" class="pl-podklad pl-objev"/>`;
}
/** Svorka pod částí výrazu s mezivýpočtem. */
export function svorka(r: Rozlozeni, od: number, doo: number, popis: string, merit: Merit, barva: "modra" | "cervena" | "zelena" = "modra", d = 0.4): string {
  const [a, b] = usek(r, od, doo), y = r.mista[od].y + r.velikost * (r.cleny.some((c) => c.z) ? 0.85 : 0.45), pul = merit(popis, 20) / 2 + 6;
  const x = Math.max(pul, Math.min(SIRKA - pul, (a + b) / 2));
  return `<path pathLength="1" d="M${n1(a)} ${n1(y)} v7 H${n1(b)} v-7" class="pl-cara-${barva} pl-kresli" style="--d:${n1(d)}s"/>`
    + text(x, y + 29, popis, { trida: `pl-${barva} pl-hop`, styl: `--d:${n1(d + 0.7)}s` });
}
export const svg = (vyska: number, obsah: string) => `<svg viewBox="0 0 ${SIRKA} ${vyska}" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">${obsah}</svg>`;
