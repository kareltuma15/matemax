import { allExamples } from "@/data/examples";
import { temaLabel } from "@/types";

/** Úloha lidsky: začátek zadání místo kódu (kód zůstává v odkazu a v detailu úlohy). Jen na serveru. */
const mapa = new Map(allExamples.map((e) => [e.id, e]));
export function nazevUlohy(id: string, znaku = 46): string {
  const e = mapa.get(id);
  if (!e) return `Úloha ${id}`;
  const t = (e.zadani ?? "")
    .replace(/\\d?frac\{([^{}]*)\}\{([^{}]*)\}/g, "$1/$2").replace(/\\cdot|\\times/g, "·").replace(/\\text\{([^{}]*)\}/g, "$1").replace(/\\(?:left|right|,|;|quad)/g, "")
    .replace(/<[^>]+>|\$|\*\*|\\[a-zA-Z]+|[{}\\]/g, " ").replace(/\s+/g, " ").trim();
  return t ? (t.length > znaku ? `${t.slice(0, znaku).replace(/\s+\S*$/, "")}…` : t) : temaLabel(e.tema);
}
