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
  o += T(160, 192, "a = 20 cm") + T(130, 80, "c = 14 cm") + T(240, 124, "b = 10 cm", { a: "start" });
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

// ════ Fáze 2 (scénáře Gemini 04, přepočítané 30. 11. 2026) ════════════════════════════════════════════════

const L = (x1: number, y1: number, x2: number, y2: number, barva: string, w = 3, extra = "") =>
  `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${barva}" stroke-width="${w}" stroke-linecap="round"${extra}/>`;
const g = (k: number, od: number, obsah: string) => `<g${nove(k, od)}>${obsah}</g>`;
const r1 = (n: number) => Math.round(n * 10) / 10;
/** Bod na kružnici; úhel ve stupních proti směru hodinových ručiček (jako v matematice, osa y nahoru). */
const naKruhu = (cx: number, cy: number, r: number, st: number) => [r1(cx + r * Math.cos((st * Math.PI) / 180)), r1(cy - r * Math.sin((st * Math.PI) / 180))] as const;
/** Oblouk úhlu od a1 do a2 (a2 > a1, proti směru hodinových ručiček). */
function oblouk(cx: number, cy: number, r: number, a1: number, a2: number, barva: string, vypln = "none"): string {
  const [x1, y1] = naKruhu(cx, cy, r, a1), [x2, y2] = naKruhu(cx, cy, r, a2);
  const d = `M${x1} ${y1} A${r} ${r} 0 ${a2 - a1 > 180 ? 1 : 0} 0 ${x2} ${y2}`;
  return vypln === "none" ? `<path d="${d}" fill="none" stroke="${barva}" stroke-width="2.5"/>` : `<path d="M${cx} ${cy} L${x1} ${y1} A${r} ${r} 0 0 0 ${x2} ${y2} Z" fill="${vypln}" stroke="${barva}" stroke-width="2"/>`;
}

// ── Obvod schodovitého obrazce: 16 px = 1 cm. Spodek 10 cm (60→220), levá strana 8 cm (180→52).
// Nahoře vodorovně 4 cm (60→124) a 6 cm (124→220), vpravo svisle 5 cm (52→132) a 3 cm (132→180). Obvod 2 · 10 + 2 · 8 = 36 cm.
export const SCHODY = { vodorovne: [4, 6], svisle: [5, 3], dolni: 10, leva: 8, obvod: 36, px: 16 };
function kresliSchody(k: number): string {
  let o = `<polygon points="60,180 220,180 220,132 124,132 124,52 60,52" fill="#EEF1FA" stroke="#0D1B3E" stroke-width="3" stroke-linejoin="round"/>`;
  o += L(60, 52, 124, 52, "#2E6DA4", 6) + L(124, 132, 220, 132, "#2E6DA4", 6) + T(92, 42, "4 cm", { f: "#2E6DA4" }) + T(172, 122, "6 cm", { f: "#2E6DA4" });
  if (k === 1) o += `<g class="vys-nove">${L(92, 62, 92, 168, "#2E6DA4", 2, ' stroke-dasharray="4 5"')}<polygon points="92,174 86,164 98,164" fill="#2E6DA4"/>${L(172, 142, 172, 168, "#2E6DA4", 2, ' stroke-dasharray="4 5"')}<polygon points="172,174 166,164 178,164" fill="#2E6DA4"/></g>`;
  if (k >= 1) o += g(k, 1, L(60, 180, 220, 180, "#2E6DA4", 6) + T(140, 204, "4 + 6 = 10 cm", { f: "#2E6DA4" }));
  if (k >= 2) o += g(k, 2, L(124, 52, 124, 132, "#1F8A4C", 6) + L(220, 132, 220, 180, "#1F8A4C", 6) + L(60, 52, 60, 180, "#1F8A4C", 6)
    + T(132, 96, "5 cm", { f: "#1F8A4C", a: "start" }) + T(228, 162, "3 cm", { f: "#1F8A4C", a: "start" }) + T(52, 122, "8 cm", { f: "#1F8A4C", a: "end" }));
  if (k === 3) o += `<g class="vys-nove"><polygon points="60,180 220,180 220,132 124,132 124,52 60,52" fill="none" stroke="#E08A00" stroke-width="2" stroke-dasharray="7 5"/>${T(220, 80, "obvod = ?", { f: "#E08A00", s: 17 })}</g>`;
  if (k >= 4) o += g(k, 4, `<rect x="128" y="8" width="184" height="34" rx="10" fill="#E2F4E9"/>${T(220, 30, "10 + 10 + 8 + 8 = 36 cm", { f: "#14753A", s: 14 })}`);
  return svg(o);
}

// ── Číselná osa: popsaná čísla 20 a 60, mezi nimi 5 dílků po 32 px → 1 dílek = 40 : 5 = 8. Čárky od 12 do 76, otazník na 68.
export const OSA = { a: 20, b: 60, mezer: 5, dilek: 8, hledane: 68 };
function kresliOsu(k: number): string {
  const x = (v: number) => 64 + ((v - OSA.a) / OSA.dilek) * 32;
  let o = L(16, 120, 300, 120, "#0D1B3E", 2.5) + `<polygon points="306,120 296,115 296,125" fill="#0D1B3E"/>`;
  for (let v = OSA.a - OSA.dilek; v <= OSA.b + 2 * OSA.dilek; v += OSA.dilek) o += L(x(v), 112, x(v), 128, "#0D1B3E", 2);
  o += T(x(20), 148, "20", { f: "#2E6DA4", s: 16 }) + T(x(60), 148, "60", { f: "#2E6DA4", s: 16 });
  o += `<path d="M${x(20)} 86 Q${(x(20) + x(60)) / 2} 26 ${x(60)} 86" fill="none" stroke="#2E6DA4" stroke-width="2.5"/>` + T((x(20) + x(60)) / 2, 44, "60 − 20 = 40", { f: "#2E6DA4", s: 15 });
  if (k >= 1) {
    let m = "";
    for (let i = 0; i < OSA.mezer; i++) {
      const a = x(OSA.a + i * OSA.dilek), b = a + 32;
      m += `<path d="M${a + 2} 110 Q${a + 16} 94 ${b - 2} 110" fill="none" stroke="#1F8A4C" stroke-width="2"/>` + T(a + 16, 96, String(i + 1), { f: "#1F8A4C", s: 12 });
    }
    o += g(k, 1, m);
  }
  if (k >= 2) o += g(k, 2, [28, 36, 44, 52].map((v) => T(x(v), 148, String(v), { s: 13, w: 700, f: "#5A6480" })).join("") + (k === 2 ? T(160, 196, "1 dílek = 40 : 5 = 8", { s: 16 }) : ""));
  if (k >= 3) o += g(k, 3, `<circle cx="${x(68)}" cy="120" r="7" fill="#D14343"/>`) + T(x(68), 148, k >= 4 ? "68" : "?", { f: "#D14343", s: 16, n: k === 3 || k === 4 });
  if (k >= 4) o += g(k, 4, `<rect x="20" y="176" width="280" height="34" rx="10" fill="#E2F4E9"/>${T(160, 198, "rozdíl : počet dílků = 1 dílek", { f: "#14753A", s: 14 })}`);
  return svg(o);
}

// ── Plán stavby shora 2 × 2: řada vzadu 3 a 1, vpředu 2 a 0 → 6 krychliček; plný kvádr 2 × 2 × 3 = 12, chybí 6.
export const PLAN = { vysky: [[3, 1], [2, 0]], soucet: 6, kvadr: 12, chybi: 6 };
function stavba(veze: { i: number; j: number; h: number; barva: [string, string, string]; nova: boolean }[]): string {
  const s = 24, ox = 236, oy = 124;
  const P = (i: number, j: number, z: number) => `${r1(ox + (i - j) * s * 0.866)},${r1(oy + (i + j) * s * 0.5 - z * s)}`;
  const kostky = veze.flatMap((v) => Array.from({ length: v.h }, (_, z) => ({ ...v, z }))).sort((a, b) => a.i + a.j - (b.i + b.j) || a.z - b.z);
  return kostky.map(({ i, j, z, barva: [bok, predek, vrch], nova }) =>
    `<g${nova ? ` class="vys-nove" style="animation-delay:${z * 90}ms"` : ""}>`
    + `<polygon points="${P(i, j + 1, z)} ${P(i + 1, j + 1, z)} ${P(i + 1, j + 1, z + 1)} ${P(i, j + 1, z + 1)}" fill="${predek}" stroke="#2E3A59" stroke-width="1.2"/>`
    + `<polygon points="${P(i + 1, j, z)} ${P(i + 1, j + 1, z)} ${P(i + 1, j + 1, z + 1)} ${P(i + 1, j, z + 1)}" fill="${bok}" stroke="#2E3A59" stroke-width="1.2"/>`
    + `<polygon points="${P(i, j, z + 1)} ${P(i + 1, j, z + 1)} ${P(i + 1, j + 1, z + 1)} ${P(i, j + 1, z + 1)}" fill="${vrch}" stroke="#2E3A59" stroke-width="1.2"/></g>`).join("");
}
function kresliPlan(k: number): string {
  const MODRA: [string, string, string] = ["#6FA4D8", "#9AC2EA", "#D3E5F7"], ZELENA: [string, string, string] = ["#5DB27E", "#8FD0A6", "#CDEBD7"], SEDA: [string, string, string] = ["#A9B0C2", "#C7CCD9", "#E6E9F0"];
  const barvaPole = (h: number) => (h === 3 ? "#D3E5F7" : h === 2 && k >= 1 ? "#CDEBD7" : h === 0 && k >= 1 ? "#E6E9F0" : "#fff");
  let o = "";
  PLAN.vysky.forEach((rada, j) => rada.forEach((h, i) => {
    o += `<rect x="${24 + i * 54}" y="${54 + j * 54}" width="54" height="54" fill="${barvaPole(h)}" stroke="#0D1B3E" stroke-width="2.5"/>` + T(51 + i * 54, 89 + j * 54, String(h), { s: 22 });
  }));
  o += T(78, 40, "plán shora", { s: 13, w: 700, f: "#5A6480" });
  const veze = [{ i: 0, j: 0, h: 3, barva: MODRA, nova: false }];
  if (k >= 1) veze.push({ i: 0, j: 1, h: 2, barva: ZELENA, nova: k === 1 });
  if (k >= 2) veze.push({ i: 1, j: 0, h: 1, barva: SEDA, nova: k === 2 });
  o += stavba(veze);
  if (k >= 2) o += T(78, 196, "3 + 1 + 2 + 0 = 6", { s: 16, n: k === 2 });
  if (k >= 3) {
    const s = 24, ox = 236, oy = 124, P = (i: number, j: number, z: number) => `${r1(ox + (i - j) * s * 0.866)} ${r1(oy + (i + j) * s * 0.5 - z * s)}`;
    o += g(k, 3, `<path d="M${P(0, 0, 3)} L${P(2, 0, 3)} L${P(2, 2, 3)} L${P(0, 2, 3)} Z M${P(2, 0, 3)} L${P(2, 0, 0)} L${P(2, 2, 0)} L${P(0, 2, 0)} L${P(0, 2, 3)} M${P(2, 2, 3)} L${P(2, 2, 0)}" fill="none" stroke="#E08A00" stroke-width="2" stroke-dasharray="6 5"/>`
      + T(236, 214, "kvádr 2 · 2 · 3 = 12", { f: "#E08A00", s: 14 }));
  }
  if (k >= 4) o += g(k, 4, `<rect x="150" y="6" width="166" height="32" rx="10" fill="#E2F4E9"/>${T(233, 27, "chybí 12 − 6 = 6", { f: "#14753A", s: 15 })}`);
  return svg(o);
}

// ── Část celku: 12 jablek. Třetiny = 3 skupiny po 4 (12 : 3), čtvrtiny = 4 skupiny po 3 (12 : 4), tři čtvrtiny = 9.
export const CAST = { celkem: 12, tretina: 4, ctvrtina: 3, triCtvrtiny: 9 };
const jablko = (x: number, y: number) => `<circle cx="${x}" cy="${y}" r="11" fill="#E0503F" stroke="#A8322A" stroke-width="1.5"/><path d="M${x} ${y - 10} q2 -6 6 -7" stroke="#6B4A2B" stroke-width="2" fill="none"/>`;
function kresliCast(k: number): string {
  let o = "";
  if (k <= 2) {
    const sk = [60, 160, 260];
    sk.forEach((gx, s) => {
      const vypln = k === 2 ? (s === 0 ? "#D3E5F7" : s === 1 ? "#FFF0C2" : "none") : "none";
      if (k >= 1) o += `<rect x="${gx - 40}" y="58" width="80" height="80" rx="14" fill="${vypln}" stroke="#5B55D6" stroke-width="2"${k === 1 ? ' class="vys-nove"' : ""}/>` + T(gx, 48, "4", { f: "#5B55D6", s: 17, n: k === 1 });
      for (const [dx, dy] of [[-14, -14], [14, -14], [-14, 14], [14, 14]]) o += jablko(gx + dx, 98 + dy);
    });
    if (k === 0) o += L(110, 50, 110, 150, "#5A6480", 2, ' stroke-dasharray="5 5"') + L(210, 50, 210, 150, "#5A6480", 2, ' stroke-dasharray="5 5"');
    if (k === 1) o += T(160, 184, "12 : 3 = 4", { s: 18, n: true });
    if (k === 2) o += `<g class="vys-nove">${T(60, 168, "1/3 = 4", { f: "#2E6DA4", s: 16 })}${T(160, 168, "2/3 = 8", { f: "#B45309", s: 16 })}</g>`;
  } else {
    const sk = [40, 120, 200, 280];
    sk.forEach((gx, s) => {
      o += `<rect x="${gx - 36}" y="62" width="72" height="72" rx="14" fill="${k >= 4 && s < 3 ? "#D3E5F7" : "none"}" stroke="#5B55D6" stroke-width="2"${k === 3 ? ' class="vys-nove"' : ""}/>`;
      for (const [dx, dy] of [[-13, 12], [13, 12], [0, -11]]) o += jablko(gx + dx, 98 + dy);
    });
    o += T(160, 40, "4 skupiny po 3 jablkách", { s: 14, w: 700, f: "#5A6480" });
    o += k === 3 ? T(160, 180, "3/4 z 12 = ?", { s: 18, f: "#E08A00", n: true }) : g(k, 4, `<rect x="60" y="158" width="200" height="34" rx="10" fill="#E2F4E9"/>${T(160, 181, "12 : 4 · 3 = 9", { f: "#14753A", s: 17 })}`);
  }
  return svg(o);
}

// ── Procenta: batoh 800 Kč = 100 % = 240 px (1 % = 8 Kč = 2,4 px). Sleva 15 % = 120 Kč → 680 Kč. Zdražení 10 % = 80 Kč → 880 Kč.
// Zkus sám: mikina 500 Kč = 200 px, zdražení 20 % = 100 Kč (40 px) → 600 Kč.
export const PROCENTA = { cena: 800, sleva: 15, poSleve: 680, zdrazeni: 10, poZdrazeni: 880, mikina: 500, mikinaZdrazeni: 20, mikinaPo: 600 };
function kresliProcenta(k: number): string {
  let o = "";
  if (k <= 2) {
    o += T(20, 40, "batoh 800 Kč = 100 %", { a: "start" });
    o += `<rect x="20" y="52" width="240" height="40" rx="4" fill="#9AC2EA" stroke="#2E6DA4" stroke-width="2"/>`;
    o += T(20, 116, "1 % = 800 : 100 = 8 Kč", { a: "start", s: 13, w: 700, f: "#5A6480" });
    if (k >= 1) o += g(k, 1, `<rect x="224" y="52" width="36" height="40" fill="#F4A3A3" stroke="#D14343" stroke-width="2"/>${T(242, 40, "−15 %", { f: "#D14343", s: 13 })}${T(122, 78, "85 % = 680 Kč", { s: 15 })}${T(304, 78, "−120", { f: "#D14343", s: 13, a: "end" })}`);
    if (k >= 2) o += g(k, 2, `<rect x="20" y="138" width="240" height="40" rx="4" fill="#9AC2EA" stroke="#2E6DA4" stroke-width="2"/><rect x="260" y="138" width="24" height="40" fill="#8FD0A6" stroke="#1F8A4C" stroke-width="2"/>${T(140, 164, "800 Kč", { s: 15 })}${T(272, 130, "+10 %", { f: "#1F8A4C", s: 13 })}${T(152, 204, "800 + 80 = 880 Kč", { f: "#1F8A4C", s: 16 })}`);
  } else {
    o += T(20, 50, "mikina 500 Kč = 100 %", { a: "start" });
    o += `<rect x="20" y="64" width="200" height="44" rx="4" fill="#9AC2EA" stroke="#2E6DA4" stroke-width="2"/><rect x="220" y="64" width="40" height="44" fill="#8FD0A6" stroke="#1F8A4C" stroke-width="2"/>`;
    o += T(120, 92, "500 Kč", { s: 16 }) + T(240, 56, "+20 %", { f: "#1F8A4C", s: 13 }) + T(240, 92, k === 3 ? "?" : "100", { f: "#14753A", s: 15, n: k === 4 });
    if (k >= 4) o += g(k, 4, `<rect x="20" y="126" width="280" height="34" rx="10" fill="#E2F4E9"/>${T(160, 149, "500 + 100 = 600 Kč", { f: "#14753A", s: 16 })}${T(160, 192, "sleva: 100 % − …    zdražení: 100 % + …", { s: 13, w: 700, f: "#5A6480" })}`);
  }
  return svg(o);
}

// ── Rovnice jako váhy: 3x + 4 = 19 → 3x = 15 → x = 5. Zkus sám: 2x − 6 = 14 → 2x = 20 → x = 10.
export const VAHY = { a: 3, b: 4, c: 19, x: 5, zkus: { a: 2, b: -6, c: 14, x: 10 } };
const sacek = (x: number) => `<rect x="${x - 11}" y="118" width="22" height="30" rx="7" fill="#B9B4F5" stroke="#5B55D6" stroke-width="1.5"/>${T(x, 139, "x", { s: 14, f: "#2E2A7A" })}`;
const zavazi = (x: number, w: number, n: string, extra = "") => `<g${extra}><polygon points="${x - w / 2 + 4},120 ${x + w / 2 - 4},120 ${x + w / 2},148 ${x - w / 2},148" fill="#5A6480"/>${T(x, 140, n, { s: 13, f: "#fff" })}</g>`;
function kresliVahy(k: number): string {
  let o = `<polygon points="160,104 146,206 174,206" fill="#C7CCD9"/>` + L(90, 104, 230, 104, "#0D1B3E", 4);
  o += L(90, 104, 36, 150, "#5A6480", 1.5) + L(90, 104, 144, 150, "#5A6480", 1.5) + L(230, 104, 176, 150, "#5A6480", 1.5) + L(230, 104, 284, 150, "#5A6480", 1.5);
  o += `<path d="M34 150 Q90 172 146 150 Z" fill="#E4E6EF" stroke="#5A6480" stroke-width="2"/><path d="M174 150 Q230 172 286 150 Z" fill="#E4E6EF" stroke="#5A6480" stroke-width="2"/>`;
  o += sacek(50) + sacek(76) + sacek(102);
  if (k === 0) o += zavazi(128, 26, "4") + zavazi(230, 36, "19");
  else if (k === 1) o += `<g class="vys-nove" opacity=".35">${zavazi(128, 26, "4")}</g>` + `<g class="vys-nove">${L(116, 118, 140, 148, "#D14343", 3)}${L(140, 118, 116, 148, "#D14343", 3)}${T(90, 190, "−4", { f: "#D14343", s: 15 })}${T(230, 190, "−4", { f: "#D14343", s: 15 })}</g>` + zavazi(230, 36, "15", ' class="vys-nove"');
  else o += zavazi(200, 26, "5", k === 2 ? ' class="vys-nove"' : "") + zavazi(230, 26, "5", k === 2 ? ' class="vys-nove"' : "") + zavazi(260, 26, "5", k === 2 ? ' class="vys-nove"' : "");
  const rovnice = ["3x + 4 = 19", "3x = 15", "x = 15 : 3 = 5"][Math.min(k, 2)];
  if (k <= 2) o += T(160, 40, rovnice, { s: 20, n: k > 0 });
  if (k === 3) o += `<g class="vys-nove">${T(160, 34, "2x − 6 = 14", { s: 20 })}${T(160, 60, "+6 na obě strany   x = ?", { s: 14, f: "#1F8A4C" })}</g>`;
  if (k >= 4) o += g(k, 4, `<rect x="40" y="10" width="240" height="56" rx="12" fill="#E2F4E9"/>${T(160, 34, "2x = 20  →  x = 10", { s: 18, f: "#14753A" })}${T(160, 56, "obě strany stejně", { s: 14, f: "#2E6DA4" })}`);
  return svg(o);
}

// ── Úhly: trojúhelník A(40,170), B(200,170), úhly 50° u A a 70° u B, vrchol C dopočítaný ze sinové věty → 60°.
// Prodloužení AB za B: vedlejší úhel k 70° je 110°. Zkus sám: vedlejší úhel ke 125° je 55°.
export const UHLY = { alfa: 50, beta: 70, gama: 60, vedlejsi: 110, zkus: 125, zkusVedlejsi: 55 };
function kresliUhly(k: number): string {
  const A = [40, 170] as const, B = [200, 170] as const, ab = 160;
  const ac = (ab * Math.sin((UHLY.beta * Math.PI) / 180)) / Math.sin((UHLY.gama * Math.PI) / 180);
  const C = naKruhu(A[0], A[1], ac, UHLY.alfa);
  let o = `<polygon points="${A.join(",")} ${B.join(",")} ${C.join(",")}" fill="#EEF1FA" stroke="#0D1B3E" stroke-width="3" stroke-linejoin="round"/>`;
  o += oblouk(A[0], A[1], 28, 0, UHLY.alfa, "#0D1B3E") + T(...naKruhu(A[0], A[1], 46, 25), "50°", { s: 14 });
  o += oblouk(B[0], B[1], 24, 180 - UHLY.beta, 180, "#0D1B3E") + T(...naKruhu(B[0], B[1], 42, 145), "70°", { s: 14 });
  o += g(k, 0, oblouk(C[0], C[1], 22, 180 + UHLY.alfa, 360 - UHLY.beta, "#2E6DA4", "#D3E5F7") + T(...naKruhu(C[0], C[1], 40, 260), "60°", { s: 14, f: "#2E6DA4" }));
  if (k === 0) o += T(160, 206, "180° − 50° − 70° = 60°", { s: 15, f: "#2E6DA4" });
  if (k >= 1) o += g(k, 1, L(200, 170, 306, 170, "#0D1B3E", 3) + oblouk(B[0], B[1], 24, 0, 180 - UHLY.beta, "#1F8A4C", "#CDEBD7"));
  if (k >= 2) o += g(k, 2, T(...naKruhu(B[0], B[1], 44, 55), "110°", { s: 14, f: "#1F8A4C" }) + (k === 2 ? T(160, 206, "70° + 110° = 180°", { s: 15, f: "#1F8A4C" }) : ""));
  if (k >= 3) {
    const V = [262, 100] as const;
    o += g(k, 3, L(222, 100, 310, 100, "#0D1B3E", 2.5) + L(V[0], V[1], ...naKruhu(V[0], V[1], 52, UHLY.zkus), "#0D1B3E", 2.5)
      + oblouk(V[0], V[1], 16, 0, UHLY.zkus, "#0D1B3E") + T(...naKruhu(V[0], V[1], 30, 55), "125°", { s: 12 })
      + oblouk(V[0], V[1], 20, UHLY.zkus, 180, "#E08A00", "#FFE7B8"));
    o += T(...naKruhu(V[0], V[1], 34, 158), k >= 4 ? "55°" : "?", { s: 13, f: "#B45309", n: k === 3 || k === 4 });
  }
  if (k >= 4) o += g(k, 4, `<rect x="20" y="188" width="280" height="30" rx="10" fill="#E2F4E9"/>${T(160, 208, "trojúhelník i vedlejší úhly: 180°", { s: 14, f: "#14753A" })}`);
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
    // Stavby z krychliček (5. třída) má od fáze 2 vlastní vysvětlení „plán stavby“
    id: "objem-kvadru", nazev: "Objem kvádru", pro: ["geometrie:telesa", "p5_telesa:kvadr"], kresli: kresliKvadr,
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
  // ── Fáze 2: scénáře Gemini 04, kroky označené jako ve scénáři (V1-K1 …) kvůli pozdějším nahrávkám
  {
    id: "obvod-schody", nazev: "Obvod schodovitého obrazce", pro: ["p5_obsah:obvod"], kresli: kresliSchody,
    kroky: [
      { id: "V1-K1", text: "Schodovitý obrazec: nejdřív sečti <b>vodorovné</b> úseky nahoře, <b>4 cm</b> a <b>6 cm</b>." },
      { id: "V1-K2", text: "Dohromady <b>10 cm</b>, přesně jako <b>spodní</b> strana. Schody nahoře jsou dohromady dlouhé jako spodek." },
      { id: "V1-K3", text: "Teď <b>svislé</b> úseky vpravo: 5 cm a 3 cm dají <b>8 cm</b>, přesně jako levá strana." },
      { id: "V1-K4", text: "Zkus sám: kolik měří obvod celého obrazce?", otazka: { moznosti: ["18 cm", "28 cm", "36 cm"], spravna: 2, ok: "Výborně: vodorovně 2 · 10 cm, svisle 2 · 8 cm, dohromady 36 cm.", chyba: "Obvod je cesta po všech stranách dokola. Nezapomeň přičíst i spodní a levou stranu." } },
      { id: "V1-K5", text: "U schodů platí: vodorovné strany dají <b>dvakrát spodek</b>, svislé <b>dvakrát levou stranu</b>." },
    ],
  },
  {
    id: "ciselna-osa", nazev: "Číselná osa: kolik je jeden dílek", pro: ["p5_pocitani:osa"], kresli: kresliOsu,
    kroky: [
      { id: "V2-K1", text: "Najdi dvě popsaná čísla a spočítej jejich rozdíl: <b>60 − 20 = 40</b>." },
      { id: "V2-K2", text: "Teď spočítej <b>mezery</b> mezi 20 a 60, ne čárky. Mezer je <b>5</b>." },
      { id: "V2-K3", text: "Rozdíl vyděl počtem mezer: 40 : 5 = <b>8</b>. Jeden dílek je 8, čárky jsou tedy 28, 36, 44 a 52." },
      { id: "V2-K4", text: "Zkus sám: které číslo patří na značku s otazníkem?", otazka: { moznosti: ["64", "68", "70"], spravna: 1, ok: "Přesně: jeden dílek je 8, takže hned za 60 je 60 + 8 = 68.", chyba: "Jeden dílek tu není 10 ani 4. Je to 40 : 5 = 8, a ten přičti k 60." } },
      { id: "V2-K5", text: "Hodnotu <b>jednoho dílku</b> zjistíš vždycky stejně: rozdíl dvou popsaných čísel vyděl <b>počtem mezer</b> mezi nimi." },
    ],
  },
  {
    id: "plan-stavby", nazev: "Plán stavby shora", pro: ["p5_telesa:krychlicky"], kresli: kresliPlan,
    kroky: [
      { id: "V3-K1", text: "Číslo v plánu shora říká, kolik <b>krychliček</b> stojí na sobě. <b>3</b> znamená věž ze tří krychliček." },
      { id: "V3-K2", text: "Kde je <b>0</b>, nestojí nic. Kde je <b>2</b>, stojí tam <b>2</b> krychličky na sobě." },
      { id: "V3-K3", text: "Všechny krychličky spočítáš tak, že sečteš čísla v plánu: <b>3 + 1 + 2 + 0 = 6</b>." },
      { id: "V3-K4", text: "Zkus sám: plný kvádr 2 × 2 × 3 má <b>12</b> krychliček. Kolik jich do něj stavbě chybí?", otazka: { moznosti: ["4", "6", "8"], spravna: 1, ok: "Přesně: ve stavbě je 6 krychliček, do 12 chybí 12 − 6 = 6.", chyba: "Nejdřív sečti čísla v plánu, tolik krychliček už stojí. Pak je odečti od 12." } },
      { id: "V3-K5", text: "V plánu shora je každé číslo <b>výška věže</b> a součet všech čísel je <b>počet krychliček</b>." },
    ],
  },
  {
    id: "cast-celku", nazev: "Část celku: třetina, čtvrtina", pro: ["p5_zlomky:cast_celku"], kresli: kresliCast,
    kroky: [
      { id: "V4-K1", text: "Máme <b>12</b> jablek a chceme <b>třetinu</b>. Rozdělíme je na <b>3</b> stejně velké skupiny." },
      { id: "V4-K2", text: "12 : 3 = <b>4</b>. V každé skupině jsou <b>4</b> jablka." },
      { id: "V4-K3", text: "<b>Jedna třetina</b> je jedna skupina, tedy 4 jablka. <b>Dvě třetiny</b> jsou dvě skupiny, tedy 8 jablek." },
      { id: "V4-K4", text: "Zkus sám: 12 jablek rozdělíme na 4 stejné skupiny. Kolik jablek jsou <b>tři čtvrtiny</b>?", otazka: { moznosti: ["3", "6", "9"], spravna: 2, ok: "Výborně: jedna čtvrtina je 12 : 4 = 3 jablka, tři čtvrtiny jsou 3 · 3 = 9.", chyba: "Jedna čtvrtina je jedna skupina, tedy 3 jablka. Tři čtvrtiny jsou tři takové skupiny." } },
      { id: "V4-K5", text: "Nejdřív <b>vyděl</b> počtem skupin, pak <b>vynásob</b> tím, kolik skupin chceš: 12 : 4 · 3 = 9." },
    ],
  },
  {
    id: "procenta-sleva", nazev: "Procenta: sleva a zdražení", pro: ["slovni_ulohy:procenta"], kresli: kresliProcenta,
    kroky: [
      { id: "V5-K1", text: "Batoh stojí <b>800 Kč</b>. To je <b>100 %</b> a jedno procento je 800 : 100 = <b>8 Kč</b>." },
      { id: "V5-K2", text: "Sleva <b>15 %</b>: odečteš 15 · 8 = 120 Kč a zaplatíš <b>680 Kč</b>." },
      { id: "V5-K3", text: "Zdražení o <b>10 %</b>: přičteš 10 · 8 = 80 Kč a nová cena je <b>880 Kč</b>." },
      { id: "V5-K4", text: "Zkus sám: mikina za 500 Kč zdraží o <b>20 %</b>. Kolik stojí teď?", otazka: { moznosti: ["400 Kč", "520 Kč", "600 Kč"], spravna: 2, ok: "Přesně: 1 % je 5 Kč, 20 % je 100 Kč a 500 + 100 = 600 Kč.", chyba: "20 % z 500 Kč není 20 Kč: 1 % je 5 Kč, takže 20 % je 100 Kč. A při zdražení se přičítá." } },
      { id: "V5-K5", text: "Vždycky si nejdřív urči, co je <b>100 %</b>. Slevu od toho <b>odečti</b>, zdražení <b>přičti</b>." },
    ],
  },
  {
    id: "rovnice-vahy", nazev: "Rovnice jako váhy", pro: ["rovnice:klasicke"], kresli: kresliVahy,
    kroky: [
      { id: "V6-K1", text: "Rovnice <b>3x + 4 = 19</b> je jako váhy v rovnováze: vlevo 3 sáčky x a závaží 4, vpravo závaží 19." },
      { id: "V6-K2", text: "Z obou misek odebereme <b>4</b>. Vlevo zůstanou 3 sáčky, vpravo 19 − 4 = <b>15</b>." },
      { id: "V6-K3", text: "Obě strany vydělíme <b>3</b>. Jeden sáček váží 15 : 3 = <b>5</b>, takže x = 5." },
      { id: "V6-K4", text: "Zkus sám: jaké je x v rovnici <b>2x − 6 = 14</b>?", otazka: { moznosti: ["4", "7", "10"], spravna: 2, ok: "Výborně: přičteš 6 na obě strany (2x = 20) a vydělíš dvěma, x = 10.", chyba: "Pozor na mínus: nejdřív přičti 6 na obě strany, teprve potom děl dvěma." } },
      { id: "V6-K5", text: "Váhy zůstanou v rovnováze, jen když <b>stejnou úpravu</b> uděláš na <b>obou stranách</b>." },
    ],
  },
  {
    id: "uhly-180", nazev: "Úhly v trojúhelníku a vedlejší úhly", pro: ["uhly:trojuhelnik", "uhly:zakladni"], kresli: kresliUhly,
    kroky: [
      { id: "V7-K1", text: "Trojúhelník má úhly <b>50°</b> a <b>70°</b>. Všechny tři dají 180°, takže třetí je 180° − 50° − 70° = <b>60°</b>." },
      { id: "V7-K2", text: "Prodloužíme spodní stranu. U úhlu 70° vznikne <b>vedlejší úhel</b>. Oba dohromady tvoří přímku, tedy <b>180°</b>." },
      { id: "V7-K3", text: "Vedlejší úhel doplňuje 70° do 180°: 180° − 70° = <b>110°</b>." },
      { id: "V7-K4", text: "Zkus sám: jak velký je vedlejší úhel k úhlu <b>125°</b>?", otazka: { moznosti: ["35°", "55°", "65°"], spravna: 1, ok: "Přesně: vedlejší úhly mají dohromady 180°, takže 180° − 125° = 55°.", chyba: "Vedlejší úhly mají dohromady 180°. Odečti 125° od 180° a výsledek si ověř sečtením." } },
      { id: "V7-K5", text: "Úhly v trojúhelníku i <b>dva vedlejší úhly</b> mají dohromady vždycky <b>180°</b>." },
    ],
  },
];

/** Vysvětlení k dovednosti úlohy (nebo k dovednosti tréninku), nebo null. */
export function vysvetleniPro(tema: string | null | undefined, dovednost: string | null | undefined): Vysvetleni | null {
  if (!tema || !dovednost) return null;
  return VYSVETLENI.find((v) => v.pro.includes(`${tema}:${dovednost}`)) ?? null;
}
