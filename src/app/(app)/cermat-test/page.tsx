"use client";

import { Suspense, useEffect } from "react";
import { useSearchParams } from "next/navigation";
import { useTrida } from "@/lib/trida";
import CvicnyTest5 from "@/components/CvicnyTest5";
import { nastavRezim, ukonciRezim } from "@/lib/odpovedi-log";

/**
 * Testy na čas (src/components/CvicnyTest5.tsx):
 * - /cermat-test = krátký cvičný test pro obě třídy (3 témata, 6 úloh, 25 minut; Karel schválil 29. 11. 2026),
 * - /cermat-test?rychly=1 = test na 10 minut (5 úloh z 5 témat, začne hned; Karel schválil 29. 12. 2026); &hotovo=1 = jeho poslední výsledek,
 * - /cermat-test?cely=1 = celý test jako u přijímaček (70 minut, 50 bodů): 5. třída 14 úloh, 9. třída simulace s 16 úlohami.
 * Dřívější test 9. třídy (15 úloh na 25 minut bez formátů přijímaček) krátký test nahradil.
 */
function Rozcestnik() {
  const { trida, ready } = useTrida();
  const sp = useSearchParams();
  // Rýsování v testu zapisuje odpovědi do logu v režimu test
  useEffect(() => { nastavRezim("test"); return () => ukonciRezim(); }, []);
  if (!ready) return null;
  const druh = sp.get("rychly") === "1" ? "rychly" : sp.get("cely") === "1" ? "cely" : "kratky";
  return <CvicnyTest5 key={`${druh}-${trida}`} druh={druh} trida={trida} />;
}

export default function CvicnyTestStranka() {
  return <Suspense fallback={null}><Rozcestnik /></Suspense>;
}
