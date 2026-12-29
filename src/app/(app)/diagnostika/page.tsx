"use client";

import { useState, useEffect } from "react";
import dynamic from "next/dynamic";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { infoTridy } from "@/data/ulohy-seznam";
import { createCard } from "@/lib/sm2";
import { SM2Card, DBExample } from "@/types";
import { supabase } from "@/lib/supabase";
import { remoteSyncDiagResults } from "@/lib/storage";
import { trackEvent } from "@/lib/analytics";
import MoznostiCard from "@/components/MoznostiCard";
import ConstructionMarkCard from "@/components/ConstructionMarkCard";
import pool from "@/data/diagnostika.json";
import { DIAG_WEAK_BELOW } from "@/lib/levels";
import { usePremium } from "@/lib/premium";
import { FREE_TOPICS, GUEST_FREE_TOPICS } from "@/lib/subscription";
import { jenPro9 } from "@/components/JenPro9";
import { useTrida } from "@/lib/trida";
import CekaniNaUlohy from "@/components/CekaniNaUlohy";
import TadyZacnes from "@/components/diagnostika/TadyZacnes";
import { ulozUrovneZDiagnostiky, urovenZDiagnostiky } from "@/lib/adaptivni";
import { nastavRezim, ukonciRezim } from "@/lib/odpovedi-log";
import PokracovaniDiag from "@/components/diagnostika/PokracovaniDiag";
import { hotovoUloh, nactiRozdelanou, smazRozdelanou, ulozRozdelanou } from "@/lib/diag-rozdelana";

const CARDS_KEY = "matemax-cards";
const SEED_PER_WEAK_TOPIC = 10; // kolik nejlehčích karet přidáme pro každé slabé téma

function seedCardsFromDiag(results: Record<string, { correct: number; total: number }>) {
  let cards: SM2Card[] = [];
  try {
    const raw = localStorage.getItem(CARDS_KEY);
    if (raw) cards = JSON.parse(raw) as SM2Card[];
  } catch { /* ignore */ }

  const existingIds = new Set(cards.map((c) => c.exampleId));
  const newCards: SM2Card[] = [];

  for (const [tema, { correct, total }] of Object.entries(results)) {
    const score = total > 0 ? correct / total : 1;
    if (score < DIAG_WEAK_BELOW) {
      // Slabé téma (výsledek pod prahem odemčení L2) — přidej nejlehčí příklady s nextReview = teď (interval 1)
      const temaExamples = infoTridy(9)
        .filter((e) => e.tema === tema && !existingIds.has(e.id))
        .sort((a, b) => a.obtiznost - b.obtiznost)
        .slice(0, SEED_PER_WEAK_TOPIC);

      for (const ex of temaExamples) {
        const card = createCard(ex.id);
        // nextReview = teď → zobrazí se ihned v prvním tréninku
        newCards.push({ ...card, nextReview: Date.now() });
        existingIds.add(ex.id);
      }
    }
  }

  if (newCards.length > 0) {
    localStorage.setItem(CARDS_KEY, JSON.stringify([...cards, ...newCards]));
  }
}

// 8 CERMAT témat — žádné "Různé", žádné nerovnice ani pravděpodobnost
const STEPS: { label: string; tema: string }[] = [
  { label: "Zlomky",       tema: "zlomky" },
  { label: "Výrazy",       tema: "vyrazy" },
  { label: "Rovnice",      tema: "rovnice" },
  { label: "Geometrie",    tema: "geometrie" },
  { label: "Slovní úlohy", tema: "slovni_ulohy" },
  { label: "Grafy a logika", tema: "grafy_logika" },
  { label: "Konstrukce",   tema: "konstrukce" },
  { label: "Úhly",         tema: "uhly" },
];

/**
 * Adaptivní diagnostika: v každém z 8 témat žák dostane 2 otázky.
 *   1. otázka = úroveň L2 (středně těžká),
 *   2. otázka = úroveň L3 (styl CERMAT), pokud první zodpověděl správně, jinak L1 (základ).
 * Výsledek tématu (uložený jako correct z total = 3):
 *   3 = L2 ✓ + L3 ✓ — zvládá i úlohy na úrovni přijímaček,
 *   2 = L2 ✓ + L3 ✗ — základy i střední úlohy sedí, těžké ještě ne,
 *   1 = L2 ✗ + L1 ✓ — základ ano, střední úlohy ne,
 *   0 = L2 ✗ + L1 ✗ — začít od základů.
 * Oproti dřívějším 16 pevným otázkám na úrovni L1 to rozliší i silného žáka.
 * Otázky jsou v src/data/diagnostika.json (24 = 8 témat × 3 úrovně, všechny výběr A–E).
 */
const QUESTIONS_PER_STEP = 2;
const POOL = pool.questions as unknown as DBExample[];
const TOTAL_QUESTIONS = STEPS.length * QUESTIONS_PER_STEP;
const SCORE_TOTAL = 3; // maximální skóre tématu

function questionFor(tema: string, level: 1 | 2 | 3): DBExample {
  const q = POOL.find((e) => e.tema === tema && e.obtiznost === level);
  if (!q) throw new Error(`Diagnostika: chybí otázka ${tema} L${level}`);
  return q;
}

/**
 * Téma, kterým má žák začít první trénink: nejslabší z těch, které si může otevřít
 * (host jen zlomky, přihlášený bez Premium první tři kapitoly, Premium všechna).
 * Ať tlačítko vede rovnou do tréninku, ne na obecný rozcestník, kde se lidé ztráceli.
 */
function pickStartTopic(
  results: Record<string, { correct: number; total: number }>,
  reachable: Set<string>,
): { tema: string; label: string } | null {
  const rows = Object.entries(results)
    .filter(([, v]) => v.total > 0)
    .map(([tema, v]) => ({ tema, pct: v.correct / v.total }))
    .sort((a, b) => a.pct - b.pct);
  const hit = rows.find((r) => reachable.has(r.tema));
  return hit ? { tema: hit.tema, label: RESULT_LABELS[hit.tema] ?? hit.tema } : null;
}


function DiagnostikaPage() {
  // Log odpovědí: tahle stránka je režim „diagnostika“
  useEffect(() => { nastavRezim("diagnostika"); return () => ukonciRezim(); }, []);
  const router = useRouter();
  const [alreadyDone, setAlreadyDone] = useState(false);
  // Rozdělaná diagnostika z minula (komponenta běží jen v prohlížeči, až je známá třída)
  const [rozdelana] = useState(() => (localStorage.getItem("matemax-diag-done") === "1" ? null : nactiRozdelanou(9, STEPS.length)));
  const [pokracovani, setPokracovani] = useState(rozdelana ? hotovoUloh(rozdelana) : 0);
  const [stepIdx, setStepIdx] = useState(rozdelana?.stepIdx ?? 0);
  const [phase, setPhase] = useState<0 | 1>(rozdelana?.phase ?? 0); // 0 = 1. otázka tématu (L2), 1 = adaptivní 2. otázka
  const [firstCorrect, setFirstCorrect] = useState(rozdelana?.firstCorrect ?? false);
  const [results, setResults] = useState<Record<string, { correct: number; total: number }>>(rozdelana?.results ?? {});
  const [finished, setFinished] = useState(false);
  const [showPlanModal, setShowPlanModal] = useState(false);

  useEffect(() => {
    if (localStorage.getItem("matemax-diag-done") === "1") setAlreadyDone(true);
  }, []);

  // Které téma si žák může otevřít (podle přihlášení a Premium) → kam povede tlačítko „první trénink"
  const { isPremium } = usePremium();
  const [loggedIn, setLoggedIn] = useState(false);
  useEffect(() => {
    if (!supabase) return;
    supabase.auth.getSession().then(({ data }) => setLoggedIn(!!data.session));
  }, []);
  const reachable = new Set<string>(isPremium ? STEPS.map((s) => s.tema) : loggedIn ? FREE_TOPICS : GUEST_FREE_TOPICS);
  const startTopic = pickStartTopic(results, reachable);

  /** Spustí trénink (rovnou na tématu, když ho známe) a změří, odkud žák kliknul. */
  function startTraining(tema: string | null, source: "okno" | "vysledky" | "tema") {
    if (supabase) {
      supabase.auth.getSession().then(({ data }) => {
        trackEvent(data.session?.user.id ?? null, "diagnostic_training_started", { tema, zdroj: source }).catch(() => {});
      });
    }
    router.push(tema ? `/trenink?tema=${tema}` : "/trenink");
  }

  const tema = STEPS[stepIdx].tema;
  const current = phase === 0 ? questionFor(tema, 2) : questionFor(tema, firstCorrect ? 3 : 1);
  const currentIdx = stepIdx * QUESTIONS_PER_STEP + phase;

  function zacitZnovu() {
    smazRozdelanou();
    setPokracovani(0); setStepIdx(0); setPhase(0); setFirstCorrect(false); setResults({});
  }

  function finalize(finalResults: Record<string, { correct: number; total: number }>) {
    smazRozdelanou();
    localStorage.setItem("matemax-diag-results", JSON.stringify(finalResults));
    localStorage.setItem("matemax-diag-done", "1");

    // Sync to Supabase if logged in (fire-and-forget)
    if (supabase) {
      supabase.auth.getSession().then(({ data }) => {
        if (data.session) {
          const uid = data.session.user.id;
          remoteSyncDiagResults(uid, finalResults).catch(() => {});
          const weakCount = Object.values(finalResults).filter(v => v.total > 0 && v.correct / v.total < DIAG_WEAK_BELOW).length;
          trackEvent(uid, "diagnostic_completed", { weak_topics: weakCount, urovne: Object.fromEntries(Object.entries(finalResults).map(([t, v]) => [t, urovenZDiagnostiky(v)])) }).catch(() => {});
        }
      });
    }

    // Seed SM-2 karty: pro slabá témata (pod prahem) vytvoř karty s okamžitou prioritou
    seedCardsFromDiag(finalResults);
    // Krok T4: úroveň každého tématu, od které začne přizpůsobivý trénink
    ulozUrovneZDiagnostiky(finalResults);

    setFinished(true);
    setShowPlanModal(true);
    setTimeout(() => import("canvas-confetti").then(({ default: c }) => c({ particleCount: 100, spread: 70, origin: { y: 0.5 } })), 150);
  }

  function handleResult(correct: boolean) {
    if (phase === 0) {
      setFirstCorrect(correct);
      setPhase(1);
      ulozRozdelanou({ trida: 9, stepIdx, phase: 1, firstCorrect: correct, results });
      return;
    }
    // 2. otázka tématu → skóre 0–3 (viz komentář u QUESTIONS_PER_STEP)
    const score = firstCorrect ? (correct ? 3 : 2) : (correct ? 1 : 0);
    const nextResults = { ...results, [tema]: { correct: score, total: SCORE_TOTAL } };
    setResults(nextResults);

    if (stepIdx + 1 >= STEPS.length) {
      finalize(nextResults);
    } else {
      ulozRozdelanou({ trida: 9, stepIdx: stepIdx + 1, phase: 0, firstCorrect: false, results: nextResults });
      setStepIdx((i) => i + 1);
      setPhase(0);
      setFirstCorrect(false);
    }
  }

  if (alreadyDone && !finished) {
    return (
      <div className="flex flex-col gap-5">
        <div className="bg-white rounded-2xl border border-slate-200 p-6 text-center flex flex-col gap-4">
          <span className="text-4xl">✅</span>
          <div>
            <h2 className="text-lg font-bold" style={{ color: "var(--text-primary)" }}>
              Diagnostiku jsi již absolvoval
            </h2>
            <p className="text-sm text-slate-500 mt-1">
              Výsledky jsou uloženy a trénink je přizpůsoben tvým mezerám.
            </p>
          </div>
          <div className="flex flex-col gap-2 mt-2">
            <Link
              href="/trenink"
              className="w-full py-3 text-white font-semibold rounded-xl text-base text-center"
              style={{ background: "#0D1B3E" }}
            >
              Pokračovat v tréninku →
            </Link>
            <button
              onClick={() => {
                localStorage.removeItem("matemax-diag-done");
                localStorage.removeItem("matemax-diag-results");
                setAlreadyDone(false);
              }}
              className="w-full py-2.5 text-slate-600 font-medium rounded-xl border border-slate-200 text-sm hover:bg-slate-50 transition-colors"
            >
              🔄 Opakovat diagnostiku
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (finished) {
    return (
      <>
        {showPlanModal && <DiagPlanModal start={startTopic} onStart={() => { setShowPlanModal(false); startTraining(startTopic?.tema ?? null, "okno"); }} onClose={() => setShowPlanModal(false)} />}
        <DiagResults start={startTopic} dostupna={reachable} onStart={(tema) => startTraining(tema ?? startTopic?.tema ?? null, tema ? "tema" : "vysledky")} />
      </>
    );
  }

  return (
    <div className="flex flex-col gap-6">
      {/* Header */}
      <div>
        <h2 className="text-xl font-bold mb-1" style={{ color: "var(--text-primary)" }}>
          Vstupní diagnostický test
        </h2>
        <p className="text-sm text-slate-500">
          16 otázek, 2 z každého tématu. Test se přizpůsobuje: když odpovíš správně, dostaneš těžší úlohu ve stylu přijímaček, když ne, lehčí. Díky tomu zjistíme, kde přesně stojíš.
          Zabere asi 25 minut. Klidně skonči uprostřed, příště budeš pokračovat.
        </p>
      </div>
      {pokracovani > 0 && <PokracovaniDiag hotovo={pokracovani} celkem={TOTAL_QUESTIONS} onZnovu={zacitZnovu} />}

      {/* Step indicator — viditelný progress bar (8 kroků po 2 otázkách) */}
      <div className="flex flex-col gap-3">
        <div className="flex items-center gap-1.5">
          {STEPS.map((_, i) => (
            <div
              key={i}
              className="flex-1 h-4 rounded-full transition-all duration-400"
              style={{
                background:
                  i < stepIdx ? "#2E6DA4" :
                  i === stepIdx ? "#2563eb" :
                  "#e2e8f0",
                boxShadow: i === stepIdx ? "0 0 0 3px rgba(37,99,235,0.25)" : "none",
              }}
            />
          ))}
        </div>
        <div className="flex items-center justify-between text-sm">
          <span className="font-bold" style={{ color: "#2E6DA4" }}>
            Krok {stepIdx + 1} z {STEPS.length}
          </span>
          <span className="font-semibold text-slate-600">
            {STEPS[stepIdx].label}
          </span>
        </div>
        {/* Step labels below bars */}
        <div className="hidden sm:flex gap-1.5">
          {STEPS.map((step, i) => (
            <div key={i} className="flex-1 text-center">
              <span
                className="text-xs leading-tight"
                style={{ color: i === stepIdx ? "#2E6DA4" : "#94a3b8", fontWeight: i === stepIdx ? 600 : 400 }}
              >
                {step.label}
              </span>
            </div>
          ))}
        </div>
      </div>

      {/* Otázka — stejná karta jako v tréninku (KaTeX + obrázky zdarma) */}
      {current.konstrukce_scena ? (
        <ConstructionMarkCard
          key={current.id}
          example={current}
          cardNumber={currentIdx + 1}
          total={TOTAL_QUESTIONS}
          onResult={handleResult}
        />
      ) : (
        <MoznostiCard
          key={current.id}
          example={current}
          cardNumber={currentIdx + 1}
          total={TOTAL_QUESTIONS}
          onResult={handleResult}
        />
      )}
    </div>
  );
}

// ── DiagPlanModal — aha-moment po dokončení diagnostiky ──────────────────────

function DiagPlanModal({ start, onStart, onClose }: { start: { tema: string; label: string } | null; onStart: () => void; onClose: () => void }) {
  let results: Record<string, { correct: number; total: number }> = {};
  try {
    const raw = localStorage.getItem("matemax-diag-results");
    if (raw) results = JSON.parse(raw);
  } catch { /* ignore */ }

  const rows = Object.entries(results)
    .filter(([, v]) => v.total > 0)
    .map(([tema, v]) => ({
      label: RESULT_LABELS[tema] ?? tema,
      pct: Math.round((v.correct / v.total) * 100),
    }))
    .sort((a, b) => a.pct - b.pct);

  const totalCorrect = Object.values(results).reduce((s, v) => s + v.correct, 0);
  const totalQ       = Object.values(results).reduce((s, v) => s + v.total, 0);
  const overall      = totalQ > 0 ? Math.round((totalCorrect / totalQ) * 100) : 0;

  const weakCount = rows.filter((r) => r.pct < DIAG_WEAK_BELOW * 100).length;
  const focus = rows.slice(0, 2);

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-4"
      style={{ background: "rgba(0,0,0,0.6)" }}
      onClick={onClose}
    >
      <div
        className="bg-white rounded-2xl w-full max-w-sm overflow-hidden shadow-2xl fade-in-up"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div
          className="px-6 py-7 text-center"
          style={{ background: "linear-gradient(135deg, #0D1B3E 0%, #2E6DA4 100%)" }}
        >
          <p className="text-5xl mb-3">🎯</p>
          <h2 className="text-xl font-black text-white">Tvůj plán je připraven!</h2>
          <p className="text-sm text-blue-200 mt-1">
            Celková úspěšnost: <strong className="text-white">{overall} %</strong>
            {weakCount > 0 && ` · ${weakCount} ${weakCount === 1 ? "téma" : weakCount <= 4 ? "témata" : "témat"} k procvičení`}
          </p>
        </div>

        {/* Body */}
        <div className="p-6 flex flex-col gap-4">
          {focus.length > 0 && (
            <div className="flex flex-col gap-2">
              <p className="text-[10px] font-black uppercase tracking-widest text-slate-400">Začni těmito tématy</p>
              {focus.map(({ label, pct }) => (
                <div
                  key={label}
                  className="flex items-center justify-between rounded-xl px-4 py-3 border"
                  style={{ borderColor: "#e2e8f0", background: "#f8fafc" }}
                >
                  <span className="text-sm font-semibold text-slate-700">{label}</span>
                  <span
                    className="text-xs font-black px-2 py-0.5 rounded-full"
                    style={{ background: pct < 50 ? "#fef2f2" : "#fff7ed", color: pct < 50 ? "#991b1b" : "#92400e" }}
                  >
                    {pct} %
                  </span>
                </div>
              ))}
            </div>
          )}

          <div
            className="rounded-xl p-3 text-center"
            style={{ background: "#f0fdf4", border: "1px solid #bbf7d0" }}
          >
            <p className="text-xs text-green-700 font-medium">
              ✅ MateMax sestavil tréninkový plán přesně pro tebe. Algoritmus se zaměří na slabá místa jako první.
            </p>
          </div>

          <button
            onClick={onStart}
            className="w-full py-3.5 text-white font-black rounded-xl text-base"
            style={{ background: "linear-gradient(135deg, #0D1B3E 0%, #2E6DA4 100%)" }}
          >
            {start ? `Spustit první trénink: ${start.label} →` : "Spustit první trénink →"}
          </button>
          {start && <p className="text-xs text-center text-slate-400 -mt-2">Krátký trénink, zabere jen pár minut.</p>}
          <button
            onClick={onClose}
            className="w-full py-2 text-slate-400 text-sm font-medium hover:text-slate-600 transition-colors"
          >
            Zobrazit detailní výsledky
          </button>
        </div>
      </div>
    </div>
  );
}

// Human-readable labels for all temas that may appear in results
const RESULT_LABELS: Record<string, string> = {
  zlomky:       "Zlomky",
  vyrazy:       "Výrazy",
  rovnice:      "Rovnice",
  geometrie:    "Geometrie",
  slovni_ulohy: "Slovní úlohy",
  grafy_logika: "Grafy a logika",
  konstrukce:   "Konstrukční úlohy",
  uhly:         "Úhly",
};

/** Výsledek „Tady začneš“ (krok T4): úroveň každého tématu, od které začne trénink (src/components/diagnostika/TadyZacnes.tsx). */
function DiagResults({ start, dostupna, onStart }: { start: { tema: string; label: string } | null; dostupna: Set<string>; onStart: (tema?: string) => void }) {
  let results: Record<string, { correct: number; total: number }> = {};
  try {
    const raw = localStorage.getItem("matemax-diag-results");
    if (raw) results = JSON.parse(raw);
  } catch { /* ignore */ }
  return (
    <TadyZacnes
      nadpis="Diagnostika hotová"
      temata={STEPS.map((s) => ({ tema: s.tema, label: RESULT_LABELS[s.tema] ?? s.label }))}
      vysledky={results}
      dostupna={dostupna}
      start={start?.tema ?? null}
      onStart={(t) => onStart(t ?? undefined)}
      tlacitkoStart={start ? `Začít první trénink: ${start.label} →` : "Začít trénovat →"}
    />
  );
}

// Zvlášť, ať si deváťák nestahuje úlohy 5. třídy
const Diagnostika5 = dynamic(() => import("@/components/Diagnostika5"), { ssr: false, loading: () => <CekaniNaUlohy /> });
const Diagnostika9 = jenPro9(DiagnostikaPage, "Diagnostika");

/** 9. třída má adaptivní diagnostiku s vlastními otázkami, 5. třída vlastní z okruhů 5. třídy (Diagnostika5). */
export default function DiagnostikaRozcestnik() {
  const { trida, ready } = useTrida();
  if (!ready) return null;
  return trida === 5 ? <Diagnostika5 /> : <Diagnostika9 />;
}
