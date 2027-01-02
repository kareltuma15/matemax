import type { ReportData } from "./report-rodice";
import { BODY_TEMAT } from "./odhad-vypocet";
import { temaLabel } from "@/types";

/** Ukázková data pondělního přehledu rodičům (stránka /report-preview a náhled v adminu). */
export function ukazkaReportu(trida: 5 | 9, varianta: "data" | "prvni" | "bez"): ReportData {
  const pomer: Record<string, number> = trida === 9
    ? { zlomky: 0.82, vyrazy: 0.6, rovnice: 0.48, geometrie: 0.35, slovni_ulohy: 0.3, grafy_logika: 0.7, konstrukce: 0.1, uhly: 0.45 }
    : { p5_pocitani: 0.8, p5_jednotky: 0.55, p5_slovni: 0.35, p5_zlomky: 0.5, p5_obsah: 0.4, p5_telesa: 0.2, p5_rysovani: 0.3, p5_grafy: 0.65 };
  const temata = Object.entries(BODY_TEMAT[trida]).map(([tema, max]) => ({ tema, label: temaLabel(tema), max, body: Math.round(max * pomer[tema] * 10) / 10 }));
  const celkem = Math.round(temata.reduce((a, t) => a + t.body, 0));
  const rezerva = [...temata].sort((a, b) => (b.max - b.body) - (a.max - a.body))[0];
  const tydny = varianta === "data" ? [14, 15, 17, 17, 19, 21].map((b, i) => ({ d: `2026-${i < 2 ? "10" : "11"}-${String([19, 26, 2, 9, 16, 23][i]).padStart(2, "0")}`, b })) : [];
  return {
    childName: trida === 9 ? "Tomáš" : "Ema",
    weekDate: "16. listopadu 2026",
    weekTotal: varianta === "bez" ? 0 : 47,
    lastWeekTotal: varianta === "bez" ? 0 : 38,
    streak: varianta === "bez" ? 0 : 5,
    accuracy: varianta === "bez" ? null : 72,
    odmeny: varianta === "bez" ? null : { dnyTreninku: 5, mise: 9, truhly: 3, krystaly: 420, odmen: 6 },
    odhad: {
      trida, celkem, max: 50, bezDat: varianta === "bez", cil: varianta === "data" ? 32 : null, temata,
      nejvicBodu: { label: rezerva.label, chybi: Math.round(rezerva.max - rezerva.body) },
      tydny, zmena: varianta === "data" ? celkem - 21 : null,
    },
  };
}
