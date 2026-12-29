"use client";

import { useEffect, useMemo, useState, type ReactNode } from "react";
import { Caveat } from "next/font/google";
import { HEX_BODY } from "@/components/HexIkona";
import { poradiMoznosti, type KrokPlatna, type Merit } from "@/lib/platno";
import type { StavPlatna } from "./NapovedaPoKrocich";

/**
 * Nápověda s plátnem (lib/platno, mockup docs/napovedy-platno-2026-12): obrázek ke každému kroku, řádky výpočtu,
 * Hexík s bublinou, otázky se třemi možnostmi a ovládání Zpět / Další krok. Stav drží karta (useNapoveda).
 */

// Ručně psané poznámky u řádků; načte se, až se nápověda otevře
const rucne = Caveat({ subsets: ["latin", "latin-ext"], weight: "700", display: "swap", preload: false });

/** Jak dlouho zůstane mezivýpočet ve svorce, než se výraz přepíše (Karel: asi 3 s). */
const PRODLEVA_MS = 3400;

type Nalada = "normal" | "premysli" | "ano" | "pozor";
const PUSA: Record<Nalada, string> = { normal: "M17 30q7 5 14 0", premysli: "M20 32h8", ano: "M16 28h16q-2 8-8 8t-8-8z", pozor: "M19 32q5-2 10 0" };
function Hexik({ nalada }: { nalada: Nalada }) {
  const [dx, dy] = nalada === "premysli" ? [1, -1.6] : [0.8, 0.8];
  return (
    <svg aria-hidden="true" width="50" height="50" viewBox="0 0 48 48" className="shrink-0">
      <polygon points={HEX_BODY} fill="#5B55D6" stroke="#5B55D6" strokeWidth="4" strokeLinejoin="round" />
      {[18, 30].map((x) => (
        <g key={x}><circle cx={x} cy="21" r="3.8" fill="#fff" /><circle cx={x + dx} cy={21 + dy} r="1.9" fill="#0D1B3E" /></g>
      ))}
      <path d={PUSA[nalada]} stroke="#fff" strokeWidth={nalada === "ano" ? 0 : 2.6} fill={nalada === "ano" ? "#fff" : "none"} strokeLinecap="round" />
      {nalada === "premysli" && <path d="M27 14.5q4-2 7 1" stroke="#fff" strokeWidth="2.6" fill="none" strokeLinecap="round" />}
      {nalada === "pozor" && <path d="M14 16l7-1.5M34 16l-7-1.5" stroke="#fff" strokeWidth="2.6" fill="none" strokeLinecap="round" />}
    </svg>
  );
}

let platnoMereni: CanvasRenderingContext2D | null = null;
/** Skutečná šířka textu v písmu appky; bez canvasu odhad. */
const merit: Merit = (text, velikost) => {
  platnoMereni ??= document.createElement("canvas").getContext("2d");
  if (!platnoMereni) return text.length * velikost * 0.56;
  platnoMereni.font = `700 ${velikost}px ${getComputedStyle(document.body).fontFamily}`;
  return platnoMereni.measureText(text).width;
};

const ODMENA = ["plná odměna", "plná odměna", "plná odměna", "poloviční odměna", "bez odměny"];
const STUPEN: Record<KrokPlatna["druh"], number> = { kam: 1, krok: 2, postup: 3, reseni: 4 };

export default function PlatnoNapovedy({ id, platno, vyzva, poVsem }: { id: string; platno: StavPlatna; vyzva?: boolean; poVsem?: ReactNode }) {
  const [znovu, setZnovu] = useState(0);
  const { scenar, krok, max, skryto } = platno;
  if (krok < 0 || skryto) {
    return (
      <button
        type="button"
        onClick={() => (krok < 0 ? platno.jdi(0) : platno.prepni())}
        className={`platno-nap min-h-12 rounded-[14px] px-4 text-[15px] font-extrabold press-scale ${vyzva ? "napoveda-vyzva" : ""}`}
        style={{ background: "var(--pl-fialova-bg)", color: "var(--pl-fialova)" }}
        data-testid="napoveda-tlacitko"
      >
        💡 {krok < 0 ? "Nápověda po krocích" : "Zpátky k nápovědě"}
      </button>
    );
  }
  const k = scenar.kroky[krok], volba = platno.odpovedi[krok], dalsi = scenar.kroky[krok + 1];
  const ceka = !!k.otazka && volba === undefined;
  const pocet = scenar.kroky.length - 1, stupen = STUPEN[scenar.kroky[max].druh];
  const konciPlna = krok === max && dalsi && STUPEN[k.druh] < 3 && STUPEN[dalsi.druh] === 3;
  return (
    <section className="platno-nap flex flex-col gap-3" data-testid="platno" data-krok={krok + 1} data-stupen={stupen} aria-label={`Nápověda: ${scenar.nazev}`}>
      <div className="flex items-center justify-between gap-2 text-sm font-bold">
        <span>Nápověda</span>
        <span className="flex items-center gap-1.5" style={{ color: "var(--pl-fialova)" }} data-testid="platno-odmena">
          <svg aria-hidden="true" width="16" height="16" viewBox="0 0 20 20"><path d="M5 3h10l4 5-9 10L1 8z" fill="currentColor" /></svg>
          {ODMENA[stupen]}
        </span>
      </div>
      <Pohled key={`${krok}-${volba ?? "x"}-${znovu}`} id={id} platno={platno} />
      {k.dopocitej && max === krok && (
        <button type="button" onClick={() => platno.jdi(krok + 1)} className="min-h-12 whitespace-nowrap rounded-[14px] border-2 border-dashed px-1 text-[13px] font-extrabold press-scale min-[350px]:text-[14.5px]" style={{ borderColor: "var(--pl-fialova)", color: "var(--pl-fialova)" }} data-testid="platno-reseni">
          Ukaž mi celé řešení (bez odměny)
        </button>
      )}
      <div className="grid grid-cols-[auto_1fr_auto] items-center gap-2">
        <button type="button" onClick={() => platno.jdi(krok - 1)} disabled={krok === 0} className="min-h-12 whitespace-nowrap rounded-[14px] px-3 text-[14.5px] font-extrabold press-scale disabled:opacity-40 min-[350px]:px-4 min-[350px]:text-[15px]" style={{ background: "var(--pl-jemna)" }} data-testid="platno-zpet">Zpět</button>
        {/* víc než 4 tečky by se na malém telefonu nevešlo na řádek */}
        {pocet > 4 ? (
          <span className="mx-1 h-2 min-w-0 overflow-hidden rounded-full" style={{ background: "var(--pl-linka)" }} aria-hidden="true">
            <i className="block h-full rounded-full" style={{ width: `${Math.min(100, ((krok + 1) / pocet) * 100)}%`, background: "var(--pl-fialova)" }} />
          </span>
        ) : <span className="flex justify-center gap-1" aria-hidden="true">
          {scenar.kroky.slice(0, pocet).map((_, i) => (
            <i key={i} className="block h-2 rounded-full" style={{ width: i === krok ? 16 : 8, background: i <= max ? "var(--pl-fialova)" : "var(--pl-linka)", opacity: i <= max && i !== krok ? 0.5 : 1 }} />
          ))}
        </span>}
        <button type="button" onClick={() => platno.jdi(krok + 1)} disabled={ceka || !dalsi || (dalsi.druh === "reseni" && max <= krok)} className="min-h-12 whitespace-nowrap rounded-[14px] px-3 text-[14.5px] font-extrabold press-scale disabled:opacity-40 min-[350px]:px-4 min-[350px]:text-[15px]" style={{ background: "var(--pl-fialova)", color: "var(--pl-na-fialove)" }} data-testid="platno-dalsi">Další krok</button>
      </div>
      <div className="-mt-1 flex items-center justify-between gap-2 whitespace-nowrap text-[13px]" style={{ color: "var(--pl-tlum)" }}>
        <span data-testid="platno-poradi">{k.druh === "reseni" ? "Celé řešení" : `Krok ${krok + 1} z ${pocet}`}</span>
        <button type="button" onClick={() => setZnovu((z) => z + 1)} className="min-h-10 font-bold underline underline-offset-[3px]">Přehrát <span className="hidden min-[350px]:inline">krok </span>znovu</button>
        <button type="button" onClick={platno.prepni} className="min-h-10 font-bold" aria-label="Schovat nápovědu" data-testid="platno-schovat">Schovat</button>
      </div>
      {konciPlna && <p className="-mt-1 text-[13.5px]" style={{ color: "var(--pl-tlum)" }}>Od dalšího kroku je odměna poloviční. Zkus to nejdřív bez něj.</p>}
      {k.druh === "reseni" && <p className="text-sm"><b style={{ color: "var(--pl-cervena)" }}>Na co si dát pozor:</b> {scenar.pozor}</p>}
      {k.druh === "reseni" && poVsem}
    </section>
  );
}

/** Jeden krok: obrázky za sebou, řádky výpočtu, bublina a otázka. Klíč podle kroku a odpovědi ho vždy přehraje od začátku. */
function Pohled({ id, platno }: { id: string; platno: StavPlatna }) {
  const { scenar, krok } = platno;
  const k = scenar.kroky[krok], q = k.otazka, volba = platno.odpovedi[krok];
  const ceka = !!q && volba === undefined;
  const [snimek, setSnimek] = useState(0);
  const posledni = k.snimky.length - 1;

  useEffect(() => {
    if (ceka || snimek >= posledni) return;
    const t = setTimeout(() => setSnimek((s) => s + 1), PRODLEVA_MS);
    return () => clearTimeout(t);
  }, [ceka, snimek, posledni]);

  const kresba = ceka && k.pred ? k.pred : k.snimky[snimek];
  const obraz = useMemo(() => kresba(merit), [kresba]);
  const radky = scenar.kroky.slice(0, krok + 1).flatMap((x, i) => (i < krok || (!ceka && snimek >= posledni) ? (x.radky ?? []).map((r) => ({ ...r, novy: i === krok })) : []));
  const poradi = q ? poradiMoznosti(id, krok, q.moznosti.length) : [];
  const ok = volba === 0;
  const nalada: Nalada = k.druh === "reseni" ? "ano" : ceka || k.dopocitej ? "premysli" : q ? (ok ? "ano" : "pozor") : "normal";
  return (
    <>
      {/* statické SVG z čísel úlohy (lib/platno), klíč podle obrázku spustí animaci */}
      <div key={ceka ? "pred" : snimek} className="platno-obraz" data-testid="platno-obraz" dangerouslySetInnerHTML={{ __html: obraz }} />
      {radky.length > 0 && (
        <ul className="platno-radky text-[15.5px]" data-testid="platno-radky">
          {radky.map((r, i) => (
            <li key={i} className={`${r.vysledek ? "vysledek" : r.novy ? "novy" : ""} ${r.novy ? "pl-objev" : ""}`}>
              <span>{r.vypocet}</span>
              {r.poznamka && <i className={rucne.className} style={{ fontStyle: "normal" }}>{r.poznamka}</i>}
            </li>
          ))}
        </ul>
      )}
      <div className="flex items-start gap-2.5">
        <Hexik nalada={nalada} />
        <p className="platno-bublina min-w-0 flex-1 text-[15px] leading-snug" data-nalada={nalada} aria-live="polite" data-testid="platno-bublina">
          {q && !ceka ? <><b>{ok ? "Ano." : "Pozor."}</b> {ok ? q.ok : q.chyba}</> : <>{k.text}{q && <> <b>{q.otazka}</b></>}</>}
        </p>
      </div>
      {q && (
        <div className={`grid gap-2 ${q.moznosti.some((m) => m.length > (q.moznosti.length === 2 ? 11 : 10)) ? "grid-cols-1" : q.moznosti.length === 2 ? "grid-cols-2" : "grid-cols-3"}`} data-testid="platno-otazka">
          {poradi.map((i) => (
            <button key={i} type="button" onClick={() => platno.odpovez(i)} disabled={!ceka} className="platno-moznost press-scale" data-stav={ceka ? undefined : i === 0 ? "ok" : i === volba ? "ne" : undefined}>
              {q.moznosti[i]}
            </button>
          ))}
        </div>
      )}
    </>
  );
}
