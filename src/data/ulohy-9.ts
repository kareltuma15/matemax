import rawData from "./databaze.json";
import cermatData from "./cermat-200.json";
import konstrukceData from "./konstrukce-interaktivni.json";
import doplnkyData from "./doplnky-uhly-souhrnne.json";
import type { DBExample } from "@/types";
import { jeMimoTrenink } from "./mimo-trenink";
import { isPlainTyped } from "./druh-ulohy";

/**
 * Celé úlohy 9. třídy (170 kB). V prohlížeči je stahují jen stránky, kde se úlohy řeší, přes src/lib/ulohy-tridy.ts;
 * na počítání a přehledy stačí malý seznam ulohy-seznam.ts.
 */
type Soubor = { metadata: unknown; examples: DBExample[] };

/**
 * Úlohy se stejným id se sloučí (zůstane první). Dřív měl soubor doplnků 8 starších úloh se stejnými id
 * jako novější úlohy s obrázkem; vyhledávání podle id stejně vždy vrátilo tu první, takže ty starší jen
 * zdvojovaly losování.
 */
function unikatni(list: DBExample[]): DBExample[] {
  const videno = new Set<string>();
  return list.filter((e) => (videno.has(e.id) ? false : (videno.add(e.id), true)));
}

/** I s úlohami mimo trénink. */
export const vsechny9: DBExample[] = unikatni(
  [rawData, cermatData, konstrukceData, doplnkyData].flatMap((d) => (d as unknown as Soubor).examples),
);
/** Úlohy 9. třídy v tréninku (bez těch mimo trénink, viz mimo-trenink.ts). */
export const examples: DBExample[] = vsechny9.filter((e) => !jeMimoTrenink(e.id));

export const plainExamples: DBExample[] = examples.filter(isPlainTyped);
