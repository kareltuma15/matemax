"use client";

import { useState } from "react";
import { temaStyl } from "@/lib/barvy-temat";
import { HexIkona } from "@/components/HexIkona";
import type { Uroven } from "@/lib/adaptivni";

/**
 * „Jak ti to jde?“ (návrh nového tréninku, krok T2): jen při prvním vstupu do dovednosti
 * a po 14 dnech bez tréninku. Pak úroveň řídí algoritmus, žák ji může změnit čipem nad úlohou.
 */
export type VolbaUrovne = Uroven | "zkouska";

const VOLBY: { u: Uroven; nazev: string; popis: string }[] = [
  { u: 0, nazev: "Začínám úplně od začátku", popis: "Nejjednodušší úlohy, po jedné věci." },
  { u: 1, nazev: "Základy umím", popis: "Lehké úlohy, a když ti jdou, rychle přidám." },
  { u: 2, nazev: "Jde mi to", popis: "Úlohy blízko přijímaček." },
  { u: 3, nazev: "Chci rovnou těžké", popis: "Úroveň přijímaček CERMAT." },
];

interface Props {
  tema: string;
  nazev: string;
  predvybrano: Uroven | null;
  /** Změna úrovně během tréninku (čip „změnit“): jde zavřít a nemá „vyzkoušej mě“. */
  zmena?: boolean;
  onVyber: (v: VolbaUrovne) => void;
  onZavrit?: () => void;
}

export default function JakTiToJde({ tema, nazev, predvybrano, zmena, onVyber, onZavrit }: Props) {
  const [vybrano, setVybrano] = useState<Uroven | null>(predvybrano);
  return (
    <div className="max-w-lg mx-auto w-full flex flex-col gap-3 fade-in-up" style={temaStyl(tema)} data-testid="jak-ti-to-jde">
      <div className="flex items-center gap-3">
        <HexIkona tema={tema} velikost={48} />
        <div className="min-w-0">
          <p className="tema-text text-xs font-extrabold uppercase tracking-wide">{nazev}</p>
          <h1 className="text-xl font-black leading-tight" style={{ color: "var(--text-primary)" }}>
            {zmena ? "Jakou úroveň chceš?" : "Jak ti to jde?"}
          </h1>
        </div>
      </div>
      <p className="text-sm" style={{ color: "var(--text-secondary)" }}>
        {zmena ? "Vyber, jak těžké úlohy chceš. Další úloha už bude podle toho." : "Podle toho vyberu první úlohy. Pak už to poznám sám podle tvých odpovědí."}
      </p>

      <div className="flex flex-col gap-2" role="radiogroup" aria-label="Úroveň">
        {VOLBY.map((v) => {
          const zvoleno = vybrano === v.u;
          return (
            <button
              key={v.u}
              type="button"
              role="radio"
              aria-checked={zvoleno}
              onClick={() => setVybrano(v.u)}
              data-testid={`uroven-volba-${v.u}`}
              className="mm-klik w-full text-left rounded-2xl px-3.5 py-3 grid gap-3 items-center"
              style={{
                gridTemplateColumns: "32px minmax(0, 1fr)",
                background: zvoleno ? "var(--tema-tint)" : "var(--surface-0)",
                border: `2px solid ${zvoleno ? "var(--tema-barva)" : "var(--border-color)"}`,
              }}
            >
              <span className="w-8 h-8 rounded-[10px] grid place-items-center font-black text-sm" style={{ background: zvoleno ? "var(--tema-barva)" : "var(--surface-2)", color: zvoleno ? "#fff" : "var(--text-primary)" }}>
                {v.u}
              </span>
              <span className="min-w-0">
                <span className="block font-extrabold text-[15px]" style={{ color: "var(--text-primary)" }}>{v.nazev}</span>
                <span className="block text-xs leading-snug" style={{ color: "var(--text-secondary)" }}>{v.popis}</span>
              </span>
            </button>
          );
        })}
      </div>

      <button
        type="button"
        disabled={vybrano === null}
        onClick={() => vybrano !== null && onVyber(vybrano)}
        className="mm-tlacitko w-full py-3.5 rounded-2xl font-black text-base disabled:opacity-50"
        style={{ background: "#F5A623", color: "#0D1B3E" }}
        data-testid="uroven-zacit"
      >
        {zmena ? "Pokračovat" : "Začít trénink"}
      </button>
      {zmena ? (
        <button type="button" onClick={onZavrit} className="text-sm font-semibold py-1" style={{ color: "var(--text-secondary)" }} data-testid="uroven-zpet">
          Nechat, jak to je
        </button>
      ) : (
        <button type="button" onClick={() => onVyber("zkouska")} className="w-full py-3 rounded-2xl font-bold text-sm" style={{ border: "1.5px solid var(--border-color)", color: "var(--text-primary)" }} data-testid="uroven-zkouska">
          Nevím, vyzkoušej mě (3 úlohy)
        </button>
      )}
    </div>
  );
}
