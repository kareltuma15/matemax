import data5Raw from "./databaze-5.json";
import type { DBExample } from "@/types";
import { jeMimoTrenink } from "./mimo-trenink";

/** Celé úlohy 5. třídy (114 kB), témata s předponou p5_. Kdo je stahuje, viz ulohy-9.ts. */

/** I s úlohami mimo trénink. */
export const vsechny5: DBExample[] = (data5Raw as unknown as { examples: DBExample[] }).examples.map((e) => ({ ...e, trida: 5 as const }));
/** Úlohy 5. třídy v tréninku, bez těch mimo trénink. */
export const examples5: DBExample[] = vsechny5.filter((e) => !jeMimoTrenink(e.id));
