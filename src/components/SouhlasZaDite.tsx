"use client";

import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";

interface Dite { id: string; jmeno: string; pod15: boolean; souhlas: boolean }

/**
 * Rodič uděluje nebo odvolává souhlas za dítě s připomínkami tréninku, tipy e-mailem a upozorněními v telefonu
 * (Nastavení reportů; Karel 3. 12. 2026). U dítěte mladšího 15 let bez souhlasu rodiče nic z toho nechodí.
 */
export default function SouhlasZaDite() {
  const [deti, setDeti] = useState<Dite[] | null>(null);
  const [uklada, setUklada] = useState<string | null>(null);
  const [chyba, setChyba] = useState<string | null>(null);

  async function token() { return (await supabase?.auth.getSession())?.data.session?.access_token ?? null; }

  useEffect(() => {
    void (async () => {
      const t = await token();
      if (!t) return;
      const r = await fetch("/api/rodic/souhlas", { headers: { Authorization: `Bearer ${t}` } });
      if (r.ok) setDeti(((await r.json()) as { deti: Dite[] }).deti);
    })();
  }, []);

  async function zmen(d: Dite, souhlas: boolean) {
    setUklada(d.id); setChyba(null);
    const t = await token();
    const r = await fetch("/api/rodic/souhlas", { method: "POST", headers: { Authorization: `Bearer ${t}`, "Content-Type": "application/json" }, body: JSON.stringify({ dite: d.id, souhlas }) });
    setUklada(null);
    if (!r.ok) { setChyba("Nepodařilo se uložit. Zkuste to znovu."); return; }
    setDeti((x) => (x ?? []).map((y) => (y.id === d.id ? { ...y, souhlas } : y)));
  }

  if (!deti?.length) return null;
  return (
    <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-5 flex flex-col gap-3" data-testid="souhlas-za-dite">
      <div>
        <p className="text-sm font-bold" style={{ color: "var(--text-primary)" }}>Připomínky a tipy pro dítě</p>
        <p className="text-xs text-slate-500 mt-1 leading-snug">Dětem mladším 15 let posíláme připomínky tréninku, tipy e-mailem a upozornění v telefonu jen se souhlasem rodiče. Souhlas můžete kdykoli odvolat.</p>
      </div>
      {deti.map((d) => (
        <label key={d.id} className="flex items-center justify-between gap-3 py-1 cursor-pointer">
          <span className="text-sm text-slate-700">{d.jmeno}{!d.pod15 && <span className="text-xs text-slate-400"> · 15 let a víc, rozhoduje samo</span>}</span>
          <input type="checkbox" checked={d.souhlas} disabled={uklada === d.id} onChange={(e) => void zmen(d, e.target.checked)} className="h-5 w-5 accent-[#2E6DA4]" aria-label={`Souhlas s připomínkami a tipy pro ${d.jmeno}`} />
        </label>
      ))}
      {chyba && <p className="text-xs text-red-600">{chyba}</p>}
    </div>
  );
}
