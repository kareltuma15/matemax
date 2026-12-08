"use client";

import { useState, useTransition } from "react";
import { useToast } from "./Toast";
import { ulozPoznamku } from "@/app/(admin)/admin/novy/analytika/akce";

/** Poznámka do grafu návštěvníků (přešla ze starého adminu): v grafu se ukáže jako červená značka v daný den. */
export default function PoznamkaForm({ dnes, demo }: { dnes: string; demo: boolean }) {
  const toast = useToast();
  const [pending, start] = useTransition();
  const [den, setDen] = useState(dnes);
  const [text, setText] = useState("");
  return (
    <details data-testid="a2-poznamka">
      <summary style={{ cursor: "pointer", fontWeight: 800, minHeight: 32, display: "flex", alignItems: "center", fontSize: 13 }}>+ Přidat poznámku do grafu</summary>
      <div style={{ display: "grid", gap: 8, gridTemplateColumns: "repeat(auto-fit, minmax(140px, 1fr))", marginTop: 6 }}>
        <label className="a2-pole">Den<input type="date" value={den} max={dnes} onChange={(e) => setDen(e.target.value)} /></label>
        <label className="a2-pole">Text<input type="text" value={text} maxLength={120} placeholder="např. nová úvodní stránka" onChange={(e) => setText(e.target.value)} /></label>
      </div>
      <button type="button" className="a2-btn a2-male" style={{ marginTop: 8 }} disabled={pending || !text.trim()} onClick={() => start(async () => {
        try {
          if (!demo) await ulozPoznamku(den, text);
          toast({ text: demo ? "V demu se poznámka neukládá" : "Poznámka uložena" });
          setText("");
        } catch (e) { toast({ text: e instanceof Error ? e.message : "Uložení se nepovedlo" }); }
      })}>Uložit poznámku</button>
    </details>
  );
}
