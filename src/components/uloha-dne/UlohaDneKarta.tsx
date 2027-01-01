"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import HexikObrazek from "@/components/hexik/HexikObrazek";
import { etapaHexika, nasazena } from "@/lib/sbirka";
import { useSbirka } from "@/lib/use-sbirka";
import { jeHotovaUloha, KRYSTALY_ULOHA_DNE, nactiSeznamDne, truhlaZaTyden, ulohaDne, type PolozkaDne } from "@/lib/uloha-dne";
import { localDateStr } from "@/lib/date";
import { temaLabel, type Trida } from "@/types";
import TydenUloh from "./TydenUloh";

const posunDen = (den: string, o: number) => new Date(Date.parse(den + "T12:00:00Z") + o * 86_400_000).toISOString().slice(0, 10);
export const datumSlovy = (den: string) => { const t = new Date(den + "T12:00:00").toLocaleDateString("cs-CZ", { weekday: "long", day: "numeric", month: "long" }); return t[0].toUpperCase() + t.slice(1); };

/** Úloha dne na Domově: začátek dnešního zadání, týden a truhla. Po vyřešení řekne, co čeká zítra. */
export default function UlohaDneKarta({ trida }: { trida: Trida }) {
  const { stav, nacteno } = useSbirka();
  const [seznam, setSeznam] = useState<PolozkaDne[] | null>(null);
  useEffect(() => { let zruseno = false; void nactiSeznamDne(trida).then((s) => { if (!zruseno) setSeznam(s); }).catch(() => {}); return () => { zruseno = true; }; }, [trida]);
  const den = localDateStr();
  if (!seznam || !nacteno) return <div className="skeleton rounded-[22px]" style={{ height: 300 }} aria-hidden="true" />;
  const dnes = ulohaDne(seznam, den), hotovo = jeHotovaUloha(stav, den), truhla = !!truhlaZaTyden(stav, den);
  return (
    <section className="mm-karta overflow-hidden" style={{ border: "2px solid #5B55D6" }} data-testid="uloha-dne-karta" data-hotovo={hotovo ? "1" : "0"}>
      <div className="mm-nebe px-4 py-3 lg:p-6 flex flex-col gap-2 lg:gap-3">
        <div className="flex items-center gap-3">
          <HexikObrazek podoba={nasazena(stav, trida, "podoba").klic} etapa={etapaHexika(stav.maxOdhad[trida])} className="w-14 h-14 lg:w-20 lg:h-20 shrink-0 object-contain" />
          <div className="min-w-0">
            <h2 className="text-[20px] lg:text-[24px] font-extrabold leading-tight" style={{ color: "#0D1B3E" }}>Úloha dne</h2>
            <p className="text-sm" style={{ color: "#3E4967" }}>{hotovo ? "Dnešní úlohu máš hotovou" : "Jedna úloha jako u přijímaček"}</p>
          </div>
        </div>
        {hotovo
          ? <p className="text-base font-semibold" style={{ color: "#0D1B3E" }} data-testid="uloha-dne-zitra">Zítra tě čeká úloha z tématu {temaLabel(ulohaDne(seznam, posunDen(den, 1)).tema)}.</p>
          : <p className="text-[15px] lg:text-base font-semibold leading-snug line-clamp-2 lg:line-clamp-none" style={{ color: "#0D1B3E" }} data-testid="uloha-dne-uryvek">{dnes.u ?? `Dnes je to úloha z tématu ${temaLabel(dnes.tema)}.`}</p>}
        {(!hotovo || truhla) && (
          <Link href="/uloha-dne" className="mm-tlacitko w-full lg:w-auto lg:self-start lg:px-10 py-3 rounded-2xl text-center text-base font-extrabold" data-testid="uloha-dne-odkaz"
            style={hotovo ? { background: "#F5A623", color: "#0D1B3E" } : { background: "#5B55D6", color: "#fff" }}>
            {hotovo ? "Otevřít truhlu" : `Vyřešit za ${KRYSTALY_ULOHA_DNE} krystalů`}
          </Link>
        )}
        <TydenUloh stav={stav} den={den} />
      </div>
    </section>
  );
}
