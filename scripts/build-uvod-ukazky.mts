/**
 * Ukázky na úvodní stránce (src/data/uvod/*.json) ze skutečných úloh, nápověd a kreseb appky.
 * Spustit po změně některé z vybraných úloh nebo jejich nápovědy:  npx tsx scripts/build-uvod-ukazky.mts
 * Že data sedí s databází, hlídá e2e/uvod.spec.ts.
 *
 *  - ukazky.json: tři úlohy pro každou třídu do pěti telefonů „Takhle vypadá trénink“ (kroky nápovědy s plátnem),
 *  - pas.json: úlohy s obrázkem do pohyblivého pásu pod úvodem.
 */
import fs from "node:fs";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { examples, examples5 } from "../src/data/examples";
import { scenarUlohy, poradiMoznosti } from "../src/lib/platno";
import { DOVEDNOSTI, dovednostUlohy } from "../src/lib/dovednosti";
import * as Diagramy from "../src/components/DiagramView";
import { TEMA_LABELS } from "../src/types";

type Uloha = (typeof examples)[number];
const VSE = [...examples, ...examples5] as Uloha[];
const najdi = (id: string): Uloha => {
  const e = VSE.find((x) => x.id === id);
  if (!e) throw new Error(`Úloha ${id} v databázi není (nebo je mimo trénink).`);
  return e;
};

const TELEFONY = { 9: ["SES_ROV_07", "G05_30", "SES_VYR_10"], 5: ["P5_POC_28", "P5_SLO_25", "P5_ZLO_20"] } as const;
const PAS = {
  9: ["UHL_D1", "TEL_1", "G05_01", "SLO_3", "GEO_L1", "G05_19", "UHL_M1", "G05_15", "SOU2_33"],
  5: ["P5_GRA_02", "P5_TEL_05", "P5_G03_06", "P5_OBS_04", "P5_GRA_09", "P5_POC_43", "P5_OBS_11", "P5_ZLO_18"],
} as const;

/** Krátké názvy témat na kartičky v pásu. */
const KRATCE: Record<string, string> = {
  zlomky: "Zlomky", grafy_logika: "Grafy", p5_grafy: "Grafy a vzory", p5_telesa: "Tělesa", p5_pocitani: "Počítání", p5_obsah: "Obvod a obsah", p5_zlomky: "Zlomky",
};

/** Šířky znaků DM Sans 700 při 100 px (v appce je měří plátno prohlížeče). */
const SIRKY = JSON.parse(fs.readFileSync("scripts/lib/dm-sans-sirky.json", "utf8")) as Record<string, number>;
const merit = (text: string, velikost: number) => [...text].reduce((a, z) => a + (SIRKY[z] ?? 58), 0) * velikost / 100;

const zlomek = (a: string, b: string) => `<span class="zl"><span>${a}</span><span>${b}</span></span>`;
const text = (s: string) => s.replace(/\\left|\\right/g, "").replace(/\\d?frac\{([^}]*)\}\{([^}]*)\}/g, (_, a, b) => zlomek(a, b))
  .replace(/\\cdot/g, "·").replace(/\\times/g, "×").replace(/\$/g, "").replace(/-/g, "−");

function telefon(id: string) {
  const e = najdi(id), s = scenarUlohy(e);
  if (!s) throw new Error(`Úloha ${id} nemá nápovědu s plátnem.`);
  const klic = dovednostUlohy(e), dovednosti = DOVEDNOSTI[e.tema as keyof typeof DOVEDNOSTI];
  return {
    id, tema: TEMA_LABELS[e.tema], dovednost: dovednosti.find((d) => d.klic === klic)!.nazev, hvezdy: e.obtiznost,
    zadani: text(e.zadani), odpoved: text(String(e.odpoved)), vyraz: s.zadani ?? null, pozor: s.pozor, rada: s.rada,
    dovednosti: dovednosti.map((d) => ({ nazev: d.nazev, popis: d.popis, tahle: d.klic === klic })),
    kroky: s.kroky.map((k, i) => ({
      text: k.text,
      otazka: k.otazka ? {
        text: k.otazka.otazka, ok: k.otazka.ok, chyba: k.otazka.chyba,
        moznosti: poradiMoznosti(id, i, k.otazka.moznosti.length).map((j) => ({ text: k.otazka!.moznosti[j], ok: j === 0 })),
      } : null,
      pred: k.pred ? k.pred(merit) : null,
      snimky: k.snimky.map((f) => f(merit)),
      radky: (k.radky ?? []).map((r) => ({ vypocet: r.vypocet, poznamka: r.poznamka ?? "" })),
      dopocitej: !!k.dopocitej,
    })),
  };
}

// tsx obaluje výchozí export (default.default)
type Modul = { default?: unknown };
const vychozi = (Diagramy as Modul).default;
const Diagram = ((vychozi as Modul)?.default ?? vychozi) as React.ComponentType<{ diagram: unknown }>;
let poradi = 0;
function kartaPasu(id: string) {
  const e = najdi(id), im = e.image!, diagram = (im as { diagram?: unknown }).diagram;
  const zdroj = im.kind === "static" ? fs.readFileSync("public" + im.url, "utf8")
    : renderToStaticMarkup(createElement(Diagram, { diagram }));
  const svg = zdroj.match(/<svg[\s\S]*<\/svg>/)?.[0];
  if (!svg) throw new Error(`Úloha ${id} nemá kresbu.`);
  const n = ++poradi; // id uvnitř kreseb (šipky, vzory) musí být na stránce jedinečná
  return {
    id, tema: KRATCE[e.tema] ?? TEMA_LABELS[e.tema], zadani: text(e.zadani.replace(" (viz obrázek)", "")), vysledek: String(e.odpoved),
    kresba: svg.replace(/<title>[\s\S]*?<\/title>/g, "").replace(/\n\s*/g, " ").replace(/id="([^"]+)"/g, `id="uv${n}$1"`).replace(/url\(#([^)]+)\)/g, `url(#uv${n}$1)`),
  };
}

const zapis = (soubor: string, data: unknown) => { fs.writeFileSync(`src/data/uvod/${soubor}`, JSON.stringify(data) + "\n"); console.log(soubor, fs.statSync(`src/data/uvod/${soubor}`).size, "B"); };
zapis("ukazky.json", { 9: TELEFONY[9].map(telefon), 5: TELEFONY[5].map(telefon) });
zapis("pas.json", { 9: PAS[9].map(kartaPasu), 5: PAS[5].map(kartaPasu) });
