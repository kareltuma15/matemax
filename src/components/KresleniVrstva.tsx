"use client";

import type { Diagram } from "@/types";
import { kostra, oblouk, type PopisekG } from "@/lib/diagram-geometrie";
import { popisPomocne, type KresleniUlohy } from "@/lib/kresleni";

/**
 * Vrstva kreslení nápovědy přes parametrický obrázek (DiagramView). Každý stupeň přidá vrstvu a předchozí
 * zůstávají; nové čáry se „dokreslí“ (animace, bez ní při prefers-reduced-motion). Pravidla v lib/kresleni.ts.
 */

/** O kolik se obrázek od 2. stupně prodlouží dolů kvůli pruhu se vzorcem. */
export const VYSKA_PRUHU = 34;

/** Popisky obrázku, které kreslení nahrazuje (skryjí se, na jejich místě je nový text). */
export function skrytePopisky(z: KresleniUlohy, stupen: number): string[] {
  const s = new Set<string>();
  if (stupen >= 1) Object.keys(z.pismena ?? {}).forEach((k) => s.add(k));
  if (stupen >= 4) z.vysledekNa.filter((k) => k !== "stred").forEach((k) => s.add(k));
  return [...s];
}

function Text({ p, children, className, velikost }: { p: PopisekG; children: string; className: string; velikost?: number }) {
  return (
    <text
      x={p.x.toFixed(1)}
      y={p.y.toFixed(1)}
      className={className}
      textAnchor={p.anchor ?? "start"}
      dominantBaseline={p.vStredu ? "middle" : undefined}
      style={velikost ? { fontSize: velikost } : undefined}
      transform={p.rotate ? `rotate(${p.rotate.toFixed(1)} ${p.x.toFixed(1)} ${p.y.toFixed(1)})` : undefined}
    >
      {children}
    </text>
  );
}

/**
 * `vrstva="pod"` se kreslí POD obrázek (zvýraznění čar a ploch, ať nepřekryje čáry ani popisky),
 * `"nad"` přes něj (oblouky úhlů, popisky, pomocné čáry, výsledek, pruh se vzorcem).
 */
export default function KresleniVrstva({ diagram, zapis, stupen, vrstva }: { diagram: Diagram; zapis: KresleniUlohy; stupen: number; vrstva: "pod" | "nad" }) {
  const k = kostra(diagram);
  if (vrstva === "pod") {
    return (
      <g className="kr-vrstva-pod" aria-hidden="true">
        {zapis.svit.map((jmeno) => {
          if (k.plochy[jmeno]) return <path key={jmeno} d={k.plochy[jmeno]} className="kr-plocha kr-objev" />;
          if (!k.uhly[jmeno] && k.cary[jmeno]) return <path key={jmeno} d={k.cary[jmeno]} pathLength={1} className="kr-svit kr-kresli" />;
          return null;
        })}
      </g>
    );
  }
  const misto = (jmeno: string): PopisekG | undefined => k.popiskyPismen?.[jmeno] ?? k.popisky[jmeno];
  const pruhText = stupen >= 4 ? zapis.reseni : stupen === 3 ? zapis.dosazeni : stupen === 2 ? zapis.vzorec : "";
  const vysledekVPopisku = new Set(stupen >= 4 ? zapis.vysledekNa : []);

  return (
    <g className="kr-vrstva" data-testid="kresleni" aria-hidden="true">
      {/* mezera v obrázku (brána v plotě) přes čáru obrázku */}
      {(zapis.pomocne ?? []).map((p, i) => {
        const g = p.od <= stupen ? k.pomocna(p) : null;
        return g?.mezera ? <path key={`m-${i}`} d={g.mezera} className="kr-mezera" /> : null;
      })}
      {/* 1: údaje – zvýraznit úhly (čáry a plochy jsou ve vrstvě pod obrázkem) a pojmenovat je písmeny ze vzorce */}
      {zapis.svit.map((jmeno) => {
        const u = k.uhly[jmeno];
        return u ? <path key={jmeno} d={oblouk(u.cx, u.cy, u.a1, u.a2, u.r).d} pathLength={1} className="kr-oblouk kr-kresli" /> : null;
      })}
      {Object.entries(zapis.pismena ?? {}).map(([jmeno, text]) =>
        misto(jmeno) && !vysledekVPopisku.has(jmeno) ? <Text key={`p-${jmeno}`} p={misto(jmeno)!} className="kr-popis kr-objev">{text}</Text> : null,
      )}

      {/* 2–3: pomocné čáry, které pravidlo používá (Z, půlkruh 180°, vrcholový úhel…) */}
      {(zapis.pomocne ?? []).map((p, i) => {
        const g = p.od <= stupen ? k.pomocna(p) : null;
        if (!g) return null;
        const popis = vysledekVPopisku.has(`pomocne:${i}`) ? undefined : popisPomocne(p, stupen);
        return (
          <g key={`h-${i}`}>
            {g.d && <path d={g.d} pathLength={1} className={`${g.pismeno ? "kr-pismeno-cara" : "kr-cara"} kr-kresli`} style={{ animationDelay: `${i * 250}ms` }} />}
            {g.prekryt?.map((t) => <Text key={t.text} p={t.p} className="kr-prekryt">{t.text}</Text>)}
            {popis && g.popisek && (
              <Text key={popis} p={g.popisek} className={`kr-popis kr-objev`} velikost={g.pismeno ? 22 : undefined}>{popis}</Text>
            )}
          </g>
        );
      })}

      {/* 4: výsledek na místo otazníku nebo doprostřed obrazce */}
      {stupen >= 4 && zapis.vysledekNa.map((kde) => {
        const pom = kde.startsWith("pomocne:") ? zapis.pomocne?.[Number(kde.slice(8))] : undefined;
        const p = kde === "stred" ? k.stred : pom ? k.pomocna(pom)?.popisek : misto(kde);
        return p ? <Text key={`v-${kde}`} p={p} className="kr-vysledek kr-objev" velikost={kde === "stred" ? 17 : undefined}>{zapis.vysledek}</Text> : null;
      })}

      {/* pruh pod obrázkem: vzorec → dosazení → výsledek */}
      {pruhText && (
        <text
          key={pruhText}
          x={160}
          y={210 + VYSKA_PRUHU / 2 + 2}
          className={`kr-pruh kr-objev ${stupen >= 4 ? "kr-pruh-reseni" : ""}`}
          textAnchor="middle"
          dominantBaseline="middle"
          style={{ fontSize: Math.min(15, 540 / pruhText.length) }}
          data-testid="kresleni-pruh"
        >
          {pruhText}
        </text>
      )}
    </g>
  );
}
