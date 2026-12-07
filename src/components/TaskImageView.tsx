"use client";

import { useEffect, useState } from "react";
import type { TaskImage } from "@/types";
import { nactiKresleni, type KresleniUlohy } from "@/lib/kresleni";
import DiagramView from "./DiagramView";

/** Zápis kreslení nápovědy pro úlohu (lib/kresleni.ts); načte se, až když žák otevře nápovědu. */
function useKresleni(id: string | undefined, stupen: number): KresleniUlohy | null {
  const [zapis, setZapis] = useState<{ id: string; z: KresleniUlohy | null } | null>(null);
  const potreba = !!id && stupen > 0;
  useEffect(() => {
    if (!potreba || !id) return;
    let zivy = true;
    void nactiKresleni().then((vse) => { if (zivy) setZapis({ id, z: vse[id] ?? null }); });
    return () => { zivy = false; };
  }, [id, potreba]);
  return zapis && zapis.id === id ? zapis.z : null;
}

/**
 * Vykreslí obrázek úlohy podle hybridního modelu:
 *  - "parametric" → ostré, dark-mode-aware SVG přes DiagramView (opakující se typy),
 *  - "static"     → obrázek ze souboru v public/obrazky/ (nepravidelný dlouhý ocas).
 *
 * `kresleni` = id úlohy a stupeň nápovědy: do parametrického obrázku se kreslí postup (KresleniVrstva). Kreslený obrázek
 * je v nejnovějším otevřeném stupni nápovědy (NapovedaPanel), protože horní obrázek bývá po otevření nápovědy mimo obrazovku.
 *
 * Statický obrázek dostává bílé pozadí a rámeček, aby figura s tmavými tahy byla
 * čitelná i v tmavém režimu (statika na téma nereaguje). Preferuj SVG s
 * průhledným pozadím. Viz docs/OBRAZKOVE_ULOHY_STRATEGIE.md.
 */
export default function TaskImageView({ image, kresleni }: { image: TaskImage; kresleni?: { id: string; stupen: number; jenSKreslenim?: boolean } }) {
  const zapis = useKresleni(image.kind === "parametric" ? kresleni?.id : undefined, kresleni?.stupen ?? 0);
  // obrázek v nápovědě: jen když má úloha kreslení (jinak by se obrázek zbytečně zopakoval)
  if (kresleni?.jenSKreslenim && (image.kind !== "parametric" || !zapis)) return null;
  if (image.kind === "parametric") {
    return <DiagramView diagram={image.diagram} kresleni={zapis && kresleni ? { zapis, stupen: kresleni.stupen } : undefined} />;
  }

  if (image.kind === "tabulka") {
    const cell = (v: string | number | null) => (v === null || v === undefined ? "?" : String(v));
    return (
      <figure className="my-1 w-full">
        {image.nazev && (
          <figcaption className="text-center text-sm font-bold mb-2" style={{ color: "var(--text-primary)" }}>
            {image.nazev}
          </figcaption>
        )}
        <div className="overflow-x-auto">
          <table className="w-full text-sm border-collapse" style={{ color: "var(--text-primary)" }}>
            <thead>
              <tr>
                {image.hlavicka.map((h, i) => (
                  <th
                    key={i}
                    className="px-3 py-2 font-bold text-center"
                    style={{ background: "#eff6ff", border: "1px solid #cbd5e1", color: "#2E6DA4" }}
                  >
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {image.radky.map((r, ri) => (
                <tr key={ri}>
                  {r.map((c, ci) => (
                    <td
                      key={ci}
                      className={`px-3 py-2 text-center ${ci === 0 ? "font-semibold" : ""} ${c === null ? "font-black" : ""}`}
                      style={{
                        border: "1px solid #cbd5e1",
                        background: ci === 0 ? "#f8fafc" : "transparent",
                        color: c === null ? "#2E6DA4" : "var(--text-primary)",
                      }}
                    >
                      {cell(c)}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </figure>
    );
  }

  return (
    <div className="w-full flex justify-center my-1">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={image.url}
        width={image.width}
        height={image.height}
        alt={image.alt}
        loading="lazy"
        className="rounded-xl"
        style={{
          maxWidth: "100%",
          height: "auto",
          background: "#fff",
          border: "1px solid #e2e8f0",
          padding: 8,
        }}
      />
    </div>
  );
}
