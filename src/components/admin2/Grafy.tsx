/**
 * Grafy nového adminu ve stylu Wixu (mockup 8. 12. 2026). Čisté SVG bez knihoven, serverové komponenty, šířka 100 %
 * (viewBox se škáluje), barvy z proměnných adminu. Každý graf má aria-label a popisek osy po týdnech.
 */

const dm = (d: string) => { if (!/^\d{4}-/.test(d)) return d; const [, m, den] = d.split("-"); return `${Number(den)}. ${Number(m)}.`; };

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
export function SloupceDnu({ data, barvy, popis, vyska = 190, testid, kazdy = 7 }: { data: SloupecDne[]; barvy: string[]; popis: string; vyska?: number; testid?: string; /** popisek osy u každého n-tého sloupce */ kazdy?: number }) {
  const W = 600, H = vyska, L = 30, R = 6, T = 18, B = 34;
  const max = Math.max(1, ...data.map((x) => x.hodnoty.reduce((a, b) => a + b, 0)));
  const krok = (W - L - R) / Math.max(1, data.length);
  const sirka = Math.max(3, krok * 0.68);
  const y = (v: number) => T + (H - T - B) * (1 - v / max);
  const mrizka = [...new Set([0, max / 2, max].filter((v) => Number.isInteger(v) || max >= 10).map(Math.round))];
  const popisky = data.map((x, i) => ({ x, i })).filter(({ i }) => i % kazdy === 0 || (i === data.length - 1 && i % kazdy >= Math.ceil(kazdy / 2)));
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

const stitekOsy: React.CSSProperties = { position: "absolute", fontSize: 11, color: "var(--a-slaby)", lineHeight: 1, whiteSpace: "nowrap", pointerEvents: "none" };

/** Malý graf do dlaždice (čára s plochou). */
export function Mini({ rada, barva = "var(--a-akcent)", plna }: { rada: number[]; barva?: string; plna?: boolean }) {
  if (rada.length < 2) return null;
  const w = 92, h = 30, max = Math.max(1, ...rada), n = rada.length - 1;
  const body = rada.map((v, i) => `${((i / n) * w).toFixed(1)},${(h - 3 - (v / max) * (h - 6)).toFixed(1)}`).join(" ");
  return (
    <svg viewBox={`0 0 ${w} ${h}`} width={plna ? "100%" : w} height={h} preserveAspectRatio={plna ? "none" : undefined} aria-hidden="true" style={{ flex: "none", display: "block" }}>
      <polyline points={`0,${h} ${body} ${w},${h}`} fill={barva} opacity="0.12" stroke="none" />
      <polyline points={body} fill="none" stroke={barva} strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
    </svg>
  );
}

/** Čára „teď“ s plochou, tečkovaně minulé období a dole sloupce (např. registrace) ve vlastním měřítku. */
export function CaraSrovnani({ body, popis, testid, nazevSloupce = "registrace", znacky = [] }: { body: { stitek: string; ted: number; pred: number; sloupec: number }[]; popis: string; testid?: string; nazevSloupce?: string; /** svislé značky (poznámky do grafu) u bodu s indexem i */ znacky?: { i: number; text: string }[] }) {
  const W = 640, H = 290, L = 30, R = 8, T = 14, B = 30, SL = 46;
  const max = Math.max(1, ...body.flatMap((b) => [b.ted, b.pred]));
  const maxS = Math.max(1, ...body.map((b) => b.sloupec));
  const n = Math.max(1, body.length - 1);
  const x = (i: number) => L + ((W - L - R) * i) / n;
  const y = (v: number) => T + (H - T - B - SL - 6) * (1 - v / max);
  const cara = (k: "ted" | "pred") => body.map((b, i) => `${x(i).toFixed(1)},${y(b[k]).toFixed(1)}`).join(" ");
  const mrizka = [...new Set([0, max / 2, max].filter((v) => Number.isInteger(v) || max >= 10).map(Math.round))];
  const krokPopisku = Math.max(1, Math.ceil(body.length / 6));
  const sirka = Math.max(2, ((W - L - R) / body.length) * 0.55);
  return (
    <div style={{ position: "relative" }} data-testid={testid}>
      {mrizka.map((v) => <span key={v} aria-hidden="true" style={{ ...stitekOsy, left: 0, top: `calc(${(y(v) / H) * 100}% - 6px)` }}>{v}</span>)}
      {body.map((b, i) => (i % krokPopisku === 0 ? <span key={i} aria-hidden="true" style={{ ...stitekOsy, left: `${(x(i) / W) * 100}%`, bottom: 0, transform: i === 0 ? "none" : "translateX(-50%)" }}>{b.stitek}</span> : null))}
      <svg viewBox={`0 0 ${W} ${H}`} style={{ width: "100%", height: "auto", display: "block" }} role="img" aria-label={popis}>
        {mrizka.map((v) => <line key={v} x1={L} x2={W - R} y1={y(v)} y2={y(v)} stroke="var(--a-linka)" strokeDasharray={v ? "3 4" : undefined} />)}
        <polyline points={`${x(0)},${y(0)} ${cara("ted")} ${x(body.length - 1)},${y(0)}`} fill="var(--a-akcent)" opacity="0.1" stroke="none" />
        <polyline points={cara("pred")} fill="none" stroke="#9C98E6" strokeWidth="2" strokeDasharray="5 5" strokeLinejoin="round" />
        <polyline points={cara("ted")} fill="none" stroke="var(--a-akcent)" strokeWidth="3" strokeLinejoin="round" strokeLinecap="round" />
        {body.map((b, i) => {
          const h = (b.sloupec / maxS) * SL;
          return (
            <g key={i}>
              <title>{`${b.stitek}: ${b.ted} (minule ${b.pred}), ${nazevSloupce} ${b.sloupec}`}</title>
              <rect x={x(i) - sirka / 2} y={H - B - h} width={sirka} height={Math.max(0, h)} rx="2" fill="#F5A623" />
              <rect x={x(i) - Math.max(6, sirka) / 2} y={T} width={Math.max(6, sirka)} height={H - T - B} fill="transparent" />
            </g>
          );
        })}
        <line x1={L} x2={W - R} y1={H - B} y2={H - B} stroke="var(--a-linka)" />
        {znacky.map((z, j) => (
          <g key={`z${j}`} data-testid="a2-znacka">
            <title>{`${body[z.i]?.stitek ?? ""}: ${z.text}`}</title>
            <line x1={x(z.i)} x2={x(z.i)} y1={T} y2={H - B} stroke="#E0565B" strokeWidth="1.5" strokeDasharray="2 3" />
            <circle cx={x(z.i)} cy={T + 2} r={5} fill="#E0565B" />
          </g>
        ))}
      </svg>
    </div>
  );
}

/** Koláč (prstenec) s podíly. */
export function Kobliha({ casti, popis }: { casti: { nazev: string; hodnota: number; barva: string }[]; popis: string }) {
  const r = 44, o = 2 * Math.PI * r, soucet = casti.reduce((a, c) => a + c.hodnota, 0);
  let posun = 0;
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
      <svg viewBox="0 0 120 120" width="104" height="104" role="img" aria-label={popis} style={{ flex: "none" }}>
        <circle cx="60" cy="60" r={r} fill="none" stroke="var(--a-linka)" strokeWidth="20" />
        {soucet > 0 && casti.map((c) => {
          const delka = (c.hodnota / soucet) * o;
          const el = <circle key={c.nazev} cx="60" cy="60" r={r} fill="none" stroke={c.barva} strokeWidth="20" strokeDasharray={`${delka} ${o}`} strokeDashoffset={-posun} transform="rotate(-90 60 60)" />;
          posun += delka;
          return el;
        })}
      </svg>
      <div style={{ fontSize: 13.5, lineHeight: 1.9 }}>
        {casti.map((c) => <div key={c.nazev}><span style={{ color: c.barva }}>●</span> {c.nazev} <b>{soucet ? Math.round((c.hodnota / soucet) * 100) : 0} %</b> <span className="a2-s">({c.hodnota})</span></div>)}
      </div>
    </div>
  );
}

/** Mapa den × dvouhodinový blok, sytější = víc lidí. */
export function MapaDnu({ mapa, dny, testid }: { mapa: number[][]; dny: string[]; testid?: string }) {
  const max = Math.max(1, ...mapa.flat());
  return (
    <div style={{ display: "grid", gridTemplateColumns: "26px repeat(12, minmax(0, 1fr))", gap: 3, fontSize: 10.5, color: "var(--a-slaby)" }} data-testid={testid} role="img" aria-label="Kdy lidé chodí: den v týdnu a dvouhodinový blok">
      <span />
      {Array.from({ length: 12 }, (_, b) => <span key={b} style={{ textAlign: "center" }}>{b % 2 === 0 ? b * 2 : ""}</span>)}
      {mapa.map((r, d) => (
        <div key={d} style={{ display: "contents" }}>
          <span style={{ alignSelf: "center" }}>{dny[d]}</span>
          {r.map((n, b) => <span key={b} title={`${dny[d]} ${b * 2}–${b * 2 + 2} h: ${n} lidí`} style={{ aspectRatio: "1.3", borderRadius: 4, background: n ? `color-mix(in srgb, var(--a-akcent) ${Math.round(12 + (n / max) * 88)}%, white)` : "var(--a-bg)" }} />)}
        </div>
      ))}
    </div>
  );
}
