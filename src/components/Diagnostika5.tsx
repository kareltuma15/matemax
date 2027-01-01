"use client";

import { examples5 } from "@/data/ulohy-5";
import { maVicOdpovedi } from "@/data/druh-ulohy";
import { diag5Question } from "@/data/diagnostika-5";
import { usePremium } from "@/lib/premium";
import { FREE_TOPICS_5 } from "@/lib/subscription";
import { TEMATA_ORDER_5, TEMA_LABELS, type DBExample } from "@/types";
import MoznostiCard from "@/components/MoznostiCard";
import VicOdpovediCard from "@/components/VicOdpovediCard";
import PracticeCard from "@/components/PracticeCard";
import ConstructionMarkCard from "@/components/ConstructionMarkCard";
import DiagnostikaPrubeh from "@/components/diagnostika/DiagnostikaPrubeh";

function Karta({ example, cardNumber, total, onResult }: { example: DBExample; cardNumber: number; total: number; onResult: (ok: boolean) => void }) {
  const p = { example, cardNumber, total };
  if (example.konstrukce_scena) return <ConstructionMarkCard {...p} onResult={onResult} />;
  if (maVicOdpovedi(example)) return <VicOdpovediCard {...p} onResult={onResult} />;
  if (example.moznosti?.length) return <MoznostiCard {...p} onResult={onResult} />;
  return <PracticeCard {...p} consecutiveCorrect={0} noRetry onResult={(c) => onResult(c)} />;
}

const ulohyTematu = (tema: string) => examples5.filter((e) => e.tema === tema).sort((a, b) => a.obtiznost - b.obtiznost);

/** Diagnostika 5. třídy: 8 okruhů z databáze 5. třídy, průběh po částech je společný (DiagnostikaPrubeh). */
export default function Diagnostika5() {
  const { isPremium } = usePremium();
  return <DiagnostikaPrubeh trida={5} nazvy={TEMA_LABELS} otazka={diag5Question} Karta={Karta} ulohyTematu={ulohyTematu} dostupna={new Set<string>(isPremium ? TEMATA_ORDER_5 : FREE_TOPICS_5)} />;
}
