"use client";

import { useState } from "react";
import { useSoukromi } from "./SoukromiUctu";

/**
 * Domov: jednorázová otázka na věk pro účty bez odpovědi (Karel 3. 12. 2026). Dokud žák neodpoví, platí totéž
 * co pod 15 let: připomínky, tipy a upozornění jen se souhlasem rodiče. Odpověď jde změnit v profilu.
 */
export default function VekKarta() {
  const { stav, chyba, zmen } = useSoukromi();
  const [hotovo, setHotovo] = useState<null | boolean>(null);
  if (!stav || (stav.vek15 !== null && hotovo === null)) return null;
  if (hotovo !== null) {
    return (
      <div className="order-1 lg:order-none mm-karta p-4 text-sm" style={{ color: "#5F6982" }} data-testid="vek-karta-hotovo">
        {hotovo ? "Díky! Připomínky a upozornění si nastavíš v profilu." : "Díky! Připomínky a tipy ti může zapnout rodič. Pozvat ho můžeš v profilu v části Týdenní report pro rodiče."}
      </div>
    );
  }
  const odpovez = async (v: boolean) => { if (await zmen({ akce: "vek", vek15: v, zdroj: "domov" })) setHotovo(v); };
  return (
    <div className="order-1 lg:order-none mm-karta p-4 lg:p-5 flex flex-col gap-3" style={{ border: "2px solid #5B55D6", background: "linear-gradient(180deg,#f3f2fd,#fff 60%)" }} data-testid="vek-karta">
      <b className="text-base" style={{ color: "#0D1B3E" }}>Je ti aspoň 15 let?</b>
      <p className="text-sm" style={{ color: "#5F6982" }}>Mladším 15 let posíláme připomínky tréninku, tipy a upozornění jen se souhlasem rodiče.</p>
      {chyba && <p className="text-[13px] text-red-700">{chyba}</p>}
      <div className="flex gap-2">
        <button type="button" onClick={() => void odpovez(true)} className="flex-1 py-3 rounded-2xl font-extrabold text-white" style={{ background: "#0D1B3E" }} data-testid="vek-karta-ano">Ano, 15 a víc</button>
        <button type="button" onClick={() => void odpovez(false)} className="flex-1 py-3 rounded-2xl font-bold" style={{ color: "#0D1B3E", border: "1.5px solid #E4E6EF", background: "#fff" }} data-testid="vek-karta-ne">Ne, méně</button>
      </div>
    </div>
  );
}
