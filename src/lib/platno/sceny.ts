import type { Merit, Snimek } from "./typy";
import { SIRKA, svg, text } from "./kresleni";
import type { Plan, Stav } from "./dilky";

/**
 * Obrázky pro slovní úlohy o pohybu, společné práci a úměře (9. třída):
 *   - cesta: silnice, na ní vozidla popojíždějí po úsecích (jeden úsek = jedna hodina, čtvrthodina…),
 *   - prace: celá práce jako dílky, nahoře kolik dílků kdo udělá za hodinu, dole se práce postupně vybarvuje,
 *   - mrizka: lidé × dny, stejný počet políček se dá přeskládat do jiného tvaru.
 * Co je proti předchozímu stavu nové, se pohne nebo vyskočí.
 */
export interface Usek { km: number; /** popis pod úsekem */ t?: string }
export interface Jezdec { jm: string; od: number; /** −1 = jede doleva */ smer?: 1 | -1; useky: Usek[] }
export type Scena =
  | { typ: "cesta"; delka: number; jezdci: Jezdec[]; /** svorka pod cestou */ mezera?: { od: number; do: number; t: string }; /** svislá čára (místo setkání) */ cara?: number }
  | { typ: "prace"; celkem: number; jednotka: string; kdo: { jm: string; /** dílků za jednotku času, null = zatím neznámé */ n: number | null; minus?: boolean }[]; /** vybarvené dílky za sebou: [kdo, kolik] */ plne: [number, number][]; /** zvýrazněná část, kterou je potřeba udělat */ cil?: number; /** počet dílků se teprve hledá: kreslí se jen hotové */ neznamy?: boolean; /** co se dělá (výchozí „celá práce“) */ co?: string }
  | { typ: "mrizka"; r: number; s: number; jmR: string; jmS: string; /** škrtnuté sloupce zleva */ pryc?: number };

const n1 = (x: number) => Number(x.toFixed(1));
const KRAJ = 16, DRAHA = 72, TRAT = 38;
const DIL = ["pl-dil", "pl-navic", "pl-treti"], JIZDA = ["pl-jizda", "pl-jizda pl-jizda2"];
const konec = (j: Jezdec) => j.od + (j.smer ?? 1) * j.useky.reduce((a, u) => a + u.km, 0);

function cesta(plan: Plan, c: Extract<Scena, { typ: "cesta" }>, z: Scena | undefined, merit: Merit): [string, number] {
  const px = (km: number) => KRAJ + (km / c.delka) * (SIRKA - 2 * KRAJ), pred = z?.typ === "cesta" ? z : undefined;
  const dno = 6 + c.jezdci.length * DRAHA;
  let o = "", stitky = "";
  c.jezdci.forEach((j, r) => {
    const y = 6 + r * DRAHA, trat = y + TRAT, smer = j.smer ?? 1, p = pred?.jezdci[r];
    o += `<path d="M${KRAJ} ${trat} H${SIRKA - KRAJ}" class="pl-trat"/>`;
    let km = j.od, nove = 0;
    j.useky.forEach((u, i) => {
      const a = px(km), b = px((km += smer * u.km)), pu = p?.useky[i], novy = !!pred && (!pu || pu.km !== u.km), kdy = ` style="--d:${n1(novy ? nove++ * 0.25 : 0)}s"`;
      o += `<path pathLength="1" d="M${n1(a)} ${trat} H${n1(b)}" class="${JIZDA[r % 2]}${novy ? " pl-kresli" : ""}"${novy ? kdy : ""}/>`;
      o += `<path d="M${n1(b)} ${trat - 7} v14" class="${JIZDA[r % 2]} pl-carka${novy ? " pl-objev" : ""}"${novy ? kdy : ""}/>`;
      if (!u.t) return;
      const w = Math.abs(b - a), vel = [17, 15, 13].find((v) => merit(u.t!, v) <= w - 4) ?? 13, pul = merit(u.t, vel) / 2 + 2, zmena = !!pred && pu?.t !== u.t;
      o += text(Math.max(pul, Math.min(SIRKA - pul, (a + b) / 2)), trat + 24, u.t, { s: vel, trida: `pl-ink${zmena ? " pl-hop" : ""}`, styl: zmena ? `--d:${n1(0.3 + i * 0.12)}s` : undefined });
    });
    // štítek vozidla se špičkou přesně nad místem, kde je
    const x = px(konec(j)), w = merit(j.jm, 15) + 26, sx = Math.max(2, Math.min(SIRKA - 2 - w, x - w / 2)), fx = p ? px(konec(p)) - x : 0;
    const s = smer > 0 ? [sx + w - 13, 6] : [sx + 13, -6];
    stitky += `<g${fx ? ` class="pl-jede" style="--fx:${n1(fx)}px;--fy:0px"` : ""}><path d="M${n1(x - 6)} ${y + 22} L${n1(x + 6)} ${y + 22} L${n1(x)} ${trat - 5} Z" class="${DIL[r % 2]}"/>`
      + `<rect x="${n1(sx)}" y="${y}" width="${n1(w)}" height="23" rx="8" class="${DIL[r % 2]}"/>`
      + text(smer > 0 ? sx + 7 : sx + 19, y + 17, j.jm, { s: 15, kotva: "start" })
      + `<path d="M${n1(s[0])} ${y + 6} L${n1(s[0] + s[1])} ${y + 11.5} L${n1(s[0])} ${y + 17} Z" class="pl-ink"/></g>`;
  });
  if (c.cara !== undefined) o += `<path pathLength="1" d="M${n1(px(c.cara))} ${6 + TRAT - 12} V${dno - DRAHA + TRAT + 12}" class="pl-cara-zelena${pred && pred.cara === undefined ? " pl-kresli" : ""}" style="--d:.8s"/>`;
  o += stitky;
  if (c.mezera) {
    const { od, t } = c.mezera, a = px(od), b = px(c.mezera.do), pm = pred?.mezera, nova = !!pred && (pm?.od !== od || pm?.do !== c.mezera.do), jina = !!pred && pm?.t !== t, pul = merit(t, 18) / 2 + 4;
    o += `<path pathLength="1" d="M${n1(a)} ${dno - 2} v6 H${n1(b)} v-6" class="pl-cara-modra${nova ? " pl-kresli" : ""}"${nova ? ` style="--d:.5s"` : ""}/>`
      + text(Math.max(pul, Math.min(SIRKA - pul, (a + b) / 2)), dno + 24, t, { s: 18, trida: `pl-modra${jina ? " pl-hop" : ""}`, styl: jina ? "--d:.9s" : undefined });
  }
  return [o, dno + (plan.pod ? 32 : 0) + 34];
}

const dilku = (n: number) => `${n} ${n === 1 ? "dílek" : n < 5 ? "dílky" : "dílků"}`;
function prace(c: Extract<Scena, { typ: "prace" }>, z: Scena | undefined, merit: Merit): [string, number] {
  const pred = z?.typ === "prace" ? z : undefined, popis = (j: string) => `${j} ${c.jednotka}`.trim(), kraj = 10 + Math.max(...c.kdo.map((k) => merit(popis(k.jm), 16))) + 12;
  const nej = Math.max(1, ...c.kdo.map((k) => k.n ?? 1)), d = Math.min(20, (SIRKA - 8 - kraj) / nej);
  let o = "";
  c.kdo.forEach((k, r) => {
    const y = 8 + r * 30, pk = pred?.kdo[r], novy = !!pred && pk?.n !== k.n;
    o += text(10, y + 16, popis(k.jm), { s: 16, kotva: "start" });
    if (k.n === null) { o += text(kraj + 8, y + 17, "?", { s: 18, trida: "pl-cervena" }); return; }
    for (let i = 0; i < k.n; i++) {
      const kdy = novy ? ` style="--d:${n1(i * 0.08)}s"` : "", x = kraj + i * d;
      o += `<rect x="${n1(x)}" y="${y}" width="${n1(d - 3)}" height="20" rx="4" class="${DIL[r]}${k.minus ? " pl-pryc" : ""}${novy ? " pl-hop" : ""}"${kdy}/>`;
      if (k.minus) o += `<path pathLength="1" d="M${n1(x + 2)} ${y + 18} L${n1(x + d - 5)} ${y + 2}" class="pl-cara-cervena${novy ? " pl-kresli" : ""}"${kdy}/>`;
    }
  });
  const y0 = 8 + c.kdo.length * 30 + 22, N = c.celkem, sloupcu = N <= 15 ? N : N % 12 === 0 ? 12 : 10, radku = Math.ceil(N / sloupcu), vel = Math.min(26, (SIRKA - 20) / sloupcu), v = radku > 3 ? 17 : 24;
  const hotovo = c.plne.reduce((a, p) => a + p[1], 0), predtim = pred ? pred.plne.reduce((a, p) => a + p[1], 0) : 0;
  o += text(10, y0 - 4, `${c.co ?? "celá práce"}: ${c.neznamy ? "? dílků" : dilku(N)}`, { s: 16, kotva: "start" });
  if (N > 60) o += `<rect x="10" y="${y0 + 4}" width="${SIRKA - 20}" height="24" rx="6" class="${hotovo >= N ? DIL[c.plne[0][0]] : "pl-prazdny"}"/>`;
  else {
    const barvy = c.plne.flatMap(([kdo, n]) => Array.from({ length: n }, () => kdo));
    for (let i = 0; i < N; i++) {
      if (c.neznamy && i >= hotovo) break;
      const x = 10 + (i % sloupcu) * vel, y = y0 + 4 + Math.floor(i / sloupcu) * v, plny = i < hotovo, novy = !!pred && plny && i >= predtim;
      o += `<rect x="${n1(x)}" y="${n1(y)}" width="${n1(vel - 3)}" height="${v - 3}" rx="4" class="${plny ? DIL[barvy[i]] : `pl-prazdny${c.cil !== undefined && i >= c.cil ? " pl-pryc" : ""}`}${novy ? " pl-hop" : ""}"${novy ? ` style="--d:${n1((i - predtim) * Math.min(0.08, 1.2 / (hotovo - predtim)))}s"` : ""}/>`;
    }
  }
  return [o, y0 + 4 + (N > 60 ? 26 : radku * v) + 36];
}

const SVISLE = 132;
function mrizka(c: Extract<Scena, { typ: "mrizka" }>, z: Scena | undefined, merit: Merit): [string, number] {
  const pred = z?.typ === "mrizka" ? z : undefined, [cislo, ...slova] = c.jmR.split(" "), slovo = slova.join(" ");
  const kraj = 10 + Math.max(merit(cislo, 19), merit(slovo, 16)) + 12, dx0 = Math.min(24, (SIRKA - 10 - kraj) / c.s), d = Math.min(dx0 * 1.3, 24, SVISLE / c.r), dx = Math.min(dx0, d * 2.4), jiny = !pred || pred.r !== c.r || pred.s !== c.s;
  const w = dx * c.s, h = d * c.r, m = d > 14 ? 2.5 : 1.6, tenka = d <= 14, pul = merit(c.jmS, 17) / 2 + 4;
  let o = text(Math.max(kraj + pul - 6, Math.min(SIRKA - pul, kraj + w / 2)), 18, c.jmS, { s: 17, trida: `pl-ink${pred && pred.jmS !== c.jmS ? " pl-hop" : ""}` });
  const stred = 28 + Math.max(36, h) / 2;
  o += text(10, stred - 2, cislo, { s: 19, kotva: "start" }) + text(10, stred + 17, slovo, { s: 16, kotva: "start" });
  for (let s = 0; s < c.s; s++) for (let r = 0; r < c.r; r++) {
    const skrt = s < (c.pryc ?? 0);
    o += `<rect x="${n1(kraj + s * dx)}" y="${n1(28 + r * d)}" width="${n1(dx - m)}" height="${n1(d - m)}" rx="${n1(Math.min(4, d * 0.2))}" class="pl-dil${skrt ? " pl-pryc" : ""}${jiny ? " pl-hop" : ""}"${jiny ? ` style="--d:${n1(Math.min(1.2, s * 0.08))}s${tenka ? ";stroke-width:1" : ""}"` : tenka ? ' style="stroke-width:1"' : ""}/>`;
  }
  if (c.pryc) o += `<path pathLength="1" d="M${n1(kraj)} ${n1(28 + h)} L${n1(kraj + c.pryc * dx)} 28" class="pl-cara-cervena${pred?.pryc ? "" : " pl-kresli"}"/>`;
  return [o, 28 + SVISLE + 36];
}

/** Obrázek stavu se scénou (stejný podpis jako obrazDilku). */
export function obrazSceny(plan: Plan, st: Stav, z?: Stav): Snimek {
  return (merit: Merit) => {
    const c = st.scena;
    if (!c) return svg(150, "");
    const [o, vyska] = c.typ === "cesta" ? cesta(plan, c, z?.scena, merit) : c.typ === "prace" ? prace(c, z?.scena, merit) : mrizka(c, z?.scena, merit);
    return svg(vyska, o + (st.dole ? text(SIRKA / 2, vyska - 9, st.dole.t, { s: 20, trida: `pl-${st.dole.barva ?? "modra"} pl-hop`, styl: "--d:.7s" }) : ""));
  };
}
