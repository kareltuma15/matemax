/**
 * Pohyb úvodní stránky (schválený návrh „živý rozbor“, docs/uvod-2026-12/rozbor).
 *
 * Přes celou stránku leží vrstva #papiry s 25 papíry a listem s rozepsaným příkladem. Každá část stránky má svou
 * scénu = kde papíry leží, jak jsou velké a jakou mají barvu: stoh v čele → displeje telefonů → úlohy cvičného testu
 * → témata → sloupce v e-mailu → kolečka tréninků → přijaté děti → týdny do přijímaček. Při posouvání se papíry
 * plynule přesouvají mezi scénami. Texty stránky vykresluje React (UvodHost.tsx), tady se jen hýbe.
 */
import type { Trida } from "@/types";
import pasDat from "@/data/uvod/pas.json";
import { OBLEKY, TEST, TRENINKY, VYVOJ } from "./obsah";
import { vytvorPriklad } from "./priklad";
import { vytvorTrenink } from "./trenink";
import {
  BILA, CERVENA, FIALOVA, LAV, MODRA, NAVY, RUZOVA, ZELENA, bezPohybu, bodu, bodyUlohy, dnyDoPrijimacek, hledac, mezi, nabeh, naMobilu,
  type Barva, type Start,
} from "./spolecne";

export interface Volby {
  trida: Trida;
  start: Start;
  /** Přechod uvnitř appky bez nového načtení stránky. */
  jdi: (href: string) => void;
  odpovedNaPriklad: (hodnota: number, spravne: boolean, trida: Trida) => void;
}
export interface Uvod { nastavTridu(t: Trida): void; zrus(): void }

/** Kde a jak leží papír: poloha, rozměr, průhlednost, zaoblení, viditelnost textu, natočení, barva. */
interface Papir { x: number; y: number; w: number; h: number; o: number; r: number; t: number; a: number; c: Barva }
interface Stav extends Papir { s?: number; ox: number; oy: number; css: string }
interface Obdelnik { x: number; y: number; w: number; h: number }

const POCET = 25;
/** Pořadí částí stránky (section.sc). */
const S = { uvod: 0, trenink: 1, test: 2, temata: 3, rodice: 4, motivace: 5, karel: 6, cena: 7 } as const;
const VLASTNOSTI = ["x", "y", "w", "h", "o", "r", "t", "a"] as const;
const BARVY_PASU = ["#FFC65C", "#FF9F8A", "#8FD9B8", "#93C8F7", "#fff"];
const PAS = pasDat as Record<string, { id: string; tema: string; zadani: string; vysledek: string; kresba: string }[]>;

export function spustUvod(root: HTMLElement, volby: Volby): Uvod {
  const { $, $$ } = hledac(root), klid = bezPohybu(), konec = new AbortController(), signal = konec.signal;
  const main = $("main"), papiry = $("#papiry"), casti = $$("section.sc"), mista = casti.map((s) => s.querySelector<HTMLElement>(".misto")!);
  let trida = volby.trida, faze = 0, vybrana = -1, aktivni = -1;
  let mista0: Obdelnik[] = [], graf: Obdelnik = { x: 0, y: 0, w: 0, h: 0 }, sceny: Papir[][] = [], sirka = 0, vyska = 0, hned = true;

  const priklad = vytvorPriklad(papiry, klid, volby.start, volby.odpovedNaPriklad);
  const trenink = vytvorTrenink(root, klid, volby.start, signal, () => { if (sceny.length) sceny[S.trenink] = scenaTrenink(); });
  const { list, vnitrek } = priklad;
  const papir: HTMLButtonElement[] = [], stav: (Stav | null)[] = [];
  for (let i = 0; i < POCET; i++) {
    const b = document.createElement("button");
    b.type = "button"; b.className = "pa"; b.tabIndex = -1; b.dataset.pa = String(i);
    b.style.setProperty("--i", String(i));
    list.before(b);
    papir.push(b); stav.push(null);
  }

  // ── měření a scény ────────────────────────────────────────────────────────
  const spatne = () => new Set(TEST[trida].chyby[faze]);

  function zmer() {
    const m = main.getBoundingClientRect(), ob = (e: Element): Obdelnik => { const r = e.getBoundingClientRect(); return { x: r.left - m.left, y: r.top - m.top, w: r.width, h: r.height }; };
    vnitrek.style.width = `${mista[S.uvod].clientWidth}px`;
    const schovany = list.style.display === "none";
    if (schovany) list.style.cssText = "visibility:hidden";
    const v = vnitrek.offsetHeight;
    if (schovany) list.style.cssText = "display:none";
    if (v) mista[S.uvod].style.height = `${v}px`;
    mista0 = mista.map(ob);
    graf = ob($("#gr"));
    sceny = [scenaUvod(), scenaTrenink(), scenaTest(), scenaTemata(), scenaRodice(), scenaMotivace(), scenaKarel(), scenaCena()];
  }

  const rozloz = (f: (i: number) => Partial<Papir>): Papir[] => Array.from({ length: POCET }, (_, i) => ({ x: 0, y: 0, w: 0, h: 0, o: 1, r: 4, c: BILA, t: 0, a: 0, ...f(i) }));

  function scenaUvod() {
    const r = mista0[S.uvod], m = naMobilu(), n = TEST[trida].ulohy.length;
    const uhly = m ? [-2.4, 1.7, -1.1] : [-7, 5.5, -2.6];
    const barvy: Barva[] = m ? [[205, 212, 236], [226, 231, 246], [240, 243, 251]] : [[245, 166, 35], [255, 143, 120], [112, 205, 165], [147, 200, 247], LAV];
    return rozloz((i) => ({ x: r.x, y: r.y, w: r.w, h: r.h, a: uhly[i] ?? 0, o: i < (m ? n : 5) ? 1 : 0, c: barvy[i] ?? BILA }));
  }
  function scenaTrenink() {
    const m = main.getBoundingClientRect(), telefony = $$("#mom .tel").map((e) => e.getBoundingClientRect());
    const barvy: Barva[] = [[255, 226, 160], [255, 205, 193], [205, 239, 224], [208, 229, 251], [225, 224, 254]];
    return rozloz((i) => { const r = telefony[i % 5]; return { x: r.left - m.left + 22, y: r.top - m.top + 26, w: r.width - 44, h: r.height - 52, o: naMobilu() || i > 4 ? 0 : 1, r: 18, c: barvy[i % 5] }; });
  }
  function scenaTest() {
    const r = mista0[S.test], n = TEST[trida].ulohy.length, chybne = spatne(), radku = Math.ceil(n / 4), nahore = naMobilu() ? 66 : 104, g = naMobilu() ? 7 : 10;
    const w = (r.w - 3 * g) / 4, h = (r.h - nahore - 38 - (radku - 1) * g) / radku;
    return rozloz((i) => { const j = Math.min(i, n - 1); return { x: r.x + (j % 4) * (w + g), y: r.y + nahore + Math.floor(j / 4) * (h + g), w, h, o: i < n ? 1 : 0, t: 1, c: chybne.has(i) ? RUZOVA : BILA, r: 5 }; });
  }
  /** Témata seřazená podle ztracených bodů. */
  function ztraty() {
    const chybne = spatne(), t = TEST[trida].temata.map((nazev) => ({ nazev, body: 0, ulohy: [] as number[] }));
    TEST[trida].ulohy.forEach(([, body, tema], i) => { t[tema].ulohy.push(i); if (chybne.has(i)) t[tema].body += body; });
    return t.sort((a, b) => b.body - a.body);
  }
  function scenaTemata() {
    const r = mista0[S.temata], t = ztraty(), chybne = spatne(), h = r.h / t.length, vlevo = naMobilu() ? Math.min(158, r.w * 0.44) : 235, v = Math.min(r.w < 300 ? 20 : naMobilu() ? 27 : 34, h - 12);
    const kam = new Map<number, { x: number; y: number }>();
    t.forEach((x, j) => x.ulohy.forEach((u, k) => kam.set(u, { x: r.x + vlevo + k * (v + 6), y: r.y + j * h + (h - v) / 2 })));
    $$("#mt .tn").forEach((e, j) => { e.style.cssText = `top:${j * h}px;height:${h}px;width:${vlevo - 8}px`; });
    $$("#mt .te").forEach((e, j) => { e.style.cssText = `top:${j * h}px;height:${h}px`; });
    return rozloz((i) => ({ x: r.x + vlevo, y: r.y, ...kam.get(i), o: kam.has(i) ? 1 : 0, w: v, h: v, r: 5, c: chybne.has(i) ? CERVENA : ZELENA }));
  }
  function scenaRodice() {
    const r = graf, g = naMobilu() ? 8 : 16, w = (r.w - 7 * g) / 8, dole = r.h - 26, sloupec = (j: number) => Math.max(8, dole * VYVOJ[j] / 34);
    for (const j of [0, 7]) $(`#g${j}`).style.cssText = `left:${j * (w + g)}px;width:${w}px;top:${dole - sloupec(j) - 3}px`;
    return rozloz((i) => { const j = i % 8, h = sloupec(j); return { x: r.x + j * (w + g), y: r.y + dole - h, w, h, o: i < 8 ? 1 : 0, c: j === 7 ? NAVY : MODRA }; });
  }
  function scenaMotivace() {
    const r = mista0[S.motivace], c = Math.min(r.w / 7, r.h / (naMobilu() ? 10 : 9.6), 58), x0 = r.x + (r.w - c * 7 + c * 0.2) / 2, y0 = r.y + 30, v = c * 0.8, dny = $("#dny");
    dny.style.cssText = `left:${x0 - r.x}px;top:${y0 - r.y - 30}px;width:${c * 7}px;white-space:nowrap`;
    dny.innerHTML = ["po", "út", "st", "čt", "pá", "so", "ne"].map((d) => `<span class="dn" style="display:inline-block;width:${c}px;padding-right:${c - v}px">${d}</span>`).join("");
    return rozloz((i) => { const j = Math.min(i, 20); return { x: x0 + (j % 7) * c, y: y0 + Math.floor(j / 7) * c, w: v, h: v, o: i < 21 ? 1 : 0, r: v / 2, c: TRENINKY[j] ? FIALOVA : BILA }; });
  }
  function scenaKarel() {
    const r = mista0[S.karel], uzke = naMobilu() || r.w < 620, fw = uzke ? Math.min(naMobilu() ? 150 : 190, r.w * 0.44) : Math.min(r.w * 0.42, 330), fh = fw * 1.155, vlevo = uzke ? 0 : fw + 34;
    const c = uzke ? Math.min((r.h - fh - 34) / 5, r.w * 0.13) : Math.min((r.w - vlevo - 158) / 5, (r.h - 20) / 5, 74), v = c * 0.8, y0 = uzke ? r.y + fh + 20 : r.y + (r.h - c * 5 - 14) / 2;
    $("#karF").style.cssText = `width:${fw}px;left:0;top:${uzke ? 0 : (r.h - fh) / 2}px`;
    const jmeno = $("#karN");
    jmeno.classList.toggle("je2", uzke);
    jmeno.style.cssText = `left:${fw + 16}px;top:${fh / 2 - (r.w < 300 ? 40 : 27)}px`;
    for (const [id, y] of [["#r5", y0 - r.y + v / 2 - 22], ["#r20", y0 - r.y + c * 2 + 14 + v / 2 - 22]] as const) $(id).style.cssText = `left:${vlevo + c * 5 + 12}px;top:${y}px`;
    return rozloz((i) => ({ x: r.x + vlevo + (i % 5) * c, y: y0 + Math.floor(i / 5) * c + (i > 4 ? 14 : 0), w: v, h: v, r: v / 2, c: i < 5 ? LAV : BILA }));
  }
  function scenaCena() {
    const r = mista0[S.cena], m = naMobilu(), tydnu = Math.max(1, Math.min(POCET, Math.ceil(dnyDoPrijimacek(trida) / 7))), g = m ? 4 : 7, w = (r.w - (tydnu - 1) * g) / tydnu;
    const dole = r.y + r.h - 34, nejmin = m ? 26 : 40, sloupec = (j: number) => nejmin + (r.h - 34 - nejmin - 34) * ((tydnu > 1 ? j / (tydnu - 1) : 1) ** 1.7);
    $("#cil").style.cssText = `top:${r.h - 34 - sloupec(tydnu - 1) - 31}px`;
    const dnes = new Date();
    dnes.setHours(0, 0, 0, 0);
    $("#mesice").innerHTML = ["leden", "únor", "březen", "duben"].map((nazev, mes) => {
      const od = Math.max(0, (new Date(2027, mes, 1).getTime() - dnes.getTime()) / 6048e5), skoncil = new Date(2027, mes + 1, 1) <= dnes;
      return !skoncil && od < tydnu - (m ? 0.2 : 0) ? `<span class="me po" style="left:${Math.min(r.w - 46, Math.floor(od) * (w + g))}px">${nazev}</span>` : "";
    }).join("");
    const mesicni: Record<number, Barva> = { 0: FIALOVA, 1: MODRA, 2: [230, 92, 66], 3: [245, 166, 35] };
    return rozloz((i) => {
      const j = Math.min(i, tydnu - 1), h = sloupec(j), kdy = new Date(dnes);
      kdy.setDate(kdy.getDate() + j * 7 + 3);
      return { x: r.x + j * (w + g), y: dole - h, w, h, o: i < tydnu ? 1 : 0, r: Math.min(6, w / 3), c: j === tydnu - 1 ? NAVY : mesicni[kdy.getMonth()] ?? LAV };
    });
  }

  // ── snímek ────────────────────────────────────────────────────────────────
  const mys = { je: false, x: 0, y: 0, cx: 0, cy: 0 }, naklon = { x: 0, y: 0 };
  let listStav: Record<"x" | "y" | "w" | "h" | "o", number> | null = null, listCss = "", naposled = 0, snimekId = 0, odskrtnuto = false;
  window.addEventListener("pointermove", (e) => { mys.je = e.pointerType === "mouse"; mys.cx = e.clientX; mys.cy = e.clientY; }, { signal, passive: true });
  document.addEventListener("pointerleave", () => { mys.je = false; }, { signal });

  /** Poloha mezi scénami: 2.4 = 40 % cesty od třetí ke čtvrté části. */
  function poloha() {
    const c = window.scrollY + (window.innerHeight - main.offsetTop) / 2, p = mista0.map((r) => r.y + r.h / 2);
    if (c <= p[0]) return 0;
    for (let i = 0; i < p.length - 1; i++) if (c < p[i + 1]) return i + (c - p[i]) / (p[i + 1] - p[i]);
    return p.length - 1;
  }

  function zmenaCasti(i0: number) {
    aktivni = i0;
    casti.forEach((s, j) => s.classList.toggle("je", j === i0));
    $$("header nav a").forEach((a) => { if (a.getAttribute("href") === `#${casti[i0].id}`) a.setAttribute("aria-current", "true"); else a.removeAttribute("aria-current"); });
    if (i0 === S.motivace) hrajObleky(); else window.clearTimeout(casObleku);
    if (i0 === S.cena) odpocet();
    if (i0 !== S.rodice) tyden(7);
    if (i0 === S.test) hrajFaze(); else if (fazeSamy && faze && !klid) zmenFazi(0);
    const ulohy = TEST[trida].ulohy;
    papir.forEach((e, j) => {
      const klikaci = (i0 === S.test && j < ulohy.length) || (i0 === S.rodice && j < 8);
      e.classList.toggle("klik", klikaci);
      e.tabIndex = klikaci ? 0 : -1;
      e.setAttribute("aria-label", i0 === S.rodice && j < 8 ? textTydne(j) : ulohy[j] ? popisUlohy(j) : "");
    });
  }

  function snimek(t: number) {
    snimekId = requestAnimationFrame(snimek);
    if (document.hidden || !sceny.length) return;
    const dt = Math.min(0.1, (t - naposled) / 1000 || 0.016), m = naMobilu();
    naposled = t;
    if (mys.je) { mys.x = mys.cx; mys.y = mys.cy + window.scrollY - main.offsetTop; }
    const u = poloha(), a = Math.min(sceny.length - 2, Math.floor(u)), f = u - a, k = hned || klid ? 1 : 1 - Math.exp(-dt * 13), i0 = Math.round(u);
    hned = false;
    posunPas(dt);
    const skrtat = Math.abs(u - S.karel) < (m ? 0.37 : 0.25);
    if (skrtat !== odskrtnuto) { odskrtnuto = skrtat; papiry.classList.toggle("fajf", skrtat); }
    if (i0 !== aktivni) zmenaCasti(i0);

    for (let i = 0; i < POCET; i++) {
      const A = sceny[a][i], B = sceny[a + 1][i];
      const q: Stav = (stav[i] ??= { ...A, c: [...A.c], ox: 0, oy: 0, css: "" });
      const e = m ? nabeh((f - 0.38 - (i / POCET) * 0.06) / 0.3) : nabeh((f - 0.27 - (i / POCET) * 0.1) / 0.36);
      const cil = {} as Record<(typeof VLASTNOSTI)[number], number>;
      for (const v of VLASTNOSTI) cil[v] = mezi(A[v], B[v], e);
      let barva = e;
      if (a === S.uvod && !m) { cil.x = mezi(A.x, B.x, nabeh((f - 0.4 - i * 0.012) / 0.26)); cil.o = i < 5 && f < 0.93 ? 1 : 0; }
      if (a === S.trenink) cil.o = i < TEST[trida].ulohy.length && f > 0.02 ? 1 : 0;
      if (!m && a) { // cestou se papíry rozletí do oblouku
        const ob = Math.sin(Math.PI * e);
        cil.a += ob * (((i * 47) % 31) - 15);
        cil.x += ob * (((i * 31) % 71) - 35);
      }
      if (m) {
        if (!a) { for (const v of VLASTNOSTI) cil[v] = A[v]; barva = 0; }
        else {
          if (q.s === 0) Object.assign(q, A, { c: [...A.c], o: 0 });
          cil.o *= Math.max(0, Math.abs(2 * e - 1) * 2 - 1);
        }
        q.s = a;
      }
      // schovaný papír se přesune hned, viditelný plynule
      const kk = q.o < 0.02 ? 1 : k;
      for (const v of VLASTNOSTI) q[v] = mezi(q[v], cil[v], v === "o" ? k : kk);
      for (let j = 0; j < 3; j++) q.c[j] = mezi(q.c[j], mezi(A.c[j], B.c[j], barva), kk);
      // malé papíry uhýbají myši (kromě části, kde ukazují přesná čísla nebo se na ně kliká)
      let ox = 0, oy = 0;
      if (mys.je && a > 1 && q.o > 0.5 && q.w < 130 && i0 !== S.test && i0 !== S.rodice && i0 !== S.cena) {
        const dx = q.x + q.w / 2 - mys.x, dy = q.y + q.h / 2 - mys.y, d = Math.hypot(dx, dy) || 1;
        if (d < 120) { const s = (1 - d / 120) ** 2 * 26; ox = dx / d * s; oy = dy / d * s; }
      }
      q.ox = mezi(q.ox, ox, 0.18);
      q.oy = mezi(q.oy, oy, 0.18);
      const houpani = !klid && u < 0.4 && i < 3 ? Math.sin(t / 1500 + i * 1.9) * 0.9 : 0;
      const css = q.o < 0.02 ? "display:none"
        : `transform:translate3d(${(q.x + q.ox).toFixed(1)}px,${(q.y + q.oy).toFixed(1)}px,0) rotate(${(q.a + houpani).toFixed(2)}deg);width:${q.w.toFixed(1)}px;height:${q.h.toFixed(1)}px;opacity:${q.o.toFixed(2)};border-radius:${q.r.toFixed(1)}px;background:rgb(${q.c.map(Math.round)})`;
      if (css !== q.css) {
        q.css = css;
        papir[i].style.cssText = `--i:${i};${css}`;
        const text = papir[i].firstElementChild as HTMLElement | null;
        if (text) text.style.opacity = (q.t > 0.6 ? (q.t - 0.6) / 0.4 : 0).toFixed(2);
      }
    }
    snimekListu(a, f, m, k);
  }

  /** List s příkladem: na počítači odletí do prvního telefonu, na mobilu zůstane na místě a odjede se stránkou. */
  function snimekListu(a: number, f: number, m: boolean, k: number) {
    const R = mista0[S.uvod], Z = sceny[S.trenink][0], e = a ? 1 : nabeh((f - 0.27) / 0.36), ex = a ? 1 : nabeh((f - 0.4) / 0.24);
    const cil = m ? { ...R, o: 1 } : { x: mezi(R.x, Z.x, ex), y: mezi(R.y, Z.y, e), w: mezi(R.w, Z.w, e), h: mezi(R.h, Z.h, e), o: e > 0.62 ? Math.max(0, 1 - (e - 0.62) / 0.3) : 1 };
    listStav ??= { ...cil };
    const L = listStav;
    for (const v of ["x", "y", "w", "h", "o"] as const) L[v] = mezi(L[v], cil[v], k);
    const klon = mys.je && !klid && !m, omez = (x: number) => Math.max(-1, Math.min(1, x)), sila = 1 - e;
    naklon.x = mezi(naklon.x, klon ? omez((mys.x - L.x - L.w / 2) / 600) : 0, 0.08);
    naklon.y = mezi(naklon.y, klon ? omez((mys.y - L.y - L.h / 2) / 500) : 0, 0.08);
    const css = L.o < 0.02 ? "display:none"
      : `transform:translate3d(${L.x.toFixed(1)}px,${L.y.toFixed(1)}px,0) perspective(1300px) rotateY(${(naklon.x * 7 * sila).toFixed(2)}deg) rotateX(${(-naklon.y * 5 * sila).toFixed(2)}deg);width:${L.w.toFixed(1)}px;height:${L.h.toFixed(1)}px;opacity:${L.o.toFixed(2)}`;
    if (css === listCss) return;
    listCss = css;
    list.style.cssText = css;
    vnitrek.style.cssText = `width:${R.w}px;transform:scale(${m ? 1 : (L.w / R.w).toFixed(4)});opacity:${m ? 1 : (1 - nabeh((e - 0.22) / 0.25)).toFixed(2)}`;
  }

  // ── pás úloh: jede sám doleva, posouvání stránky ho zrychlí a při cestě nahoru otočí ──
  const pas = $("#pas"), jizda = $("#jizda");
  let pasX = 0, pasSirka = 0, pasRychlost = 0, scrollMinule = window.scrollY, pasStoji = false, casPasu: number | undefined;
  for (const n of ["pointerenter", "focusin"]) pas.addEventListener(n, () => { pasStoji = true; }, { signal });
  for (const n of ["pointerleave", "focusout"]) pas.addEventListener(n, () => { pasStoji = false; }, { signal });
  const zadaniPasu = (u: { tema: string; zadani: string }) => `<span><small>${u.tema}</small>${u.zadani}</span>`;
  function naplnPas() {
    const ulohy = PAS[trida];
    jizda.innerHTML = [0, 1].map((kopie) => ulohy.map((u, i) =>
      `<button type="button" class="uk1" data-pas="${i}" style="--b:${BARVY_PASU[i % 5]}" ${kopie ? 'tabindex="-1" aria-hidden="true"' : ""}><i>${u.kresba}</i><span class="zn">${zadaniPasu(u)}</span></button>`).join("")).join("");
    // kresby s velkým prázdným okrajem oříznout na to, co je na nich vidět
    jizda.querySelectorAll<SVGSVGElement>('svg[viewBox="0 0 320 210"]').forEach((v) => { const b = v.getBBox(); if (b.width) v.setAttribute("viewBox", [b.x - 8, b.y - 8, b.width + 16, b.height + 16].map((x) => x.toFixed(1)).join(" ")); });
    const k = jizda.children as HTMLCollectionOf<HTMLElement>;
    pasSirka = k[ulohy.length].offsetLeft - k[0].offsetLeft;
    pasX = 0;
  }
  function posunPas(dt: number) {
    const d = window.scrollY - scrollMinule;
    scrollMinule = window.scrollY;
    pasRychlost = mezi(pasRychlost, Math.max(-900, Math.min(900, d / Math.max(dt, 0.008))) * 0.35, 0.12);
    if (klid || !pasSirka || window.scrollY > pas.offsetTop + window.innerHeight + 400) return;
    pasX = (pasX + ((pasStoji ? 0 : 34) + pasRychlost) * dt) % pasSirka;
    if (pasX < 0) pasX += pasSirka;
    jizda.style.transform = `translate3d(${-pasX.toFixed(1)}px,0,0)`;
  }

  // ── obleky ──
  let oblek = 1, casObleku: number | undefined, oblekySamy = true;
  const kolo = $("#kolo");
  function naplnObleky() {
    kolo.innerHTML = OBLEKY[trida].map((o, i) => `<button type="button" data-ob="${i}" aria-label="${o.nazev}"><img src="/uvod/h-${o.podoba}.webp" alt="" width="400" height="470" loading="lazy" draggable="false"></button>`).join("");
    oblec(oblek);
  }
  function oblec(n: number, sam = false) {
    const obleky = OBLEKY[trida], siroko = kolo.clientWidth * 0.42 > kolo.clientHeight * 0.84 * 0.851 * 1.9;
    if (sam) { oblekySamy = false; window.clearTimeout(casObleku); }
    oblek = n;
    ([...kolo.children] as HTMLElement[]).forEach((e, i) => {
      let d = (((i - n) % obleky.length) + obleky.length) % obleky.length;
      if (d > obleky.length / 2) d -= obleky.length;
      const dal = Math.abs(d), schovat = dal > 2 || (dal > 1 && !siroko);
      e.style.cssText = `--d:${d};--s:${dal ? (dal > 1 ? 0.5 : 0.72) : 1};--o:${schovat ? 0 : dal > 1 ? 0.45 : 1};z-index:${5 - dal};${schovat ? "pointer-events:none" : ""}`;
      e.classList.toggle("je", !d);
      e.setAttribute("aria-pressed", String(!d));
    });
    const { nazev, cena } = obleky[n], krystaly = $("#krys");
    $("#oblek").innerHTML = `<b>${nazev}</b><span>${cena ? `${cena} krystalů` : "od začátku"}</span>`;
    krystaly.classList.remove("je");
    void krystaly.offsetWidth;
    if (aktivni === S.motivace) krystaly.classList.add("je");
  }
  function hrajObleky() {
    window.clearTimeout(casObleku);
    oblec(oblek);
    if (!oblekySamy || klid) return;
    const dal = () => {
      if (aktivni !== S.motivace || !oblekySamy) return;
      if (!document.hidden) oblec((oblek + 1) % OBLEKY[trida].length);
      casObleku = window.setTimeout(dal, 2400);
    };
    casObleku = window.setTimeout(dal, 1300);
  }

  // ── e-mail po týdnech a odpočet ──
  const textTydne = (j: number) => (j === 7 ? "Ema má odhad 31 z 50 bodů" : `Před ${7 - j} ${j === 6 ? "týdnem" : "týdny"} měla odhad ${VYVOJ[j]} bodů`);
  function tyden(j: number) { const e = $("#mailN"), t = textTydne(j); if (e.textContent !== t) e.textContent = t; }
  papiry.addEventListener("pointerover", (e) => {
    const b = (e.target as Element).closest<HTMLElement>(".pa");
    if (b && aktivni === S.rodice && e.pointerType === "mouse" && Number(b.dataset.pa) < 8) tyden(Number(b.dataset.pa));
  }, { signal });
  let odpocetId = 0;
  function odpocet() {
    cancelAnimationFrame(odpocetId);
    const b = $("#odpD"), n = dnyDoPrijimacek(trida), od = performance.now();
    if (klid || !n) { b.textContent = String(n); return; }
    const krok = (t: number) => {
      const e = Math.min(1, Math.max(0, (t - od) / 1100));
      b.textContent = String(Math.round(mezi(n + 48, n, 1 - (1 - e) ** 3)));
      if (e < 1) odpocetId = requestAnimationFrame(krok);
    };
    krok(od);
  }

  // ── cvičný test: tři ukázkové pokusy, body se dopočítávají ──
  let casFaze: number | undefined, fazeSamy = true, body = 0, bodyId = 0;
  const popisUlohy = (i: number) => `Úloha ${i + 1}, ${TEST[trida].temata[TEST[trida].ulohy[i][2]].toLowerCase()}`;
  function vyznam() {
    const u = TEST[trida].ulohy[vybrana];
    $("#vyznam").textContent = u ? `${popisUlohy(vybrana)}: ${bodyUlohy(spatne().has(vybrana) ? 0 : u[1], u[1])}` : "Růžové úlohy zatím nevyšly.";
  }
  function skore() {
    const chybne = spatne(), cil = TEST[trida].ulohy.reduce((a, u, i) => a + (chybne.has(i) ? 0 : u[1]), 0), z = body, od = performance.now(), b = $("#skore b");
    cancelAnimationFrame(bodyId);
    const krok = (t: number) => {
      const e = klid ? 1 : Math.min(1, Math.max(0, (t - od) / 600));
      body = Math.round(mezi(z, cil, nabeh(e)));
      b.textContent = String(body);
      if (e < 1) bodyId = requestAnimationFrame(krok);
    };
    krok(od);
  }
  function obsahFaze() {
    const chybne = spatne();
    $$("#faze button").forEach((b, i) => b.setAttribute("aria-pressed", String(i === faze)));
    TEST[trida].ulohy.forEach(([, z], i) => { const e = papir[i].querySelector("em")!; e.textContent = `${chybne.has(i) ? 0 : z}/${z}`; e.style.color = chybne.has(i) ? "#B03522" : "#1B8159"; });
    $("#mt").innerHTML = ztraty().map((t, j) => `<div class="po tn${j ? "" : " pr"}">${t.nazev}</div><div class="po te">${t.body ? (naMobilu() ? `chybí ${t.body} b.` : `chybí ${bodu(t.body)}`) : "v pořádku"}</div>`).join("");
    skore();
    vyznam();
  }
  function zmenFazi(n: number) {
    const pred = spatne();
    faze = n;
    const po = spatne();
    obsahFaze();
    zmer();
    papir.forEach((e, i) => { if (pred.has(i) !== po.has(i)) { e.classList.remove("flip"); void e.offsetWidth; e.classList.add("flip"); } });
  }
  function hrajFaze() {
    if (!fazeSamy || klid) return;
    window.clearTimeout(casFaze);
    const dal = () => { if (!fazeSamy || aktivni !== S.test || faze === 2) return; zmenFazi(faze + 1); casFaze = window.setTimeout(dal, 2300); };
    casFaze = window.setTimeout(dal, 1500);
  }

  // ── ovládání ──
  root.addEventListener("click", (e) => {
    const b = (e.target as Element).closest<HTMLElement>("button, a");
    if (!b) return;
    if (b instanceof HTMLAnchorElement) {
      const href = b.getAttribute("href") ?? "";
      if (e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      if (b.hasAttribute("data-start")) { e.preventDefault(); volby.jdi(href); }
      else if (href.length > 1 && href.startsWith("#")) { e.preventDefault(); root.querySelector(href)?.scrollIntoView({ behavior: klid ? "auto" : "smooth" }); }
      return;
    }
    priklad.klik(b);
    const D = b.dataset;
    if (b.parentElement?.id === "faze") { fazeSamy = false; zmenFazi([...b.parentElement.children].indexOf(b)); }
    if (D.pas) {
      const u = PAS[trida][Number(D.pas)], text = b.querySelector<HTMLElement>(".zn")!, ukazano = !!text.dataset.v;
      text.dataset.v = ukazano ? "" : "1";
      text.innerHTML = ukazano ? zadaniPasu(u) : `<span><small>Výsledek</small><b class="vy">${u.vysledek}</b></span>`;
    }
    if (D.pa) { if (aktivni === S.rodice) tyden(Number(D.pa)); else { fazeSamy = false; vybrana = Number(D.pa); vyznam(); } }
    if (D.ob) oblec(Number(D.ob), true);
  }, { signal });

  function postav() {
    const { ulohy } = TEST[trida];
    papir.forEach((e, i) => { const u = ulohy[i]; e.innerHTML = u ? `<div class="mi"><span>${i + 1}<em></em></span><b>${u[0]}</b></div>` : ""; });
    obsahFaze();
    priklad.nastav(trida);
    trenink.nahraj(trida);
    naplnObleky();
    zmer();
    aktivni = -1; // popisky papírů a přehrávání podle nové třídy
    window.clearTimeout(casPasu);
    casPasu = window.setTimeout(naplnPas, 60);
  }

  $("#krys").innerHTML = [[-215, -120], [-150, -225], [150, -225], [215, -120], [262, -10]].map(([x, y], i) =>
    `<svg class="gem" style="--x:${x}px;--y:${y}px;--r:${((i * 37) % 60) - 30}deg;--d:${0.5 + i * 0.12}s" viewBox="0 0 24 24"><path d="M6 4h12l4 6-10 11L2 10z" fill="#5B55D6"/><path d="M6 4l3 6h6l3-6M9 10l3 11 3-11M2 10h20" stroke="#CFCDFF" stroke-width="1.3" fill="none"/></svg>`).join("");
  postav();
  const rozmery = new ResizeObserver(() => {
    if (main.offsetWidth === sirka && Math.abs(main.offsetHeight - vyska) < 2) return;
    if (main.offsetWidth !== sirka) { sirka = main.offsetWidth; hned = true; obsahFaze(); naplnPas(); }
    zmer();
    trenink.srovnej();
    vyska = main.offsetHeight;
  });
  rozmery.observe(main);
  snimekId = requestAnimationFrame(snimek);
  // výpočet měří šířku písmen, po načtení písma se proto překreslí
  document.fonts.load(`500 46px ${getComputedStyle($("#mat")).fontFamily}`, "3x−").then(() => document.fonts.ready).then(() => { if (!signal.aborted) { priklad.prekresli(); zmer(); } }).catch(() => {});

  return {
    nastavTridu(t) { if (t === trida) return; trida = t; vybrana = -1; oblek = 1; postav(); },
    zrus() {
      konec.abort();
      cancelAnimationFrame(snimekId); cancelAnimationFrame(odpocetId); cancelAnimationFrame(bodyId);
      for (const c of [casObleku, casFaze, casPasu]) window.clearTimeout(c);
      rozmery.disconnect();
      trenink.zrus();
      priklad.zrus();
      papiry.replaceChildren();
    },
  };
}
