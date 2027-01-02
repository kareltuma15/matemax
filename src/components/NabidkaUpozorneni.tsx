"use client";

import { useEffect, useState } from "react";
import HexikObrazek from "@/components/hexik/HexikObrazek";
import { etapaHexika, nasazena } from "@/lib/sbirka";
import { useSbirka } from "@/lib/use-sbirka";
import { supabase } from "@/lib/supabase";
import { localDateStr } from "@/lib/date";
import { coNabidnout, naIphonu, odmitni, odmitnuto, pocetTreninku, umiUpozorneni, zapniUpozorneni, zPlochy } from "@/lib/upozorneni-zarizeni";
import type { Trida } from "@/types";

/** Značka Sdílet, jak ji zná iPhone: čtvereček se šipkou nahoru. */
const Sdilet = () => (
  <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#0A7AFF" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="inline-block align-[-3px] mx-0.5"><path d="M12 15V3M8 7l4-4l4 4M8 11H6v10h12V11h-2" /></svg>
);

/**
 * Hexík nabídne připomínky po dokončeném tréninku (schváleno 2. 1. 2027, docs/upozorneni-2027-01).
 * Na iPhonu mimo plochu ukáže krátký návod, protože tam upozornění fungují jen z appky na ploše.
 */
export default function NabidkaUpozorneni({ trida, kde }: { trida: Trida; kde: "trenink" | "domov" }) {
  const { stav } = useSbirka();
  const [co, setCo] = useState<"nabidka" | "navod" | "zapinam" | "hotovo" | "zakazano" | "nepovedlo" | null>(null);

  useEffect(() => {
    let zruseno = false;
    void supabase?.auth.getSession().then(({ data }) => {
      if (zruseno || !data.session) return; // bez účtu není komu posílat
      setCo(coNabidnout({
        kde, treninku: pocetTreninku(), iphone: naIphonu(), plocha: zPlochy(), umi: umiUpozorneni(),
        povoleni: "Notification" in window ? Notification.permission : null, odmitnuto: odmitnuto(), dnes: localDateStr(),
      }));
    });
    return () => { zruseno = true; };
  }, [kde]);

  if (!co) return null;
  const ano = async () => {
    setCo("zapinam");
    try { const r = await zapniUpozorneni(); setCo(r === "zapnuto" ? "hotovo" : r === "zakazano" ? "zakazano" : "nepovedlo"); } catch { setCo("nepovedlo"); }
  };
  const ne = () => { odmitni(localDateStr()); setCo(null); };
  const nadpis = { nabidka: "Mám ti trénink připomínat?", zapinam: "Mám ti trénink připomínat?", navod: "Chceš, ať ti trénink připomenu?", hotovo: "Platí, ozvu se!", zakazano: "Upozornění máš zakázaná", nepovedlo: "Teď se to nepovedlo" }[co];

  return (
    <section className="rounded-2xl p-4 flex items-start gap-3" style={{ background: "#EEF0FF", color: "#0D1B3E" }} aria-live="polite" data-testid="nabidka-upozorneni" data-stav={co}>
      <HexikObrazek podoba={nasazena(stav, trida, "podoba").klic} etapa={etapaHexika(stav.maxOdhad[trida])} className="w-16 h-16 shrink-0 object-contain" />
      <div className="flex-1 min-w-0 flex flex-col gap-2">
        <h2 className="text-base font-extrabold leading-snug">{nadpis}</h2>
        {(co === "nabidka" || co === "zapinam") && (
          <>
            <p className="text-sm leading-snug">Ozvu se nejvýš jednou denně. Vypneš mě kdykoli v profilu.</p>
            <div className="flex flex-wrap gap-2">
              <button type="button" onClick={() => void ano()} disabled={co === "zapinam"} className="mm-tlacitko rounded-xl px-4 py-2.5 text-sm font-extrabold disabled:opacity-60" style={{ background: "#5B55D6", color: "#fff" }} data-testid="upozorneni-ano" data-track="upozorneni-ano">{co === "zapinam" ? "Zapínám…" : "Ano, připomínej"}</button>
              <button type="button" onClick={ne} className="rounded-xl px-3 py-2.5 text-sm font-bold" style={{ color: "#4B46B0" }} data-testid="upozorneni-ne" data-track="upozorneni-ne">Teď ne</button>
            </div>
          </>
        )}
        {co === "navod" && (
          <>
            <ol className="text-sm leading-snug flex flex-col gap-1.5 list-decimal pl-5">
              <li>Klepni na Sdílet <Sdilet /> v liště prohlížeče.</li>
              <li>Vyber <b>Přidat na plochu</b>.</li>
              <li>Otevři MateMax z plochy, přihlas se a já se tě zeptám znovu.</li>
            </ol>
            <button type="button" onClick={ne} className="self-start rounded-xl px-4 py-2.5 text-sm font-extrabold" style={{ background: "#fff", color: "#4B46B0" }} data-testid="upozorneni-ne" data-track="upozorneni-navod-zavrit">Teď ne</button>
          </>
        )}
        {co === "hotovo" && <p className="text-sm leading-snug">Připomenu ti sérii, než skončí, nebo Úlohu dne.</p>}
        {co === "zakazano" && <p className="text-sm leading-snug">Povolíš je v nastavení telefonu nebo prohlížeče u MateMaxu. Pak je zapni v profilu.</p>}
        {co === "nepovedlo" && <p className="text-sm leading-snug">Zkus to později v profilu, část E-maily a upozornění.</p>}
      </div>
    </section>
  );
}
