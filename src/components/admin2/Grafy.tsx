/**
 * Grafy nového adminu ve stylu Wixu (mockup 8. 12. 2026). Čisté SVG bez knihoven, serverové komponenty, šířka 100 %
 * (viewBox se škáluje), barvy z proměnných adminu. Každý graf má aria-label a popisek osy po týdnech.
 */

const dm = (d: string) => { const [, m, den] = d.split("-"); return `${Number(den)}. ${Number(m)}.`; };

export interface SloupecDne {
  d: string;
  /** Hodnoty skládaných sloupců (zdola nahoru), barvy podle `barvy`. */
  hodnoty: number[];
  /** Zelená tečka pod osou (např. den s tréninkem). */
  tecka?: boolean;
  /** Značka nad sloupcem (např. utracené krystaly) s popiskem. */
  znacka?: string | null;
  popis?: string;
}

/** Skládané sloupce po dnech + tečky pod osou + značky nad sloupci. */
export function SloupceDnu({ data, barvy, popis, vyska = 190, testid }: { data: SloupecDne[]; barvy: string[]; popis: string; vyska?: number; testid?: string }) {
  const W = 600, H = vyska, L = 30, R = 6, T = 18, B = 34;
  const max = Math.max(1, ...data.map((x) => x.hodnoty.reduce((a, b) => a + b, 0)));
  const krok = (W - L - R) / Math.max(1, data.length);
  const sirka = Math.max(3, krok * 0.68);
  const y = (v: number) => T + (H - T - B) * (1 - v / max);
  const mrizka = [...new Set([0, 0.5, 1].map((p) => Math.round(max * p)))];
  const popisky = data.map((x, i) => ({ x, i })).filter(({ i }) => i % 7 === 0 || (i === data.length - 1 && i % 7 >= 4));
  // Popisky os jsou HTML nad grafem, aby měly stejnou velikost na telefonu i na počítači (SVG se škáluje)
  const stitek: React.CSSProperties = { position: "absolute", fontSize: 11, color: "var(--a-slaby)", lineHeight: 1, whiteSpace: "nowrap", pointerEvents: "none" };
  return (
    <div style={{ position: "relative" }} data-testid={testid}>
    {mrizka.map((v) => <span key={v} aria-hidden="true" style={{ ...stitek, left: 0, top: `calc(${(y(v) / H) * 100}% - 6px)` }}>{v}</span>)}
    {popisky.map(({ x, i }) => <span key={x.d} aria-hidden="true" style={{ ...stitek, left: `${((L + krok * i + krok / 2) / W) * 100}%`, bottom: 0, transform: "translateX(-50%)" }}>{dm(x.d)}</span>)}
    <svg viewBox={`0 0 ${W} ${H}`} style={{ width: "100%", height: "auto", display: "block" }} role="img" aria-label={popis}>
      {mrizka.map((v) => (
        <g key={v}>
          <line x1={L} x2={W - R} y1={y(v)} y2={y(v)} stroke="var(--a-linka)" strokeDasharray={v ? "3 4" : undefined} />
        </g>
      ))}
      {data.map((x, i) => {
        const cx = L + krok * i + krok / 2;
        let zaklad = 0;
        return (
          <g key={x.d}>
            <title>{x.popis ?? `${dm(x.d)}: ${x.hodnoty.join(" / ")}`}</title>
            {x.hodnoty.map((v, j) => {
              if (!v) return null;
              const y1 = y(zaklad + v), y0 = y(zaklad);
              zaklad += v;
              return <rect key={j} x={cx - sirka / 2} y={y1} width={sirka} height={Math.max(1, y0 - y1)} rx={Math.min(3, sirka / 3)} fill={barvy[j] ?? "var(--a-akcent)"} />;
            })}
            {x.znacka && <><path d={`M${cx} ${y(zaklad) - 12} l4 4 l-4 4 l-4 -4z`} fill="var(--a-pozor)" /><text x={cx} y={y(zaklad) - 15} textAnchor="middle" fontSize="9" fontWeight="700" fill="var(--a-pozor)">{x.znacka}</text></>}
            {x.tecka && <circle cx={cx} cy={H - B + 8} r={3} fill="var(--a-ok)" />}
          </g>
        );
      })}
    </svg>
    </div>
  );
}

/** Vodorovné pruhy s popiskem a hodnotou (žebříček částí, zdrojů, stránek). */
export function Pruhy({ radky, barva = "var(--a-akcent)", testid }: { radky: { nazev: string; hodnota: number; popis: string; title?: string }[]; barva?: string; testid?: string }) {
  const max = Math.max(1, ...radky.map((r) => r.hodnota));
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 7 }} data-testid={testid}>
      {radky.map((r) => (
        <div key={r.nazev} title={r.title} style={{ display: "grid", gridTemplateColumns: "minmax(0, 9em) 1fr auto", gap: 8, alignItems: "center", fontSize: 13 }}>
          <span style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{r.nazev}</span>
          <span className="a2-pruh"><span style={{ width: `${Math.max(2, Math.round((r.hodnota / max) * 100))}%`, background: barva }} /></span>
          <span className="a2-s" style={{ textAlign: "right", whiteSpace: "nowrap" }}>{r.popis}</span>
        </div>
      ))}
    </div>
  );
}

export function Legenda({ polozky }: { polozky: { barva: string; nazev: string; tecka?: boolean; kosoctverec?: boolean }[] }) {
  return (
    <div className="a2-legenda">
      {polozky.map((p) => <span key={p.nazev}><i style={{ background: p.barva, borderRadius: p.tecka ? "50%" : 3, transform: p.kosoctverec ? "rotate(45deg) scale(.8)" : undefined }} />{p.nazev}</span>)}
    </div>
  );
}
