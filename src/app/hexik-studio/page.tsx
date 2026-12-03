"use client";

import { useEffect, useRef } from "react";
import { vytvorHexika3D, type Hexik3D, type Vyraz3D } from "@/lib/hexik3d/scena";

/**
 * Studio pro obrázky a animace Hexíka (posty na Facebook, rozbory testů nanečisto). Není v menu, nic neukládá.
 * Hexík se kreslí na průhledném pozadí a čas řídí skript přes window.__studio (scripts/hexik-pozy.mjs):
 *   __studio.nastav(podoba, etapa), __studio.nalada(vyraz), __studio.reaguj(animace), __studio.krok(dt)
 * Ruční ovládání: /hexik-studio?podoba=klasik&etapa=1
 */
declare global {
  interface Window {
    __studio?: { nastav: (p: string, e: number) => void; nalada: (v: Vyraz3D) => void; reaguj: (a: string) => void; krok: (dt: number) => void; pripraveno: boolean };
  }
}

export default function HexikStudio() {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const obal = ref.current;
    if (!obal) return;
    // Plátno vzniká při každém připojení znovu: zrušené plátno (forceContextLoss) by už WebGL nedalo
    const canvas = document.createElement("canvas");
    canvas.dataset.testid = "hexik-studio";
    canvas.style.cssText = "width:100vw;height:100vh;display:block";
    obal.appendChild(canvas);
    const q = new URLSearchParams(window.location.search);
    document.documentElement.style.background = "transparent";
    document.body.style.background = "transparent";
    const h: Hexik3D = vytvorHexika3D(canvas, q.get("podoba") ?? "klasik", Number(q.get("etapa") ?? 1), { rucne: true });
    window.__studio = {
      nastav: (p, e) => h.nastav(p, e),
      nalada: (v) => h.nalada(v),
      reaguj: (a) => h.reaguj(a),
      krok: (dt) => h.krok(dt),
      pripraveno: true,
    };
    h.krok(0.016);
    return () => { h.znic(); canvas.remove(); delete window.__studio; };
  }, []);
  return <div ref={ref} style={{ position: "fixed", inset: 0, background: "transparent" }} />;
}
