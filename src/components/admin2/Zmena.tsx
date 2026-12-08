/**
 * Společné drobnosti pro sekce ve stylu Wixu: posun proti minulému období u dlaždice, změna v bodech a barevné procento.
 * Číslo je vždy vidět, barva jen doplňuje.
 */
export interface DlazdiceSrovnani { hodnota: number; predchozi: number | null; format?: "procenta" | "cas"; mensiJeLepsi?: boolean; neutralni?: boolean }

const barva = (r: number, d: Pick<DlazdiceSrovnani, "mensiJeLepsi" | "neutralni">) =>
  r === 0 || d.neutralni ? "var(--a-slaby)" : (d.mensiJeLepsi ? r < 0 : r > 0) ? "var(--a-ok)" : "var(--a-spatne)";

export function ZmenaDlazdice({ d }: { d: DlazdiceSrovnani }) {
  if (d.predchozi === null) return null;
  if (d.format === "procenta") {
    if (!d.predchozi && !d.hodnota) return null;
    const r = d.hodnota - d.predchozi;
    return <small className="a2-zm" style={{ color: barva(r, d) }}>{r > 0 ? "+" : ""}{r} b.</small>;
  }
  if (!d.predchozi) return <small className="a2-zm" style={{ color: "var(--a-slaby)" }}>{d.hodnota ? "nové" : ""}</small>;
  const z = Math.round(((d.hodnota - d.predchozi) / d.predchozi) * 100);
  return <small className="a2-zm" style={{ color: barva(z, d) }}>{z > 0 ? "+" : ""}{z} %</small>;
}

export function ZmenaBodu({ b, mensiJeLepsi }: { b: number | null; mensiJeLepsi?: boolean }) {
  if (b === null) return <span className="a2-s">–</span>;
  return <span className="a2-zm" style={{ color: barva(b, { mensiJeLepsi }) }}>{b > 0 ? "▲ +" : b < 0 ? "▼ " : ""}{b} b.</span>;
}

/** Úspěšnost jako barevný štítek: od 75 % zelená, od 50 % oranžová, pod 50 % červená. */
export function BarvaPct({ p }: { p: number | null }) {
  if (p === null) return <span className="a2-s">–</span>;
  const c = p >= 75 ? "var(--a-ok)" : p >= 50 ? "var(--a-pozor)" : "var(--a-spatne)";
  return <span className="a2-pct" style={{ background: `color-mix(in srgb, ${c} 16%, white)`, color: `color-mix(in srgb, ${c} 80%, black)` }}>{p} %</span>;
}
