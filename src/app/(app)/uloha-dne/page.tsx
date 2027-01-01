"use client";

import { useTrida } from "@/lib/trida";
import UlohaDne from "@/components/uloha-dne/UlohaDne";
import CekaniNaUlohy from "@/components/CekaniNaUlohy";

/** /uloha-dne: jedna úloha na úrovni přijímaček denně, pro obě třídy. */
export default function UlohaDneStranka() {
  const { trida, ready } = useTrida();
  return ready ? <UlohaDne key={trida} trida={trida} /> : <CekaniNaUlohy />;
}
