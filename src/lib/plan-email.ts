/** Plán do přijímaček připravený pro pondělní e-mail rodičům: jen hotové názvy, barvy a počty (šablona sama nic nepočítá). */
import { nazevDruhu, type Plan, type Tyden } from "./plan-prijimacky";
import { vzhledTematu } from "./barvy-temat";
import { temaLabel } from "@/types";

export interface PlanVEmailu {
  tyden: number;
  tydnu: number;
  /** Jeden dílek = jeden týden, od začátku do přijímaček. */
  pasek: { barva: string; ceka: boolean }[];
  minuly: { nazev: string; hotovo: number; celkem: number; volny: boolean } | null;
  ted: { nazev: string; barva: string; popis: string };
}

const vzhled = (t: Tyden) => t.stav === "volny" ? { nazev: "Volný týden", barva: "#6B7490" }
  : t.druh === "cely" ? { nazev: nazevDruhu.cely, barva: "#44507A" }
  : t.druh === "lehky" ? { nazev: nazevDruhu.lehky, barva: "#C2366B" }
  : { nazev: temaLabel(t.tema!), barva: vzhledTematu(t.tema!).barva };

export function planProEmail(p: Plan): PlanVEmailu | null {
  const ted = p.tydny[p.ted], minuly = p.tydny[p.ted - 1];
  if (!ted) return null;
  return {
    tyden: p.ted + 1,
    tydnu: p.tydny.length,
    pasek: p.tydny.map((t, i) => ({ barva: vzhled(t).barva, ceka: i > p.ted })),
    minuly: minuly ? { nazev: vzhled(minuly).nazev, hotovo: minuly.hotovo, celkem: minuly.kroky.length, volny: minuly.stav === "volny" } : null,
    ted: { ...vzhled(ted), popis: ted.druh === "cely" ? "Celý test na 70 minut a trénink dvou témat." : ted.druh === "lehky" ? "Jen krátké opakování, ať je hlava odpočatá." : `${ted.kroky.length}× v týdnu, většinou asi 7 minut.` },
  };
}
