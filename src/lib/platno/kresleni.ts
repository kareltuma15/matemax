import type { Merit } from "./typy";

/** Společné kreslení na plátno: výraz jako řada členů, svorka s mezivýpočtem, podklad. Šířka plátna je vždy 360. */
export const SIRKA = 360;
const OKRAJ = 12;

export interface Clen { t: string; id: string }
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
    w.push(merit(c.t, s));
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
/** Výraz; po předání předchozího rozložení členy přijedou ze starého místa a nový mezivýsledek vyskočí modře. */
export function vyraz(r: Rozlozeni, z?: Rozlozeni): string {
  return r.cleny.map((c, i) => {
    const m = r.mista[i], j = z ? z.cleny.findIndex((q) => q.id === c.id) : -1;
    if (!z) return text(m.x, m.y, c.t, { s: r.velikost, kotva: "start" });
    if (j < 0) return text(m.x, m.y, c.t, { s: r.velikost, kotva: "start", trida: "pl-modra pl-hop", styl: "--d:.5s" });
    return text(m.x, m.y, c.t, { s: r.velikost, kotva: "start", trida: "pl-ink pl-jede", styl: `--fx:${n1(z.mista[j].x - m.x)}px;--fy:${n1(z.mista[j].y - m.y)}px` });
  }).join("");
}
const usek = (r: Rozlozeni, od: number, doo: number): [number, number] => [r.mista[od].x - 5, r.mista[doo].x + r.mista[doo].w + 5];
export function podklad(r: Rozlozeni, od: number, doo: number): string {
  const [a, b] = usek(r, od, doo);
  return `<rect x="${n1(a)}" y="${n1(r.mista[od].y - r.velikost)}" width="${n1(b - a)}" height="${n1(r.velikost * 1.34)}" rx="8" class="pl-podklad pl-objev"/>`;
}
/** Svorka pod částí výrazu s mezivýpočtem. */
export function svorka(r: Rozlozeni, od: number, doo: number, popis: string, merit: Merit, barva: "modra" | "cervena" = "modra"): string {
  const [a, b] = usek(r, od, doo), y = r.mista[od].y + r.velikost * 0.45, pul = merit(popis, 20) / 2 + 6;
  const x = Math.max(pul, Math.min(SIRKA - pul, (a + b) / 2));
  return `<path pathLength="1" d="M${n1(a)} ${n1(y)} v7 H${n1(b)} v-7" class="pl-cara-${barva} pl-kresli" style="--d:.4s"/>`
    + text(x, y + 29, popis, { trida: `pl-${barva} pl-hop`, styl: "--d:1.1s" });
}
export const svg = (vyska: number, obsah: string) => `<svg viewBox="0 0 ${SIRKA} ${vyska}" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">${obsah}</svg>`;
