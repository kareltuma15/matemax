"use client";

import { useEffect, useState } from "react";
import dynamic from "next/dynamic";
import { infoTridy } from "@/data/ulohy-seznam";
import pool from "@/data/diagnostika.json";
import type { DBExample } from "@/types";
import { supabase } from "@/lib/supabase";
import { usePremium } from "@/lib/premium";
import { PORADI_DIAG } from "@/lib/diag-rozdelana";
import { FREE_TOPICS, GUEST_FREE_TOPICS } from "@/lib/subscription";
import { useTrida } from "@/lib/trida";
import CekaniNaUlohy from "@/components/CekaniNaUlohy";
import ConstructionMarkCard from "@/components/ConstructionMarkCard";
import DiagnostikaPrubeh from "@/components/diagnostika/DiagnostikaPrubeh";
import MoznostiCard from "@/components/MoznostiCard";

const NAZVY: Record<string, string> = {
  zlomky: "Zlomky", vyrazy: "Výrazy", rovnice: "Rovnice", slovni_ulohy: "Slovní úlohy",
  geometrie: "Geometrie", uhly: "Úhly", grafy_logika: "Grafy a logika", konstrukce: "Konstrukční úlohy",
};

/** Otázky 9. třídy jsou v src/data/diagnostika.json (24 = 8 témat × 3 úrovně, výběr A–E nebo rýsování). */
const POOL = pool.questions as unknown as DBExample[];
function otazka(tema: string, uroven: 1 | 2 | 3): DBExample {
  const q = POOL.find((e) => e.tema === tema && e.obtiznost === uroven);
  if (!q) throw new Error(`Diagnostika: chybí otázka ${tema} L${uroven}`);
  return q;
}

function Karta(p: { example: DBExample; cardNumber: number; total: number; onResult: (ok: boolean) => void }) {
  return p.example.konstrukce_scena ? <ConstructionMarkCard {...p} /> : <MoznostiCard {...p} />;
}

const ulohyTematu = (tema: string) => infoTridy(9).filter((e) => e.tema === tema).sort((a, b) => a.obtiznost - b.obtiznost);

function Diagnostika9() {
  // Které téma si žák může otevřít (host jen zlomky, bez Premium první tři kapitoly), podle toho vede první trénink
  const { isPremium } = usePremium();
  const [prihlasen, setPrihlasen] = useState(false);
  useEffect(() => { void supabase?.auth.getSession().then(({ data }) => setPrihlasen(!!data.session)); }, []);
  const dostupna = new Set<string>(isPremium ? PORADI_DIAG[9] : prihlasen ? FREE_TOPICS : GUEST_FREE_TOPICS);
  return <DiagnostikaPrubeh trida={9} nazvy={NAZVY} otazka={otazka} Karta={Karta} ulohyTematu={ulohyTematu} dostupna={dostupna} />;
}

// Zvlášť, ať si deváťák nestahuje úlohy 5. třídy
const Diagnostika5 = dynamic(() => import("@/components/Diagnostika5"), { ssr: false, loading: () => <CekaniNaUlohy /> });

/** 9. třída má vlastní otázky, 5. třída úlohy ze svých okruhů. Průběh po částech je společný. */
export default function DiagnostikaRozcestnik() {
  const { trida, ready } = useTrida();
  if (!ready) return null;
  return trida === 5 ? <Diagnostika5 /> : <Diagnostika9 />;
}
