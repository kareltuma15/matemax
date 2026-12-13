"use client";

import { useState } from "react";
import { supabase } from "@/lib/supabase";
import { navrhJmena } from "@/lib/vokativ";

/** Uloží křestní jméno do účtu. `jmeno_potvrzeno` = už se neptáme, jestli není v 5. pádu. */
async function ulozJmeno(jmeno: string, prijmeni: string): Promise<boolean> {
  if (!supabase) return false;
  const { error } = await supabase.auth.updateUser({ data: { first_name: jmeno, full_name: `${jmeno} ${prijmeni}`.trim(), jmeno_potvrzeno: true } });
  return !error;
}

const CHYBA = "Nepodařilo se uložit. Zkus to prosím znovu.";

/** Změna jména přímo z Domova (tužka u pozdravu). */
export function UpravaJmena({ jmeno, prijmeni, onZavrit, onUlozeno }: { jmeno: string; prijmeni: string; onZavrit: () => void; onUlozeno: (j: string) => void }) {
  const [hodnota, setHodnota] = useState(jmeno);
  const [uklada, setUklada] = useState(false);
  const [chyba, setChyba] = useState(false);
  const navrh = navrhJmena(hodnota);

  async function uloz(e: React.FormEvent) {
    e.preventDefault();
    const j = hodnota.trim().replace(/\s+/g, " ");
    if (!j) return;
    setUklada(true); setChyba(false);
    const ok = await ulozJmeno(j, prijmeni);
    setUklada(false);
    if (ok) onUlozeno(j); else setChyba(true);
  }

  return (
    <form onSubmit={uloz} className="mm-karta p-4 flex flex-col gap-3" data-testid="uprava-jmena">
      <label htmlFor="uprava-jmena-pole" className="text-sm font-bold" style={{ color: "#0D1B3E" }}>Tvoje křestní jméno</label>
      <input
        id="uprava-jmena-pole" value={hodnota} onChange={(e) => setHodnota(e.target.value)} maxLength={30} autoComplete="given-name" autoFocus
        placeholder="třeba Ema nebo Tomáš"
        className="w-full px-4 py-3 rounded-xl border text-base outline-none" style={{ borderColor: "#E4E6EF", color: "#0D1B3E", background: "#fff" }}
      />
      {navrh && (
        <button type="button" onClick={() => setHodnota(navrh)} className="self-start min-h-11 px-3 rounded-xl text-sm font-semibold" style={{ background: "#EBEAFE", color: "#312E81" }}>
          Jmenuješ se {navrh}? Klepni a opravíme to.
        </button>
      )}
      {chyba && <p className="text-sm font-semibold" style={{ color: "#B42318" }} role="alert">{CHYBA}</p>}
      <div className="flex gap-2">
        <button type="submit" disabled={uklada || !hodnota.trim()} className="flex-1 py-3 rounded-2xl font-extrabold mm-tlacitko disabled:opacity-50" style={{ background: "#F5A623", color: "#0D1B3E" }}>{uklada ? "Ukládám…" : "Uložit"}</button>
        <button type="button" onClick={onZavrit} className="px-5 py-3 rounded-2xl font-extrabold" style={{ background: "#EEF1F6", color: "#0D1B3E" }}>Zrušit</button>
      </div>
    </form>
  );
}

/** Jednorázový dotaz pro žáky, kteří se při registraci zapsali v 5. pádu („Emo“, „Adélko“). */
export function OtazkaNaJmeno({ ted, navrh, prijmeni, onHotovo }: { ted: string; navrh: string; prijmeni: string; onHotovo: (j: string) => void }) {
  const [uklada, setUklada] = useState(false);
  const [chyba, setChyba] = useState(false);
  async function vyber(j: string) {
    setUklada(true); setChyba(false);
    const ok = await ulozJmeno(j, prijmeni);
    setUklada(false);
    if (ok) onHotovo(j); else setChyba(true);
  }
  return (
    <div className="mm-karta p-4 flex flex-col gap-3" data-testid="otazka-na-jmeno">
      <b className="text-[17px]" style={{ color: "#0D1B3E" }}>Jak se jmenuješ?</b>
      <p className="text-sm" style={{ color: "#5F6982" }}>Ať máš v profilu jméno správně.</p>
      {chyba && <p className="text-sm font-semibold" style={{ color: "#B42318" }} role="alert">{CHYBA}</p>}
      <div className="flex gap-2">
        {[navrh, ted].map((j, i) => (
          <button key={j} type="button" disabled={uklada} onClick={() => vyber(j)} className="flex-1 min-w-0 py-3 px-2 rounded-2xl font-extrabold mm-tlacitko disabled:opacity-50 break-words" style={i === 0 ? { background: "#F5A623", color: "#0D1B3E" } : { background: "#EEF1F6", color: "#0D1B3E" }}>{j}</button>
        ))}
      </div>
    </div>
  );
}
