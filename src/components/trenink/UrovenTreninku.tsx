"use client";

import { useState } from "react";
import { NAZEV_UROVNE, type Uroven, type Zmena } from "@/lib/adaptivni";

/**
 * Přizpůsobivý trénink (krok T2): ukazatel úrovně nad úlohou, zpráva od Hexíka při změně úrovně
 * a hodnocení „Jaké to bylo?“ na konci tréninku.
 */

function Pruhy({ u }: { u: Uroven }) {
  return (
    <span className="inline-flex items-center gap-[3px]" aria-hidden="true">
      {[1, 2, 3].map((i) => (
        <span key={i} className="block w-3.5 h-1.5 rounded-full" style={{ background: i <= u ? "var(--tema-barva, #5B55D6)" : "var(--border-color)" }} />
      ))}
    </span>
  );
}

export default function UrovenTreninku({ u, onZmenit, onTezsi, onVysvetli }: { u: Uroven; onZmenit: () => void; onTezsi?: () => void; onVysvetli?: () => void }) {
  return (
    <div className="mb-3 flex flex-wrap items-center gap-x-2 gap-y-1.5" data-testid="uroven-cip" data-uroven={u}>
      <span className="inline-flex items-center gap-2 rounded-full px-3 py-1 text-xs font-extrabold" style={{ background: "var(--surface-0)", border: "1px solid var(--border-color)", color: "var(--text-primary)" }}>
        <Pruhy u={u} />
        Úroveň: {NAZEV_UROVNE[u]}
      </span>
      <button type="button" onClick={onZmenit} className="text-xs font-bold underline underline-offset-2" style={{ color: "var(--text-secondary)" }} data-testid="uroven-zmenit">
        změnit
      </button>
      {onVysvetli && (
        <button type="button" onClick={onVysvetli} className="text-xs font-bold rounded-full px-3 py-1" style={{ background: "#EEEDFC", color: "#4B45C2" }} data-testid="vysvetli-mi-to">
          💡 Vysvětli mi to
        </button>
      )}
      {onTezsi && (
        <button type="button" onClick={onTezsi} className="ml-auto text-xs font-bold rounded-full px-3 py-1" style={{ border: "1.5px solid var(--border-color)", color: "var(--text-primary)" }} data-testid="uroven-tezsi">
          Moc lehké? Chci těžší ↑
        </button>
      )}
    </div>
  );
}

const ZPRAVY: Record<Exclude<Zmena, null>, (u: Uroven) => string> = {
  nahoru: (u) => u === 3 ? "Tohle ti jde rychle! Přidávám úroveň Těžká, jako u přijímaček." : `Tohle ti jde rychle! Přidávám úroveň ${NAZEV_UROVNE[u]}.`,
  dolu: (u) => u === 0 ? "Zkusíme to od začátku, po jedné věci. Klidně si otevři postup." : `Dáme to o kousek lehčeji (${NAZEV_UROVNE[u]}). Klidně si otevři postup.`,
  testova: () => "Nejtěžší úroveň ti jde rychle! Další úloha je přímo z přijímaček.",
};

/** `rucne` = žák si úroveň změnil sám („Chci těžší“), ne algoritmus. */
export function ZpravaUrovne({ zmena, u, rucne, onVysvetli }: { zmena: Exclude<Zmena, null>; u: Uroven; rucne?: boolean; onVysvetli?: () => void }) {
  const nahoru = zmena !== "dolu";
  const text = rucne ? `Dobře, přidávám úroveň ${NAZEV_UROVNE[u]}. Další úloha bude těžší.` : ZPRAVY[zmena](u);
  return (
    <p
      className="mb-3 rounded-2xl px-4 py-2.5 text-sm font-bold fade-in-up"
      style={nahoru ? { background: "#E2F4E9", color: "#14753A" } : { background: "#FFF3E0", color: "#8A4B00" }}
      data-testid="uroven-zprava"
      data-zmena={zmena}
      role="status"
    >
      {nahoru ? "🚀 " : "🤝 "}{text}
      {onVysvetli && (
        <button type="button" onClick={onVysvetli} className="ml-2 underline underline-offset-2 font-extrabold" data-testid="zprava-vysvetli">Vysvětli mi to</button>
      )}
    </p>
  );
}

export type Hodnoceni = "lehke" | "akorat" | "tezke";

export function HodnoceniTreninku({ nazev, od, doU, onHodnot }: { nazev: string; od: Uroven; doU: Uroven; onHodnot: (h: Hodnoceni) => void }) {
  const [hotovo, setHotovo] = useState<Hodnoceni | null>(null);
  const volby: { h: Hodnoceni; text: string }[] = [
    { h: "lehke", text: "Lehké" },
    { h: "akorat", text: "Akorát" },
    { h: "tezke", text: "Těžké" },
  ];
  return (
    <div className="max-w-xl mx-auto w-full mb-4 rounded-2xl p-4 flex flex-col gap-3" style={{ background: "var(--surface-0)", border: "1px solid var(--border-color)" }} data-testid="hodnoceni-treninku">
      <p className="text-sm font-extrabold" style={{ color: "var(--text-primary)" }} data-testid="hodnoceni-posun">
        {nazev}: {od === doU ? `úroveň ${NAZEV_UROVNE[doU]}` : `${NAZEV_UROVNE[od]} → ${NAZEV_UROVNE[doU]}`}
      </p>
      {hotovo ? (
        <p className="text-sm font-semibold" style={{ color: "var(--text-secondary)" }} data-testid="hodnoceni-dik">
          {hotovo === "lehke" && doU < 3 ? "Díky! Příště začneme o úroveň výš." : "Díky, pomůže mi to vybírat úlohy."}
        </p>
      ) : (
        <>
          <p className="text-sm font-semibold" style={{ color: "var(--text-secondary)" }}>Jaké to bylo?</p>
          <div className="grid grid-cols-3 gap-2">
            {volby.map((v) => (
              <button
                key={v.h}
                type="button"
                onClick={() => { setHotovo(v.h); onHodnot(v.h); }}
                className="mm-klik rounded-xl py-2.5 text-sm font-bold"
                style={{ border: "1.5px solid var(--border-color)", color: "var(--text-primary)", background: "var(--surface-0)" }}
                data-testid={`hodnoceni-${v.h}`}
              >
                {v.text}
              </button>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
