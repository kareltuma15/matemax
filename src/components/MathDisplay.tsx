"use client";

/**
 * MathDisplay — renderuje matematické výrazy přes KaTeX.
 * Používá se pro příklady s `latex: true` (složené zlomky, CERMAT styl).
 * Stávající příklady bez `latex` stále používají MathText.
 *
 * Syntaxe v zadání:
 *   Inline LaTeX:  "Vypočti: $\frac{3}{4} - \frac{1}{2}$"
 *   Nebo čistý LaTeX bez dolarů (celé zadání je LaTeX výraz)
 */

import { useEffect, useRef } from "react";
import katex from "katex";
import { obalMatiku, jeCelaMatematika } from "@/lib/mathSegment";
import { SVIT_OD, SVIT_DO } from "@/lib/napovedy";

interface Props {
  /** LaTeX výraz — buď celé zadání, nebo s $...$ inline bloky */
  tex: string;
  /** Větší písmo pro zadání příkladu */
  displayMode?: boolean;
  className?: string;
}

export default function MathDisplay({ tex, displayMode = false, className }: Props) {
  const ref = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    if (!ref.current) return;
    try {
      // Zpracuj smíšený text — nahraď $...$ bloky KaTeX HTML
      const html = renderMixed(tex, displayMode);
      ref.current.innerHTML = html;
    } catch (err) {
      // Fallback — zobraz jako prostý text
      if (ref.current) ref.current.textContent = tex;
      console.warn("KaTeX render error:", err);
    }
  }, [tex, displayMode]);

  return (
    <span
      ref={ref}
      className={className}
      style={{ lineHeight: displayMode ? 2.2 : 1.6 }}
    />
  );
}

/**
 * Renderuje string který může obsahovat:
 *   - $...$ bloky (inline LaTeX)
 *   - Prostý text (renderuje se as-is)
 *   - Pokud string neobsahuje $, pokusí se ho renderovat jako LaTeX přímo
 */
function renderMixed(text: string, displayMode: boolean): string {
  if (!text.includes("$")) {
    // Věta bez matematické notace se NESMÍ poslat do KaTeXu — ten by z každého
    // písmene udělal kurzívní proměnnou a zahodil mezery („Z čísla 48
    // odečteme…" → „𝑍𝑐ˇıˊ𝑠𝑙𝑎48…").
    if (!/[\\^_{}]/.test(text)) return escapeHtml(text);
    // Celé zadání je jeden výraz → zachovej display režim (velké sázení).
    if (jeCelaMatematika(text)) {
      return katex.renderToString(text, { displayMode, throwOnError: false, trust: false, strict: false });
    }
    // Jinak jde o prózu proloženou matematikou (kroky „Výsledek: \frac{2}{3}").
    // Segmentace obalí jen matematické ostrovy; próza zůstane textem, takže se
    // háčky ani spojky nezlomí. Dál už to teče stejnou cestou jako $…$ zápis.
    text = obalMatiku(text);
    if (!text.includes("$")) return escapeHtml(text);
  }

  // Smíšený text — rozděl na části: text a $LaTeX$ bloky
  const parts = text.split(/(\$[^$]+\$)/g);
  return parts.map((part) => {
    if (part.startsWith("$") && part.endsWith("$")) {
      const latex = part.slice(1, -1);
      return katex.renderToString(latex, {
        displayMode: false,
        throwOnError: false,
        trust: false,
        strict: false,
      });
    }
    // Prostý text — escapuj HTML
    return escapeHtml(part);
  }).join("");
}

function escapeHtml(s: string): string {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    // rozsvícená část prózy (1. stupeň nápovědy)
    .split(SVIT_OD).join('<mark class="napoveda-svit">')
    .split(SVIT_DO).join("</mark>");
}
