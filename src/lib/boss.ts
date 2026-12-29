/**
 * Boss týdne: těžký testový příklad ve stylu CERMAT (3. úroveň, „testové“), stejný pro všechny žáky
 * jedné třídy po celý týden (od pondělí). Jeden pokus za týden, výhra = trofej a +100 krystalů.
 *
 * Karel 5. 12. 2026: žák bez Premium dostane bosse jen ze zdarma témat (jinak místo bosse viděl „Toto téma je v Premium“).
 * Žáci s Premium mají bosse ze všech témat své třídy, žáci bez Premium (i hosté) ze zdarma témat.
 */
import { infoTridy, type UlohaInfo } from "@/data/ulohy-seznam";
import type { Trida } from "@/types";
import { isTopicLocked } from "./subscription";
import { vyberBosse } from "./sbirka";

export function kandidatiNaBosse(trida: Trida, isPremium = true): UlohaInfo[] {
  return infoTridy(trida).filter((e) =>
    e.obtiznost === 3 &&
    e.dovednost === "testove" &&
    !e.rys &&
    !isTopicLocked(e.tema, isPremium),
  );
}

export function bossTydne(trida: Trida, den: string, isPremium = true): UlohaInfo | null {
  return vyberBosse(kandidatiNaBosse(trida, isPremium), den);
}
