/**
 * Rozepsaný příklad v čele úvodu: čísla přejíždějí z řádku na řádek, šipky a svorky ukazují proč,
 * poslední výpočet dopočítá návštěvník. Kroky se přehrají samy, klepnutím si je návštěvník vezme do ruky.
 */
import type { Trida } from "@/types";
import { PRIKLAD, TEST } from "./obsah";
import { bodu, hledac, type Start } from "./spolecne";

const NS = "http://www.w3.org/2000/svg";
const MODRY = "#2E6DA4", CERVENY = "#C9402C", INKOUST = "#0D1B3E";
interface Kus { x: number; w: number; y: number; s: number }
interface Bod { x: number; y: number }

export interface Priklad {
  list: HTMLElement;
  vnitrek: HTMLElement;
  nastav(trida: Trida): void;
  /** Po načtení písma se šířky změní, výpočet se překreslí. */
  prekresli(): void;
  klik(b: HTMLElement): void;
  zrus(): void;
}

export function vytvorPriklad(papiry: HTMLElement, klid: boolean, start: Start, odpoved: (hodnota: number, spravne: boolean, trida: Trida) => void): Priklad {
  const list = document.createElement("div");
  list.id = "list";
  list.innerHTML = '<div id="vnitrek"><div class="hl"><span id="hlL"></span><span id="hlP"></span></div><svg id="mat" viewBox="0 0 540 364" role="img" aria-label="Postup řešení po krocích"></svg><p id="pozn" aria-live="polite"></p><div id="moz"></div><div id="kr"></div></div>';
  papiry.append(list);
  const { $, $$ } = hledac(list);
  let trida: Trida = 9, krok = 0, volba: number | null = null, samo = !klid, casovac: number | undefined;
  const posledni = () => PRIKLAD[trida].kroky.length - 1;
  const cislo = (n: number) => String(n).replace("-", "−");
  const tlacitkaMoznosti = () => PRIKLAD[trida].moznosti.map((v) => `<button type="button" data-v="${v}">${cislo(v)}</button>`).join("");

  function namaluj() {
    const svg = $<SVGSVGElement>("#mat");
    svg.innerHTML = `<defs>${[["m", MODRY], ["c", CERVENY]].map(([i, c]) => `<marker id="uv-sip-${i}" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="5.5" markerHeight="5.5" orient="auto-start-reverse"><path d="M0 0 10 5 0 10z" fill="${c}"/></marker>`).join("")}</defs>`;
    const el = <K extends keyof SVGElementTagNameMap>(typ: K, atr: Record<string, string | number>, kam: SVGElement): SVGElementTagNameMap[K] => {
      const e = document.createElementNS(NS, typ);
      for (const k in atr) e.setAttribute(k, String(atr[k]));
      kam.append(e);
      return e;
    };
    /** Kus výpočtu, který se ukáže od daného kroku. */
    const kus = (od: number) => el("g", { "data-od": od, class: "kus" }, svg);
    const barva = (c: "m" | "c") => (c === "m" ? MODRY : CERVENY);
    /** Řádek výpočtu; `zdroje` = odkud které číslo přijede (kusy řádku nad ním). */
    const radek = (y: number, casti: [number, string][], zdroje: Bod[] = [], velikost = 46) => {
      let x = 4;
      const kusy: Kus[] = [];
      for (const [od, text] of casti) {
        const g = kus(od);
        for (const t of text.split(" ")) {
          const znamenko = "−+·=".includes(t);
          if (znamenko) x += 10;
          const e = el("text", { x, y, "font-size": velikost, fill: INKOUST }, g);
          e.innerHTML = t.replace("x", '<tspan font-style="italic">x</tspan>');
          const w = e.getComputedTextLength(), z = zdroje[kusy.length];
          if (z) e.style.cssText = `--dx:${(z.x - x).toFixed(1)}px;--dy:${z.y - y}px`;
          kusy.push({ x, w, y, s: x + w / 2 });
          x += w + (znamenko ? 10 : 1.5);
        }
      }
      return { kusy, x };
    };
    const sipka = (od: number, a: Kus, b: Kus, vyska: number, c: "m" | "c") =>
      el("path", { d: `M${a.s} ${a.y - 39}Q${(a.s + b.s) / 2} ${a.y - 39 - vyska * 2} ${b.s} ${b.y - 38}`, fill: "none", stroke: barva(c), "stroke-width": 3, "marker-end": `url(#uv-sip-${c})`, pathLength: 1, class: "tah" }, kus(od));
    const podtrzeni = (od: number, a: Kus, b: Kus, c: "m" | "c") =>
      el("path", { d: `M${a.x} ${a.y + 11}H${b.x + b.w}`, stroke: barva(c), "stroke-width": 4, "stroke-linecap": "round", fill: "none", pathLength: 1, class: "tah" }, kus(od));
    const svorka = (od: number, a: Kus, b: Kus, text: string): Bod => {
      const y = a.y + 13, stred = (a.x + b.x + b.w) / 2;
      el("path", { d: `M${a.x} ${y}v9H${b.x + b.w}v-9`, stroke: MODRY, "stroke-width": 3, fill: "none", pathLength: 1, class: "tah" }, kus(od));
      el("text", { x: stred, y: y + 40, "font-size": 31, fill: MODRY, "text-anchor": "middle", "font-weight": 600 }, kus(od)).textContent = text;
      return { x: stred - 10, y: y + 40 };
    };
    const okenko = (od: number, x: number, y: number) => {
      const g = kus(od);
      el("rect", { id: "okno", x: x + 4, y: y - 40, width: 92, height: 54, rx: 7, fill: "#F1F4FB", stroke: INKOUST, "stroke-width": 2 }, g);
      el("text", { id: "vysl", x: x + 50, y: y - 1, "font-size": 40, "text-anchor": "middle", "font-weight": 600 }, g).textContent = "?";
    };
    if (trida === 9) {
      const a = radek(96, [[0, "3 ( x − 2 ) − 2 ( x + 1 ) = 5"]]).kusy;
      sipka(1, a[0], a[2], 14, "m"); sipka(1, a[0], a[4], 25, "m"); sipka(2, a[7], a[9], 14, "c"); sipka(2, a[7], a[11], 25, "c");
      const b = radek(188, [[1, "3x − 6"], [2, "− 2x − 2 = 5"]], [a[0], a[3], a[4], a[6], a[7], a[10], a[11], a[13], a[14]]).kusy;
      podtrzeni(3, b[0], b[0], "m"); podtrzeni(3, b[3], b[4], "m"); podtrzeni(3, b[1], b[2], "c"); podtrzeni(2, b[5], b[6], "c");
      const c = radek(268, [[3, "x − 8 = 5"]], [b[0], b[1], b[2], b[7], b[8]]).kusy;
      okenko(4, radek(344, [[4, "x ="]], [c[0], c[3]]).x, 344);
    } else {
      const a = radek(62, [[0, "60 − 6 · ( 3 + 5 )"]]).kusy, s1 = svorka(1, a[4], a[8], "8");
      const b = radek(184, [[1, "60 − 6 · 8"]], [a[0], a[1], a[2], a[3], s1]).kusy, s2 = svorka(2, b[2], b[4], "48");
      okenko(3, radek(312, [[2, "60 − 48 ="]], [b[0], b[1], s2]).x, 312);
    }
    dejKrok(krok);
  }

  function dejKrok(k: number) {
    krok = k;
    $$<SVGElement>("#mat .kus").forEach((g) => g.classList.toggle("je", Number(g.dataset.od) <= k));
    const p = PRIKLAD[trida], naKonci = k === posledni(), vyreseno = naKonci && volba === p.spravne, moznosti = $("#moz");
    if (vyreseno !== !!moznosti.querySelector(".tl")) {
      moznosti.innerHTML = vyreseno
        ? `<a class="tl" href="${start.href}" data-start data-track="uvod-priklad-pokracovat">${start.href === "/trenink" ? "Pokračovat v tréninku" : "Pokračovat dalším příkladem zdarma"}</a>`
        : tlacitkaMoznosti();
    }
    // výraz se uvnitř věty nezalomí
    $("#pozn").textContent = (naKonci && volba !== null ? p.reakce[volba] : p.kroky[k]).replace(/ ?([·+−:=]) (?=[\dx])/g, (m, z) => `${m[0] === " " ? "\u00a0" : ""}${z}\u00a0`);
    moznosti.style.visibility = naKonci ? "visible" : "hidden";
    $$("#moz [data-v]").forEach((b) => { b.className = volba !== null && Number(b.dataset.v) === volba ? (volba === p.spravne ? "ok" : "ne") : ""; });
    $$("#kr button").forEach((b, i) => b.setAttribute("aria-pressed", String(i + 1 === k)));
    const v = list.querySelector("#vysl");
    if (v) {
      const c = volba === null ? INKOUST : volba === p.spravne ? "#1B8159" : CERVENY;
      v.textContent = volba === null ? "?" : cislo(volba);
      v.setAttribute("fill", c);
      $("#okno").setAttribute("stroke", c);
    }
  }

  /** Kroky se rozepisují samy, jen když je příklad vidět. */
  function hraj() {
    window.clearTimeout(casovac);
    if (!samo) return;
    casovac = window.setTimeout(() => {
      if (!samo) return; // mezitím si příklad vzal do ruky návštěvník
      const q = $("#mat").getBoundingClientRect();
      if (!document.hidden && q.top + q.height * 0.55 < window.innerHeight && q.bottom > 80) dejKrok(krok + 1);
      if (krok < posledni()) hraj();
    }, krok ? 2300 : 700);
  }

  return {
    list, vnitrek: $("#vnitrek"),
    nastav(t) {
      trida = t; volba = null; samo = !klid; krok = klid ? posledni() : 0;
      const { hlavni, ulohy } = TEST[t];
      $("#hlL").textContent = `Úloha ${hlavni + 1}`;
      $("#hlP").textContent = `max. ${bodu(ulohy[hlavni][1])}`;
      $("#moz").innerHTML = tlacitkaMoznosti();
      $("#kr").innerHTML = PRIKLAD[t].kroky.slice(1).map((_, i) => `<button type="button" data-kr="${i + 1}">${i + 1}. krok</button>`).join("");
      namaluj();
      hraj();
    },
    prekresli: namaluj,
    klik(b) {
      if (b.dataset.kr) { samo = false; volba = null; dejKrok(Number(b.dataset.kr)); }
      if (b.dataset.v) {
        samo = false; volba = Number(b.dataset.v);
        odpoved(volba, volba === PRIKLAD[trida].spravne, trida);
        dejKrok(posledni());
      }
    },
    zrus() { window.clearTimeout(casovac); list.remove(); },
  };
}
