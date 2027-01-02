"use client";

import { nazevTruhlyTydne, druhTruhlyTydne, stavTydne, tydenUloh, ULOH_NA_TRUHLU } from "@/lib/uloha-dne";
import type { SbirkaStav } from "@/lib/sbirka";
import TruhlaMiniatura from "@/components/hexik/TruhlaMiniatura";

const DNY = ["Po", "Út", "St", "Čt", "Pá", "So", "Ne"];
const BARVY = { ano: ["#5B55D6", "#5B55D6"], dnes: ["#FFF3DC", "#F5A623"], ne: ["#F1F3FA", "#CBD3E6"] } as const;
const uloh = (n: number) => (n === 1 ? "jedna úloha" : n === 2 ? "dvě úlohy" : n === 3 ? "tři úlohy" : n === 4 ? "čtyři úlohy" : "pět úloh");

/** Týden Úlohy dne: sedm šestiúhelníků, vedle truhla za pět splněných a věta, kolik ještě chybí. */
export default function TydenUloh({ stav, den }: { stav: SbirkaStav; den: string }) {
  const tyden = tydenUloh(stav, den), t = stavTydne(stav, den), truhla = nazevTruhlyTydne(den);
  const hotovo = tyden.filter((x) => x.stav === "ano").length;
  return (
    <div className="flex flex-col gap-1.5" data-testid="uloha-dne-tyden" data-hotovo={hotovo}>
      <div className="flex items-center gap-1" role="img" aria-label={`Tento týden máš ${hotovo} z ${ULOH_NA_TRUHLU} úloh dne`}>
        {tyden.map((x, i) => (
          <span key={x.d} className="flex-1 min-w-0 flex flex-col items-center gap-0.5 text-xs font-bold" style={{ color: x.d === den ? "#0D1B3E" : "#5F6982" }} data-stav={x.stav}>
            <svg viewBox="0 0 36 40" className="w-full max-w-9" aria-hidden="true">
              <path d="M18 2 34 11v18L18 38 2 29V11Z" fill={BARVY[x.stav][0]} stroke={BARVY[x.stav][1]} strokeWidth="2.5" strokeLinejoin="round" />
              {x.stav === "ano" && <path d="m11 20 5 5 9-10" fill="none" stroke="#fff" strokeWidth="3.4" strokeLinecap="round" strokeLinejoin="round" />}
            </svg>
            {DNY[i]}
          </span>
        ))}
        <span className="shrink-0 ml-1" style={{ opacity: t.druh === "otevreno" || t.druh === "nestihne" ? 0.45 : 1 }}><TruhlaMiniatura druh={druhTruhlyTydne(den)} velikost={46} /></span>
      </div>
      <p className="text-sm" style={{ color: "#5F6982" }} data-testid="uloha-dne-veta">
        {t.druh === "truhla" ? <b style={{ color: "#0D1B3E" }}>{truhla} na tebe čeká!</b>
          : t.druh === "otevreno" ? "Truhla otevřená, v pondělí začíná nový týden."
          : t.druh === "nestihne" ? "V pondělí nová šance na truhlu."
          : t.n === ULOH_NA_TRUHLU ? `Za 5 úloh týdne: ${truhla}`
          : `${truhla}: chybí ${uloh(t.n)}`}
      </p>
    </div>
  );
}
