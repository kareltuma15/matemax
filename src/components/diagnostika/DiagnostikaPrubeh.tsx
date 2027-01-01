"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import HexikObrazek from "@/components/hexik/HexikObrazek";
import TadyZacnes from "@/components/diagnostika/TadyZacnes";
import PokracovaniDiag from "@/components/diagnostika/PokracovaniDiag";
import { ulozUrovneZDiagnostiky, urovenZDiagnostiky, type Uroven } from "@/lib/adaptivni";
import { trackEvent } from "@/lib/analytics";
import { MINUT_CASTI, nactiStavDiag, nactiVysledky, PORADI_DIAG, smazRozdelanou, temataCasti, ULOH_V_CASTI, ulozRozdelanou, VYSLEDKY_KEY, type StavDiag, type VysledkyDiag } from "@/lib/diag-rozdelana";
import { DIAG_WEAK_BELOW } from "@/lib/levels";
import { nastavRezim, ukonciRezim } from "@/lib/odpovedi-log";
import { etapaHexika, nasazena } from "@/lib/sbirka";
import { createCard } from "@/lib/sm2";
import { remoteSyncDiagResults } from "@/lib/storage";
import { supabase } from "@/lib/supabase";
import { useSbirka } from "@/lib/use-sbirka";
import type { DBExample, SM2Card, Trida } from "@/types";

const CARDS_KEY = "matemax-cards";
const SEED_PER_WEAK_TOPIC = 10; // kolik nejlehčích úloh přidáme do tréninku pro každé slabé téma
const SCORE_TOTAL = 3; // maximální skóre tématu

const JAK: Record<Uroven, { text: string; bg: string; fg: string }> = {
  3: { text: "jde ti to výborně", bg: "#E0F3E6", fg: "#14753A" },
  2: { text: "jde ti to", bg: "#E0F3E6", fg: "#14753A" },
  1: { text: "základy máš", bg: "#FFF3DC", fg: "#8A4B00" },
  0: { text: "začneme od základů", bg: "#FDECEC", fg: "#B4232F" },
};
const PO_TEMATU: Record<Uroven, string> = {
  3: "jde ti to výborně, i úlohy jako u přijímaček.",
  2: "jde ti to. Nejtěžší úlohy spolu doladíme.",
  1: "základy máš, na těžší úlohy se podíváme spolu.",
  0: "vezmeme to spolu od začátku, po jedné věci.",
};

export interface DiagnostikaProps {
  trida: Trida;
  nazvy: Record<string, string>;
  /** Úloha tématu dané úrovně. */
  otazka: (tema: string, uroven: 1 | 2 | 3) => DBExample;
  Karta: React.ComponentType<{ example: DBExample; cardNumber: number; total: number; onResult: (ok: boolean) => void }>;
  /** Úlohy tématu od nejlehčí (pro přípravu prvního tréninku slabých témat). */
  ulohyTematu: (tema: string) => { id: string }[];
  /** Témata, která si žák může otevřít (podle přihlášení a Premium). */
  dostupna: Set<string>;
}

/** Slabá témata dostanou do tréninku nejlehčí úlohy s okamžitou prioritou. */
function pripravKarty(vysledky: VysledkyDiag, ulohyTematu: DiagnostikaProps["ulohyTematu"]) {
  let karty: SM2Card[] = [];
  try { karty = JSON.parse(localStorage.getItem(CARDS_KEY) ?? "[]") as SM2Card[]; } catch { /* poškozený zápis */ }
  const mam = new Set(karty.map((c) => c.exampleId));
  const nove = Object.entries(vysledky)
    .filter(([, v]) => v.total > 0 && v.correct / v.total < DIAG_WEAK_BELOW)
    .flatMap(([tema]) => ulohyTematu(tema).filter((e) => !mam.has(e.id)).slice(0, SEED_PER_WEAK_TOPIC))
    .map((e) => ({ ...createCard(e.id), nextReview: Date.now() }));
  if (nove.length) localStorage.setItem(CARDS_KEY, JSON.stringify([...karty, ...nove]));
}

/** Nejslabší téma, které si žák může otevřít: kam povede první trénink. */
function kdeZacit(vysledky: VysledkyDiag, dostupna: Set<string>): string | null {
  return Object.entries(vysledky).filter(([t]) => dostupna.has(t)).sort(([, a], [, b]) => a.correct / a.total - b.correct / b.total)[0]?.[0] ?? null;
}

/**
 * Adaptivní diagnostika ve dvou částech, společná pro 5. i 9. třídu. V každém tématu dvě úlohy:
 *   1. střední (L2), 2. podle výsledku ve stylu přijímaček (L3), nebo základ (L1).
 * Výsledek tématu se ukládá jako correct z 3: 3 = obě správně, 2 = střední ano, těžká ne, 1 = jen základ, 0 = nic.
 * Po každém tématu žák hned vidí, jak na tom je. Konec části zapíše výsledky a vede rovnou do tréninku.
 */
export default function DiagnostikaPrubeh({ trida, nazvy, otazka, Karta, ulohyTematu, dostupna }: DiagnostikaProps) {
  useEffect(() => { nastavRezim("diagnostika"); return () => ukonciRezim(); }, []);
  const router = useRouter();
  const { stav: sbirka } = useSbirka();
  const [stav, setStav] = useState<StavDiag>(() => nactiStavDiag(trida));
  // Rozdělaná část pokračuje rovnou úlohou, jinak úvod (1. část) nebo výsledky s nabídkou druhé části
  const [bezi, setBezi] = useState(() => !stav.vse && stav.hotovo > 0);
  const [pokracovani, setPokracovani] = useState(bezi ? stav.hotovo : 0);
  const [dokonceno, setDokonceno] = useState(false);
  const [posledni, setPosledni] = useState<string | null>(null); // téma, které žák právě dokončil

  // Výsledky z jiného zařízení dorazí po přihlášení až za chvíli
  useEffect(() => {
    if (bezi || dokonceno) return;
    const znovu = () => setStav(nactiStavDiag(trida));
    window.addEventListener("matemax-progress-update", znovu);
    return () => window.removeEventListener("matemax-progress-update", znovu);
  }, [bezi, dokonceno, trida]);

  const nazev = useCallback((t: string) => nazvy[t] ?? t, [nazvy]);
  const podoba = nasazena(sbirka, trida, "podoba").klic, etapa = etapaHexika(sbirka.maxOdhad[trida]);
  const jeDruha = stav.cast === 2;

  function trenuj(tema: string | null, zdroj: "vysledky" | "tema") {
    void supabase?.auth.getSession().then(({ data }) => trackEvent(data.session?.user.id ?? null, "diagnostic_training_started", { tema, zdroj, trida })).catch(() => {});
    router.push(tema ? `/trenink?tema=${tema}` : "/trenink");
  }

  function spustit() { setBezi(true); setDokonceno(false); setPosledni(null); setPokracovani(0); window.scrollTo({ top: 0 }); }

  /** Začít znovu rozdělanou část: smaže jen to, co se ještě nezapsalo do výsledků. */
  function odZacatku() {
    if (stav.opakuje && !jeDruha) ulozRozdelanou({ trida, tema: PORADI_DIAG[trida][0], phase: 0, firstCorrect: false, results: {}, opakuje: true });
    else if (stav.opakuje) ulozRozdelanou({ trida, tema: temataCasti(trida, 2)[0], phase: 0, firstCorrect: false, results: vyber(stav.vysledky, temataCasti(trida, 1)), opakuje: true });
    else smazRozdelanou();
    setStav(nactiStavDiag(trida)); setPokracovani(0); setPosledni(null);
  }

  function opakovat() {
    ulozRozdelanou({ trida, tema: PORADI_DIAG[trida][0], phase: 0, firstCorrect: false, results: {}, opakuje: true });
    setStav(nactiStavDiag(trida));
    spustit();
  }

  /** Konec části: výsledky, úrovně a připravené úlohy pro trénink, u přihlášeného i na server. */
  function uzavriCast(vysledky: VysledkyDiag) {
    const nove = vyber(vysledky, temataCasti(trida, stav.cast).concat(Object.keys(vysledky).filter((t) => !nactiVysledky()[t])));
    // Výsledky druhé třídy jsou ve stejném úložišti, zůstanou
    localStorage.setItem(VYSLEDKY_KEY, JSON.stringify({ ...nactiVysledky(), ...nove }));
    localStorage.setItem("matemax-diag-done", "1");
    if (stav.opakuje && !jeDruha) ulozRozdelanou({ trida, tema: temataCasti(trida, 2)[0], phase: 0, firstCorrect: false, results: vysledky, opakuje: true });
    else smazRozdelanou();
    void supabase?.auth.getSession().then(({ data }) => {
      if (!data.session) return;
      const uid = data.session.user.id;
      remoteSyncDiagResults(uid, nove).catch(() => {});
      trackEvent(uid, "diagnostic_completed", {
        trida, cast: stav.cast,
        weak_topics: Object.values(nove).filter((v) => v.correct / v.total < DIAG_WEAK_BELOW).length,
        urovne: Object.fromEntries(Object.entries(nove).map(([t, v]) => [t, urovenZDiagnostiky(v)])),
      }).catch(() => {});
    });
    pripravKarty(nove, ulohyTematu);
    ulozUrovneZDiagnostiky(nove);
    setStav(nactiStavDiag(trida)); setBezi(false); setDokonceno(true); setPokracovani(0);
    window.scrollTo({ top: 0 });
    if (!window.matchMedia("(prefers-reduced-motion: reduce)").matches) void import("canvas-confetti").then(({ default: c }) => c({ particleCount: 100, spread: 70, origin: { y: 0.5 } }));
  }

  const tema = stav.zbyva[0];
  function odpoved(ok: boolean) {
    const zaklad = { trida, results: stav.vysledky, ...(stav.opakuje ? { opakuje: true } : {}) };
    if (stav.phase === 0) {
      ulozRozdelanou({ ...zaklad, tema, phase: 1, firstCorrect: ok });
      setStav({ ...stav, phase: 1, firstCorrect: ok, hotovo: stav.hotovo + 1 });
      return;
    }
    const vysledky = { ...stav.vysledky, [tema]: { correct: stav.firstCorrect ? (ok ? 3 : 2) : ok ? 1 : 0, total: SCORE_TOTAL } };
    setPosledni(tema);
    if (stav.zbyva.length === 1) { uzavriCast(vysledky); return; }
    ulozRozdelanou({ ...zaklad, tema: stav.zbyva[1], phase: 0, firstCorrect: false, results: vysledky });
    setStav({ ...stav, vysledky, zbyva: stav.zbyva.slice(1), phase: 0, firstCorrect: false, hotovo: stav.hotovo + 1 });
  }

  // ── Výsledky: po každé části, nebo když už je žák někdy udělal ──
  if (!bezi && (dokonceno || jeDruha)) {
    const start = kdeZacit(stav.vysledky, dostupna);
    return (
      <div data-testid="diagnostika-vysledky" data-cast={stav.vse ? "obe" : "1"}>
        <TadyZacnes
          nadpis={stav.vse ? "Diagnostika je hotová" : "První část je hotová"}
          temata={PORADI_DIAG[trida].map((t) => ({ tema: t, label: nazev(t) }))}
          vysledky={stav.vysledky}
          dostupna={dostupna}
          start={start}
          onStart={(t) => trenuj(t ?? start, t && t !== start ? "tema" : "vysledky")}
          tlacitkoStart={start ? `Začít první trénink: ${nazev(start)}` : "Začít trénovat"}
          onOpakovat={stav.vse && !dokonceno ? opakovat : undefined}
        >
          {!stav.vse && (
            <div className="mm-karta p-4 flex flex-col gap-3" data-testid="diag-druha-cast">
              <div>
                <h3 className="text-lg font-extrabold" style={{ color: "#0D1B3E" }}>Druhá část</h3>
                <p className="text-sm" style={{ color: "#5F6982" }}>{temataCasti(trida, 2).map((t, i) => (i ? nazev(t).toLowerCase() : nazev(t))).join(", ")}. {ULOH_V_CASTI} úloh, asi {MINUT_CASTI} minut. Klidně až jindy, výsledky první části zůstanou.</p>
              </div>
              <button type="button" onClick={spustit} className="w-full py-3 rounded-2xl font-extrabold text-base mm-klik" style={{ background: "#EBEAFE", color: "#413BB3" }} data-testid="diag-zacit-druhou">Udělat druhou část</button>
            </div>
          )}
        </TadyZacnes>
      </div>
    );
  }

  const temata = temataCasti(trida, stav.cast);
  const seznam = (
    <ul className="mm-karta px-4 py-2" data-testid="diag-temata">
      {temata.map((t) => {
        const u = urovenZDiagnostiky(stav.vysledky[t]);
        const s = u !== null ? JAK[u] : bezi && t === tema ? { text: "právě teď", bg: "#F5A623", fg: "#0D1B3E" } : { text: "čeká", bg: "#EEF1FA", fg: "#5F6982" };
        return (
          <li key={t} className="flex items-center justify-between gap-3 py-2.5 border-t first:border-t-0 font-semibold" style={{ borderColor: "#E6EAF5", color: "#0D1B3E" }} data-testid={`diag-tema-${t}`}>
            <span>{nazev(t)}</span>
            <span className="shrink-0 rounded-full px-2.5 py-1 text-[13px] font-bold" style={{ background: s.bg, color: s.fg }}>{s.text}</span>
          </li>
        );
      })}
    </ul>
  );

  // ── Úvod první části ──
  if (!bezi) {
    return (
      <div className="flex flex-col gap-4 w-full max-w-xl mx-auto" data-testid="diag-uvod">
        <section className="mm-karta overflow-hidden" style={{ border: "2px solid #5B55D6" }}>
          <div className="mm-nebe p-5 flex flex-col gap-4">
            <div className="flex items-center gap-3">
              <HexikObrazek podoba={podoba} etapa={etapa} className="w-24 h-24 shrink-0 object-contain" />
              <div>
                <h1 className="text-2xl font-extrabold leading-tight" style={{ color: "#0D1B3E" }}>Zjistíme, kde začít</h1>
                <p className="text-sm" style={{ color: "#3E4967" }}>První 4 témata, {ULOH_V_CASTI} úloh, asi {MINUT_CASTI} minut</p>
              </div>
            </div>
            <button type="button" onClick={spustit} className="mm-tlacitko w-full py-3.5 rounded-2xl text-base font-extrabold" style={{ background: "#F5A623", color: "#0D1B3E" }} data-testid="diag-start">Začít první část</button>
            <p className="text-sm text-center" style={{ color: "#5F6982" }}>Zbytek doděláš jindy, nic se neztratí.</p>
          </div>
        </section>
        {seznam}
        <p className="text-sm px-1" style={{ color: "var(--text-secondary)" }}>Na každé téma jsou dvě úlohy. Když první vyjde, druhá bude jako u přijímaček. Když ne, dostaneš lehčí. Po každém tématu hned uvidíš, jak ti jde.</p>
      </div>
    );
  }

  // ── Úloha ──
  const ex = otazka(tema, stav.phase === 0 ? 2 : stav.firstCorrect ? 3 : 1);
  const uPosledni = posledni ? urovenZDiagnostiky(stav.vysledky[posledni]) : null;
  return (
    <div className="flex flex-col gap-4" data-testid="diagnostika" data-cast={stav.cast} data-tema={tema}>
      <div>
        <h1 className="text-xl font-extrabold" style={{ color: "var(--text-primary)" }}>{jeDruha ? "Diagnostika, druhá část" : "Diagnostika, první část"}</h1>
        <p className="text-sm" style={{ color: "var(--text-secondary)" }}>Téma {temata.length - stav.zbyva.length + 1} z {temata.length}: {nazev(tema)}</p>
      </div>
      {pokracovani > 0 && <PokracovaniDiag hotovo={pokracovani} celkem={ULOH_V_CASTI} onZnovu={odZacatku} />}
      {posledni && uPosledni !== null && stav.phase === 0 && (
        <div className="flex items-center gap-2" role="status" data-testid="diag-po-tematu">
          <HexikObrazek podoba={podoba} etapa={etapa} className="w-14 h-14 shrink-0 object-contain" />
          <p className="rounded-2xl rounded-tl-md px-4 py-2.5 text-[15px]" style={{ background: "#EBEAFE", color: "#2E2A7A" }}><b>{nazev(posledni)}:</b> {PO_TEMATU[uPosledni]}</p>
        </div>
      )}
      <Karta key={ex.id} example={ex} cardNumber={stav.hotovo + 1} total={ULOH_V_CASTI} onResult={odpoved} />
      {seznam}
    </div>
  );
}

const vyber = (v: VysledkyDiag, temata: string[]): VysledkyDiag => Object.fromEntries(Object.entries(v).filter(([t]) => temata.includes(t)));
