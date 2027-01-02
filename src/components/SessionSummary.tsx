"use client";

import { useEffect, useState } from "react";
import confetti from "canvas-confetti";
import Link from "next/link";
import { DBExample, TEMA_LABELS } from "@/types";
import { ulohaPodleId } from "@/lib/ulohy-tridy";
import MathText from "./MathText";
import BossKarta from "./hexik/BossKarta";
import NabidkaUpozorneni from "./NabidkaUpozorneni";
import { useTrida } from "@/lib/trida";
import { loadProgress } from "@/lib/progress";
import { urovenZXP, dalsiVelkaOdmena } from "@/lib/urovne";
import MathDisplay from "./MathDisplay";

function ExMath({ ex, text }: { ex: DBExample; text: string }) {
  if (ex.latex) return <MathDisplay tex={text} />;
  return <MathText text={text} />;
}

export interface WrongAnswer {
  exampleId: string;
  userAnswer: string;
}

export interface TopicShift {
  label: string;
  from: number;
  to: number;
}

interface Props {
  correct: number;
  total: number;
  skipped?: number;
  xpEarned: number;
  streak: number;
  topics: string[];
  rezim?: "chyby" | "sm2";
  wrongAnswers?: WrongAnswer[];
  /** Posun připravenosti v hlavním tématu — příběh o zlepšení, ne známka. */
  topicShift?: TopicShift | null;
  /** Co bude příště — konec tréninku má táhnout zpátky, ne jen shrnout. */
  nextTopic?: { tema: string; label: string } | null;
  onRestart: () => void;
  onRestartChyby?: () => void;
  /** Sbírka: krystaly za tento trénink a jestli se právě odemkla denní/zlatá truhla. */
  odmena?: { krystaly: number; denni: boolean; zlata: boolean; doporuceni?: boolean; mise?: number } | null;
  /** Boss týdne: výsledek pokusu, "uz" = tento týden už bojoval (bez odměny). */
  boss?: { vyhra: boolean; krystaly: number } | "uz" | null;
  /** Combo: nejdelší v tomto tréninku a osobní rekord. */
  combo?: { max: number; rekord: number } | null;
}

function useCountUp(target: number, duration = 900): number {
  const [val, setVal] = useState(0);
  useEffect(() => {
    let start: number | null = null;
    const step = (ts: number) => {
      if (!start) start = ts;
      const progress = Math.min((ts - start) / duration, 1);
      setVal(Math.round(progress * target));
      if (progress < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }, [target, duration]);
  return val;
}


function WrongAnswersReview({ wrongAnswers }: { wrongAnswers: WrongAnswer[] }) {
  const [open, setOpen] = useState(false);
  const items = wrongAnswers
    .map(({ exampleId, userAnswer }) => ({ ex: ulohaPodleId(exampleId), userAnswer }))
    .filter((x): x is { ex: NonNullable<typeof x.ex>; userAnswer: string } => !!x.ex);

  if (items.length === 0) return null;

  return (
    <div className="rounded-xl border border-red-100 overflow-hidden">
      <button
        onClick={() => setOpen((v) => !v)}
        className="w-full flex items-center justify-between px-4 py-3 text-left transition-colors hover:bg-red-50"
        style={{ background: "#fef2f2" }}
      >
        <span className="text-sm font-bold text-red-700">
          ✗ Co ti nešlo ({items.length} {items.length === 1 ? "příklad" : items.length < 5 ? "příklady" : "příkladů"})
        </span>
        <span className="text-red-400 text-xs">{open ? "▲ Skrýt" : "▼ Zobrazit"}</span>
      </button>
      {open && (
        <div className="divide-y divide-red-50">
          {items.map(({ ex, userAnswer }, i) => (
            <div key={i} className="px-4 py-3 bg-white">
              <div className="flex items-center gap-2 mb-1.5">
                <span
                  className="text-[10px] font-semibold px-2 py-0.5 rounded-full"
                  style={{ background: "#eff6ff", color: "#2E6DA4" }}
                >
                  {TEMA_LABELS[ex.tema] ?? ex.tema}
                </span>
              </div>
              <p className="text-sm font-medium text-slate-700 mb-2">
                <ExMath ex={ex} text={ex.zadani} />
              </p>
              <div className="flex flex-col gap-1 text-xs">
                <span className="text-red-600">
                  ✗ Tvoje: <strong><MathText text={userAnswer || "—"} /></strong>
                </span>
                <span className="text-green-700">
                  ✓ Správně: <strong><ExMath ex={ex} text={ex.odpoved} /></strong>
                </span>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

async function buildShareBlob(pct: number, correct: number, total: number, streak: number): Promise<Blob> {
  const W = 1080, H = 1080;
  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d")!;

  const bg = ctx.createLinearGradient(0, 0, W, H);
  bg.addColorStop(0, "#0D1B3E");
  bg.addColorStop(1, "#1e3a6e");
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  ctx.beginPath();
  ctx.arc(W - 60, 60, 260, 0, Math.PI * 2);
  ctx.fillStyle = "rgba(255,255,255,0.04)";
  ctx.fill();

  ctx.textAlign = "center";
  ctx.fillStyle = "#fff";

  ctx.font = `900 80px -apple-system, BlinkMacSystemFont, Arial, sans-serif`;
  ctx.fillText("M²", W / 2, 190);

  ctx.font = `400 34px -apple-system, BlinkMacSystemFont, Arial, sans-serif`;
  ctx.fillStyle = "rgba(255,255,255,0.35)";
  ctx.fillText("matemax.cz", W / 2, 235);

  ctx.fillStyle = "rgba(255,255,255,0.08)";
  ctx.fillRect(W / 2 - 220, 265, 440, 2);

  ctx.font = `900 300px -apple-system, BlinkMacSystemFont, Arial, sans-serif`;
  ctx.fillStyle = "#fff";
  ctx.fillText(`${pct}%`, W / 2, 630);

  ctx.font = `600 52px -apple-system, BlinkMacSystemFont, Arial, sans-serif`;
  ctx.fillStyle = "rgba(255,255,255,0.6)";
  ctx.fillText(`${correct} z ${total} spravne`, W / 2, 715);

  if (streak > 0) {
    ctx.font = `700 44px -apple-system, BlinkMacSystemFont, Arial, sans-serif`;
    ctx.fillStyle = "#fbbf24";
    ctx.fillText(`${streak} ${streak === 1 ? "den" : streak <= 4 ? "dny" : "dní"} v řadě`, W / 2, 795);
  }

  ctx.font = `400 32px -apple-system, BlinkMacSystemFont, Arial, sans-serif`;
  ctx.fillStyle = "rgba(255,255,255,0.22)";
  ctx.fillText("Matematika pro prijimacky na SS", W / 2, 960);

  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (blob) resolve(blob);
      else reject(new Error("toBlob failed"));
    }, "image/png");
  });
}

export default function SessionSummary({ correct, total, skipped = 0, xpEarned, streak, topics, rezim, wrongAnswers = [], topicShift = null, nextTopic = null, onRestart, onRestartChyby, odmena = null, boss, combo = null }: Props) {
  // Skipped examples count against score — 3 správně ze 7 celkových = 43 %, ne 100 %
  const effectiveTotal = total + skipped;
  const pct = effectiveTotal > 0 ? Math.round((correct / effectiveTotal) * 100) : 0;
  const animPct     = useCountUp(pct);
  const animXp      = useCountUp(xpEarned);
  const { trida } = useTrida();
  const [xpTed] = useState(() => loadProgress().xp ?? 0);
  const urovenTed = urovenZXP(xpTed);
  const dalsiOdmena = dalsiVelkaOdmena(trida, urovenTed.n);
  const animCorrect = useCountUp(correct);
  const animStreak  = useCountUp(streak);
  const [shareState, setShareState] = useState<"idle" | "loading" | "copied" | "error">("idle");


  async function handleShare() {
    setShareState("loading");
    try {
      const blob = await buildShareBlob(pct, correct, total, streak);
      const file = new File([blob], "matemax-vysledek.png", { type: "image/png" });
      if (typeof navigator.share === "function" && navigator.canShare?.({ files: [file] })) {
        await navigator.share({
          title: `${pct} % z matematiky! — MateMax`,
          text: `Vyřešil/a jsem ${correct} z ${total} příkladů z matematiky. Zkus to taky na matemax.cz!`,
          files: [file],
        });
        setShareState("idle");
      } else if (navigator.clipboard?.write) {
        await navigator.clipboard.write([new ClipboardItem({ "image/png": blob })]);
        setShareState("copied");
        setTimeout(() => setShareState("idle"), 2500);
      } else {
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = "matemax-vysledek.png";
        a.click();
        URL.revokeObjectURL(url);
        setShareState("idle");
      }
    } catch {
      setShareState("error");
      setTimeout(() => setShareState("idle"), 2000);
    }
  }

  const tier = pct >= 80 ? "great" : pct >= 50 ? "good" : "low";
  const headerBg    = tier === "great" ? "#dcfce7" : tier === "good" ? "#dbeafe" : "#ffedd5";
  const headerColor = tier === "great" ? "#166534" : tier === "good" ? "#1e40af" : "#9a3412";
  const title       = tier === "great" ? (skipped === 0 ? "Výborně! 🏆" : "Skvělá přesnost! 💪") : tier === "good" ? "Dobrá práce! 💪" : "Nevzdávej to! 🔥";

  // Confetti při 100% (perfect session) — největší oslava, dvě dávky pro intenzitu
  useEffect(() => {
    if (pct < 100 || total < 3) return;
    const t1 = setTimeout(() => {
      confetti({ particleCount: 140, spread: 75, origin: { y: 0.35 }, startVelocity: 38 });
    }, 250);
    const t2 = setTimeout(() => {
      confetti({ particleCount: 90, spread: 100, origin: { y: 0.5, x: 0.2 }, angle: 60 });
      confetti({ particleCount: 90, spread: 100, origin: { y: 0.5, x: 0.8 }, angle: 120 });
    }, 650);
    return () => { clearTimeout(t1); clearTimeout(t2); };
  }, [pct, total]);

  // Lehčí confetti při ≥ 80% (great tier ale ne perfect)
  useEffect(() => {
    if (pct < 80 || pct >= 100 || total < 3) return;
    const t = setTimeout(() => {
      confetti({ particleCount: 70, spread: 60, origin: { y: 0.4 } });
    }, 300);
    return () => clearTimeout(t);
  }, [pct, total]);

  return (
    <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden">
      {/* Colored header */}
      <div className="px-8 py-7 text-center" style={{ background: headerBg }}>
        <h2 className="text-2xl font-bold count-fade-in" style={{ color: headerColor }}>{title}</h2>
        <p className="text-6xl font-black mt-3 count-fade-in" style={{ color: headerColor }}>
          {animPct} %
        </p>
        <p className="mt-2 text-sm font-medium" style={{ color: headerColor, opacity: 0.75 }}>
          {animCorrect} z {total} správně{skipped > 0 ? ` · ${skipped} přeskočeno` : ""}
        </p>
      </div>

      <div className="p-6 flex flex-col gap-4">
        {/* XP + Streak */}
        <div className="flex gap-3">
          <div className="flex-1 rounded-xl bg-indigo-50 border border-indigo-100 p-3 text-center">
            <p className="text-xs text-indigo-400 font-medium mb-0.5">Získáno</p>
            <p className="text-xl font-black text-indigo-600 count-fade-in">+{animXp} XP</p>
          </div>
          <div className="flex-1 rounded-xl bg-orange-50 border border-orange-100 p-3 text-center">
            <p className="text-xs text-orange-400 font-medium mb-0.5">V řadě</p>
            <p className="text-xl font-black text-orange-500">🔥 {animStreak} {animStreak === 1 ? "den" : animStreak >= 2 && animStreak <= 4 ? "dny" : "dní"}</p>
          </div>
        </div>

        {/* Boss týdne */}
        {boss !== undefined && boss !== null && (
          <div
            className="rounded-xl p-4 border flex items-center gap-3"
            style={boss !== "uz" && boss.vyhra ? { background: "#1F1A4A", borderColor: "#3B2F8A", color: "#fff" } : { background: "#F3F4F9", borderColor: "#E4E6EF", color: "#0D1B3E" }}
            data-testid="souhrn-boss"
          >
            <span className="text-3xl" aria-hidden="true">{boss !== "uz" && boss.vyhra ? "🏆" : "👾"}</span>
            <div className="flex-1 min-w-0">
              <p className="font-black text-sm">
                {boss === "uz" ? "Bosse tohoto týdne už máš za sebou." : boss.vyhra ? `Boss týdne poražen! +${boss.krystaly} krystalů, +50 XP a trofej` : "Tentokrát boss vyhrál."}
              </p>
              <p className="text-xs" style={{ opacity: 0.8 }}>
                {boss === "uz" ? "Za opakování už odměna není. Nový boss bude v pondělí." : boss.vyhra ? "Na trofej se podívej ve Sbírce." : "Projdi si řešení. Nový boss bude v pondělí."}
              </p>
            </div>
            <a href="/sbirka?tab=trofeje" className="mm-tlacitko shrink-0 rounded-xl px-3 py-2 text-sm font-extrabold" style={{ background: "#F5A623", color: "#0D1B3E" }}>Sbírka</a>
          </div>
        )}

        {/* Combo: nejdelší série správných odpovědí a rekord */}
        {combo && combo.max >= 3 && (
          <div className="rounded-xl p-3.5 border flex items-center gap-3" style={{ background: "#FFF4EA", borderColor: "#F6D9BE" }} data-testid="souhrn-combo">
            <span className="w-11 h-11 rounded-xl grid place-items-center font-black text-white shrink-0 text-lg" style={{ background: "linear-gradient(135deg,#FF9A3D,#FF5E3A)" }}>{combo.max}</span>
            <span className="min-w-0">
              <b className="block text-sm" style={{ color: "#0D1B3E" }}>{combo.max >= combo.rekord ? `Nový rekord: ${combo.max} správně za sebou! 🔥` : `Nejdelší combo dnes: ${combo.max}`}</b>
              <span className="block text-xs mt-0.5" style={{ color: "#5F6982" }}>{combo.max >= combo.rekord ? "Překonáš ho příště?" : `Tvůj rekord je ${combo.rekord}. Zkusíš ho překonat?`}</span>
            </span>
          </div>
        )}

        {/* Sbírka: krystaly a odemčená truhla */}
        {odmena && (odmena.krystaly > 0 || odmena.denni || odmena.zlata || odmena.doporuceni) && (() => {
          const truhla = odmena.denni || odmena.zlata || odmena.doporuceni;
          const co = odmena.doporuceni ? " · Truhla doporučení za zvládnuté téma!" : odmena.zlata ? " · zlatá truhla odemčená!" : odmena.denni ? " · denní truhla odemčená" : "";
          return (
            <div className="rounded-xl p-3.5 border flex items-center gap-3" style={{ background: "#FFF6E5", borderColor: "#F3D9A0" }} data-testid="souhrn-odmena">
              <span className="text-3xl" aria-hidden="true">{truhla ? "🎁" : "💎"}</span>
              <div className="flex-1 min-w-0">
                <p className="font-black text-sm" style={{ color: "#0D1B3E" }}>+{odmena.krystaly} krystalů{co}</p>
                <p className="text-xs" style={{ color: "#7A5A1A" }}>
                  {odmena.mise && odmena.mise > 0
                    ? `Splněné mise: ${odmena.mise}. Za krystaly koupíš Hexíkovi podoby, oslavy, efekty i vzhled appky.`
                    : "Za krystaly koupíš Hexíkovi podoby, oslavy, efekty i vzhled appky."}
                </p>
              </div>
              <a href={truhla ? "/sbirka" : "/sbirka?tab=satnik"} className="mm-tlacitko shrink-0 rounded-xl px-3 py-2 text-sm font-extrabold" style={{ background: "#F5A623", color: "#0D1B3E" }} data-testid="souhrn-truhla">
                {truhla ? "Otevřít" : "Hexík"}
              </a>
            </div>
          );
        })()}

        {/* Co dál hned pod výsledkem a odměnou, ať tlačítko nezapadne pod přehledy (Karel 30. 12. 2026: trénink po pěti) */}
        <div className="flex flex-col gap-2">
          <button
            onClick={onRestart}
            className="w-full py-3.5 font-black rounded-xl text-base text-center mm-tlacitko"
            style={{ background: "#F5A623", color: "#0D1B3E" }}
            data-testid="jeste-pet"
            data-track="jeste-pet"
          >
            Dát ještě 5 příkladů
          </button>

          <Link
            href="/"
            className="block w-full py-2.5 font-bold rounded-xl border text-sm text-center"
            style={{ borderColor: "#bfdbfe", color: "#2E6DA4", background: "#eff6ff" }}
          >
            Pro dnešek stačí
          </Link>
        </div>

        <NabidkaUpozorneni trida={trida} kde="trenink" />

        {/* XP úroveň: kolik zbývá do další a co za ni bude */}
        <a href="/sbirka?tab=urovne" className="rounded-xl p-3.5 border flex items-center gap-3" style={{ background: "#F3F4FB", borderColor: "#E1E3F0" }} data-testid="souhrn-uroven">
          <span className="w-11 h-11 rounded-xl grid place-items-center font-black text-white shrink-0" style={{ background: "#5B55D6" }}>{urovenTed.n}</span>
          <span className="flex-1 min-w-0">
            <b className="block text-sm" style={{ color: "#0D1B3E" }}>Úroveň {urovenTed.n} · do další {urovenTed.do - xpTed} XP</b>
            <span className="block h-1.5 rounded-full overflow-hidden mt-1.5" style={{ background: "#E1E3F0" }}><i className="block h-full rounded-full" style={{ width: `${Math.max(3, Math.round(urovenTed.podil * 100))}%`, background: "#F5A623" }} /></span>
            <span className="block text-xs mt-1" style={{ color: "#5F6982" }}>{dalsiOdmena ? <>Za každou úroveň krystaly, na úrovni {dalsiOdmena.n}: <b>{dalsiOdmena.vec ? dalsiOdmena.vec.nazev : "legendární truhla"}</b></> : "Za každou úroveň krystaly."}</span>
          </span>
        </a>

        {boss === undefined && <BossKarta trida={trida} jenCeka />}

        {/* Topics practiced */}
        {topics.length > 0 && (
          <div>
            <p className="text-xs text-slate-400 font-medium mb-2">Procvičeno</p>
            <div className="flex flex-wrap gap-1.5">
              {topics.map((tema) => (
                <span
                  key={tema}
                  className="text-xs font-semibold px-2.5 py-1 rounded-full whitespace-nowrap"
                  style={{ background: "#e0e7ff", color: "#3730a3" }}
                >
                  {TEMA_LABELS[tema] ?? tema}
                </span>
              ))}
            </div>
          </div>
        )}

        {/* Posun v tématu — příběh o zlepšení, ne známka */}
        {topicShift && topicShift.to > topicShift.from && (
          <div className="rounded-xl p-3.5 border" style={{ background: "#f0fdf4", borderColor: "#bbf7d0" }}>
            <p className="text-[11px] font-black uppercase tracking-wide mb-2" style={{ color: "#15803d" }}>
              {topicShift.label} — tvůj posun
            </p>
            <div className="relative h-2.5 rounded-full overflow-hidden" style={{ background: "#dcfce7" }}>
              <div className="absolute inset-y-0 left-0 rounded-full" style={{ width: `${topicShift.from}%`, background: "#fbbf24" }} />
              <div
                className="absolute inset-y-0 left-0 rounded-full transition-all duration-700"
                style={{ width: `${topicShift.to}%`, background: "#16a34a", opacity: 0.85 }}
              />
            </div>
            <p className="text-sm font-black mt-2 tabular-nums" style={{ color: "#15803d" }}>
              {topicShift.from} % → {topicShift.to} % <span aria-hidden="true">▲</span>
            </p>
          </div>
        )}

        {/* Zítřek — konec tréninku má táhnout zpátky */}
        {nextTopic && (
          <div className="rounded-xl p-3.5 border-2 border-dashed" style={{ background: "#eff6ff", borderColor: "#9dbbd9" }}>
            <p className="text-[10px] font-black uppercase tracking-widest" style={{ color: "#2E6DA4" }}>
              Příště tě čeká
            </p>
            <p className="text-base font-black mt-0.5" style={{ color: "var(--text-primary)" }}>{nextTopic.label}</p>
            <p className="text-xs mt-0.5" style={{ color: "#5A6B8C" }}>
              Chybné příklady se ti vrátí samy — algoritmus je pohlídá.
            </p>
          </div>
        )}

        {!nextTopic && (
          <p className="text-xs text-slate-400 text-center">
            Chybné příklady se ti vrátí brzy — SM-2 spaced repetition
          </p>
        )}

        {/* Wrong answers review */}
        {wrongAnswers.length > 0 && (
          <WrongAnswersReview wrongAnswers={wrongAnswers} />
        )}

        {rezim === "chyby" && (
          <div
            className="flex items-center gap-2 text-xs font-semibold px-3 py-2 rounded-lg"
            style={{ background: "#fef2f2", color: "#dc2626", border: "1px solid #fecaca" }}
          >
            🔄 Opakování chyb
          </div>
        )}

        <div className="flex flex-col gap-2 mt-1">
          {onRestartChyby && correct < total && (
            <button
              onClick={onRestartChyby}
              className="w-full py-2.5 font-semibold rounded-xl border text-sm transition-colors"
              style={{ borderColor: "#fecaca", color: "#dc2626", background: "#fef2f2" }}
            >
              🔄 Procvičit chyby z tréninku
            </button>
          )}

          {/* Doplňkové akce — malé, na jednom řádku */}
          <div className="flex items-center justify-center gap-4 pt-1">
            <button
              onClick={handleShare}
              disabled={shareState === "loading"}
              className="text-xs font-semibold transition-colors disabled:opacity-60"
              style={{ color: "#8DA0C0" }}
            >
              {shareState === "loading"
                ? "Generuji…"
                : shareState === "copied"
                ? "✓ Zkopírováno"
                : shareState === "error"
                ? "⚠ Nepovedlo se"
                : "📤 Sdílet"}
            </button>
            <span aria-hidden="true" style={{ color: "#DCE4F2" }}>·</span>
            <Link href="/profil" className="text-xs font-semibold" style={{ color: "#8DA0C0" }}>
              📊 Profil
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
