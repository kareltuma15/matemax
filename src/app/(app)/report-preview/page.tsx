"use client";

import { useState } from "react";
import { buildReportHtml } from "@/lib/report-rodice";
import { ukazkaReportu } from "@/lib/report-ukazka";

// Náhled pondělního e-mailu rodičům s ukázkovými daty (nikomu se nic neposílá).

export default function ReportPreviewPage() {
  const [trida, setTrida] = useState<5 | 9>(9);
  const [varianta, setVarianta] = useState<"data" | "prvni" | "bez">("data");
  const [obdobi, setObdobi] = useState<"tyden" | "mesic">("tyden");
  const html = buildReportHtml({ ...ukazkaReportu(trida, varianta), obdobi });
  const tl = (aktivni: boolean) =>
    `px-3 py-1.5 rounded-full text-sm font-bold cursor-pointer transition-colors ${aktivni ? "bg-[#0D1B3E] text-white" : "bg-white text-[#0D1B3E] border border-[#E4E6EF] hover:border-[#4741B8]"}`;

  return (
    <div className="flex flex-col gap-4 max-w-3xl mx-auto w-full">
      <div>
        <h1 className="text-xl font-extrabold" style={{ color: "#0D1B3E" }}>E-mail rodičům: náhled</h1>
        <p className="text-sm mt-0.5" style={{ color: "#5F6982" }}>Ukázková data, nikomu se nic neposílá.</p>
      </div>
      <div className="flex flex-wrap gap-2">
        <button type="button" className={tl(trida === 9)} onClick={() => setTrida(9)}>9. třída</button>
        <button type="button" className={tl(trida === 5)} onClick={() => setTrida(5)}>5. třída</button>
        <span className="w-px bg-[#E4E6EF] mx-1" />
        <button type="button" className={tl(varianta === "data")} onClick={() => setVarianta("data")}>Po pár týdnech</button>
        <button type="button" className={tl(varianta === "prvni")} onClick={() => setVarianta("prvni")}>První report</button>
        <button type="button" className={tl(varianta === "bez")} onClick={() => setVarianta("bez")}>Dítě ještě nezačalo</button>
        <span className="w-px bg-[#E4E6EF] mx-1" />
        <button type="button" className={tl(obdobi === "tyden")} onClick={() => setObdobi("tyden")}>Týdenní</button>
        <button type="button" className={tl(obdobi === "mesic")} onClick={() => setObdobi("mesic")} data-testid="report-nahled-mesicni">Měsíční</button>
      </div>
      <div className="rounded-xl overflow-hidden border border-[#E4E6EF] bg-[#EEF0F8]" style={{ height: 1100 }}>
        <iframe title="Náhled e-mailu" className="w-full h-full border-0" sandbox="" srcDoc={html} data-testid="report-nahled" />
      </div>
    </div>
  );
}
