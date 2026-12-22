"use client";

import { useState, useEffect } from "react";
import { DBExample, TEMA_LABELS, podtemaLabel } from "@/types";
import MathDisplay from "@/components/MathDisplay";
import MathText from "@/components/MathText";
import TaskImageView from "@/components/TaskImageView";
import FitMath, { splitPrompt } from "@/components/FitMath";
import { playCorrect, playWrong } from "@/lib/sound";
import VideoLessonHint from "@/components/VideoLessonHint";
import KrokyReseni from "@/components/KrokyReseni";
import { temaStyl } from "@/lib/barvy-temat";
import { useZaznamOdpovedi, oznacOdeslani } from "@/lib/odpovedi-log";
import NahlasitChybu from "./NahlasitChybu";
import { useNapoveda, NapovedaPanel, ZadaniSeSvitem } from "./trenink/NapovedaPoKrocich";
import { svitTex } from "@/lib/napovedy";

/**
 * Výběr z možností (A–E) — formát těžších CERMAT úloh. Žák klikne na jednu
 * možnost místo psaní. Díky tomu umíme zadat libovolně těžkou úlohu (i se
 * statickým obrázkem a vícekrokovým výpočtem) bez parsování odpovědi.
 *
 * Vykreslí `image` (parametrický i statický) nad zadáním, pak zadání a možnosti.
 * Viz docs/KONCEPT-tezsi-ulohy.md.
 */

interface Props {
  example: DBExample;
  cardNumber: number;
  total: number;
  onResult: (correct: boolean, userAnswer: string) => void;
  onSkip?: () => void;
  /** Po chybě nabídnout videolekci k tématu (v diagnostice ne — žák nemá být vytržen z testu). */
  videoHint?: boolean;
  /** Nápověda po krocích (lib/napovedy.ts): v tréninku ano, v diagnostice a u bosse ne. */
  napovedaPoKrocich?: boolean;
}

const DIFFICULTY_BADGE: Record<number, { label: string; bg: string; color: string }> = {
  1: { label: "Lehká ⭐",       bg: "#f0fdf4", color: "#166534" },
  2: { label: "Střední ⭐⭐",   bg: "#fffbeb", color: "#92400e" },
  3: { label: "Těžká ⭐⭐⭐",   bg: "#fef2f2", color: "#991b1b" },
};

const PISMENA = ["A", "B", "C", "D", "E", "F"];

function Text({ ex, text }: { ex: DBExample; text: string }) {
  return ex.latex ? <MathDisplay tex={text} /> : <MathText text={text} />;
}

export default function MoznostiCard({ example, cardNumber, total, onResult: onResultRodic, onSkip: onSkipRodic, videoHint = false, napovedaPoKrocich = false }: Props) {
  // Log odpovědí (čas, odpověď, přeskočení): obalí onResult a onSkip, rodič se volá stejně
  const { onResult, onSkip } = useZaznamOdpovedi(example, onResultRodic, onSkipRodic);
  const [picked, setPicked] = useState<number | null>(null);
  const napoveda = useNapoveda(example, napovedaPoKrocich);

  useEffect(() => { setPicked(null); }, [example.id]);

  // nápověda s plátnem (lib/platno) patří hned pod zadání, textová zůstává pod možnostmi
  const platnoOtevrene = napovedaPoKrocich && !!napoveda.platno && napoveda.otevreno > 0 && !napoveda.platno.skryto;

  const moznosti = example.moznosti ?? [];
  const spravna = example.spravna ?? 0;
  if (moznosti.length === 0) return null;

  const spravneVybrano = picked === spravna;

  function choose(i: number) {
    if (picked !== null) return;
    setPicked(i);
    if (i === spravna) playCorrect(); else playWrong();
  }

  const badge = DIFFICULTY_BADGE[example.obtiznost] ?? DIFFICULTY_BADGE[1];
  const zadaniTex = example.latex ? svitTex(example.zadani, napoveda.svit) : example.zadani;
  const promptSplit = example.latex ? splitPrompt(zadaniTex) : null;

  return (
    <div className="karta-ulohy bg-white rounded-2xl border border-slate-100 shadow-sm p-6 flex flex-col gap-4 fade-in-up">
      {/* Hlavička: pořadí + téma + obtížnost */}
      <div className="flex items-center gap-2 text-xs">
        <span className="karta-poradi font-semibold text-slate-500 shrink-0">{cardNumber} / {total}</span>
        <span
          className="tema-tint tema-text font-semibold px-2 py-0.5 rounded-full text-[11px] min-w-0 truncate"
          style={temaStyl(example.tema)}
        >
          {TEMA_LABELS[example.tema] ?? example.tema}
        </span>
        {example.dovednost !== "testove" && podtemaLabel(example.podtema) && (
          <span className="text-slate-300 text-[10px] min-w-0 truncate max-w-[90px] hidden min-[420px]:inline">
            {podtemaLabel(example.podtema)}
          </span>
        )}
        <span
          className="ml-auto font-semibold px-2 py-0.5 rounded-full text-[11px] shrink-0"
          style={{ background: badge.bg, color: badge.color }}
        >
          {badge.label}
        </span>
      </div>

      {/* Obrázek k úloze (parametrický i statický) */}
      {example.image && <TaskImageView image={example.image} />}

      {/* Zadání */}
      {promptSplit ? (
        <div className="flex flex-col gap-1">
          <p className="text-base font-semibold leading-snug text-center" style={{ color: "var(--text-primary)" }}>
            <MathDisplay tex={promptSplit.instruction} />
          </p>
          <FitMath tex={promptSplit.expression} base={22} />
        </div>
      ) : (
        <div className={`text-base font-semibold leading-snug ${platnoOtevrene ? "platno-zadani" : ""}`} style={{ color: "var(--text-primary)" }}>
          {!example.latex && napoveda.svit.length > 0 ? <ZadaniSeSvitem text={example.zadani} svit={napoveda.svit} /> : <Text ex={example} text={zadaniTex} />}
        </div>
      )}

      {platnoOtevrene && picked === null && <NapovedaPanel example={example} napoveda={napoveda} />}

      {/* Možnosti A–E */}
      <div className="flex flex-col gap-2">
        {moznosti.map((m, i) => {
          const revealed = picked !== null;
          const isCorrect = i === spravna;
          const isPicked = picked === i;
          let style: React.CSSProperties = { background: "#fff", border: "2px solid #e2e8f0", color: "var(--text-primary)" };
          if (revealed && isCorrect) style = { background: "#f0fdf4", border: "2px solid #16a34a", color: "#166534" };
          else if (revealed && isPicked) style = { background: "#fef2f2", border: "2px solid #dc2626", color: "#991b1b" };
          else if (revealed) style = { ...style, opacity: 0.5 };
          return (
            <button
              key={i}
              onClick={() => choose(i)}
              disabled={revealed}
              className="flex items-center gap-3 rounded-xl px-4 py-3 text-left transition-all active:scale-[0.99]"
              style={style}
            >
              <span
                className="shrink-0 w-7 h-7 rounded-full flex items-center justify-center text-sm font-black"
                style={{
                  background: revealed && isCorrect ? "#16a34a" : revealed && isPicked ? "#dc2626" : "#eff6ff",
                  color: revealed && (isCorrect || isPicked) ? "#fff" : "#2E6DA4",
                }}
              >
                {PISMENA[i]}
              </span>
              <span className="text-[15px] font-semibold"><Text ex={example} text={m} /></span>
            </button>
          );
        })}
      </div>

      {/* Vyhodnocení + postup */}
      {picked !== null && (
        <div className="flex flex-col gap-3 fade-in-up">
          <div
            className="rounded-xl p-4 flex flex-col gap-2"
            style={{
              background: spravneVybrano ? "#f0fdf4" : "#fef2f2",
              border: `1px solid ${spravneVybrano ? "#bbf7d0" : "#fecaca"}`,
            }}
          >
            <div className="font-bold text-sm" style={{ color: spravneVybrano ? "#166534" : "#991b1b" }}>
              {spravneVybrano ? "✓ Správně!" : `✕ Správně je ${PISMENA[spravna]}) ${moznosti[spravna]}`}
            </div>
            {spravneVybrano && example.reseni_kroky.length > 0 && (
              <ol className="flex flex-col gap-1.5">
                {example.reseni_kroky.map((krok, i) => (
                  <li key={i} className="flex gap-2 text-sm" style={{ color: "#334155" }}>
                    <span className="font-black shrink-0" style={{ color: "#2E6DA4" }}>{i + 1}.</span>
                    <span>{example.latex ? <MathDisplay tex={krok} /> : <MathText text={krok} />}</span>
                  </li>
                ))}
              </ol>
            )}
          </div>
          {!spravneVybrano && (
            <KrokyReseni key={example.id} example={example} vysledek={<>{PISMENA[spravna]}) <Text ex={example} text={moznosti[spravna]} /></>} />
          )}
          {videoHint && !spravneVybrano && <VideoLessonHint tema={example.tema} podtema={example.podtema} />}
          <button
            onClick={() => { oznacOdeslani(spravneVybrano, String.fromCharCode(65 + picked)); onResult(spravneVybrano, moznosti[picked]); }}
            className="rounded-xl px-4 py-3 text-sm font-bold text-white"
            style={{ background: "#2E6DA4" }}
          >
            Pokračovat →
          </button>
          <NahlasitChybu key={`nahlasit-${example.id}`} ulohaId={example.id} odpoved={picked === null ? null : String.fromCharCode(65 + picked)} />
        </div>
      )}

      {napovedaPoKrocich && picked === null && !platnoOtevrene && (
        <NapovedaPanel example={example} napoveda={napoveda} vysledek={<>{PISMENA[spravna]}) <Text ex={example} text={moznosti[spravna]} /></>} />
      )}

      {picked === null && onSkip && (
        <button onClick={onSkip} className="text-xs font-semibold self-center" style={{ color: "#94a3b8" }}>
          Přeskočit úlohu
        </button>
      )}
    </div>
  );
}
