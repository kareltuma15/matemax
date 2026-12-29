import { useEffect, useSyncExternalStore } from "react";
import type { DBExample, Trida } from "@/types";

/**
 * Celé úlohy (zadání, řešení, obrázky) jen té třídy, kterou žák potřebuje. Stránka si je vyžádá přes `useUlohyTrid`
 * a vykreslí se, až jsou stažené; potom jsou `ulohyTridy` a `ulohaPodleId` obyčejné funkce.
 */
type Zasoba = { trenink: DBExample[] };
const zasoby = new Map<Trida, Zasoba>();
const podleId = new Map<string, DBExample>();
const bezi = new Map<Trida, Promise<void>>();
const posluchaci = new Set<() => void>();
let chyba = false;
let verze = 0;
const oznam = () => { verze++; posluchaci.forEach((f) => f()); };

export function nactiUlohyTridy(trida: Trida): Promise<void> {
  if (zasoby.has(trida)) return Promise.resolve();
  const uz = bezi.get(trida);
  if (uz) return uz;
  const p = (trida === 5
    ? import("@/data/ulohy-5").then((m) => ({ vse: m.vsechny5, trenink: m.examples5 }))
    : import("@/data/ulohy-9").then((m) => ({ vse: m.vsechny9, trenink: m.examples }))
  ).then(({ vse, trenink }) => {
    for (const e of vse) podleId.set(e.id, e);
    zasoby.set(trida, { trenink });
    chyba = false;
    oznam();
  }).catch(() => { bezi.delete(trida); chyba = true; oznam(); });
  bezi.set(trida, p);
  return p;
}

/** Úlohy v tréninku dané třídy – z nich se losuje. Prázdné, dokud nejsou stažené. */
export function ulohyTridy(trida: Trida): DBExample[] { return zasoby.get(trida)?.trenink ?? []; }
/** Úloha podle id, i mimo trénink (jen ze stažených tříd). */
export function ulohaPodleId(id: string): DBExample | undefined { return podleId.get(id); }
/** Všechny stažené úlohy podle id. */
export function stazeneUlohy(): Map<string, DBExample> { return podleId; }

const odebirej = (f: () => void) => { posluchaci.add(f); return () => { posluchaci.delete(f); }; };

/** Stáhne úlohy tříd a řekne, jestli už jsou připravené. */
export function useUlohyTrid(tridy: Trida[]): { hotovo: boolean; chyba: boolean } {
  useSyncExternalStore(odebirej, () => verze, () => 0);
  const klic = [...new Set(tridy)].sort().join(",");
  useEffect(() => { for (const t of klic.split(",").filter(Boolean)) void nactiUlohyTridy(Number(t) as Trida); }, [klic]);
  const hotovo = tridy.length > 0 && tridy.every((t) => zasoby.has(t));
  return { hotovo, chyba: chyba && !hotovo };
}

/** Stáhne úlohy dopředu, až prohlížeč nemá co dělat (Domov), ať se trénink otevře hned. */
export function predstahniUlohy(trida: Trida): () => void {
  const spust = () => void nactiUlohyTridy(trida);
  if (typeof window.requestIdleCallback === "function") {
    const id = window.requestIdleCallback(spust, { timeout: 5000 });
    return () => window.cancelIdleCallback(id);
  }
  const id = window.setTimeout(spust, 2500);
  return () => window.clearTimeout(id);
}
