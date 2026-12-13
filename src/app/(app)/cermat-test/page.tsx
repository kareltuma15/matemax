"use client";

import { Suspense, useEffect } from "react";
import { useSearchParams } from "next/navigation";
import { useTrida } from "@/lib/trida";
import CvicnyTest5 from "@/components/CvicnyTest5";
import { nastavRezim, ukonciRezim } from "@/lib/odpovedi-log";

/**
 * Testy na čas (src/components/CvicnyTest5.tsx):
 * - /cermat-test = krátký cvičný test pro obě třídy (3 témata, 6 úloh, 25 minut; Karel schválil 29. 11. 2026),
 * - /cermat-test?cely=1 = celý test jako u přijímaček (70 minut, 50 bodů): 5. třída 14 úloh, 9. třída simulace s 16 úlohami.
 * Dřívější test 9. třídy (15 úloh na 25 minut bez formátů přijímaček) krátký test nahradil.
 */
function Rozcestnik() {
  const { trida, ready } = useTrida();
  const sp = useSearchParams();
  // Rýsování v testu zapisuje odpovědi do logu v režimu test
  useEffect(() => { nastavRezim("test"); return () => ukonciRezim(); }, []);
  if (!ready) return null;
  const cely = sp.get("cely") === "1";
  return <CvicnyTest5 key={`${cely ? "cely" : "kratky"}-${trida}`} druh={cely ? "cely" : "kratky"} trida={trida} />;
}

export default function CvicnyTestStranka() {
  return <Suspense fallback={null}><Rozcestnik /></Suspense>;
}
