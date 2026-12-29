"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { examples5 } from "@/data/ulohy-5";
import { maVicOdpovedi } from "@/data/druh-ulohy";
import { diag5Question } from "@/data/diagnostika-5";
import { createCard } from "@/lib/sm2";
import { supabase } from "@/lib/supabase";
import { remoteSyncDiagResults } from "@/lib/storage";
import { trackEvent } from "@/lib/analytics";
import { DIAG_WEAK_BELOW } from "@/lib/levels";
import { usePremium } from "@/lib/premium";
import { FREE_TOPICS_5 } from "@/lib/subscription";
import { TEMATA_ORDER_5, TEMA_LABELS, type SM2Card, type DBExample } from "@/types";
import MoznostiCard from "@/components/MoznostiCard";
import VicOdpovediCard from "@/components/VicOdpovediCard";
import PracticeCard from "@/components/PracticeCard";
import ConstructionMarkCard from "@/components/ConstructionMarkCard";
import { nastavRezim, ukonciRezim } from "@/lib/odpovedi-log";
import TadyZacnes from "@/components/diagnostika/TadyZacnes";
import PokracovaniDiag from "@/components/diagnostika/PokracovaniDiag";
import { hotovoUloh, nactiRozdelanou, smazRozdelanou, ulozRozdelanou } from "@/lib/diag-rozdelana";
import { ulozUrovneZDiagnostiky, urovenZDiagnostiky } from "@/lib/adaptivni";

type Vysledky = Record<string, { correct: number; total: number }>;

const CARDS_KEY = "matemax-cards";
const RESULTS_KEY = "matemax-diag-results";
const SEED_PER_WEAK_TOPIC = 10; // kolik nejlehčích úloh přidáme do tréninku pro každý slabý okruh
const SCORE_TOTAL = 3;          // maximální skóre okruhu
const STEPS = TEMATA_ORDER_5.map((tema) => ({ tema, label: TEMA_LABELS[tema] ?? tema }));
const QUESTIONS_PER_STEP = 2;
const TOTAL_QUESTIONS = STEPS.length * QUESTIONS_PER_STEP;

function readResults(): Vysledky {
  try {
    const raw = localStorage.getItem(RESULTS_KEY);
    return raw ? (JSON.parse(raw) as Vysledky) : {};
  } catch {
    return {};
  }
}

/** Žák už diagnostiku pro 5. třídu dělal, když jsou uložené výsledky aspoň jednoho okruhu 5. třídy. */
function hasDone5(): boolean {
  return Object.keys(readResults()).some((t) => t.startsWith("p5_"));
}

/** Slabé okruhy (výsledek pod prahem odemčení L2) dostanou do tréninku nejlehčí úlohy s okamžitou prioritou. */
function seedCards(results: Vysledky) {
  let cards: SM2Card[] = [];
  try {
    const raw = localStorage.getItem(CARDS_KEY);
    if (raw) cards = JSON.parse(raw) as SM2Card[];
  } catch { /* ignore */ }
  const existing = new Set(cards.map((c) => c.exampleId));
  const added: SM2Card[] = [];
  for (const [tema, { correct, total }] of Object.entries(results)) {
    if (!tema.startsWith("p5_") || total <= 0 || correct / total >= DIAG_WEAK_BELOW) continue;
    const pool = examples5.filter((e) => e.tema === tema && !existing.has(e.id)).sort((a, b) => a.obtiznost - b.obtiznost).slice(0, SEED_PER_WEAK_TOPIC);
    for (const ex of pool) {
      added.push({ ...createCard(ex.id), nextReview: Date.now() });
      existing.add(ex.id);
    }
  }
  if (added.length > 0) localStorage.setItem(CARDS_KEY, JSON.stringify([...cards, ...added]));
}


function pickStart(results: Vysledky, reachable: Set<string>): string | null {
  const rows = Object.entries(results)
    .filter(([t, v]) => t.startsWith("p5_") && v.total > 0)
    .map(([tema, v]) => ({ tema, pct: v.correct / v.total }))
    .sort((a, b) => a.pct - b.pct);
  return rows.find((r) => reachable.has(r.tema))?.tema ?? null;
}

function Otazka({ example, cardNumber, onResult }: { example: DBExample; cardNumber: number; onResult: (correct: boolean) => void }) {
  if (example.konstrukce_scena) return <ConstructionMarkCard key={example.id} example={example} cardNumber={cardNumber} total={TOTAL_QUESTIONS} onResult={onResult} />;
  if (maVicOdpovedi(example)) return <VicOdpovediCard key={example.id} example={example} cardNumber={cardNumber} total={TOTAL_QUESTIONS} onResult={onResult} />;
  if (example.moznosti && example.moznosti.length > 0) return <MoznostiCard key={example.id} example={example} cardNumber={cardNumber} total={TOTAL_QUESTIONS} onResult={onResult} />;
  return <PracticeCard key={example.id} example={example} cardNumber={cardNumber} total={TOTAL_QUESTIONS} consecutiveCorrect={0} noRetry onResult={(c) => onResult(c)} />;
}

/**
 * Adaptivní diagnostika pro 5. třídu: v každém z 8 okruhů dvě úlohy.
 * 1. úloha = L2; správně → 2. úloha je L3, špatně → 2. úloha je L1. Skóre okruhu 0–3 (stejně jako u 9. třídy).
 * Výsledky se přidají k ostatním v `matemax-diag-results` (okruhy 5. třídy mají předponu p5_, takže se s 9. třídou nepletou)
 * a podle nich se odemykají úrovně v tréninku.
 */
export default function Diagnostika5() {
  // Log odpovědí: tahle stránka je režim „diagnostika“
  useEffect(() => { nastavRezim("diagnostika"); return () => ukonciRezim(); }, []);
  const router = useRouter();
  const { isPremium } = usePremium();
  const [alreadyDone, setAlreadyDone] = useState(() => hasDone5());
  // Rozdělaná diagnostika z minula (komponenta běží jen v prohlížeči, až je známá třída)
  const [rozdelana] = useState(() => (hasDone5() ? null : nactiRozdelanou(5, STEPS.length)));
  const [pokracovani, setPokracovani] = useState(rozdelana ? hotovoUloh(rozdelana) : 0);
  const [stepIdx, setStepIdx] = useState(rozdelana?.stepIdx ?? 0);
  const [phase, setPhase] = useState<0 | 1>(rozdelana?.phase ?? 0);
  const [firstCorrect, setFirstCorrect] = useState(rozdelana?.firstCorrect ?? false);
  const [results, setResults] = useState<Vysledky>(rozdelana?.results ?? {});
  const [finished, setFinished] = useState(false);

  const reachable = new Set<string>(isPremium ? STEPS.map((s) => s.tema) : FREE_TOPICS_5);
  const tema = STEPS[stepIdx].tema;
  const current = phase === 0 ? diag5Question(tema, 2) : diag5Question(tema, firstCorrect ? 3 : 1);
  const cardNumber = stepIdx * QUESTIONS_PER_STEP + phase + 1;

  function startTraining(t: string | null) {
    if (supabase) {
      supabase.auth.getSession().then(({ data }) => {
        trackEvent(data.session?.user.id ?? null, "diagnostic_training_started", { tema: t, zdroj: "vysledky", trida: 5 }).catch(() => {});
      });
    }
    router.push(t ? `/trenink?tema=${t}` : "/trenink");
  }

  function zacitZnovu() {
    smazRozdelanou();
    setPokracovani(0); setStepIdx(0); setPhase(0); setFirstCorrect(false); setResults({});
  }

  function finalize(final5: Vysledky) {
    smazRozdelanou();
    const merged = { ...readResults(), ...final5 };
    localStorage.setItem(RESULTS_KEY, JSON.stringify(merged));
    localStorage.setItem("matemax-diag-done", "1");
    if (supabase) {
      supabase.auth.getSession().then(({ data }) => {
        if (!data.session) return;
        const uid = data.session.user.id;
        remoteSyncDiagResults(uid, final5).catch(() => {});
        const weak = Object.values(final5).filter((v) => v.correct / v.total < DIAG_WEAK_BELOW).length;
        trackEvent(uid, "diagnostic_completed", { weak_topics: weak, trida: 5, urovne: Object.fromEntries(Object.entries(final5).map(([t, v]) => [t, urovenZDiagnostiky(v)])) }).catch(() => {});
      });
    }
    seedCards(final5);
    // Krok T4: úroveň každého okruhu, od které začne přizpůsobivý trénink
    ulozUrovneZDiagnostiky(final5);
    setFinished(true);
    setAlreadyDone(false);
  }

  function handleResult(correct: boolean) {
    if (phase === 0) {
      setFirstCorrect(correct);
      setPhase(1);
      ulozRozdelanou({ trida: 5, stepIdx, phase: 1, firstCorrect: correct, results });
      return;
    }
    const score = firstCorrect ? (correct ? 3 : 2) : (correct ? 1 : 0);
    const next = { ...results, [tema]: { correct: score, total: SCORE_TOTAL } };
    setResults(next);
    if (stepIdx + 1 >= STEPS.length) {
      finalize(next);
    } else {
      ulozRozdelanou({ trida: 5, stepIdx: stepIdx + 1, phase: 0, firstCorrect: false, results: next });
      setStepIdx((i) => i + 1);
      setPhase(0);
      setFirstCorrect(false);
    }
  }

  if (finished || (alreadyDone && !finished)) {
    const shown = finished ? results : Object.fromEntries(Object.entries(readResults()).filter(([t]) => t.startsWith("p5_")));
    const start = pickStart(shown, reachable);
    const startLabel = start ? TEMA_LABELS[start] ?? start : null;
    return (
      <div data-testid="diagnostika-5-vysledky">
        <TadyZacnes
          nadpis={finished ? "Diagnostika hotová" : "Diagnostiku jsi už udělal(a)"}
          temata={STEPS}
          vysledky={shown}
          dostupna={reachable}
          start={start}
          onStart={(t) => startTraining(t)}
          tlacitkoStart={startLabel ? `Spustit první trénink: ${startLabel} →` : "Spustit první trénink →"}
          onOpakovat={finished ? undefined : () => { const r = readResults(); for (const t of STEPS) delete r[t.tema]; localStorage.setItem(RESULTS_KEY, JSON.stringify(r)); setAlreadyDone(false); }}
        />
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-6" data-testid="diagnostika-5">
      <div>
        <h2 className="text-xl font-bold mb-1" style={{ color: "var(--text-primary)" }}>Vstupní diagnostický test</h2>
        <p className="text-sm text-slate-500">
          16 úloh, 2 z každého okruhu. Když odpovíš správně, dostaneš těžší úlohu ve stylu přijímaček, když ne, lehčí. Zjistíme, kde přesně stojíš.
          Zabere asi 25 minut. Klidně skonči uprostřed, příště budeš pokračovat.
        </p>
      </div>
      {pokracovani > 0 && <PokracovaniDiag hotovo={pokracovani} celkem={TOTAL_QUESTIONS} onZnovu={zacitZnovu} />}
      <div className="flex flex-col gap-3">
        <div className="flex items-center gap-1.5">
          {STEPS.map((_, i) => (
            <div key={i} className="flex-1 h-4 rounded-full transition-all" style={{ background: i < stepIdx ? "#2E6DA4" : i === stepIdx ? "#2563eb" : "#e2e8f0", boxShadow: i === stepIdx ? "0 0 0 3px rgba(37,99,235,0.25)" : "none" }} />
          ))}
        </div>
        <div className="flex items-center justify-between text-sm">
          <span className="font-bold" style={{ color: "#2E6DA4" }}>Krok {stepIdx + 1} z {STEPS.length}</span>
          <span className="font-semibold text-slate-600">{STEPS[stepIdx].label}</span>
        </div>
      </div>
      <Otazka example={current} cardNumber={cardNumber} onResult={handleResult} />
    </div>
  );
}
