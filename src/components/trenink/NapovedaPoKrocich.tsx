"use client";

import { useCallback, useEffect, useState, type ReactNode } from "react";
import type { DBExample } from "@/types";
import MathText from "@/components/MathText";
import MathDisplay from "@/components/MathDisplay";
import { HEX_BODY } from "@/components/HexIkona";
import TaskImageView from "@/components/TaskImageView";
import { oznacNapovedu } from "@/lib/odpovedi-log";
import { CISLO_DRUHU, NAZEV_DRUHU, nactiNapovedy, rozdelProSvit, stupneNapovedy, type DruhStupne, type StupenNapovedy } from "@/lib/napovedy";

/**
 * Nápověda po krocích v kartě úlohy (lib/napovedy.ts). Karta drží stav přes `useNapoveda`, tlačítko a otevřené
 * stupně kreslí `NapovedaPanel`, rozsvícení zadání `ZadaniSeSvitem`.
 */

export interface Napoveda {
  stupne: StupenNapovedy[];
  otevreno: number;
  /** Nejvyšší otevřený stupeň podle významu (0–4), pro krystaly a opakování. */
  stupen: number;
  vse: boolean;
  dalsi: () => void;
  svit: string[];
}

export function useNapoveda(example: DBExample, aktivni: boolean): Napoveda {
  const [zapis, setZapis] = useState<{ id: string; z: Awaited<ReturnType<typeof nactiNapovedy>>[string] | null } | null>(null);
  const [otevreno, setOtevreno] = useState<{ id: string; n: number }>({ id: example.id, n: 0 });

  useEffect(() => {
    if (!aktivni) return;
    let zivy = true;
    void nactiNapovedy(example.tema).then((vse) => { if (zivy) setZapis({ id: example.id, z: vse[example.id] ?? null }); });
    return () => { zivy = false; };
  }, [example.id, example.tema, aktivni]);

  const stupne = stupneNapovedy(example, zapis?.id === example.id ? zapis.z : null);
  const n = otevreno.id === example.id ? otevreno.n : 0;
  const stupen = n > 0 ? CISLO_DRUHU[stupne[Math.min(n, stupne.length) - 1].druh] : 0;

  const dalsi = useCallback(() => {
    setOtevreno((o) => {
      const akt = o.id === example.id ? o.n : 0;
      if (akt >= stupne.length) return o;
      oznacNapovedu(CISLO_DRUHU[stupne[akt].druh]);
      return { id: example.id, n: akt + 1 };
    });
  }, [example.id, stupne]);

  return { stupne, otevreno: n, stupen, vse: n >= stupne.length, dalsi, svit: n > 0 ? stupne[0].svit : [] };
}

const POPISEK: Record<DruhStupne, string> = { kam: "Nápověda", krok: "Napověz víc", postup: "Ukaž celý postup", reseni: "Ukaž řešení" };

function Text({ ex, text }: { ex: Pick<DBExample, "latex">; text: string }) {
  return ex.latex ? <MathDisplay tex={text} /> : <MathText text={text} />;
}

/** Zvýrazní jen výsledek za posledním „=“ (do čárky, středníku nebo konce věty), ne text, který po něm následuje. */
function PosledniCast({ text }: { text: string }) {
  const m = text.match(/^([^]*?)([,;][^]*|\.\s[^]*|\.$)?$/);
  const vysledek = m?.[1] ?? text, zbytek = m?.[2] ?? "";
  return <><b className="napoveda-vysledek-casti">{vysledek}</b>{zbytek}</>;
}

/** Krok postupu, který se „rozepíše“: u výpočtu bez vzorců se části „… = … = …“ objevují postupně, poslední zvýrazněná. */
function AnimovanyKrok({ ex, text, zpozdeni }: { ex: Pick<DBExample, "latex">; text: string; zpozdeni: number }) {
  const casti = !ex.latex && !text.includes("$") ? text.split(" = ") : [text];
  if (casti.length < 2) return <span className="vys-nove inline-block" style={{ animationDelay: `${zpozdeni}ms` }}><Text ex={ex} text={text} /></span>;
  return (
    <span>
      {casti.map((c, i) => (
        <span key={i} className="vys-nove inline" style={{ animationDelay: `${zpozdeni + i * 450}ms` }}>
          {i > 0 && " = "}
          {i === casti.length - 1 ? <PosledniCast text={c} /> : c}
        </span>
      ))}
    </span>
  );
}

function ZkusSamOtazka({ ex, zkus }: { ex: Pick<DBExample, "latex">; zkus: NonNullable<StupenNapovedy["zkus"]> }) {
  const [volba, setVolba] = useState<number | null>(null);
  const ok = volba === zkus.spravna;
  return (
    <div className="flex flex-col gap-2" data-testid="napoveda-zkus">
      <p className="text-sm font-bold" style={{ color: "#0D1B3E" }}>Zkus sám: <Text ex={ex} text={zkus.otazka} /></p>
      <div className="flex flex-wrap gap-2">
        {zkus.moznosti.map((m, i) => (
          <button
            key={i}
            type="button"
            onClick={() => setVolba(i)}
            className="min-h-10 rounded-xl border-[1.5px] px-3 text-[15px] font-bold press-scale"
            style={{
              borderColor: volba === i ? (ok ? "#1F8A4C" : "#C2372F") : "#DDE2EF",
              background: volba === i ? (ok ? "#E2F4E9" : "#FCE9E7") : "#fff",
              color: "#0D1B3E",
            }}
          >
            <Text ex={ex} text={m} />
          </button>
        ))}
      </div>
      {volba !== null && (
        <p className="text-sm font-semibold fade-in-up" style={{ color: ok ? "#14753A" : "#B4232F" }} aria-live="polite">
          <Text ex={ex} text={ok ? zkus.ok : zkus.chyba} />
        </p>
      )}
    </div>
  );
}

/** Tlačítko nápovědy a otevřené stupně. `vysledek` = jak ukázat výsledek (u výběru z možností i s písmenem). */
export function NapovedaPanel({ example, napoveda, vyzva, vysledek, poVsem }: {
  example: DBExample;
  napoveda: Napoveda;
  /** Po chybě: tlačítko zabliká. */
  vyzva?: boolean;
  vysledek?: ReactNode;
  /** Co nabídnout, když je otevřené všechno (např. „Zeptej se Hexíka“). */
  poVsem?: ReactNode;
}) {
  const { stupne, otevreno, vse, dalsi } = napoveda;
  const dalsiDruh = stupne[otevreno]?.druh;
  return (
    <div className="flex flex-col gap-3" data-testid="napoveda">
      {otevreno > 0 && (
        <div className="flex flex-col gap-3">
          {stupne.slice(0, otevreno).map((s, i) => (
            <section key={`${example.id}-${i}`} className="vys-nove rounded-2xl border p-3.5 flex flex-col gap-2.5" style={{ borderColor: "#DDE2EF", background: "#fff" }} data-testid={`napoveda-stupen-${i + 1}`} aria-live="polite">
              <p className="text-[11px] font-extrabold uppercase tracking-wider" style={{ color: "#5B55D6" }}>
                Nápověda {i + 1} · {NAZEV_DRUHU[s.druh]}
              </p>
              {/* kreslení do obrázku (lib/kresleni.ts): jen v nejnovějším stupni, každý stupeň přidá vrstvu */}
              {i === otevreno - 1 && example.image?.kind === "parametric" && (
                <div data-testid="napoveda-obrazek">
                  <TaskImageView image={example.image} kresleni={{ id: example.id, stupen: CISLO_DRUHU[s.druh], jenSKreslenim: true }} />
                </div>
              )}
              <div className="flex items-start gap-2.5">
                <svg aria-hidden="true" width="34" height="34" viewBox="0 0 48 48" className="shrink-0">
                  <polygon points={HEX_BODY} fill="#5B55D6" />
                  <circle cx="18" cy="21" r="3.6" fill="#fff" /><circle cx="30" cy="21" r="3.6" fill="#fff" />
                  <circle cx="18.8" cy="21.8" r="1.8" fill="#0D1B3E" /><circle cx="30.8" cy="21.8" r="1.8" fill="#0D1B3E" />
                  <path d="M17 30 q7 5 14 0" stroke="#fff" strokeWidth="2.6" fill="none" strokeLinecap="round" />
                </svg>
                <p className="vys-bublina rounded-[4px_14px_14px_14px] px-3 py-2 text-[14.5px] leading-snug" style={{ background: "#ECEBFC", color: "#0D1B3E" }}>
                  {s.bublina.includes("$") ? <MathDisplay tex={s.bublina} /> : <MathText text={s.bublina} />}
                </p>
              </div>
              {s.kroky.length > 0 && (
                <ol className="flex flex-col gap-2">
                  {s.kroky.map((k, j) => (
                    <li key={j} className="vys-nove flex items-start gap-2.5 rounded-xl px-3 py-2.5 text-[15px] leading-snug" style={{ background: "#F3F5FB", color: "#0D1B3E", animationDelay: `${j * 700}ms` }}>
                      <span className="mt-0.5 grid h-6 w-6 shrink-0 place-items-center rounded-full text-xs font-extrabold text-white" style={{ background: "#5B55D6" }}>{s.cisloOd + j}</span>
                      <span className="min-w-0"><AnimovanyKrok ex={example} text={k} zpozdeni={j * 700 + 200} /></span>
                    </li>
                  ))}
                </ol>
              )}
              {s.dopocitej && (
                <p className="vys-nove rounded-xl border-2 border-dashed px-3 py-2.5 text-[15px] font-bold" style={{ borderColor: "#B9B5F2", color: "#4741B8", animationDelay: `${s.kroky.length * 700}ms` }}>
                  {s.cisloOd + s.kroky.length}. krok dopočítej sám ✏️
                </p>
              )}
              {s.vysledek && (
                <div className="vys-nove flex flex-wrap items-center justify-between gap-x-4 gap-y-1 rounded-xl px-3.5 py-3 text-white" style={{ background: "#14753A", animationDelay: `${s.kroky.length * 700}ms` }} data-testid="napoveda-vysledek">
                  <span className="text-[15px] font-bold">Výsledek</span>
                  <span className="ml-auto min-w-0 text-right text-xl font-extrabold">{vysledek ?? <Text ex={example} text={example.odpoved} />}</span>
                </div>
              )}
              {s.zkus && <ZkusSamOtazka ex={example} zkus={s.zkus} />}
            </section>
          ))}
        </div>
      )}
      {!vse && dalsiDruh && (
        <button
          type="button"
          onClick={dalsi}
          className={`flex min-h-12 items-center justify-between gap-3 rounded-[14px] px-4 text-[15px] font-extrabold press-scale ${vyzva ? "napoveda-vyzva" : ""}`}
          style={{ background: "#ECEBFC", color: "#4741B8" }}
          data-testid="napoveda-tlacitko"
          aria-label={`${POPISEK[dalsiDruh]}, otevřeno ${otevreno} ze ${stupne.length}`}
        >
          <span>💡 {POPISEK[dalsiDruh]}</span>
          <span className="flex gap-1" aria-hidden="true">
            {stupne.map((_, i) => <i key={i} className="block h-2 w-2 rounded-full" style={{ background: i < otevreno ? "#5B55D6" : "#C9CDE0" }} />)}
          </span>
        </button>
      )}
      {vse && poVsem}
    </div>
  );
}

/** Zadání s rozsvícenými částmi (1. stupeň nápovědy). Vzorce v $…$ se nedělí; LaTeXové zadání se nerozsvěcuje. */
export function ZadaniSeSvitem({ text, svit }: { text: string; svit: string[] }) {
  const casti = rozdelProSvit(text, svit);
  if (casti.length === 1) return <MathText text={text} large />;
  return (
    <span>
      {casti.map(([t, sviti], i) => (sviti ? <mark key={i} className="napoveda-svit"><MathText text={t} large /></mark> : <MathText key={i} text={t} large />))}
    </span>
  );
}
