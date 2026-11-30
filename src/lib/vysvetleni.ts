/**
 * Hexík vysvětluje (nový trénink, krok T3; Karel schválil ukázku 29. 11. 2026, fáze 1 = jen text v bublině, bez hlasu).
 * Vysvětlení po krocích: obrázek se kreslí postupně, Hexík ke každému kroku napíše jednu větu, jeden krok je „zkus sám“.
 * Spouští se při volbě Začínám, po 2 chybách po sobě (pokles úrovně) a tlačítkem „Vysvětli mi to“.
 *
 * Kreslení vrací celé SVG jako text (statický obsah z kódu, ne od uživatele). Nové prvky kroku mají třídu `vys-nove`
 * a objeví se animací (globals.css). Čísla v obrázcích jsou spočítaná ze souřadnic, aby seděla s textem.
 * Hlas přijde později: každý krok má `id`, podle kterého se k němu přiřadí nahrávka.
 */
export interface OtazkaVysvetleni { moznosti: string[]; spravna: number; ok: string; chyba: string }
export interface KrokVysvetleni { id: string; text: string; otazka?: OtazkaVysvetleni }
export interface Vysvetleni {
  id: string;
  nazev: string;
  /** Dovednosti, ke kterým vysvětlení patří: "tema:dovednost". */
  pro: string[];
  kroky: KrokVysvetleni[];
  kresli: (krok: number) => string;
}

const T = (x: number, y: number, t: string, o: { s?: number; w?: number; f?: string; a?: string; n?: boolean } = {}) =>
  `<text x="${x}" y="${y}" font-family="inherit" font-size="${o.s ?? 15}" font-weight="${o.w ?? 800}" fill="${o.f ?? "#0D1B3E"}" text-anchor="${o.a ?? "middle"}"${o.n ? ' class="vys-nove"' : ""}>${t}</text>`;
const svg = (obsah: string) => `<svg viewBox="0 0 320 220" xmlns="http://www.w3.org/2000/svg" role="img" aria-hidden="true" style="width:100%;height:auto;display:block">${obsah}</svg>`;
const nove = (k: number, krok: number) => (k === krok ? ' class="vys-nove"' : "");

// ── Lichoběžník: 10 px = 1 cm. A(60,170) B(260,170) C(200,90) D(60,90), pata výšky P(200,170).
// a = 20 cm, c = 14 cm, b = |BC| = √(60² + 80²) / 10 = 10 cm, v = 8 cm, |PB| = 6 cm, obsah (20 + 14) · 8 : 2 = 136 cm².
export const LICHOBEZNIK = { a: 20, c: 14, b: 10, v: 8, odvesna: 6, obsah: 136 };
function kresliLichobeznik(k: number): string {
  let o = `<polygon points="60,170 260,170 200,90 60,90" fill="#EEF1FA" stroke="#0D1B3E" stroke-width="3" stroke-linejoin="round"/>`;
  o += T(160, 192, "a = 20 cm") + T(130, 80, "c = 14 cm") + T(250, 124, "b = 10 cm", { a: "start" });
  if (k >= 1) o += `<g${nove(k, 1)}><line x1="60" y1="170" x2="60" y2="90" stroke="#5B55D6" stroke-width="6" stroke-linecap="round"/><rect x="60" y="156" width="14" height="14" fill="none" stroke="#5B55D6" stroke-width="2"/>${T(44, 134, "d", { f: "#5B55D6", a: "end" })}</g>`;
  if (k >= 2) o += `<g${nove(k, 2)}><polygon points="200,90 200,170 260,170" fill="#FFE7B8"/><line x1="200" y1="90" x2="200" y2="170" stroke="#E08A00" stroke-width="3" stroke-dasharray="6 5"/><rect x="186" y="156" width="14" height="14" fill="none" stroke="#E08A00" stroke-width="2"/>${T(190, 134, "v", { f: "#E08A00", a: "end" })}<line x1="200" y1="90" x2="260" y2="170" stroke="#0D1B3E" stroke-width="3"/></g>`;
  if (k >= 3) o += `<g${nove(k, 3)}><line x1="200" y1="176" x2="260" y2="176" stroke="#1F8A4C" stroke-width="5" stroke-linecap="round"/>${T(230, 212, "20 − 14 = 6 cm", { f: "#1F8A4C", s: 14 })}</g>`;
  if (k === 4) o += `<g class="vys-nove">${T(160, 30, "v² = 10² − 6² = 64", { s: 16 })}${T(160, 52, "v = 8 cm", { f: "#E08A00", s: 17 })}</g>`;
  if (k >= 5) o += `<g${nove(k, 5)}><rect x="10" y="8" width="300" height="52" rx="12" fill="#E2F4E9"/>${T(160, 30, "S = (a + c) · v : 2", { s: 16 })}${T(160, 52, "S = 34 · 8 : 2 = 136 cm²", { f: "#14753A", s: 17 })}</g>`;
  return svg(o);
}

// ── Kvádr z krychliček 4 × 3 × 2 v izometrii: bod (i, j, k) → X = ox + (i − j)·s·0,866, Y = oy + (i + j)·s/2 − k·s
export const KVADR = { a: 4, b: 3, c: 2, objem: 24 };
function krychlicky(a: number, b: number, c: number, pocet: number, novaOd: number): string {
  const s = 26, ox = 150, oy = 70;
  const P = (i: number, j: number, k: number) => `${(ox + (i - j) * s * 0.866).toFixed(1)},${(oy + (i + j) * s * 0.5 - k * s + c * s).toFixed(1)}`;
  const kostky: [number, number, number][] = [];
  for (let k = 0; k < c; k++) for (let j = 0; j < b; j++) for (let i = 0; i < a; i++) kostky.push([i, j, k]);
  const vid = kostky.slice(0, pocet).map((x, idx) => ({ x, idx })).sort((p, q) => p.x[2] - q.x[2] || p.x[0] + p.x[1] - (q.x[0] + q.x[1]));
  let o = "";
  for (const { x: [i, j, k], idx } of vid) {
    const n = idx >= novaOd;
    o += `<g${n ? ` class="vys-nove" style="animation-delay:${Math.min(idx - novaOd, 12) * 40}ms"` : ""}>`;
    o += `<polygon points="${P(i, j + 1, k)} ${P(i + 1, j + 1, k)} ${P(i + 1, j + 1, k + 1)} ${P(i, j + 1, k + 1)}" fill="#9AC2EA" stroke="#2E6DA4" stroke-width="1.2"/>`;
    o += `<polygon points="${P(i + 1, j, k)} ${P(i + 1, j + 1, k)} ${P(i + 1, j + 1, k + 1)} ${P(i + 1, j, k + 1)}" fill="#6FA4D8" stroke="#2E6DA4" stroke-width="1.2"/>`;
    o += `<polygon points="${P(i, j, k + 1)} ${P(i + 1, j, k + 1)} ${P(i + 1, j + 1, k + 1)} ${P(i, j + 1, k + 1)}" fill="#D3E5F7" stroke="#2E6DA4" stroke-width="1.2"/></g>`;
  }
  return o;
}
function kresliKvadr(k: number): string {
  const kroky: [number, number][] = [[1, 0], [4, 1], [12, 4], [24, 12], [24, 24], [24, 24]];
  const [pocet, novaOd] = kroky[Math.min(k, kroky.length - 1)];
  let o = krychlicky(KVADR.a, KVADR.b, KVADR.c, pocet, novaOd);
  // Řada 4 krychliček vede vlevo dolů, 3 řady vpravo dolů, 2 vrstvy nahoru
  if (k >= 1) o += T(110, 208, "4", { f: "#5B55D6", s: 16 });
  if (k >= 2) o += T(228, 214, "3", { f: "#5B55D6", s: 16 });
  if (k >= 3) o += T(256, 154, "2", { f: "#5B55D6", s: 16, a: "start" });
  if (k === 2) o += T(160, 24, "1 vrstva: 4 · 3 = 12 krychliček", { n: true, s: 15 });
  if (k === 3) o += T(160, 24, "2 vrstvy: 12 · 2 = 24 krychliček", { n: true, s: 15 });
  if (k >= 4) o += `<g${nove(k, 4)}><rect x="40" y="6" width="240" height="30" rx="10" fill="#E2F4E9"/>${T(160, 27, "V = a · b · c = 4 · 3 · 2 = 24", { f: "#14753A", s: 15 })}</g>`;
  return svg(o);
}

// ── Sčítání zlomků 1/3 + 1/4: pruhy po 240 px od x = 24 (popisky vpravo od x = 274), třetiny a čtvrtiny, potom dvanáctiny (20 px), součet 7/12
function pruh(y: number, dily: number, plne: number, barva: string, n: boolean): string {
  const w = 240 / dily;
  let o = "";
  for (let d = 0; d < dily; d++) o += `<rect x="${24 + d * w}" y="${y}" width="${w}" height="34" fill="${d < plne ? barva : "#fff"}" stroke="#0D1B3E" stroke-width="${n ? 1.2 : 2}"${n ? ' class="vys-nove"' : ""}/>`;
  return o;
}
function kresliZlomky(k: number): string {
  let o = "";
  if (k <= 1) {
    o += pruh(40, 3, 1, "#9AC2EA", false) + T(274, 64, "1/3", { a: "start" });
    o += pruh(110, 4, 1, "#F7C77A", false) + T(274, 134, "1/4", { a: "start" });
    if (k === 1) o += `<g class="vys-nove"><line x1="24" y1="90" x2="104" y2="90" stroke="#D14343" stroke-width="3"/><line x1="24" y1="160" x2="84" y2="160" stroke="#D14343" stroke-width="3"/>${T(160, 200, "Díly nejsou stejně velké", { f: "#B4232F", s: 15 })}</g>`;
  } else if (k <= 3) {
    o += pruh(40, 12, 4, "#9AC2EA", k === 2) + T(274, 64, "4/12", { a: "start", s: 14 });
    o += pruh(110, 12, 3, "#F7C77A", k === 2) + T(274, 134, "3/12", { a: "start", s: 14 });
    o += T(160, 200, k === 2 ? "Každý pruh na 12 stejných dílů" : "1/3 = 4/12   a   1/4 = 3/12", { n: true, s: 15 });
  } else {
    let r = "";
    for (let d = 0; d < 12; d++) r += `<rect x="${40 + d * 20}" y="70" width="20" height="40" fill="${d < 4 ? "#9AC2EA" : d < 7 ? "#F7C77A" : "#fff"}" stroke="#0D1B3E" stroke-width="1.2"/>`;
    o += `<g${nove(k, 4)}>${r}</g>` + T(160, 150, "4/12 + 3/12 = 7/12", { s: 18, f: "#14753A", n: k === 4 });
    if (k >= 5) o += T(160, 186, "Jmenovatele sjednoť, čitatele sečti.", { s: 14, n: k === 5, f: "#5A6480", w: 700 });
  }
  return svg(o);
}

export const VYSVETLENI: Vysvetleni[] = [
  {
    id: "lichobeznik", nazev: "Lichoběžník: obsah s Pythagorovou větou", pro: ["geometrie:pythagoras", "geometrie:obvod_obsah"], kresli: kresliLichobeznik,
    kroky: [
      { id: "lichobeznik-1", text: "Pravoúhlý lichoběžník: známe obě základny <b>a</b>, <b>c</b> a šikmé rameno <b>b</b>. Na obsah potřebujeme ještě <b>výšku</b>." },
      { id: "lichobeznik-2", text: "Levé rameno <b>d</b> svírá se základnou pravý úhel. Je tedy stejně dlouhé jako výška." },
      { id: "lichobeznik-3", text: "Výšku spustíme z vrcholu nahoře. Vpravo vznikne <b>pravoúhlý trojúhelník</b> a v něm výšku najdeme." },
      { id: "lichobeznik-4", text: "Zkus sám: jak dlouhá je spodní odvěsna toho trojúhelníku?", otazka: { moznosti: ["6 cm", "14 cm", "20 cm"], spravna: 0, ok: "Přesně. Je to, co dolní základně chybí do horní: 20 − 14 = 6 cm.", chyba: "Skoro. Podívej se, o kolik je dolní základna delší než horní." } },
      { id: "lichobeznik-5", text: "Pythagorova věta: přepona je rameno b = 10 cm, odvěsna 6 cm. Výška vyjde <b>8 cm</b>." },
      { id: "lichobeznik-6", text: "Teď už jen vzorec pro obsah lichoběžníku. Obsah je <b>136 cm²</b>. Hotovo!" },
    ],
  },
  {
    id: "objem-kvadru", nazev: "Objem kvádru", pro: ["geometrie:telesa", "p5_telesa:kvadr", "p5_telesa:krychlicky"], kresli: kresliKvadr,
    kroky: [
      { id: "objem-kvadru-1", text: "Objem znamená, <b>kolik krychliček</b> o hraně 1 cm se do tělesa vejde. Tady je jedna." },
      { id: "objem-kvadru-2", text: "Do první řady se jich vejde <b>4</b>." },
      { id: "objem-kvadru-3", text: "Takové řady jsou <b>3</b>. Celá spodní vrstva má 4 · 3 = <b>12</b> krychliček." },
      { id: "objem-kvadru-4", text: "Vrstvy jsou <b>2</b>. Dohromady 12 · 2 = <b>24</b> krychliček, objem je 24 cm³." },
      { id: "objem-kvadru-5", text: "Proto se objem kvádru počítá <b>V = a · b · c</b>. Délka krát šířka krát výška." },
      { id: "objem-kvadru-6", text: "Zkus sám: kvádr má rozměry 5 cm, 2 cm a 3 cm. Jaký je jeho objem?", otazka: { moznosti: ["10 cm³", "30 cm³", "31 cm³"], spravna: 1, ok: "Výborně: 5 · 2 · 3 = 30 cm³.", chyba: "Pozor, rozměry se nesčítají, ale násobí: 5 · 2 · 3." } },
    ],
  },
  {
    id: "scitani-zlomku", nazev: "Sčítání zlomků", pro: ["zlomky:scitani_odcitani"], kresli: kresliZlomky,
    kroky: [
      { id: "scitani-zlomku-1", text: "Chceme sečíst <b>1/3 + 1/4</b>. Nahoře je třetina pruhu, dole čtvrtina." },
      { id: "scitani-zlomku-2", text: "Takhle je sečíst nejde: <b>díly nejsou stejně velké</b>. Třetina je větší než čtvrtina." },
      { id: "scitani-zlomku-3", text: "Rozdělíme oba pruhy na <b>12 stejných dílů</b>. Dvanáctka jde dělit třemi i čtyřmi." },
      { id: "scitani-zlomku-4", text: "Třetina jsou teď <b>4 dílky</b> z 12 a čtvrtina <b>3 dílky</b> z 12." },
      { id: "scitani-zlomku-5", text: "Stejné dílky už sečíst jdou: 4 + 3 = 7. Výsledek je <b>7/12</b>." },
      { id: "scitani-zlomku-6", text: "Zkus sám: kolik je 1/2 + 1/3?", otazka: { moznosti: ["2/5", "5/6", "2/6"], spravna: 1, ok: "Přesně: 1/2 = 3/6, 1/3 = 2/6, dohromady 5/6.", chyba: "Čitatele a jmenovatele zvlášť sčítat nejde. Převeď obojí na šestiny." } },
    ],
  },
];

/** Vysvětlení k dovednosti úlohy (nebo k dovednosti tréninku), nebo null. */
export function vysvetleniPro(tema: string | null | undefined, dovednost: string | null | undefined): Vysvetleni | null {
  if (!tema || !dovednost) return null;
  return VYSVETLENI.find((v) => v.pro.includes(`${tema}:${dovednost}`)) ?? null;
}
