import { test, expect } from "@playwright/test";
import { examples } from "../src/data/examples";
import { maVicOdpovedi } from "../src/data/druh-ulohy";
import type { DBExample } from "../src/types";

/**
 * Úloha s jedním políčkem smí mít jen jednu odpověď, kterou jde napsat jediným způsobem (Karel 30. 12. 2026).
 * Dva údaje („Honza 21, bratr 7“) patří do podúloh, slovní odpověď do nabídky A–E.
 */
const psana = (e: DBExample) => !e.moznosti?.length && !e.kroky_volby?.length && !e.porovnani && !e.konstrukce_scena && !maVicOdpovedi(e);
const C = String.raw`[−-]?\d[\d ]*(?:,\d+)?`;
const TVARY: [string, RegExp][] = [
  ["číslo, zlomek nebo smíšené číslo s jednotkou", new RegExp(String.raw`^(?:[A-Za-zα-ω?]\s*=\s*)?(?:${C}(?: \d+\/\d+)?|[−-]?\d+\/\d+)\s*(?:%|°|°C|[\p{L}²³]+(?:\/[\p{L}²³]+)?\.?)?$`, "u")],
  ["čas", /^\d{1,2}:\d{2}$/],
  ["poměr", /^\d+ ?: ?\d+$/],
  ["úhel s minutami", /^\d+°\d+′$/],
  ["výraz s proměnnou", /^(?=.*[a-z])(?!.*[a-z]{2})(?!.*\d\s+[a-z]\s+\d)[\da-z²³+−\-/(),\s]+$/],
];
const cista = (s: string) => s.replace(/\$/g, "").replace(/\\d?frac\{(\d+)\}\{(\d+)\}/g, " $1/$2").trim();
const jednoznacna = (odpoved: string) => TVARY.some(([, re]) => re.test(cista(odpoved)));

test("psaná odpověď je vždy jedna a jednoznačná", () => {
  const zle = examples.filter(psana).filter((e) => !jednoznacna(e.odpoved)).map((e) => `${e.id}: ${e.odpoved}`);
  expect(zle, `Víc údajů dej do podúloh, slova do nabídky A–E: ${zle.join(" | ")}`).toEqual([]);
});

test("pravidlo pozná odpověď se dvěma údaji i slovní odpověď", () => {
  for (const o of ["Honza 21, bratr 7", "9 a 45", "12 let a 3 roky", "o 5 více", "trojúhelník", "ano", "x = 2, y = 3", "8 nebo 9", "5 kg 200 g"]) expect(jednoznacna(o), o).toBe(false);
  for (const o of ["12", "1 200 Kč", "−3,5", "3/4", "2 1/2 h", "80 km/h", "11:00", "3 : 4", "60°15′", "3k(3k − 2)", "65°", "15 cm²", "$\\frac{3}{4}$"]) expect(jednoznacna(o), o).toBe(true);
});
