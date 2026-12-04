"use client";

import { useCallback, useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import { ODKAZ_ZASADY } from "@/lib/souhlasy";

/** Stav soukromí z /api/ucet/soukromi (lib/soukromi-server.ts). */
export interface StavSoukromi { vek15: boolean | null; souhlasRodice: boolean; smiOslovovat: boolean; novinky: boolean; pripominkyOdhlaseny: boolean; zarizeniSUpozornenim: number }

async function token() { return (await supabase?.auth.getSession())?.data.session?.access_token ?? null; }

/** Načte a mění stav soukromí přihlášeného žáka. */
export function useSoukromi() {
  const [stav, setStav] = useState<StavSoukromi | null>(null);
  const [chyba, setChyba] = useState<string | null>(null);
  useEffect(() => {
    void (async () => {
      const t = await token();
      if (!t) return;
      const r = await fetch("/api/ucet/soukromi", { headers: { Authorization: `Bearer ${t}` } });
      if (r.ok) setStav((await r.json()) as StavSoukromi);
    })();
  }, []);
  const zmen = useCallback(async (telo: Record<string, unknown>) => {
    setChyba(null);
    const t = await token();
    const r = await fetch("/api/ucet/soukromi", { method: "POST", headers: { Authorization: `Bearer ${t}`, "Content-Type": "application/json" }, body: JSON.stringify(telo) });
    const j = (await r.json().catch(() => ({}))) as StavSoukromi & { error?: string };
    if (!r.ok) { setChyba(j.error ?? "Nepodařilo se uložit."); return false; }
    setStav(j);
    return true;
  }, []);
  return { stav, chyba, zmen };
}

function Prepinac({ id, zapnuto, zakazano, onZmena, popis }: { id: string; zapnuto: boolean; zakazano?: boolean; onZmena: (v: boolean) => void; popis: string }) {
  return (
    <button
      type="button" role="switch" aria-checked={zapnuto} aria-label={popis} disabled={zakazano} data-testid={id}
      onClick={() => onZmena(!zapnuto)}
      className="relative h-6 w-11 shrink-0 rounded-full transition-colors disabled:opacity-40"
      style={{ background: zapnuto ? "#1F8A4C" : "#CBD5E1" }}
    >
      <span className="absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-all" style={{ left: zapnuto ? 22 : 2 }} />
    </button>
  );
}

/**
 * Profil → Soukromí a e-maily (Karel 3. 12. 2026): tipy a novinky, připomínky tréninku, upozornění v telefonu.
 * Všechny žáky bereme jako mladší 15 let (Karel 4. 12. 2026): připomínky, tipy a upozornění jen se souhlasem rodiče.
 */
export default function SoukromiUctu() {
  const { stav, chyba, zmen } = useSoukromi();
  if (!stav) return null;
  const radek = "w-full flex items-center justify-between gap-3 px-4 py-3.5 text-left";
  const bezRodice = !stav.smiOslovovat;

  async function vypnoutPush() {
    if (!(await zmen({ akce: "push_vypnout" }))) return;
    try { const reg = await navigator.serviceWorker?.ready; const sub = await reg?.pushManager.getSubscription(); await sub?.unsubscribe(); } catch { /* prohlížeč bez upozornění */ }
  }

  return (
    <div data-testid="soukromi-uctu">
      <div className="px-4 pt-4 pb-1 text-xs font-extrabold uppercase tracking-wider text-slate-400">Soukromí a e-maily</div>

      {!stav.smiOslovovat && (
        <p className="px-4 pb-1 text-xs text-slate-500 leading-snug" data-testid="soukromi-rodic">Připomínky tréninku, tipy a upozornění v telefonu ti zapne rodič. Stačí, když ho pozveš v části Týdenní report pro rodiče a při potvrzení zaškrtne souhlas.</p>
      )}

      <div className={radek}>
        <div className="flex items-center gap-3">
          <span className="text-xl">💌</span>
          <div>
            <p className="text-sm font-semibold text-slate-800">Tipy a novinky e-mailem</p>
            <p className="text-xs text-slate-400">{bezRodice ? "Jen se souhlasem rodiče" : "Nové úlohy, soutěže a tipy k přijímačkám"}</p>
          </div>
        </div>
        <Prepinac id="prepinac-novinky" popis="Tipy a novinky e-mailem" zapnuto={stav.novinky && !bezRodice} zakazano={bezRodice} onZmena={(v) => void zmen({ akce: "novinky", hodnota: v })} />
      </div>

      <div className={radek}>
        <div className="flex items-center gap-3">
          <span className="text-xl">⏰</span>
          <div>
            <p className="text-sm font-semibold text-slate-800">Připomínky tréninku e-mailem</p>
            <p className="text-xs text-slate-400">{bezRodice ? "Jen se souhlasem rodiče" : "Když pár dní netrénuješ, Hexík ti připomene"}</p>
          </div>
        </div>
        <Prepinac id="prepinac-pripominky" popis="Připomínky tréninku e-mailem" zapnuto={!stav.pripominkyOdhlaseny && !bezRodice} zakazano={bezRodice} onZmena={(v) => void zmen({ akce: "pripominky", odhlaseno: !v })} />
      </div>

      {stav.zarizeniSUpozornenim > 0 && (
        <div className={radek}>
          <div className="flex items-center gap-3">
            <span className="text-xl">🔔</span>
            <div>
              <p className="text-sm font-semibold text-slate-800">Upozornění v telefonu</p>
              <p className="text-xs text-slate-400">Zapnuto na {stav.zarizeniSUpozornenim} {stav.zarizeniSUpozornenim === 1 ? "zařízení" : "zařízeních"}</p>
            </div>
          </div>
          <button type="button" onClick={() => void vypnoutPush()} className="text-xs font-bold text-red-600 underline" data-testid="push-vypnout">Vypnout</button>
        </div>
      )}

      {chyba && <p className="px-4 pb-2 text-xs text-red-600" role="alert">{chyba}</p>}
      <a href={ODKAZ_ZASADY} target="_blank" rel="noopener noreferrer" className="block px-4 py-3 text-xs font-semibold underline underline-offset-2" style={{ color: "#4741B8" }}>Zásady ochrany osobních údajů</a>
    </div>
  );
}
