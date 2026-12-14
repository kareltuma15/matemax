/**
 * Krátký cvičný test (Karel schválil mockup 29. 11. 2026): 3 témata, 2 úlohy z každého = 6 úloh, 25 minut.
 * Pro 5. i 9. třídu. Celý test na 70 minut (5. třída) zůstává jako generálka (src/lib/cvicny-test-5.ts).
 *
 * Úlohy jen na úrovni přijímaček: nejdřív testové úlohy ve stylu CERMAT, pak těžká úroveň,
 * střední až když jiné nejsou. Lehká úroveň se do krátkého testu nedostane nikdy.
 * Z každého tématu jedna úloha s výsledkem (u rýsování konstrukce) a jedna s výběrem odpovědi, když v tématu je.
 * Čistá logika bez Reactu, testuje e2e/kratky-test.spec.ts.
 */
import type { DBExample, Trida } from "@/types";
import { TEMATA_ORDER, TEMATA_ORDER_5, TEMA_LABELS } from "@/types";
import { dovednostUlohy, TESTOVE } from "./dovednosti";
import { typCasti, type TypCasti, type UlohaTestu } from "./cvicny-test-5";

export const KRATKY_SEKUND = 25 * 60;
export const KRATKY_TEMAT = 3;
export const KRATKY_ULOH_NA_TEMA = 2;
export const KRATKY_HISTORIE = "kratky-test-historie";

export function temataKratkehoTestu(trida: Trida): string[] {
  return [...(trida === 5 ? TEMATA_ORDER_5 : TEMATA_ORDER)];
}

const VYBEROVE: TypCasti[] = ["AE", "AN", "AF"];

/** Pořadí úrovní přijímaček: 0 = testová úloha, 1 = těžká, 2 = střední; lehké nejsou vůbec (null). */
export function poradiUrovne(e: DBExample): 0 | 1 | 2 | null {
  if (e.obtiznost < 2) return null;
  if (dovednostUlohy(e) === TESTOVE) return 0;
  return e.obtiznost === 3 ? 1 : 2;
}

/** Body jako u přijímaček: otevřená odpověď 2 (testová nebo těžká 3), výběr A–E 2, rýsování 3, ANO/NE a přiřazování 4. */
export function bodyUlohy(e: DBExample, typ: TypCasti): number {
  if (typ === "text") return poradiUrovne(e) === 2 ? 2 : 3;
  if (typ === "AE") return 2;
  if (typ === "rys") return 3;
  return 4;
}

function vyber(kandidati: DBExample[], pouzite: Set<string>, typy: TypCasti[], nahoda: () => number): DBExample | null {
  const vhodne = kandidati
    .filter((e) => !pouzite.has(e.id))
    .map((e) => ({ e, typ: typCasti(e), u: poradiUrovne(e), r: nahoda() }))
    .filter((x): x is { e: DBExample; typ: TypCasti; u: 0 | 1 | 2; r: number } => x.u !== null && x.typ !== null && typy.includes(x.typ))
    .sort((a, b) => a.u - b.u || a.r - b.r);
  return vhodne[0]?.e ?? null;
}

/** Sestaví krátký test z vybraných témat (v pořadí výběru). `nahoda` jde podstrčit kvůli testům. */
export function sestavKratkyTest(pool: DBExample[], temata: string[], nahoda: () => number = Math.random): UlohaTestu[] {
  const pouzite = new Set<string>();
  const ulohy: UlohaTestu[] = [];
  for (const tema of temata) {
    const zTematu = pool.filter((e) => e.tema === tema);
    const rys = zTematu.some((e) => typCasti(e) === "rys" && poradiUrovne(e) !== null);
    // 1. úloha: s výsledkem (rýsování u konstrukcí), 2. úloha: s výběrem odpovědi, když v tématu je
    const plan: TypCasti[][] = rys ? [["rys"], ["rys", ...VYBEROVE, "text"]] : [["text"], [...VYBEROVE]];
    for (const typy of plan) {
      const ex = vyber(zTematu, pouzite, typy, nahoda) ?? vyber(zTematu, pouzite, ["text", "rys", ...VYBEROVE], nahoda);
      if (!ex) continue;
      pouzite.add(ex.id);
      const typ = typCasti(ex)!;
      ulohy.push({ cislo: ulohy.length + 1, nazev: TEMA_LABELS[tema] ?? tema, casti: [{ ex, body: bodyUlohy(ex, typ), typ }] });
    }
  }
  return ulohy;
}

/** Předvybraná témata: 3 nejslabší podle diagnostiky (jen témata, která diagnostika má). Bez diagnostiky nic. */
export function predvybranaTemata(trida: Trida, diag: Record<string, number>): string[] {
  return temataKratkehoTestu(trida)
    .filter((t) => diag[t] !== undefined)
    .map((t, i) => ({ t, s: diag[t], i }))
    .sort((a, b) => a.s - b.s || a.i - b.i)
    .slice(0, KRATKY_TEMAT)
    .map((x) => x.t);
}

/**
 * Předvýběr podle testu nanečisto: nejdřív témata rozpracovaného plánu, zbytek doplní témata s nejnižším podílem
 * bodů v testu (plný počet bodů se nepředvybírá). Může vyjít míň než 3, zbytek si žák vybere.
 */
export function predvybranaZTestu(trida: Trida, plan: string[], test: Record<string, { pts: number; max: number }>): string[] {
  const mozna = temataKratkehoTestu(trida);
  const podil = (t: string) => test[t].pts / test[t].max;
  const zTestu = mozna.filter((t) => test[t]?.max > 0 && podil(t) < 1).sort((a, b) => podil(a) - podil(b));
  return [...new Set([...plan.filter((t) => mozna.includes(t)), ...zTestu])].slice(0, KRATKY_TEMAT);
}

/** Podíl správných odpovědí z diagnostiky po tématech (matemax-diag-results). */
export function nactiDiagnostiku(): Record<string, number> {
  try {
    const raw = localStorage.getItem("matemax-diag-results");
    if (!raw) return {};
    const r = JSON.parse(raw) as Record<string, { correct: number; total: number }>;
    return Object.fromEntries(Object.entries(r).filter(([, v]) => v && v.total > 0).map(([k, v]) => [k, v.correct / v.total]));
  } catch { return {}; }
}
