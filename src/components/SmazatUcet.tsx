"use client";

import { useState } from "react";
import { supabase } from "@/lib/supabase";

/**
 * Profil → Smazat účet (Karel 3. 12. 2026). Potvrzení napsáním SMAZAT, smaže se všechno (lib/smazani-uctu.ts),
 * aktivní předplatné se zruší. Pak odhlášení a vyčištění dat v prohlížeči.
 */
export default function SmazatUcet() {
  const [otevreno, setOtevreno] = useState(false);
  const [text, setText] = useState("");
  const [stav, setStav] = useState<"" | "maze" | "chyba">("");
  const [chyba, setChyba] = useState("");

  async function smazat() {
    setStav("maze");
    const t = (await supabase?.auth.getSession())?.data.session?.access_token;
    const r = await fetch("/api/ucet/smazat", { method: "POST", headers: { Authorization: `Bearer ${t}`, "Content-Type": "application/json" }, body: JSON.stringify({ potvrzeni: text }) });
    const j = (await r.json().catch(() => ({}))) as { error?: string };
    if (!r.ok) { setChyba(j.error ?? "Účet se nepodařilo smazat."); setStav("chyba"); return; }
    try { for (const k of Object.keys(localStorage)) if (k.startsWith("matemax")) localStorage.removeItem(k); } catch { /* soukromé okno */ }
    await supabase?.auth.signOut();
    window.location.href = "/?ucet=smazan";
  }

  return (
    <div data-testid="smazat-ucet">
      <button type="button" onClick={() => setOtevreno((v) => !v)} className="w-full flex items-center gap-3 px-4 py-3.5 hover:bg-red-50 transition-colors text-left">
        <span className="text-xl">🗑️</span>
        <div>
          <p className="text-sm font-semibold text-slate-700">Smazat účet</p>
          <p className="text-xs text-slate-400">Smaže tvůj účet i všechen pokrok</p>
        </div>
      </button>
      {otevreno && (
        <div className="px-4 pb-4 flex flex-col gap-3">
          <p className="text-xs leading-relaxed text-slate-600">
            Smažeme tvůj účet, jméno, e-mail, celý pokrok, Hexíkovu Sbírku, výsledky testů i propojení s rodičem. <b>Nejde to vrátit.</b> Předplatné Premium se zruší. Doklady o platbách musíme ze zákona uchovat u platební služby.
          </p>
          <label className="text-xs font-semibold text-slate-700" htmlFor="smazat-potvrzeni">Pro potvrzení napiš SMAZAT</label>
          <input id="smazat-potvrzeni" value={text} onChange={(e) => setText(e.target.value)} autoComplete="off" className="w-full px-4 py-2.5 rounded-xl border border-slate-200 text-sm outline-none focus:border-red-400" data-testid="smazat-potvrzeni" />
          {stav === "chyba" && <p className="text-xs text-red-600" role="alert">{chyba}</p>}
          <button type="button" disabled={text.trim().toUpperCase() !== "SMAZAT" || stav === "maze"} onClick={() => void smazat()} className="w-full py-2.5 rounded-xl text-sm font-bold text-white disabled:opacity-40" style={{ background: "#B4232F" }} data-testid="smazat-tlacitko">
            {stav === "maze" ? "Mažu…" : "Smazat účet natrvalo"}
          </button>
        </div>
      )}
    </div>
  );
}
