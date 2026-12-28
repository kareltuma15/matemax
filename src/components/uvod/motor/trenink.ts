/**
 * „Takhle vypadá trénink“: pět telefonů vedle sebe, přehrávají se zleva doprava (asi 22 s). Úlohy, texty i kresby
 * jsou skutečné (src/data/uvod/ukazky.json), vzhled podle karty úlohy v appce. Klepnutím si návštěvník telefon
 * převezme a může příklad sám dořešit.
 */
import type { Trida } from "@/types";
import ukazkyDat from "@/data/uvod/ukazky.json";
import { hledac, type Start } from "./spolecne";

interface Otazka { text: string; ok: string; chyba: string; moznosti: { text: string; ok: boolean }[] }
interface Krok { text: string; otazka: Otazka | null; pred: string | null; snimky: string[]; radky: { vypocet: string; poznamka: string }[]; dopocitej: boolean }
interface Ukazka {
  id: string; tema: string; dovednost: string; hvezdy: number; zadani: string; odpoved: string; vyraz: { pokyn: string; vyraz: string } | null;
  pozor: string; rada: string; dovednosti: { nazev: string; popis: string; tahle: boolean }[]; kroky: Krok[];
}
const UKAZKY = ukazkyDat as unknown as Record<Trida, Ukazka[]>;

/** Co je na displeji telefonu. */
interface Displej { vyber: boolean; krok: number; odpoved: number | null; hotovo: boolean; psano: string; chyba: boolean }
const ZACATEK: Displej = { vyber: false, krok: -1, odpoved: null, hotovo: false, psano: "", chyba: false };

const JMENA: Record<Trida, string[]> = { 9: ["Rovnice", "Slovní úloha", "Výrazy"], 5: ["Počítání", "Slovní úloha", "Zlomky"] };
const MOMENTY = [
  ["Vybere si, co chce procvičit", "Každé téma je rozdělené na menší dovednosti. Úlohy se přizpůsobí tomu, jak mu jdou."],
  ["Neví? Otevře si nápovědu", "Hexík ukáže, kam se dívat, a pak přidává krok po kroku. Nic naráz."],
  ["Splete se a hned ví proč", "Na místa, kde se často chybuje, se appka zeptá. Špatná odpověď dostane vysvětlení."],
  ["Postup zůstane před očima", "U každého řádku je poznámka, co se v něm stalo."],
  ["Poslední výpočet udělá samo", "Za správný výsledek jsou krystaly. Kdo si nechá ukázat celé řešení, nedostane nic."],
] as const;

type Nalada = "" | "premysli" | "ano" | "pozor";
const oci = (a: number, b: number) => `<g class="oci">${[18, 30].map((x) => `<circle cx="${x}" cy="21" r="3.8" fill="#fff"/><circle cx="${x + a}" cy="${21 + b}" r="1.9" fill="#0D1B3E"/>`).join("")}</g>`;
const tah = (d: string) => `<path d="${d}" stroke="#fff" stroke-width="2.6" fill="none" stroke-linecap="round"/>`;
const OBLICEJ: Record<Nalada, string> = {
  "": oci(0.8, 0.8) + tah("M17 30q7 5 14 0"),
  premysli: oci(1, -1.6) + tah("M20 32h8") + tah("M27 14.5q4-2 7 1"),
  ano: oci(0.8, 0.8) + tah("M16 29q8 8 16 0"),
  pozor: oci(0.8, 0.8) + tah("M19 32q5-2 10 0") + tah("M14 16l7-1.5M34 16l-7-1.5"),
};
const hexik = (n: Nalada) => `<svg class="hx" width="46" height="46" viewBox="0 0 48 48" aria-hidden="true"><path d="M24 2l19 11v22L24 46 5 35V13z" fill="#5B55D6" stroke="#5B55D6" stroke-width="4" stroke-linejoin="round"/>${OBLICEJ[n]}</svg>`;
const KRYSTAL = '<svg class="gem" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 4h12l4 6-10 11L2 10z" fill="#5B55D6"/><path d="M6 4l3 6h6l3-6M9 10l3 11 3-11M2 10h20" stroke="#B9B6FF" stroke-width="1.3" fill="none"/></svg>';

const srovnatelne = (s: string) => s.toLowerCase().replace(/<[^>]+>/g, "").replace(/\s/g, "").replace(/^x=/, "").replace(/[−–]/g, "-").replace(/²|\^2/g, "2");
const kNapsani = (s: string) => s.replace(/<[^>]+>/g, "").replace(/^x = /, "");

export interface Trenink { nahraj(t: Trida): void; srovnej(): void; zrus(): void }

export function vytvorTrenink(root: HTMLElement, klid: boolean, start: Start, signal: AbortSignal, poPosunu: () => void): Trenink {
  const { $, $$ } = hledac(root), pas = $("#pasT"), seznam = $("#mom"), volbaUlohy = $("#ukol"), hrat = $("#hrat");
  let trida: Trida = 9, uloha = 0, moment = 0;
  /** auto = ukázka jede sama dál, bezi = právě se přehrává telefon, ziva = telefon si převzal návštěvník. */
  let auto = !klid, bezi = false, ziva = false, vidim = false;
  let casovace: number[] = [], kresleni: number | undefined, posunDo = 0;
  const stav: Displej[] = [];

  const U = () => UKAZKY[trida][uloha];
  const polozky = () => $$("#mom > li"), obsah = (m: number) => $$("#mom .obsah")[m];
  const za = (ms: number, f: () => void) => { casovace.push(window.setTimeout(f, klid ? 0 : ms)); };
  const stop = () => { casovace.forEach((c) => window.clearTimeout(c)); casovace = []; window.clearTimeout(kresleni); bezi = false; };
  const posledniKrok = () => U().kroky.findIndex((k) => k.dopocitej), krokSOtazkou = () => U().kroky.findIndex((k) => k.otazka);
  const spatnaMoznost = (o: Otazka) => o.moznosti.findIndex((m) => !m.ok), spravna = (k: Krok) => (k.otazka ? k.otazka.moznosti.findIndex((m) => m.ok) : null);

  /** Posune obsah displeje tak, aby bylo vidět to, na co se právě kliká. */
  function dorovnej(m: number) {
    const o = obsah(m);
    if (!o?.parentElement) return;
    const f = o.querySelector<HTMLElement>(".fokus"), v = o.parentElement.clientHeight;
    const y = f ? Math.max(0, Math.min(o.offsetHeight - v, f.offsetTop + f.offsetHeight + 18 - v)) : 0;
    o.style.transform = `translateY(${-y}px)`;
  }
  /** Stopa prstu na tlačítku, které ukázka „mačká“. */
  function klepni(sel: string) {
    const e = obsah(moment)?.querySelector(sel);
    if (!e || klid) return;
    const prst = document.createElement("i");
    prst.className = "prst";
    e.append(prst);
  }

  /** Obrázky kroku za sebou; řádek výpočtu přibude s posledním. */
  function kresli(m: number, k: Krok, odpoved: number | null) {
    const b = obsah(m).querySelector<HTMLElement>(".platno-obraz");
    if (!b) return;
    window.clearTimeout(kresleni);
    const ceka = !!k.otazka && odpoved === null;
    const snimky = ceka ? [k.pred ?? k.snimky[0]] : klid || m !== moment || (!bezi && !ziva) ? [k.snimky[k.snimky.length - 1]] : k.snimky;
    let i = 0;
    const dal = () => {
      if (!b.isConnected) return;
      b.innerHTML = snimky[i++];
      if (i < snimky.length) kresleni = window.setTimeout(dal, 1500);
      else if (!ceka) obsah(m).querySelectorAll(".ted").forEach((e) => e.classList.add("je"));
      dorovnej(m);
    };
    dal();
  }

  const vyberDovednosti = (u: Ukazka) => `<div class="vh"><span class="vi">${hexik("")}</span><div><h3>${u.tema}</h3><p>Vyber, co chceš procvičit. Úlohy se přizpůsobí tomu, jak ti jdou.</p></div></div>`
    + u.dovednosti.map((d, i) => `<button type="button" class="dv1 ${d.tahle ? "cil" : ""}" data-t="${d.tahle ? "zacni" : "nic"}"><i>${i + 1}</i><span><b>${d.nazev}</b><small>${d.popis}</small><em><u style="width:${d.tahle ? 34 : [62, 18, 45, 8, 27][i % 5]}%"></u></em></span></button>`).join("");

  function vykresli(m: number) {
    const u = U(), s = stav[m], o = obsah(m);
    if (!o) return;
    if (s.vyber) { o.innerHTML = vyberDovednosti(u); dorovnej(m); return; }
    const k = s.krok >= 0 ? u.kroky[s.krok] : null, q = k?.otazka ?? null, ceka = !!q && s.odpoved === null, ok = !!q && s.odpoved !== null && q.moznosti[s.odpoved].ok;
    const zodpovezeno = !!q && s.odpoved !== null;
    const radky = k ? u.kroky.slice(0, s.krok + 1).flatMap((x, j) => x.radky.map((r) => ({ ...r, ted: j === s.krok }))).filter((r) => !(ceka && r.ted)).slice(-4) : [];
    const bublina = !k ? "" : ceka ? `${k.text} <b>${q!.text}</b>` : zodpovezeno ? (ok ? `<b>Správně.</b> ${q!.ok}` : `<b>Pozor.</b> ${q!.chyba}`) : k.text;
    const nalada: Nalada = ceka ? "premysli" : zodpovezeno ? (ok ? "ano" : "pozor") : k?.dopocitej ? "premysli" : "";

    const hlava = `<div class="hu"><span>3 / 10</span><em><u style="width:${s.hotovo ? 40 : 30}%"></u></em></div><div class="st"><span>${u.tema}, ${u.dovednost.toLowerCase()}</span><b aria-label="obtížnost ${u.hvezdy} ze 3">${"★".repeat(u.hvezdy)}</b></div>`;
    const zadani = k && u.vyraz ? `<div class="platno-zadani"><small>${u.vyraz.pokyn}</small><b>${u.vyraz.vyraz}</b></div>` : `<p class="za ${k ? "zl1" : ""}">${u.zadani}</p>`;
    const napoveda = !k || s.hotovo ? "" : `<div class="nh"><b>Nápověda</b><span>${KRYSTAL}${s.krok < 2 ? "plná odměna" : "poloviční odměna"}</span></div><div class="platno-obraz"></div>`
      + `<ul class="platno-radky">${radky.map((r) => `<li class="${r.ted ? "ted" : ""}"><span>${r.vypocet}</span><i>${r.poznamka}</i></li>`).join("")}</ul>`
      + `<div class="bu">${hexik(nalada)}<p class="platno-bublina" data-nalada="${zodpovezeno ? nalada : ""}">${bublina}</p></div>`
      + (q ? `<div class="mo ${!k.dopocitej && ceka ? "fokus" : ""}">${q.moznosti.map((x, i) => `<button type="button" class="platno-moznost" data-t="moz" data-i="${i}" ${zodpovezeno ? "disabled" : ""} data-stav="${!zodpovezeno ? "" : x.ok ? "ok" : i === s.odpoved ? "ne" : ""}">${x.text}</button>`).join("")}</div>` : "")
      + (k.dopocitej ? "" : `<div class="na ${ceka ? "" : "fokus"}"><button type="button" data-t="zpet" ${s.krok ? "" : "disabled"}>Zpět</button><em><u style="width:${((s.krok + 1) / (posledniKrok() + 1)) * 100}%"></u></em><button type="button" class="dal" data-t="dal" ${ceka ? "disabled" : ""}>Další krok</button></div>`);
    const pokracovat = ziva
      ? `<a class="pok" href="${start.href}" data-start data-track="uvod-trenink-pokracovat">${start.href === "/trenink" ? "Pokračovat v tréninku" : "Pokračovat zdarma"}</a><button type="button" class="nb fokus" data-t="dalsi">Další ukázka</button>`
      : '<button type="button" class="pok" data-t="dalsi">Další příklad</button>';
    const konecUlohy = s.hotovo
      ? `<div class="vys ${ziva ? "" : "fokus"}"><b>Správně!</b><p>Výsledek: <b>${u.odpoved}</b></p><p><b>Na co si dát pozor:</b> ${u.pozor}</p><span class="kry">${KRYSTAL}<b>krystaly za správnou odpověď</b></span></div>${pokracovat}`
      : `<div class="odp ${!k || k.dopocitej ? "fokus" : ""}"><input class="vst" name="ukazka-odpoved" aria-label="Tvoje odpověď" placeholder="Tvoje odpověď" autocomplete="off">${s.chyba ? `<p class="chy">${u.rada}</p>` : ""}<button type="button" class="zk" data-t="zkontroluj" ${s.psano ? "" : "disabled"}>Zkontrolovat</button>${k ? "" : '<button type="button" class="nb" data-t="napoveda">Nápověda po krocích</button>'}</div>`;
    o.innerHTML = hlava + zadani + napoveda + konecUlohy;
    const vstup = o.querySelector<HTMLInputElement>(".vst");
    if (vstup) vstup.value = s.psano;
    if (k && !s.hotovo) kresli(m, k, s.odpoved);
    dorovnej(m);
  }
  const zmen = (z: Partial<Displej>, m = moment) => { stav[m] = { ...stav[m], ...z }; vykresli(m); };

  function hotovo() {
    zmen({ hotovo: true, chyba: false });
    if (klid) return;
    const v = obsah(moment).querySelector(".vys");
    for (let i = 0; i < 9; i++) {
      const g = document.createElement("span");
      g.className = "let";
      g.innerHTML = KRYSTAL;
      g.style.cssText = `--x:${(i - 4) * 30}px;--y:${-90 - ((i * 53) % 70)}px;--r:${((i * 71) % 120) - 60}deg;animation-delay:${i * 0.05}s`;
      v?.append(g);
    }
  }

  /** Jak telefon vypadá, když na něm přehrávání skončí. Tak stojí všechny, dokud na ně nepřijde řada. */
  function konecny(m: number): Displej {
    const q = krokSOtazkou(), p = posledniKrok(), kroky = U().kroky, tri = Math.max(Math.min(p, q + 1), p - 1);
    if (m === 0) return { ...ZACATEK, vyber: true };
    if (m === 1) return { ...ZACATEK, krok: 0 };
    if (m === 2) return { ...ZACATEK, krok: q, odpoved: spatnaMoznost(kroky[q].otazka!) };
    if (m === 3) return { ...ZACATEK, krok: tri, odpoved: spravna(kroky[tri]) };
    return { ...ZACATEK, krok: p, hotovo: true };
  }
  function naStred(m: number, ihned = false) {
    const l = polozky()[m];
    if (!l) return;
    posunDo = performance.now() + (ihned ? 150 : 900);
    pas.scrollTo({ left: l.offsetLeft - (pas.clientWidth - l.offsetWidth) / 2, behavior: ihned || klid ? "auto" : "smooth" });
  }
  function oznac(m: number) {
    if (m !== moment && stav[moment] && !ziva) { const b = moment; stav[b] = konecny(b); moment = m; vykresli(b); }
    moment = m;
    polozky().forEach((l, i) => { l.classList.toggle("je", i === m); l.classList.toggle("byl", i < m); });
  }
  const cary = () => $$("#mom .ca i");
  const zastavCary = () => cary().forEach((c) => { c.style.animation = "none"; });
  const popisHrat = () => { hrat.textContent = bezi || (auto && !klid) ? "Pozastavit" : "Přehrát od začátku"; };

  /** Přehraje jeden telefon; když běží celá ukázka, po něm přejde na další. */
  function prehraj(m: number) {
    stop();
    ziva = false;
    oznac(m);
    bezi = !klid;
    naStred(m);
    if (klid) { stav[m] = konecny(m); vykresli(m); popisHrat(); return; }
    const q = krokSOtazkou(), p = posledniKrok(), kroky = U().kroky;
    let trva = 0;
    if (m === 0) { stav[0] = { ...ZACATEK, vyber: true }; vykresli(0); za(1300, () => klepni(".cil")); trva = 2000; }
    if (m === 1) { stav[1] = { ...ZACATEK }; vykresli(1); za(1000, () => klepni(".nb")); za(1500, () => zmen({ krok: 0 })); trva = 4700; }
    if (m === 2) {
      const spatna = spatnaMoznost(kroky[q].otazka!);
      stav[2] = { ...ZACATEK, krok: q }; vykresli(2);
      za(1700, () => klepni(`[data-i="${spatna}"]`)); za(2250, () => zmen({ odpoved: spatna })); trva = 5600;
    }
    if (m === 3) {
      let i = Math.min(p, Math.max(q + 1, p - 2));
      for (const d = Math.max(i, p - 1); i <= d; i++) {
        const j = i, k = kroky[j];
        za(trva, () => { stav[3] = { ...ZACATEK, krok: j, odpoved: spravna(k) }; vykresli(3); });
        trva += 900 + k.snimky.length * 1500;
      }
    }
    if (m === 4) {
      stav[4] = { ...ZACATEK, krok: p }; vykresli(4);
      const text = kNapsani(U().odpoved), dopsano = 1000 + text.length * 110;
      [...text].forEach((_, i) => za(800 + i * 110, () => {
        stav[4].psano = text.slice(0, i + 1);
        const v = obsah(4).querySelector<HTMLInputElement>(".vst"), b = obsah(4).querySelector<HTMLButtonElement>(".zk");
        if (v) v.value = stav[4].psano;
        if (b) b.disabled = false;
      }));
      za(dopsano, () => klepni(".zk")); za(dopsano + 500, hotovo); trva = dopsano + 900;
    }
    const cara = cary()[m];
    cara.style.animation = "none";
    void cara.offsetWidth;
    cara.style.animation = `uv-cara ${trva}ms linear both`;
    popisHrat();
    za(trva, () => { bezi = false; if (m < 4 && auto) prehraj(m + 1); else { auto = false; popisHrat(); } });
  }
  function zkontroluj() {
    const v = obsah(moment).querySelector<HTMLInputElement>(".vst")?.value ?? "";
    if (!srovnatelne(v)) return;
    if (srovnatelne(v) === srovnatelne(U().odpoved)) hotovo(); else zmen({ psano: v, chyba: true });
  }
  /** Návštěvník sáhl do telefonu: ukázka se zastaví a telefon je jeho. */
  function prevezmi(m: number) {
    if (m !== moment) { stop(); ziva = true; const b = moment; moment = m; stav[b] = konecny(b); vykresli(b); oznac(m); naStred(m); }
    stop();
    auto = false;
    ziva = true;
    zastavCary();
    popisHrat();
  }
  function vse() { for (let i = 0; i < MOMENTY.length; i++) { stav[i] = konecny(i); vykresli(i); } }
  function vyberUlohu(i: number) {
    stop();
    uloha = i;
    [...volbaUlohy.children].forEach((b, j) => b.setAttribute("aria-pressed", String(j === i)));
    vse();
    auto = !klid;
    prehraj(0);
  }

  // ── ovládání ──
  root.addEventListener("click", (e) => {
    const b = (e.target as Element).closest<HTMLElement>("[data-t], [data-u], [data-mom], #hrat");
    if (!b) return;
    if (b.dataset.u) return vyberUlohu(Number(b.dataset.u));
    if (b === hrat) {
      if (bezi || (auto && !klid)) { stop(); auto = false; cary().forEach((c) => { c.style.animationPlayState = "paused"; }); popisHrat(); }
      else { auto = !klid; vse(); prehraj(0); }
      return;
    }
    if (b.dataset.mom) { auto = false; return prehraj(Number(b.dataset.mom)); }
    const m = Number(b.closest<HTMLElement>("#mom > li")!.dataset.m), pred = stav[m].krok;
    prevezmi(m);
    const k = stav[m].krok >= 0 || pred < 0 ? stav[m].krok : pred;
    switch (b.dataset.t) {
      case "zacni": prevezmi(1); return zmen({ ...ZACATEK }, 1);
      case "napoveda": return zmen({ krok: 0, odpoved: null, chyba: false });
      case "moz": return zmen({ odpoved: Number(b.dataset.i) });
      case "dal": return zmen({ krok: Math.min(posledniKrok(), k + 1), odpoved: null });
      case "zpet": return zmen({ krok: Math.max(0, k - 1), odpoved: null });
      case "zkontroluj": return zkontroluj();
      case "dalsi": return vyberUlohu((uloha + 1) % UKAZKY[trida].length);
    }
  }, { signal });
  const jeVstup = (e: Event): e is Event & { target: HTMLInputElement } => e.target instanceof HTMLInputElement && e.target.matches(".vst");
  root.addEventListener("input", (e) => { if (jeVstup(e)) { stav[moment].psano = e.target.value; obsah(moment).querySelector<HTMLButtonElement>(".zk")!.disabled = !e.target.value.trim(); } }, { signal });
  root.addEventListener("keydown", (e) => { if (jeVstup(e) && e.key === "Enter") zkontroluj(); }, { signal });
  root.addEventListener("focusin", (e) => { if (jeVstup(e)) prevezmi(Number(e.target.closest<HTMLElement>("#mom > li")!.dataset.m)); }, { signal });

  // tah prstem do stran: ukázka přestane sama jezdit a přehraje se telefon, na kterém pás zastaví
  let poTahu: number | undefined, prstem = false;
  pas.addEventListener("touchstart", () => { prstem = true; posunDo = 0; }, { signal, passive: true });
  pas.addEventListener("scroll", () => {
    poPosunu();
    if (performance.now() < posunDo) return;
    if (prstem && bezi) { stop(); auto = false; zastavCary(); popisHrat(); }
    window.clearTimeout(poTahu);
    poTahu = window.setTimeout(() => {
      if (performance.now() < posunDo || !prstem) return;
      prstem = false;
      if (window.innerWidth > 860) return;
      const stred = pas.scrollLeft + pas.clientWidth / 2, dal = polozky().map((l) => Math.abs(l.offsetLeft + l.offsetWidth / 2 - stred)), n = dal.indexOf(Math.min(...dal));
      if (n !== moment) { auto = false; prehraj(n); } else { stav[moment] = konecny(moment); vykresli(moment); }
    }, 160);
  }, { signal, passive: true });
  const videt = new IntersectionObserver(([e]) => {
    const v = e.intersectionRatio >= 0.4;
    if (v === vidim) return;
    vidim = v;
    if (v) { if (auto && !bezi) prehraj(moment); }
    else if (bezi) { stop(); if (!auto) { stav[moment] = konecny(moment); vykresli(moment); popisHrat(); } }
  }, { threshold: [0, 0.4, 0.8] });
  videt.observe(pas);

  return {
    nahraj(t) {
      stop();
      trida = t; uloha = 0; moment = 0; auto = !klid; ziva = false;
      volbaUlohy.innerHTML = JMENA[t].map((n, i) => `<button type="button" data-u="${i}" data-track="uvod-trenink-uloha" aria-pressed="${!i}">${n}</button>`).join("");
      seznam.innerHTML = MOMENTY.map(([h, p], i) => `<li data-m="${i}"><div class="ca"><i></i></div><button type="button" data-mom="${i}" aria-label="Přehrát: ${h}"><b>${h}</b><span>${p}</span></button><div class="tel"><div class="disp"><div class="obsah"></div></div></div></li>`).join("");
      vse();
      oznac(0);
      pas.scrollLeft = 0;
      popisHrat();
      if (vidim && auto) prehraj(0);
    },
    srovnej() { for (let i = 0; i < MOMENTY.length; i++) dorovnej(i); naStred(moment, true); },
    zrus() { stop(); window.clearTimeout(poTahu); videt.disconnect(); volbaUlohy.replaceChildren(); seznam.replaceChildren(); },
  };
}
