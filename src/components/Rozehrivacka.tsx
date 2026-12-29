"use client";

import { useCallback, useEffect, useRef, useState, type CSSProperties } from "react";
import Link from "next/link";
import banka from "@/data/rozehrivacka.json";
import MathDisplay from "@/components/MathDisplay";
import HexikObrazek from "@/components/hexik/HexikObrazek";
import { nactiPamet, poOdpovedi, ulozPamet, vyberOtazky, type Banka } from "@/lib/rozehrivacka";
import { odmenaZaRozehrivacku } from "@/lib/sbirka-trenink";
import { etapaHexika, nasazena } from "@/lib/sbirka";
import { useSbirka } from "@/lib/use-sbirka";
import { playCorrect, playWrong } from "@/lib/sound";
import { supabase } from "@/lib/supabase";
import { trackEvent } from "@/lib/analytics";
import type { Trida } from "@/types";
import "./rozehrivacka.css";

const krystalu = (n: number) => (n === 1 ? "krystal" : n >= 2 && n <= 4 ? "krystaly" : "krystalů");
const Text = ({ t }: { t: string }) => (t.includes("$") ? <MathDisplay tex={t} /> : <>{t}</>);
/** Délka odpovědi na obrazovce (zlomek zabere asi dva znaky, značky LaTeXu nic). */
const delka = (t: string) => t.replace(/\\frac\{(\d+)\}\{(\d+)\}/g, "$1").replace(/[$^\\ ]|cdot/g, "").length;

function zmer(udalost: string, vlastnosti: Record<string, unknown>) {
  if (supabase) void supabase.auth.getSession().then(({ data }) => { if (data.session) void trackEvent(data.session.user.id, udalost, vlastnosti); });
}

/**
 * Rozehřívačka přes celou obrazovku: 5 otázek, odpověď jedním klepnutím. Pozadí se od studené fialové s každou otázkou
 * zahřívá do oranžové. Správně = sama pokračuje, chyba = správný výsledek a jedna věta proč. Čas se měří, ale neodpočítává.
 */
export default function Rozehrivacka({ trida, tema, cil }: { trida: Trida; tema: string; cil: string }) {
  const [otazky] = useState(() => vyberOtazky(banka as Banka, tema, nactiPamet()));
  const [i, setI] = useState(0);
  const [volba, setVolba] = useState<number | null>(null);
  const [ok, setOk] = useState(0);
  const [konec, setKonec] = useState<{ s: number; krystalu: number } | null>(null);
  const { stav: sbirka } = useSbirka();
  const zacatek = useRef(0);
  const spatne = useRef<string[]>([]);
  const nadpis = useRef<HTMLHeadingElement>(null);
  const dalsiRef = useRef<HTMLButtonElement>(null);
  const o = otazky[i];

  useEffect(() => { zacatek.current = Date.now(); zmer("warmup_started", { tema, trida }); }, [tema, trida]);

  const dal = useCallback(() => {
    if (i < otazky.length - 1) { setI(i + 1); setVolba(null); return; }
    const s = Math.max(1, Math.round((Date.now() - zacatek.current) / 1000));
    setKonec({ s, krystalu: odmenaZaRozehrivacku(ok) });
    zmer("warmup_completed", { tema, trida, spravne: ok, celkem: otazky.length, sekund: s, chyby: spatne.current });
  }, [i, ok, otazky.length, tema, trida]);

  const spravne = volba !== null && volba === o.s;
  useEffect(() => {
    if (volba === null || konec) return;
    if (!spravne) { dalsiRef.current?.focus({ preventScroll: true }); return; }
    const t = setTimeout(dal, 750);
    return () => clearTimeout(t);
  }, [volba, spravne, konec, dal]);
  // Čtečka obrazovky a klávesnice: po přechodu na další otázku začne u ní
  useEffect(() => { if (i > 0 || konec) nadpis.current?.focus({ preventScroll: true }); }, [i, konec]);

  function odpovez(v: number) {
    if (volba !== null) return;
    const dobre = v === o.s;
    setVolba(v);
    if (dobre) { setOk((n) => n + 1); playCorrect(); } else { spatne.current.push(o.i); playWrong(); }
    ulozPamet(poOdpovedi(nactiPamet(), o.i, dobre));
  }

  const teplo = konec ? 5 : i + (volba !== null ? 1 : 0);
  const styl = { "--t": teplo } as CSSProperties;

  if (konec) {
    return (
      <div className="rz" style={styl} data-testid="rozehrivacka-konec">
        <div className="rz-in">
          <div className="rz-konec">
            <HexikObrazek podoba={nasazena(sbirka, trida, "podoba").klic} etapa={etapaHexika(sbirka.maxOdhad[trida])} className="rz-hexik" />
            <h1 ref={nadpis} tabIndex={-1}>Zahřáto</h1>
            <strong data-testid="rozehrivacka-vysledek">{ok} z {otazky.length}</strong>
            <p>za {konec.s < 60 ? `${konec.s} s` : `${Math.floor(konec.s / 60)} min ${konec.s % 60} s`}{konec.krystalu > 0 && <>, <span data-testid="rozehrivacka-krystaly">{konec.krystalu} {krystalu(konec.krystalu)} navíc</span></>}</p>
          </div>
          <Link href={cil} className="rz-hlavni" data-testid="rozehrivacka-trenink">Začít trénink</Link>
        </div>
      </div>
    );
  }

  const nejdelsi = Math.max(...o.m.map(delka));
  return (
    <div className="rz" style={styl} data-testid="rozehrivacka" data-otazka={o.i}>
      <div className="rz-in">
        <div className="rz-hlava">
          <Link href="/" data-testid="rozehrivacka-zavrit">Zavřít</Link>
          <div className="rz-dilky" role="img" aria-label={`Otázka ${i + 1} z ${otazky.length}`}>
            {otazky.map((x, j) => <i key={x.i} className={j < teplo ? "h" : ""} />)}
          </div>
        </div>
        <h1 key={o.i} ref={nadpis} tabIndex={-1} className={`rz-otazka ${delka(o.q) > 34 ? "dlouha" : ""}`}><span><Text t={o.q} /></span></h1>
        <div className={`rz-moznosti ${nejdelsi > 13 ? "pod" : nejdelsi > 7 ? "mensi" : ""}`} role="group" aria-label="Odpovědi">
          {o.m.map((m, j) => (
            <button key={j} type="button" disabled={volba !== null} onClick={() => odpovez(j)} data-testid={`rozehrivacka-moznost-${j}`} data-spravne={volba !== null && j === o.s ? "1" : undefined}
              className={volba === null ? "" : j === o.s ? "ok" : j === volba ? "ne" : ""}>
              <Text t={m} />
            </button>
          ))}
        </div>
        <div className="rz-vysvetleni" aria-live="polite">
          {volba !== null && !spravne && (
            <>
              <p data-testid="rozehrivacka-proc"><Text t={o.p} /></p>
              <button ref={dalsiRef} type="button" className="rz-hlavni" onClick={dal} data-testid="rozehrivacka-dalsi">{i < otazky.length - 1 ? "Další otázka" : "Hotovo"}</button>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
