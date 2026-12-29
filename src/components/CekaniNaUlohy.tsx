"use client";

/** Než se stáhnou úlohy: obrys karty, nebo hláška, když se je stáhnout nepodařilo. */
export default function CekaniNaUlohy({ chyba = false }: { chyba?: boolean }) {
  if (chyba) {
    return (
      <div className="bg-white rounded-2xl border border-slate-200 p-8 flex flex-col items-center gap-4 text-center" data-testid="ulohy-chyba">
        <p className="font-bold" style={{ color: "#0D1B3E" }}>Příklady se nepodařilo načíst.</p>
        <p className="text-sm text-slate-500">Zkontroluj připojení k internetu a zkus to znovu.</p>
        <button type="button" onClick={() => window.location.reload()} className="mm-tlacitko rounded-2xl px-5 py-3 font-extrabold" style={{ background: "#F5A623", color: "#0D1B3E" }}>Zkusit znovu</button>
      </div>
    );
  }
  return (
    <div className="flex flex-col gap-4 fade-in-up" data-testid="ulohy-cekani">
      <div className="bg-white rounded-2xl border border-slate-100 p-6 flex flex-col gap-4">
        <div className="flex justify-between">
          <div className="skeleton rounded-full" style={{ width: 60, height: 20 }} />
          <div className="skeleton rounded-full" style={{ width: 80, height: 20 }} />
        </div>
        <div className="skeleton rounded-full" style={{ width: "100%", height: 12 }} />
        <div className="skeleton rounded-xl" style={{ width: "100%", height: 80 }} />
      </div>
    </div>
  );
}
