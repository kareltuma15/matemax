"use client";

import { useState, useTransition } from "react";
import { useToast } from "./Toast";
import { ulozUtratu } from "@/app/(admin)/admin/novy/analytika/akce";

/**
 * Zadání útraty za reklamu za den (přešlo ze starého adminu). Zdroj musí odpovídat zdroji v odkazu reklamy
 * (např. „fb · 120250280402450491“), pak se útrata ukáže u zdroje a spočítá se cena za registraci.
 */
export default function UtrataForm({ zdroje, dnes, demo }: { zdroje: { kod: string; nazev: string }[]; dnes: string; demo: boolean }) {
  const toast = useToast();
  const [pending, start] = useTransition();
  const [den, setDen] = useState(dnes);
  const [zdroj, setZdroj] = useState(zdroje.find((z) => z.kod.startsWith("fb · "))?.kod ?? zdroje[0]?.kod ?? "");
  const [castka, setCastka] = useState("");
  const [kliky, setKliky] = useState("");
  return (
    <details className="a2-karta" data-testid="a2-utrata">
      <summary style={{ cursor: "pointer", fontWeight: 800, minHeight: 32, display: "flex", alignItems: "center" }}>Zadat útratu za reklamu</summary>
      <div style={{ display: "grid", gap: 8, gridTemplateColumns: "repeat(auto-fit, minmax(140px, 1fr))", marginTop: 8 }}>
        <label className="a2-pole">Den<input type="date" value={den} max={dnes} onChange={(e) => setDen(e.target.value)} /></label>
        <label className="a2-pole">Zdroj
          <input type="text" list="utrata-zdroje" value={zdroj} onChange={(e) => setZdroj(e.target.value)} maxLength={100} placeholder="fb · číslo kampaně" />
          <datalist id="utrata-zdroje">{zdroje.map((z) => <option key={z.kod} value={z.kod}>{z.nazev}</option>)}</datalist>
        </label>
        <label className="a2-pole">Útrata (Kč)<input type="number" inputMode="numeric" min={0} value={castka} onChange={(e) => setCastka(e.target.value)} /></label>
        <label className="a2-pole">Kliky z Meta<input type="number" inputMode="numeric" min={0} value={kliky} onChange={(e) => setKliky(e.target.value)} /></label>
      </div>
      <div className="a2-radek" style={{ marginTop: 8 }}>
        <button type="button" className="a2-btn a2-male" disabled={pending || !zdroj.trim() || castka === ""} onClick={() => start(async () => {
          try {
            if (!demo) await ulozUtratu(den, zdroj, Number(castka), Number(kliky || 0));
            toast({ text: demo ? "V demu se útrata neukládá" : "Útrata uložena" });
            setCastka(""); setKliky("");
          } catch (e) {
            toast({ text: e instanceof Error ? e.message : "Uložení se nepovedlo" });
          }
        })}>Uložit útratu</button>
        <span className="a2-s">Za stejný den a zdroj platí poslední zápis.</span>
      </div>
    </details>
  );
}
