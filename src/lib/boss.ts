/**
 * Boss týdne: těžký testový příklad ve stylu CERMAT (3. úroveň, „testové“), stejný pro všechny žáky
 * jedné třídy po celý týden (od pondělí). Jeden pokus za týden, výhra = trofej a +100 krystalů.
 *
 * Karel 5. 12. 2026: žák bez Premium dostane bosse jen ze zdarma témat (jinak místo bosse viděl „Toto téma je v Premium“).
 * Žáci s Premium mají bosse ze všech témat své třídy, žáci bez Premium (i hosté) ze zdarma témat.
 */
import { allExamples } from "@/data/examples";
import type { DBExample, Trida } from "@/types";
import { isTopicLocked } from "./subscription";
import { vyberBosse } from "./sbirka";

export function kandidatiNaBosse(trida: Trida, isPremium = true): DBExample[] {
  return allExamples.filter((e) =>
    (trida === 5 ? e.tema.startsWith("p5_") : !e.tema.startsWith("p5_")) &&
    e.obtiznost === 3 &&
    e.dovednost === "testove" &&
    !e.konstrukce_scena && !e.kroky_volby?.length &&
    !isTopicLocked(e.tema, isPremium),
  );
}

export function bossTydne(trida: Trida, den: string, isPremium = true): DBExample | null {
  return vyberBosse(kandidatiNaBosse(trida, isPremium), den);
}
