"use client";

import Link from "next/link";
import { NAZEV_UROVNE, urovenZDiagnostiky, type Uroven } from "@/lib/adaptivni";

/**
 * Výsledek diagnostiky „Tady začneš“ (nový trénink, krok T4; návrh schválený 29. 11. 2026, obrazovka 6):
 * místo procent úroveň pro každé téma, od které začne trénink. Nejslabší témata nahoře.
 */
type Vysledky = Record<string, { correct: number; total: number }>;

const BARVY: Record<Uroven, { bg: string; fg: string }> = {
  0: { bg: "#FDECEC", fg: "#B4232F" },
  1: { bg: "#FFF3E0", fg: "#B45309" },
  2: { bg: "#E8F0FA", fg: "#2E6DA4" },
  3: { bg: "#E2F4E9", fg: "#14753A" },
};

const VETA: Record<Uroven, (t: string) => string> = {
  0: (t) => `${t} začneme od úplných základů, po jedné věci.`,
  1: (t) => `${t} začneme lehčími úlohami a rychle přidáme, jak ti to půjde.`,
  2: (t) => `${t}: tohle ti jde, začneme úlohami blízko přijímaček.`,
  3: (t) => `${t}: to ti jde výborně, tam rovnou na těžké úlohy jako u přijímaček.`,
};

export interface TadyZacnesProps {
  nadpis: string;
  temata: { tema: string; label: string }[];
  vysledky: Vysledky;
  dostupna: Set<string>;
  start: string | null;
  onStart: (tema: string | null) => void;
  tlacitkoStart: string;
  onOpakovat?: () => void;
  testid?: string;
  /** Pod hlavním tlačítkem (nabídka druhé části). */
  children?: React.ReactNode;
}

export default function TadyZacnes({ nadpis, temata, vysledky, dostupna, start, onStart, tlacitkoStart, onOpakovat, testid, children }: TadyZacnesProps) {
  const radky = temata
    .map((t) => ({ ...t, u: urovenZDiagnostiky(vysledky[t.tema]), v: vysledky[t.tema] }))
    .filter((r) => r.v && r.v.total > 0)
    .sort((a, b) => (a.u ?? (a.v.correct / a.v.total) * 3) - (b.u ?? (b.v.correct / b.v.total) * 3));
  const prvni = radky.find((r) => r.tema === start) ?? null;
  const nejlepsi = [...radky].reverse().find((r) => r.u === 3 && r.tema !== start) ?? null;
  return (
    <div className="flex flex-col gap-4" data-testid={testid ?? "tady-zacnes"}>
      <div>
        <p className="text-xs font-extrabold uppercase tracking-wide" style={{ color: "#5A6480" }}>{nadpis}</p>
        <h2 className="text-2xl font-black" style={{ color: "var(--text-primary)" }}>Tady začneš</h2>
        <p className="text-sm mt-1" style={{ color: "var(--text-secondary)" }}>Podle diagnostiky máš nastavenou úroveň každého tématu. Trénink pak přidá nebo ubere sám podle tvých odpovědí.</p>
      </div>

      <div className="mm-karta p-2 sm:p-3 flex flex-col">
        {radky.map((r) => {
          const b = r.u !== null ? BARVY[r.u] : { bg: "#EEF0F5", fg: "#5A6480" };
          return (
            <div key={r.tema} className="flex items-center gap-2 px-2 py-2.5 border-t first:border-t-0" style={{ borderColor: "var(--border-color)" }} data-testid={`tady-zacnes-${r.tema}`} data-uroven={r.u ?? ""}>
              <span className="flex-1 min-w-0 text-sm font-bold leading-snug" style={{ color: "var(--text-primary)" }}>{r.label}</span>
              <span className="shrink-0 text-xs font-extrabold px-2.5 py-1 rounded-full" style={{ background: b.bg, color: b.fg }}>
                {r.u !== null ? NAZEV_UROVNE[r.u] : `${r.v.correct} z ${r.v.total}`}
              </span>
              {dostupna.has(r.tema) ? (
                <button type="button" onClick={() => onStart(r.tema)} className="shrink-0 text-xs font-black px-3 py-1.5 rounded-lg text-white" style={{ background: "#0D1B3E" }}>Procvičit →</button>
              ) : (
                <span className="shrink-0 text-xs font-semibold px-1" style={{ color: "var(--text-muted)" }}>🔒 Premium</span>
              )}
            </div>
          );
        })}
      </div>

      {(prvni?.u !== undefined && prvni?.u !== null) && (
        <p className="rounded-2xl px-4 py-3 text-sm font-semibold" style={{ background: "#F6F5FF", color: "#2E2A7A", border: "1px solid #E1DEFB" }} data-testid="tady-zacnes-veta">
          💬 {VETA[prvni.u](prvni.label)}{nejlepsi ? ` ${VETA[3](nejlepsi.label)}` : ""}
        </p>
      )}

      <button type="button" onClick={() => onStart(start)} className="mm-tlacitko w-full py-3.5 text-white font-black rounded-xl text-base" style={{ background: "linear-gradient(135deg, #0D1B3E 0%, #2E6DA4 100%)" }}>
        {tlacitkoStart}
      </button>
      {children}
      {onOpakovat && (
        <button type="button" onClick={onOpakovat} className="w-full py-2.5 font-medium rounded-xl border text-sm" style={{ borderColor: "var(--border-color)", color: "var(--text-secondary)" }}>
          🔄 Opakovat diagnostiku
        </button>
      )}
      <Link href="/trenink" className="text-center text-sm underline" style={{ color: "var(--text-secondary)" }}>Nebo vybrat jiné téma</Link>
    </div>
  );
}
