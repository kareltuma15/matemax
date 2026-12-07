"use client";

import { allExamples } from "@/data/examples";
import kresleni from "@/data/napovedy/kresleni.json";
import DiagramView from "@/components/DiagramView";
import MathText from "@/components/MathText";
import type { KresleniVse } from "@/lib/kresleni";

const VSE = kresleni as unknown as KresleniVse;
const NAZVY = ["Bez nápovědy", "1 · Kam se dívat", "2 · První krok", "3 · Celý postup", "4 · Řešení"];

/** `/nahled?kresleni=1` – všechny úlohy s kreslením, každá ve všech stupních vedle sebe (kontrola pro Karla, e2e). `&ids=` vybere úlohy. */
export default function NahledKresleni({ ids }: { ids?: string[] }) {
  const ulohy = allExamples.filter((e) => VSE[e.id] && e.image?.kind === "parametric" && (!ids || ids.includes(e.id)));
  return (
    <div className="mx-auto flex max-w-[1500px] flex-col gap-6 p-4">
      <h1 className="text-2xl font-black" style={{ color: "#0D1B3E" }}>Kreslení do obrázků · {ulohy.length} úloh</h1>
      {ulohy.map((e) => (
        <section key={e.id} className="rounded-2xl border bg-white p-4" data-testid={`kresleni-uloha-${e.id}`} style={{ borderColor: "#DDE2EF" }}>
          <p className="mb-1 text-xs font-bold" style={{ color: "#5B55D6" }}>{e.tema} · {e.podtema} · {e.id}</p>
          <p className="mb-3 font-bold" style={{ color: "#0D1B3E" }}><MathText text={e.zadani} /> <span className="font-normal text-slate-500">→ {e.odpoved}</span></p>
          <div className="grid gap-3" style={{ gridTemplateColumns: "repeat(auto-fill, minmax(230px, 1fr))" }}>
            {[0, 1, 2, 3, 4].map((s) => (
              <figure key={s} className="rounded-xl border p-2" style={{ borderColor: "#EEF0F6" }} data-testid={`kresleni-stupen-${s}`}>
                <figcaption className="mb-1 text-[11px] font-extrabold uppercase tracking-wider" style={{ color: "#5B55D6" }}>{NAZVY[s]}</figcaption>
                {e.image?.kind === "parametric" && <DiagramView diagram={e.image.diagram} kresleni={s ? { zapis: VSE[e.id], stupen: s } : undefined} />}
              </figure>
            ))}
          </div>
        </section>
      ))}
    </div>
  );
}
