"use client";

import { useEffect, useRef, useState } from "react";
import type { Vysvetleni as VysvetleniData } from "@/lib/vysvetleni";
import { supabase } from "@/lib/supabase";
import { trackEvent } from "@/lib/analytics";

/**
 * Hexík vysvětluje (krok T3): vysvětlení po krocích přes celou obrazovku (na počítači jako okno).
 * Fáze 1 bez hlasu, text v bublině. Měří se otevření, dokončení a odpověď na „zkus sám“ (analytics_events).
 */
export type ZdrojVysvetleni = "zacinam" | "chyby" | "tlacitko";

function zmer(nazev: string, vlastnosti: Record<string, unknown>) {
  if (!supabase) return;
  void supabase.auth.getSession().then(({ data }) => { if (data.session) void trackEvent(data.session.user.id, nazev, vlastnosti); });
}

function HexikTvar() {
  return (
    <svg viewBox="0 0 52 60" width="52" height="60" aria-hidden="true" className="shrink-0">
      <polygon points="26,2 50,15 50,43 26,56 2,43 2,15" fill="#B9B4F5" />
      <polygon points="26,8 44,18 44,40 26,50 8,40 8,18" fill="#D9D6FB" />
      <circle cx="19" cy="28" r="3.6" fill="#1E1A4A" /><circle cx="33" cy="28" r="3.6" fill="#1E1A4A" />
      <circle cx="20" cy="27" r="1.1" fill="#fff" /><circle cx="34" cy="27" r="1.1" fill="#fff" />
      <path d="M19 36 Q26 42 33 36" stroke="#1E1A4A" strokeWidth="2.4" fill="none" strokeLinecap="round" />
      <circle cx="13" cy="35" r="2.6" fill="#F4A7C0" opacity=".7" /><circle cx="39" cy="35" r="2.6" fill="#F4A7C0" opacity=".7" />
    </svg>
  );
}

export default function Vysvetleni({ data, zdroj, onZavrit }: { data: VysvetleniData; zdroj: ZdrojVysvetleni; onZavrit: (dokonceno: boolean) => void }) {
  const [k, setK] = useState(0);
  const [odpoved, setOdpoved] = useState<number | null>(null);
  const dokonceno = useRef(false);
  const krok = data.kroky[k];
  const posledni = k === data.kroky.length - 1;

  useEffect(() => { zmer("explanation_opened", { id: data.id, zdroj }); }, [data.id, zdroj]);
  // Zavřít klávesou Esc
  useEffect(() => {
    const esc = (e: KeyboardEvent) => { if (e.key === "Escape") onZavrit(dokonceno.current); };
    window.addEventListener("keydown", esc);
    return () => window.removeEventListener("keydown", esc);
  }, [onZavrit]);

  function dal() {
    if (posledni) {
      if (!dokonceno.current) { dokonceno.current = true; zmer("explanation_completed", { id: data.id, zdroj }); }
      onZavrit(true);
      return;
    }
    setK(k + 1);
    setOdpoved(null);
  }
  function odpovez(i: number) {
    if (odpoved !== null || !krok.otazka) return;
    setOdpoved(i);
    zmer("explanation_tried", { id: data.id, krok: krok.id, spravne: i === krok.otazka.spravna });
  }

  return (
    <div className="fixed inset-0 z-[60] flex items-stretch sm:items-center justify-center sm:p-6" style={{ background: "rgba(13,27,62,.55)" }} role="dialog" aria-modal="true" aria-label={`Hexík vysvětluje: ${data.nazev}`} data-testid="vysvetleni" data-vysvetleni={data.id} data-krok={k}>
      <div className="w-full sm:max-w-md flex flex-col gap-3 overflow-y-auto sm:rounded-3xl" style={{ background: "#F7F8FC", color: "#0D1B3E", paddingTop: "max(16px, env(safe-area-inset-top))", paddingBottom: "max(16px, env(safe-area-inset-bottom))", paddingLeft: 14, paddingRight: 14 }}>
        <div className="flex items-center justify-between gap-2">
          <p className="text-[13px] font-extrabold" style={{ color: "#5A6480" }}>Hexík vysvětluje · {data.nazev}</p>
          <button type="button" onClick={() => onZavrit(dokonceno.current)} className="w-9 h-9 shrink-0 rounded-xl grid place-items-center font-black" style={{ background: "#EDEFF5", color: "#5A6480" }} aria-label="Zavřít vysvětlení" data-testid="vysvetleni-zavrit">✕</button>
        </div>
        <div className="flex gap-1.5" aria-label={`Krok ${k + 1} z ${data.kroky.length}`}>
          {data.kroky.map((_, i) => <span key={i} className="h-1.5 flex-1 max-w-6 rounded-full" style={{ background: i <= k ? "#5B55D6" : "#E4E6EF" }} />)}
        </div>
        {/* Obrázek: statické SVG z kódu (src/lib/vysvetleni.ts), klíč podle kroku spustí animaci nových prvků */}
        <div key={`${data.id}-${k}`} className="rounded-2xl p-2" style={{ background: "#fff", border: "1px solid #E4E6EF" }} dangerouslySetInnerHTML={{ __html: data.kresli(k) }} />
        <div className="grid items-end gap-2.5" style={{ gridTemplateColumns: "52px minmax(0,1fr)" }}>
          <HexikTvar />
          <p className="rounded-2xl rounded-bl-[4px] px-3.5 py-3 text-[15px] leading-snug font-semibold vys-bublina" style={{ background: "#fff", border: "1px solid #E4E6EF", minHeight: 72 }} data-testid="vysvetleni-text" dangerouslySetInnerHTML={{ __html: krok.text }} />
        </div>
        {krok.otazka && (
          <div className="flex flex-col gap-2" data-testid="vysvetleni-otazka">
            <div className="grid grid-cols-3 gap-2">
              {krok.otazka.moznosti.map((m, i) => {
                const stav = odpoved === null ? "" : i === krok.otazka!.spravna ? "ok" : i === odpoved ? "ne" : "";
                return (
                  <button key={m} type="button" onClick={() => odpovez(i)} disabled={odpoved !== null}
                    className="rounded-xl py-3 text-base font-extrabold" data-testid={`vysvetleni-moznost-${i}`}
                    style={{ border: `1.5px solid ${stav === "ok" ? "#1F8A4C" : stav === "ne" ? "#D14343" : "#E4E6EF"}`, background: stav === "ok" ? "#E2F4E9" : stav === "ne" ? "#FDECEC" : "#fff", color: stav === "ok" ? "#14753A" : stav === "ne" ? "#B4232F" : "#0D1B3E" }}>
                    {m}
                  </button>
                );
              })}
            </div>
            {odpoved !== null && (
              <p className="rounded-xl px-3 py-2.5 text-sm font-bold" style={odpoved === krok.otazka.spravna ? { background: "#E2F4E9", color: "#14753A" } : { background: "#FFF3E0", color: "#8A4B00" }} data-testid="vysvetleni-odezva">
                {odpoved === krok.otazka.spravna ? krok.otazka.ok : krok.otazka.chyba}
              </p>
            )}
          </div>
        )}
        <div className="grid gap-2 mt-auto pt-1" style={{ gridTemplateColumns: "auto 1fr" }}>
          <button type="button" onClick={() => { if (k > 0) { setK(k - 1); setOdpoved(null); } }} disabled={k === 0} className="rounded-2xl px-4 py-3.5 font-bold disabled:opacity-40" style={{ background: "#fff", border: "1.5px solid #E4E6EF", color: "#0D1B3E" }} data-testid="vysvetleni-zpet">Zpět</button>
          <button type="button" onClick={dal} className="mm-tlacitko rounded-2xl px-4 py-3.5 text-base font-black" style={{ background: "#F5A623", color: "#0D1B3E" }} data-testid="vysvetleni-dal">
            {posledni ? "Jdu na úlohy" : krok.otazka && odpoved === null ? "Přeskočit" : "Další krok"}
          </button>
        </div>
      </div>
    </div>
  );
}
