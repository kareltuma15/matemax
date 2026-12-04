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

type StavZarizeni = "nacitam" | "nepodporuje" | "zakazano" | "zapnuto" | "vypnuto" | "pracuje";

/** Registrace service workeru bez čekání (ready by bez service workeru visel). */
async function registrace() { try { return (await navigator.serviceWorker?.getRegistration()) ?? null; } catch { return null; } }

/** Upozornění na tomhle zařízení: zapnutí přihlásí odběr, vypnutí smaže adresu zařízení z databáze a odběr zruší. */
function useUpozorneniZarizeni(zmen: (telo: Record<string, unknown>) => Promise<boolean>) {
  const [stav, setStav] = useState<StavZarizeni>("nacitam");
  useEffect(() => {
    void (async () => {
      if (typeof window === "undefined" || !("Notification" in window) || !("serviceWorker" in navigator) || !("PushManager" in window)) { setStav("nepodporuje"); return; }
      if (Notification.permission === "denied") { setStav("zakazano"); return; }
      const sub = await (await registrace())?.pushManager.getSubscription().catch(() => null);
      setStav(sub && Notification.permission === "granted" ? "zapnuto" : "vypnuto");
    })();
  }, []);
  const prepni = useCallback(async (zapnout: boolean) => {
    setStav("pracuje");
    try {
      if (zapnout) {
        const perm = await Notification.requestPermission();
        if (perm !== "granted") { setStav(perm === "denied" ? "zakazano" : "vypnuto"); return; }
        const reg = (await registrace()) ?? (await navigator.serviceWorker.ready);
        const klic = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;
        if (!klic) { setStav("vypnuto"); return; }
        const sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: klic });
        const r = await fetch("/api/push-subscribe", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ subscription: sub.toJSON() }) });
        setStav(r.ok ? "zapnuto" : "vypnuto");
      } else {
        const sub = await (await registrace())?.pushManager.getSubscription().catch(() => null);
        if (sub && !(await zmen({ akce: "push_vypnout", endpoint: sub.endpoint }))) { setStav("zapnuto"); return; }
        await sub?.unsubscribe().catch(() => false);
        setStav("vypnuto");
      }
    } catch { setStav(zapnout ? "vypnuto" : "zapnuto"); }
  }, [zmen]);
  return { stav, prepni };
}

const naIphonu = () => typeof navigator !== "undefined" && /iPhone|iPad|iPod/.test(navigator.userAgent);

/**
 * Profil → E-maily a upozornění (Karel 3. a 4. 12. 2026): tipy a novinky, připomínky tréninku, upozornění na tomto zařízení.
 * Všechny žáky bereme jako mladší 15 let (Karel 4. 12. 2026): tipy a novinky jen se souhlasem rodiče, připomínky
 * tréninku a upozornění jsou součást služby a jdou vypnout.
 */
export default function SoukromiUctu() {
  const { stav, chyba, zmen } = useSoukromi();
  const push = useUpozorneniZarizeni(zmen);
  if (!stav) return null;
  const radek = "w-full flex items-center justify-between gap-3 px-4 py-3.5 text-left";
  const bezRodice = !stav.smiOslovovat;

  return (
    <div data-testid="soukromi-uctu">
      <div className="px-4 pt-4 pb-1 text-xs font-extrabold uppercase tracking-wider text-slate-400">E-maily a upozornění</div>

      {!stav.smiOslovovat && (
        <p className="px-4 pb-1 text-xs text-slate-500 leading-snug" data-testid="soukromi-rodic">Tipy a novinky e-mailem ti zapne rodič. Stačí, když ho pozveš v části Týdenní report pro rodiče a při potvrzení zaškrtne souhlas.</p>
      )}

      <div className={radek}>
        <div className="flex items-center gap-3">
          <span className="text-xl">💌</span>
          <div>
            <p className="text-sm font-semibold text-slate-800">Tipy a novinky</p>
            <p className="text-xs text-slate-400">{bezRodice ? "E-mailem, jen se souhlasem rodiče" : "E-mailem: nové úlohy, soutěže a tipy k přijímačkám"}</p>
          </div>
        </div>
        <Prepinac id="prepinac-novinky" popis="Tipy a novinky" zapnuto={stav.novinky && !bezRodice} zakazano={bezRodice} onZmena={(v) => void zmen({ akce: "novinky", hodnota: v })} />
      </div>

      <div className={radek}>
        <div className="flex items-center gap-3">
          <span className="text-xl">⏰</span>
          <div>
            <p className="text-sm font-semibold text-slate-800">Připomínky tréninku</p>
            <p className="text-xs text-slate-400">E-mailem, když pár dní netrénuješ</p>
          </div>
        </div>
        <Prepinac id="prepinac-pripominky" popis="Připomínky tréninku" zapnuto={!stav.pripominkyOdhlaseny} onZmena={(v) => void zmen({ akce: "pripominky", odhlaseno: !v })} />
      </div>

      <div className={radek} data-testid="soukromi-zarizeni" data-stav={push.stav}>
        <div className="flex items-center gap-3">
          <span className="text-xl">🔔</span>
          <div>
            <p className="text-sm font-semibold text-slate-800">Upozornění na tomto zařízení</p>
            <p className="text-xs text-slate-400 leading-snug">
              {push.stav === "nepodporuje"
                ? naIphonu() ? "Na iPhonu jen z aplikace na ploše: v Safari Sdílet → Přidat na plochu" : "Tenhle prohlížeč upozornění neumí"
                : push.stav === "zakazano" ? "Zakázáno v nastavení prohlížeče" : "Hexík ti připomene denní trénink"}
            </p>
          </div>
        </div>
        {push.stav !== "nepodporuje" && (
          <Prepinac id="prepinac-zarizeni" popis="Upozornění na tomto zařízení" zapnuto={push.stav === "zapnuto"} zakazano={push.stav === "zakazano" || push.stav === "nacitam" || push.stav === "pracuje"} onZmena={(v) => void push.prepni(v)} />
        )}
      </div>

      {chyba && <p className="px-4 pb-2 text-xs text-red-600" role="alert">{chyba}</p>}
      <a href={ODKAZ_ZASADY} target="_blank" rel="noopener noreferrer" className="block px-4 py-3 text-xs font-semibold underline underline-offset-2" style={{ color: "#4741B8" }}>Zásady ochrany osobních údajů</a>
    </div>
  );
}
