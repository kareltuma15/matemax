"use client";

import { useId } from "react";
import type { Diagram } from "@/types";
import { oblouk, bodyUhelPricka, bodyTrojuhelnik, bodyObdelnik, bodyMnohouhelnik, bodyKvadr, LICHOBEZNIK, KRUH, PAPRSKY, VALEC, ROVNOBEZNIK } from "@/lib/diagram-geometrie";
import type { KresleniUlohy } from "@/lib/kresleni";
import KresleniVrstva, { VYSKA_PRUHU, skrytePopisky } from "./KresleniVrstva";

/**
 * Vykreslí parametrický diagram úlohy jako SVG. Barvy dědí přes currentColor,
 * takže figura funguje ve světlém i tmavém režimu; akcent (úhly, kóty) je modrý.
 *
 * Přidání typu: nová varianta v `Diagram` (types) + větev ve `switch` níže.
 */

const AKCENT = "#2E6DA4";

export default function DiagramView({ diagram, kresleni }: { diagram: Diagram; kresleni?: { zapis: KresleniUlohy; stupen: number } }) {
  const kreslim = kresleni && kresleni.stupen > 0;
  const pruh = kreslim && kresleni.stupen >= 2;
  const skryt = kreslim ? skrytePopisky(kresleni.zapis, kresleni.stupen) : [];
  // <style> uvnitř SVG platí pro celou stránku – skrývání popisků se omezí jen na tento obrázek
  const trida = `kr-${useId().replace(/[^a-zA-Z0-9]/g, "")}`;
  return (
    <div
      className="w-full flex justify-center my-1"
      style={{ color: "var(--text-primary)" }}
      role="img"
      aria-label="Obrázek k úloze"
    >
      <svg viewBox={`0 0 320 ${210 + (pruh ? VYSKA_PRUHU : 0)}`} width="100%" style={{ maxWidth: 340 }} className={skryt.length ? `kr-skryva ${trida}` : undefined} data-kresleni={kreslim ? kresleni.stupen : undefined}>
        {skryt.length > 0 && <style>{skryt.map((k) => `.${trida} [data-k="${k}"]`).join(",") + "{opacity:0}"}</style>}
        {kreslim && <KresleniVrstva diagram={diagram} zapis={kresleni.zapis} stupen={kresleni.stupen} vrstva="pod" />}
        {renderDiagram(diagram)}
        {kreslim && <KresleniVrstva diagram={diagram} zapis={kresleni.zapis} stupen={kresleni.stupen} vrstva="nad" />}
      </svg>
    </div>
  );
}

function renderDiagram(d: Diagram) {
  switch (d.typ) {
    case "uhel_pricka": return <UhelPricka d={d} />;
    case "trojuhelnik": return <Trojuhelnik d={d} />;
    case "obdelnik":    return <Obdelnik d={d} />;
    case "lichobeznik": return <Lichobeznik d={d} />;
    case "kruh":        return <Kruh d={d} />;
    case "kolac":       return <KolacovyGraf d={d} />;
    case "sloupce":     return <SloupcovyGraf d={d} />;
    case "mnohouhelnik": return <Mnohouhelnik d={d} />;
    case "teleso":      return <Teleso d={d} />;
    case "paprsky":     return <Paprsky d={d} />;
    case "figuralni":   return <Figuralni d={d} />;
    case "rovnobeznik": return <Rovnobeznik d={d} />;
    case "thales":      return <Thales d={d} />;
    default:            return null;
  }
}

// ── Oblouk úhlu mezi dvěma rameny (úhly ve stupních) + popisek na ose ─────────
// Nejkratší (menší) úhel mezi rameny; delší popisky (např. „126°30′") sedí dál od středu, ať nekříží ramena.
// Geometrie je v lib/diagram-geometrie.ts (sdílí ji kreslení nápovědy). `k` = jméno popisku pro skrytí při kreslení.
function Oblouk({ cx, cy, a1, a2, label, r = 18, k }: { cx: number; cy: number; a1: number; a2: number; label: string; r?: number; k?: string }) {
  const o = oblouk(cx, cy, a1, a2, r, label);
  return (
    <g>
      <path d={o.d} fill="none" stroke={AKCENT} strokeWidth="2.5" />
      <text data-k={k} x={o.popisek.x.toFixed(1)} y={o.popisek.y.toFixed(1)} fontSize={o.dlouhy ? "11.5" : "13"} fontWeight="800" fill={AKCENT} stroke="none" textAnchor="middle" dominantBaseline="middle">{label}</text>
    </g>
  );
}

// ── Rovnoběžky p ∥ q proťaté příčkou ─────────────────────────────────────────
function UhelPricka({ d }: { d: Extract<Diagram, { typ: "uhel_pricka" }> }) {
  // Daný úhel = ostrý vpravo nahoře u P1 (mezi p vpravo a příčkou vzhůru); hledaný podle vztahu
  // (souhlasný = stejná poloha u P2, střídavý = protilehlý roh u P2, vedlejší a vrcholový u P1).
  const { pY, qY, Tbot, Ttop, dany, hledany } = bodyUhelPricka(d.hledany);

  return (
    <g stroke="currentColor" strokeWidth="2" fill="none">
      {/* rovnoběžky */}
      <line x1="30" y1={pY} x2="295" y2={pY} />
      <line x1="30" y1={qY} x2="295" y2={qY} />
      {/* příčka (přesah za průsečíky) */}
      <line x1={Tbot[0]} y1={Tbot[1]} x2={Ttop[0]} y2={Ttop[1]} />
      {/* šipky rovnoběžnosti */}
      <path d={`M 285 ${pY - 4} l 8 4 l -8 4`} />
      <path d={`M 285 ${qY - 4} l 8 4 l -8 4`} />
      {/* popisky přímek */}
      <text x="20" y={pY + 4} fontSize="14" fontWeight="700" fill="currentColor" stroke="none">p</text>
      <text x="20" y={qY + 4} fontSize="14" fontWeight="700" fill="currentColor" stroke="none">q</text>
      {/* daný úhel */}
      <Oblouk {...dany} label={`${d.danyUhel}°`} k="dany" />
      {/* hledaný úhel */}
      <Oblouk {...hledany} label="?" k="hledany" />
    </g>
  );
}

// ── Trojúhelník ABC ──────────────────────────────────────────────────────────
function Trojuhelnik({ d }: { d: Extract<Diagram, { typ: "trojuhelnik" }> }) {
  // Když je u vrcholu A zadaný SKUTEČNÝ pravý úhel (ne ten hledaný — ten je
  // neznámý a nemůžeme podle něj kreslit), vykresli ho tak, aby vrchol A
  // OPRAVDU svíral 90°, ne jen s textovým „90°" nalepeným na obecný trojúhelník.
  // (Rozšíření na pravý úhel u B/C lze doplnit stejným způsobem, až bude potřeba.)
  const { pravyUhelA, A, B, C, popisky: P } = bodyTrojuhelnik(d);
  const uhelLabel = (which: "alfa" | "beta" | "gama", val?: number) =>
    d.hledany === which ? "?" : val !== undefined ? `${val}°` : null;
  return (
    <g stroke="currentColor" strokeWidth="2" fill="none">
      <polygon points={`${A[0]},${A[1]} ${B[0]},${B[1]} ${C[0]},${C[1]}`} fill={`${AKCENT}14`} />
      {/* značka pravého úhlu u A — malý čtvereček v rohu, standardní konvence */}
      {pravyUhelA && (
        <path d={`M ${A[0] + 14},${A[1]} L ${A[0] + 14},${A[1] - 14} L ${A[0]},${A[1] - 14}`} stroke={AKCENT} strokeWidth="1.5" />
      )}
      {/* vrcholy */}
      <text x={A[0] - 14} y={A[1] + 6} fontSize="15" fontWeight="700" fill="currentColor" stroke="none">A</text>
      <text x={B[0] + 6} y={B[1] + 6} fontSize="15" fontWeight="700" fill="currentColor" stroke="none">B</text>
      <text x={C[0] - 4} y={C[1] - 8} fontSize="15" fontWeight="700" fill="currentColor" stroke="none">C</text>
      {/* úhly */}
      {uhelLabel("alfa", d.alfa) && <text data-k="alfa" x={P.alfa.x} y={P.alfa.y} fontSize="14" fontWeight="700" fill={AKCENT} stroke="none">{uhelLabel("alfa", d.alfa)}</text>}
      {uhelLabel("beta", d.beta) && <text data-k="beta" x={P.beta.x} y={P.beta.y} fontSize="14" fontWeight="700" fill={AKCENT} stroke="none" textAnchor="end">{uhelLabel("beta", d.beta)}</text>}
      {uhelLabel("gama", d.gama) && <text data-k="gama" x={P.gama.x} y={P.gama.y} fontSize="14" fontWeight="700" fill={AKCENT} stroke="none" textAnchor="middle">{uhelLabel("gama", d.gama)}</text>}
      {/* strany */}
      {d.strany?.c && <text data-k="c" x={P.c.x} y={P.c.y} fontSize="13" fill="currentColor" stroke="none" textAnchor="middle">{d.strany.c}</text>}
      {d.strany?.b && <text data-k="b" x={P.b.x} y={P.b.y} fontSize="13" fill="currentColor" stroke="none" textAnchor="end">{d.strany.b}</text>}
      {d.strany?.a && <text data-k="a" x={P.a.x} y={P.a.y} fontSize="13" fill="currentColor" stroke="none">{d.strany.a}</text>}
    </g>
  );
}

// ── Obdélník s kótami ────────────────────────────────────────────────────────
// Poměr stran ODPOVÍDÁ zadaným číslům — čtverec (6×6) se tak i skutečně
// vykreslí jako čtverec, ne jako obdélník s dosazenými popisky.
function Obdelnik({ d }: { d: Extract<Diagram, { typ: "obdelnik" }> }) {
  const { cx, cy, rw, rh, x0, y0 } = bodyObdelnik(d);
  return (
    <g stroke="currentColor" strokeWidth="2" fill="none">
      <rect x={x0} y={y0} width={rw} height={rh} fill={`${AKCENT}14`} />
      {/* kóta šířky */}
      <text data-k="sirka" x={cx} y={y0 + rh + 20} fontSize="14" fontWeight="600" fill={AKCENT} stroke="none" textAnchor="middle">{d.sirka}</text>
      {/* kóta výšky */}
      <text data-k="vyska" x={x0 - 12} y={cy} fontSize="14" fontWeight="600" fill={AKCENT} stroke="none" textAnchor="middle" transform={`rotate(-90 ${x0 - 12} ${cy})`}>{d.vyska}</text>
    </g>
  );
}

// ── Lichoběžník se základnami a ∥ c a výškou v ───────────────────────────────
function Lichobeznik({ d }: { d: Extract<Diagram, { typ: "lichobeznik" }> }) {
  // Rovnoramenný obrys: dolní základna širší, horní vycentrovaná.
  const { yTop, yBot, botL, botR, topL, topR } = LICHOBEZNIK;
  return (
    <g stroke="currentColor" strokeWidth="2" fill="none">
      <polygon points={`${botL},${yBot} ${botR},${yBot} ${topR},${yTop} ${topL},${yTop}`} fill={`${AKCENT}14`} />
      {/* horní základna c */}
      {d.c && <text data-k="c" x={(topL + topR) / 2} y={yTop - 8} fontSize="13" fontWeight="600" fill={AKCENT} stroke="none" textAnchor="middle">{d.c}</text>}
      {/* dolní základna a */}
      {d.a && <text data-k="a" x={(botL + botR) / 2} y={yBot + 18} fontSize="13" fontWeight="600" fill={AKCENT} stroke="none" textAnchor="middle">{d.a}</text>}
      {/* výška v — svislá čárkovaná kóta uvnitř */}
      {d.vyska && (
        <>
          <line x1={topL} y1={yTop} x2={topL} y2={yBot} strokeWidth="1.3" strokeDasharray="4 3" stroke={AKCENT} />
          {/* popisek dovnitř vpravo od čárkované čáry — mimo levé rameno */}
          <text data-k="v" x={topL + 8} y={(yTop + yBot) / 2} fontSize="13" fontWeight="600" fill={AKCENT} stroke="none" textAnchor="start" dominantBaseline="middle">{d.vyska}</text>
        </>
      )}
      {/* levé rameno d */}
      {d.d && <text data-k="d" x={(botL + topL) / 2 - 8} y={(yTop + yBot) / 2} fontSize="12" fill="currentColor" stroke="none" textAnchor="end" dominantBaseline="middle">{d.d}</text>}
      {/* pravé rameno b */}
      {d.b && <text data-k="b" x={(botR + topR) / 2 + 8} y={(yTop + yBot) / 2} fontSize="12" fill="currentColor" stroke="none" dominantBaseline="middle">{d.b}</text>}
    </g>
  );
}

// ── Kruh s poloměrem nebo průměrem ───────────────────────────────────────────
function Kruh({ d }: { d: Extract<Diagram, { typ: "kruh" }> }) {
  const { cx, cy, r } = KRUH;
  return (
    <g stroke="currentColor" strokeWidth="2" fill="none">
      <circle cx={cx} cy={cy} r={r} fill={`${AKCENT}14`} />
      <circle cx={cx} cy={cy} r={2.5} fill="currentColor" stroke="none" />
      {d.prumer ? (
        <>
          {/* průměr — vodorovná úsečka přes střed */}
          <line x1={cx - r} y1={cy} x2={cx + r} y2={cy} strokeWidth="1.6" stroke={AKCENT} />
          <text data-k="d" x={cx} y={cy - 8} fontSize="13" fontWeight="600" fill={AKCENT} stroke="none" textAnchor="middle">{d.prumer}</text>
        </>
      ) : d.polomer ? (
        <>
          {/* poloměr — úsečka ze středu doprava */}
          <line x1={cx} y1={cy} x2={cx + r} y2={cy} strokeWidth="1.6" stroke={AKCENT} />
          <text data-k="r" x={cx + r / 2} y={cy - 8} fontSize="13" fontWeight="600" fill={AKCENT} stroke="none" textAnchor="middle">{d.polomer}</text>
        </>
      ) : null}
    </g>
  );
}

// ── Koláčový graf ke slovní úloze (formát CERMAT) ────────────────────────────
const PIE = ["#2E6DA4", "#7cb3e8", "#f59e0b", "#10b981", "#ef4444", "#8b5cf6"];

// Kontrastní barva textu na dané výplni (bílá na tmavé, tmavá na světlé).
function textOn(hex: string): string {
  const r = parseInt(hex.slice(1, 3), 16), g = parseInt(hex.slice(3, 5), 16), b = parseInt(hex.slice(5, 7), 16);
  return 0.299 * r + 0.587 * g + 0.114 * b > 150 ? "#0D1B3E" : "#fff";
}

function KolacovyGraf({ d }: { d: Extract<Diagram, { typ: "kolac" }> }) {
  const cx = 92, cy = 116, r = 74;
  const at = (deg: number, rad: number): [number, number] => {
    const a = (deg * Math.PI) / 180;
    return [cx + rad * Math.cos(a), cy + rad * Math.sin(a)];
  };
  const casti = d.casti;
  const jedna = casti.length === 1 || casti[0].procenta >= 99.9; // celý kruh

  // Počáteční úhly výsečí — bez mutace: prefixový součet předchozích procent.
  const sweeps = casti.map((c) => (c.procenta / 100) * 360);
  const starts = sweeps.map((_, i) => -90 + sweeps.slice(0, i).reduce((a, b) => a + b, 0));
  const vysece = casti.map((c, i) => {
    const start = starts[i], sweep = sweeps[i];
    const end = start + sweep, mid = start + sweep / 2;
    const p1 = at(start, r), p2 = at(end, r);
    const large = sweep > 180 ? 1 : 0;
    const lp = at(mid, r * 0.6);          // popisek % uvnitř výseče (nikdy se neořízne)
    return { c, path: `M ${cx} ${cy} L ${p1[0].toFixed(1)} ${p1[1].toFixed(1)} A ${r} ${r} 0 ${large} 1 ${p2[0].toFixed(1)} ${p2[1].toFixed(1)} Z`, lp };
  });

  return (
    <g>
      {d.nazev && (
        <text x={cx} y={14} fontSize="12.5" fontWeight="800" fill="currentColor" textAnchor="middle">{d.nazev}</text>
      )}

      {/* výseče */}
      {jedna ? (
        <circle cx={cx} cy={cy} r={r} fill={PIE[0]} stroke="#fff" strokeWidth="2" />
      ) : (
        vysece.map((v, i) => (
          <path key={`s${i}`} d={v.path} fill={PIE[i % PIE.length]} stroke="#fff" strokeWidth="2" />
        ))
      )}

      {/* popisky procent uvnitř výsečí (kontrastní barva); skrytá → „?" */}
      {!jedna && vysece.map((v, i) => (
        <text key={`p${i}`} x={v.lp[0].toFixed(1)} y={(v.lp[1] + 3.5).toFixed(1)} fontSize="11" fontWeight="800" fill={textOn(PIE[i % PIE.length])} stroke="none" textAnchor="middle">
          {v.c.skryta ? "?" : `${v.c.procenta} %`}
        </text>
      ))}

      {/* legenda vpravo */}
      {casti.map((c, i) => {
        const ly = cy - (casti.length - 1) * 11 + i * 22;
        return (
          <g key={`l${i}`}>
            <rect x={210} y={ly - 9} width={13} height={13} rx={2} fill={PIE[i % PIE.length]} />
            <text x={228} y={ly + 1.5} fontSize="11.5" fill="currentColor" stroke="none" dominantBaseline="middle">{c.label}</text>
          </g>
        );
      })}
    </g>
  );
}

// ── Sloupcový graf ke slovní úloze (formát CERMAT) ───────────────────────────
// Nejmenší „hezký" krok ≥ x (1, 2, 2.5, 5, 10 × mocnina 10) — pro dělení osy y.
function niceStep(x: number): number {
  if (x <= 0) return 1;
  const pow = Math.pow(10, Math.floor(Math.log10(x)));
  for (const m of [1, 2, 2.5, 5, 10]) if (pow * m >= x) return pow * m;
  return pow * 10;
}

function SloupcovyGraf({ d }: { d: Extract<Diagram, { typ: "sloupce" }> }) {
  const ox = 34, plotRight = 302, plotTop = 28, baseY = 170;
  const plotW = plotRight - ox, plotH = baseY - plotTop;
  const n = d.sloupce.length;
  // Skryté sloupce NEovlivňují škálu (jinak by měřítko mohlo prozradit hodnotu).
  const maxV = Math.max(...d.sloupce.filter((s) => !s.skryta).map((s) => s.hodnota), 1);
  const step = niceStep(maxV / 4);
  const axisMax = step * Math.ceil(maxV / step);
  const slot = plotW / n;
  const barW = Math.min(slot * 0.58, 46);
  const my = (v: number) => baseY - (v / axisMax) * plotH;

  const nTicks = Math.round(axisMax / step);
  const ticks = Array.from({ length: nTicks + 1 }, (_, k) => k * step);
  const fmt = (v: number) => (Number.isInteger(v) ? String(v) : v.toFixed(1).replace(".", ","));

  return (
    <g>
      {d.nazev && (
        <text x={(ox + plotRight) / 2} y={14} fontSize="12.5" fontWeight="800" fill="currentColor" textAnchor="middle">{d.nazev}</text>
      )}

      {/* vodorovné dělící čáry + popisky osy y */}
      {ticks.map((t, i) => (
        <g key={`t${i}`}>
          <line x1={ox} y1={my(t)} x2={plotRight} y2={my(t)} stroke={i === 0 ? "currentColor" : "#cbd5e1"} strokeWidth={i === 0 ? 1.6 : 1} />
          <text x={ox - 5} y={my(t) + 3.5} fontSize="9.5" fill="currentColor" stroke="none" textAnchor="end" opacity="0.75">{fmt(t)}</text>
        </g>
      ))}

      {/* osa y + popisek jednotky */}
      <line x1={ox} y1={plotTop - 4} x2={ox} y2={baseY} stroke="currentColor" strokeWidth="1.6" />
      {d.jednotka && (
        <text x={ox - 2} y={plotTop - 9} fontSize="9.5" fontWeight="600" fill="currentColor" stroke="none" textAnchor="start" opacity="0.85">{d.jednotka}</text>
      )}

      {/* sloupce s hodnotou a popiskem; skrytý → čárkovaný obrys přes celou
          výšku + „?" uprostřed (nesmí napovědět velikost) */}
      {d.sloupce.map((s, i) => {
        const cxb = ox + slot * (i + 0.5);
        if (s.skryta) {
          return (
            <g key={`b${i}`}>
              <rect x={cxb - barW / 2} y={plotTop} width={barW} height={baseY - plotTop} rx={2} fill="none" stroke={AKCENT} strokeWidth="1.5" strokeDasharray="4 4" opacity="0.55" />
              <text x={cxb} y={(plotTop + baseY) / 2 + 5} fontSize="15" fontWeight="800" fill={AKCENT} stroke="none" textAnchor="middle">?</text>
              <text x={cxb} y={baseY + 13} fontSize="10.5" fill="currentColor" stroke="none" textAnchor="middle">{s.label}</text>
            </g>
          );
        }
        const y = my(s.hodnota);
        return (
          <g key={`b${i}`}>
            <rect x={cxb - barW / 2} y={y} width={barW} height={baseY - y} rx={2} fill={PIE[i % PIE.length]} />
            <text x={cxb} y={y - 4} fontSize="11" fontWeight="800" fill="currentColor" stroke="none" textAnchor="middle">{fmt(s.hodnota)}</text>
            <text x={cxb} y={baseY + 13} fontSize="10.5" fill="currentColor" stroke="none" textAnchor="middle">{s.label}</text>
          </g>
        );
      })}
    </g>
  );
}

// ── Mnohoúhelník s vnitřními úhly ────────────────────────────────────────────
// Vrcholy z předlohy (schéma, ne k měřítku); úhly nese popisek, null = „?".
function Mnohouhelnik({ d }: { d: Extract<Diagram, { typ: "mnohouhelnik" }> }) {
  const { V, popisky } = bodyMnohouhelnik(d.uhly);

  return (
    <g stroke="currentColor" strokeWidth="2" fill="none">
      <polygon points={V.map((p) => `${p[0]},${p[1]}`).join(" ")} fill={`${AKCENT}14`} />
      {popisky.map((l, i) => {
        // popisek úhlu posunutý od vrcholu ke středu
        const u = d.uhly[i];
        return (
          <text key={`u${i}`} data-k={`u:${i}`} x={l.x.toFixed(1)} y={l.y.toFixed(1)} fontSize="13" fontWeight="700" fill={AKCENT} stroke="none" textAnchor="middle">
            {u === null ? "?" : `${u}°`}
          </text>
        );
      })}
    </g>
  );
}

// ── Prostorová tělesa (šikmá axonometrie) ────────────────────────────────────
function Teleso({ d }: { d: Extract<Diagram, { typ: "teleso" }> }) {
  if (d.tvar === "valec") return <Valec d={d} />;
  return <Kvadr d={d} />;
}

function Kvadr({ d }: { d: Extract<Diagram, { typ: "teleso" }> }) {
  // Rozměry stěn ODPOVÍDAJÍ zadaným číslům — krychle (a=a=a) tak i vizuálně vypadá jako krychle
  // (čtvercová přední stěna), ne jako obecný kvádr s nalepenými popisky. Body v lib/diagram-geometrie.ts.
  const { aL, bL, cL, FTL, FTR, FBR, FBL, BTL, BTR, BBR, BBL, popisky } = bodyKvadr(d);
  const pts = (arr: [number, number][]) => arr.map((p) => `${p[0]},${p[1]}`).join(" ");
  return (
    <g stroke="currentColor" strokeWidth="2" fill="none">
      {/* skryté hrany */}
      <g strokeWidth="1.3" strokeDasharray="4 3" opacity="0.7">
        <line x1={BBL[0]} y1={BBL[1]} x2={BTL[0]} y2={BTL[1]} />
        <line x1={BBL[0]} y1={BBL[1]} x2={BBR[0]} y2={BBR[1]} />
        <line x1={BBL[0]} y1={BBL[1]} x2={FBL[0]} y2={FBL[1]} />
      </g>
      {/* viditelné stěny */}
      <polygon points={pts([FTL, FTR, BTR, BTL])} fill={`${AKCENT}10`} />
      <polygon points={pts([FTR, FBR, BBR, BTR])} fill={`${AKCENT}18`} />
      <polygon points={pts([FTL, FTR, FBR, FBL])} fill={`${AKCENT}0c`} />
      {/* kóty šířky a výšky — přímo pod/vedle hrany, jednoznačné samy o sobě */}
      {aL && <text data-k="a" x={popisky.a.x} y={popisky.a.y} fontSize="13" fontWeight="600" fill={AKCENT} stroke="none" textAnchor="middle">{aL}</text>}
      {cL && <text data-k="c" x={popisky.c.x} y={popisky.c.y} fontSize="13" fontWeight="600" fill={AKCENT} stroke="none" textAnchor="end">{cL}</text>}
      {/* hloubka: popisek OTOČENÝ podél směru hrany FTR–BTR — stejná konvence
          jako u výšky Obdelnik (otočený text = "jede" po hraně, kterou
          popisuje). Barevná hrana i kótovací čára s vynášecími čarami
          (předchozí pokusy) na malém mobilním displeji nestačily. Otočený
          text vizuálně kopíruje přesně tu jednu šikmou čáru, takže je
          jednoznačné, ke které patří, i bez dalších pomocných prvků. */}
      {bL && (
        <text data-k="b" x={popisky.b.x} y={popisky.b.y} fontSize="13" fontWeight="700" fill={AKCENT} stroke="none" textAnchor="middle" transform={`rotate(${(popisky.b.rotate ?? 0).toFixed(1)} ${popisky.b.x} ${popisky.b.y})`}>{bL}</text>
      )}
    </g>
  );
}

// ── Rovnoběžník ABCD s úhly (styl CERMAT, i vnější 4α) ───────────────────────
function Rovnobeznik({ d }: { d: Extract<Diagram, { typ: "rovnobeznik" }> }) {
  const { A, B, C, D } = ROVNOBEZNIK;
  const ang = (from: [number, number], to: [number, number]) => (Math.atan2(to[1] - from[1], to[0] - from[0]) * 180) / Math.PI;
  const u = d.uhly ?? {};
  return (
    <g stroke="currentColor" strokeWidth="2" fill="none">
      {d.vnejsiA && <line x1={A[0]} y1={A[1]} x2={18} y2={A[1]} />}
      <polygon points={`${A[0]},${A[1]} ${B[0]},${B[1]} ${C[0]},${C[1]} ${D[0]},${D[1]}`} fill={`${AKCENT}10`} />
      {/* vrcholy */}
      <text x={A[0] - 12} y={A[1] + 14} fontSize="14" fontWeight="700" fill="currentColor" stroke="none">A</text>
      <text x={B[0] + 5} y={B[1] + 14} fontSize="14" fontWeight="700" fill="currentColor" stroke="none">B</text>
      <text x={C[0] + 5} y={C[1] - 4} fontSize="14" fontWeight="700" fill="currentColor" stroke="none">C</text>
      <text x={D[0] - 14} y={D[1] - 4} fontSize="14" fontWeight="700" fill="currentColor" stroke="none">D</text>
      {/* vnitřní úhly */}
      {u.A && <Oblouk cx={A[0]} cy={A[1]} a1={ang(A, B)} a2={ang(A, D)} label={u.A} r={20} k="A" />}
      {u.B && <Oblouk cx={B[0]} cy={B[1]} a1={ang(B, A)} a2={ang(B, C)} label={u.B} r={20} k="B" />}
      {u.C && <Oblouk cx={C[0]} cy={C[1]} a1={ang(C, B)} a2={ang(C, D)} label={u.C} r={20} k="C" />}
      {u.D && <Oblouk cx={D[0]} cy={D[1]} a1={ang(D, A)} a2={ang(D, C)} label={u.D} r={20} k="D" />}
      {/* vnější úhel u A (mezi prodlouženou základnou a AD) */}
      {d.vnejsiA && <Oblouk cx={A[0]} cy={A[1]} a1={180} a2={ang(A, D)} label={d.vnejsiA} r={26} k="vnejsiA" />}
    </g>
  );
}

// ── Thalés: trojúhelník v kružnici opsané (AB průměr, pravý úhel u C) ─────────
function Thales({ d }: { d: Extract<Diagram, { typ: "thales" }> }) {
  const S: [number, number] = [160, 116], r = 78;
  const rad = (deg: number) => (deg * Math.PI) / 180;
  const A: [number, number] = [S[0] - r, S[1]], B: [number, number] = [S[0] + r, S[1]];
  // Vrchol C kreslíme na PEVNOU přehlednou pozici (obrázek je ilustrační) — jinak
  // se pro velké středové úhly C přiblíží k A a popisky se překrývají.
  const Cvis = 118;
  const C: [number, number] = [S[0] + r * Math.cos(rad(-Cvis)), S[1] + r * Math.sin(rad(-Cvis))];
  const ang = (from: [number, number], to: [number, number]) => (Math.atan2(to[1] - from[1], to[0] - from[0]) * 180) / Math.PI;
  // značka pravého úhlu u C
  const s = 12;
  const uC1: [number, number] = [C[0] + s * Math.cos(rad(ang(C, A))), C[1] + s * Math.sin(rad(ang(C, A)))];
  const uC2: [number, number] = [C[0] + s * Math.cos(rad(ang(C, B))), C[1] + s * Math.sin(rad(ang(C, B)))];
  const uCc: [number, number] = [uC1[0] + uC2[0] - C[0], uC1[1] + uC2[1] - C[1]];
  return (
    <g stroke="currentColor" strokeWidth="2" fill="none">
      <circle cx={S[0]} cy={S[1]} r={r} stroke="currentColor" strokeWidth="1.6" opacity="0.55" />
      <polygon points={`${A[0]},${A[1]} ${B[0]},${B[1]} ${C[0].toFixed(1)},${C[1].toFixed(1)}`} fill={`${AKCENT}12`} />
      <line x1={S[0]} y1={S[1]} x2={C[0].toFixed(1)} y2={C[1].toFixed(1)} strokeWidth="1.4" strokeDasharray="4 3" stroke={AKCENT} />
      <circle cx={S[0]} cy={S[1]} r="2.4" fill="currentColor" stroke="none" />
      {/* pravý úhel u C */}
      <path d={`M ${uC1[0].toFixed(1)} ${uC1[1].toFixed(1)} L ${uCc[0].toFixed(1)} ${uCc[1].toFixed(1)} L ${uC2[0].toFixed(1)} ${uC2[1].toFixed(1)}`} stroke={AKCENT} strokeWidth="1.5" />
      {/* středový úhel CSB — oblouk u S, popisek ručně do volného místa vpravo dole */}
      {d.stredLabel && (
        <g>
          <path d={`M ${(S[0] + 18).toFixed(1)} ${S[1]} A 18 18 0 0 0 ${(S[0] + 18 * Math.cos(rad(-Cvis))).toFixed(1)} ${(S[1] + 18 * Math.sin(rad(-Cvis))).toFixed(1)}`} stroke={AKCENT} strokeWidth="2" fill="none" />
          <text x={S[0] + 26} y={S[1] - 8} fontSize="12" fontWeight="800" fill={AKCENT} stroke="none">{d.stredLabel}</text>
        </g>
      )}
      {/* vrcholy */}
      <text x={A[0] - 14} y={A[1] + 5} fontSize="14" fontWeight="700" fill="currentColor" stroke="none">A</text>
      <text x={B[0] + 6} y={B[1] + 5} fontSize="14" fontWeight="700" fill="currentColor" stroke="none">B</text>
      <text x={C[0] + (C[0] < S[0] ? -16 : 6)} y={C[1] - 4} fontSize="14" fontWeight="700" fill="currentColor" stroke="none">C</text>
      <text x={S[0] - 3} y={S[1] + 16} fontSize="12" fontWeight="700" fill="currentColor" stroke="none">S</text>
      {/* úhly u A, B */}
      {d.uhelA && <Oblouk cx={A[0]} cy={A[1]} a1={ang(A, B)} a2={ang(A, C)} label={d.uhelA} r={16} />}
      {d.uhelB && <Oblouk cx={B[0]} cy={B[1]} a1={ang(B, A)} a2={ang(B, C)} label={d.uhelB} r={16} />}
    </g>
  );
}

// ── Figurální posloupnost (obrazec z jednotkových čtverečků) ─────────────────
function Figuralni({ d }: { d: Extract<Diagram, { typ: "figuralni" }> }) {
  const rows = d.rady.length;
  const maxRow = Math.max(...d.rady, 1);
  const availW = 300, availH = d.popisek ? 158 : 176, topY = d.popisek ? 30 : 16;
  const s = Math.min(26, availW / maxRow, availH / rows); // strana čtverečku
  const gridH = s * rows;
  const y0 = topY + (availH - gridH) / 2;
  return (
    <g>
      {d.popisek && (
        <text x={160} y={16} fontSize="12.5" fontWeight="800" fill="currentColor" textAnchor="middle">{d.popisek}</text>
      )}
      {d.rady.map((n, ri) => {
        const rowW = n * s;
        const x0 = 160 - rowW / 2;
        const y = y0 + ri * s;
        return Array.from({ length: n }, (_, ci) => (
          <rect key={`${ri}-${ci}`} x={(x0 + ci * s).toFixed(1)} y={y.toFixed(1)} width={s} height={s}
            fill={`${AKCENT}1f`} stroke={AKCENT} strokeWidth="1.5" />
        ));
      })}
    </g>
  );
}

// ── Přímky/paprsky jedním bodem (těžší úhly) ─────────────────────────────────
function Paprsky({ d }: { d: Extract<Diagram, { typ: "paprsky" }> }) {
  const { cx, cy, R } = PAPRSKY;
  const rad = (deg: number) => (deg * Math.PI) / 180;
  const at = (deg: number, rr: number): [number, number] => [cx + rr * Math.cos(rad(deg)), cy + rr * Math.sin(rad(deg))];
  return (
    <g fill="none">
      {/* paprsky */}
      {d.paprsky.map((p, i) => {
        const e = at(p.smer, R);
        const l = at(p.smer, R + 10);
        return (
          <g key={`p${i}`}>
            <line x1={cx} y1={cy} x2={e[0].toFixed(1)} y2={e[1].toFixed(1)} stroke="currentColor" strokeWidth="2" />
            {p.label && <text x={l[0].toFixed(1)} y={(l[1] + 4).toFixed(1)} fontSize="13" fontWeight="700" fill="currentColor" stroke="none" textAnchor="middle">{p.label}</text>}
          </g>
        );
      })}
      {/* průsečík */}
      <circle cx={cx} cy={cy} r="2.5" fill="currentColor" stroke="none" />
      {/* označené úhly */}
      {d.uhly?.map((u, i) => {
        const a1 = d.paprsky[u.mezi[0]].smer, a2 = d.paprsky[u.mezi[1]].smer;
        if (u.pravy) {
          const s = 13;
          const p1 = at(a1, s), p2 = at(a2, s);
          const corner: [number, number] = [p1[0] + p2[0] - cx, p1[1] + p2[1] - cy];
          return <path key={`u${i}`} d={`M ${p1[0].toFixed(1)} ${p1[1].toFixed(1)} L ${corner[0].toFixed(1)} ${corner[1].toFixed(1)} L ${p2[0].toFixed(1)} ${p2[1].toFixed(1)}`} stroke={AKCENT} strokeWidth="1.6" />;
        }
        return <Oblouk key={`u${i}`} cx={cx} cy={cy} a1={a1} a2={a2} label={u.popis} r={u.r ?? 20} k={`uhel:${i}`} />;
      })}
    </g>
  );
}

function Valec({ d }: { d: Extract<Diagram, { typ: "teleso" }> }) {
  const { cx, topY, botY, rx, ry } = VALEC;
  return (
    <g stroke="currentColor" strokeWidth="2" fill="none">
      {/* plášť */}
      <line x1={cx - rx} y1={topY} x2={cx - rx} y2={botY} />
      <line x1={cx + rx} y1={topY} x2={cx + rx} y2={botY} />
      {/* dolní podstava: přední oblouk plně, zadní čárkovaně */}
      <path d={`M ${cx - rx} ${botY} A ${rx} ${ry} 0 0 0 ${cx + rx} ${botY}`} />
      <path d={`M ${cx - rx} ${botY} A ${rx} ${ry} 0 0 1 ${cx + rx} ${botY}`} strokeWidth="1.3" strokeDasharray="4 3" opacity="0.7" />
      {/* horní podstava */}
      <ellipse cx={cx} cy={topY} rx={rx} ry={ry} fill={`${AKCENT}14`} />
      {/* poloměr */}
      {d.r && (
        <>
          <line x1={cx} y1={topY} x2={cx + rx} y2={topY} strokeWidth="1.5" stroke={AKCENT} />
          <circle cx={cx} cy={topY} r="2" fill="currentColor" stroke="none" />
          {/* poloměr: popisek nad horní podstavu, mimo elipsu (jinak se překrývá) */}
          <text data-k="r" x={cx} y={topY - ry - 5} fontSize="12.5" fontWeight="600" fill={AKCENT} stroke="none" textAnchor="middle">{d.r}</text>
        </>
      )}
      {/* výška */}
      {d.v && <text data-k="v" x={cx + rx + 8} y={(topY + botY) / 2 + 4} fontSize="12.5" fontWeight="600" fill={AKCENT} stroke="none" textAnchor="start">{d.v}</text>}
    </g>
  );
}
