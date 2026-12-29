"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import TaskImageView from "@/components/TaskImageView";
import { bodu, formatCas, spravnaOdpoved, Text, tvojeOdpoved } from "@/components/test-spolecne";
import { bodyCasti, type CastTestu, type OdpovedCasti } from "@/lib/cvicny-test-5";
import { darekZRychlehoTestu, nactiPouzito, zbyva } from "@/lib/ochutnavka";
import { isTopicLocked, isTopicLockedForGuest } from "@/lib/subscription";
import { supabase } from "@/lib/supabase";
import { TEMA_LABELS, type Trida } from "@/types";

/**
 * Výsledek testu na 10 minut: body, jedno téma, které teď pomůže nejvíc, a řešení všech pěti úloh.
 * Odhad bodů u přijímaček nepočítá, z pěti úloh by nic neříkal. Z Premium tématu dostane žák 10 příkladů zdarma (lib/ochutnavka.ts).
 */
export default function RychlyVysledek({ trida, casti, odpovedi, trvalo, isPremium, nacitaPremium, onNovy }: {
  trida: Trida; casti: CastTestu[]; odpovedi: Record<string, OdpovedCasti>; trvalo: number; isPremium: boolean; nacitaPremium: boolean; onNovy: () => void;
}) {
  const [host, setHost] = useState<boolean | null>(null);
  /** Kolik příkladů z dárku zbývá v tématu, které teď pomůže nejvíc. */
  const [darek, setDarek] = useState<number | null>(null);
  const radky = casti.map((c) => ({ c, b: bodyCasti(c, odpovedi[c.ex.id]) }));
  const body = radky.reduce((s, r) => s + r.b, 0), max = casti.reduce((s, c) => s + c.body, 0);
  const slaby = [...radky].filter((r) => r.b < r.c.body).sort((a, b) => b.c.body - b.b - (a.c.body - a.b))[0]?.c.ex.tema ?? null;

  useEffect(() => {
    if (!supabase) { queueMicrotask(() => setHost(true)); return; }
    void supabase.auth.getSession().then(({ data }) => setHost(!data.session));
  }, []);
  const zamceno = !!slaby && isTopicLocked(slaby, isPremium);
  useEffect(() => {
    if (!slaby || !zamceno || nacitaPremium || host !== false) return;
    let zruseno = false;
    void nactiPouzito(darekZRychlehoTestu(trida, slaby)).then((p) => { if (!zruseno) setDarek(zbyva(p, slaby)); });
    return () => { zruseno = true; };
  }, [slaby, zamceno, nacitaPremium, host, trida]);

  const nazev = slaby ? TEMA_LABELS[slaby] ?? slaby : "";
  const pripraveno = host !== null && (host || (!nacitaPremium && (!zamceno || darek !== null)));
  const sDarkem = `/trenink?tema=${slaby}&darek=test10`;
  const akce = !slaby
    ? { text: "Zkus delší test na 25 minut, témata si vybereš.", tlacitko: "Vybrat delší test", href: "/testy" }
    : host && isTopicLockedForGuest(slaby)
    ? { text: zamceno ? "S účtem zdarma si z tématu vyzkoušíš 10 příkladů." : "S účtem zdarma máš celé téma.", tlacitko: "Vytvořit účet zdarma", href: `/registrace?next=${encodeURIComponent(sDarkem)}` }
    : !zamceno
    ? { text: "Sedm příkladů, asi 8 minut.", tlacitko: "Potrénovat", href: `/trenink?tema=${slaby}` }
    : darek === 0
    ? { text: "10 příkladů zdarma z tohohle tématu už máš hotových. Další jsou v Premium.", tlacitko: "Podívat se na Premium", href: "/premium" }
    : { text: darek === 10 ? "Téma je v Premium, 10 příkladů si vyzkoušíš zdarma." : `Téma je v Premium, zdarma ti z něj ještě zbývá ${darek} z 10 příkladů.`, tlacitko: "Potrénovat", href: sDarkem };

  return (
    <div className="flex flex-col gap-3.5 max-w-2xl mx-auto w-full" data-testid="rychly-vysledek">
      <h1 className="text-[22px] font-bold px-1" style={{ color: "var(--text-primary)" }}>{trvalo >= 600_000 ? "Čas vypršel" : `Hotovo za ${formatCas(Math.max(1, Math.round(trvalo / 1000))).replace(/^0/, "")}`}</h1>

      <div className="mm-karta p-5 flex flex-col gap-3">
        <p className="flex items-baseline gap-2.5" style={{ color: "var(--text-primary)" }} data-testid="rychly-body">
          <strong className="text-[56px] leading-none tracking-tight">{body}</strong> <span className="text-[19px] font-semibold">z {max} bodů</span>
        </p>
        <div className="h-3 rounded-full overflow-hidden" style={{ background: "var(--border-color)" }}><i className="rychly-pruh block h-full rounded-full" style={{ width: `${max ? (body / max) * 100 : 0}%`, background: "#1B7F57" }} /></div>
      </div>

      <div className="mm-karta p-5 flex flex-col gap-2.5" data-testid="rychly-dal" data-tema={slaby ?? ""}>
        <h2 className="text-[22px] font-bold leading-tight" style={{ color: "var(--text-primary)" }}>{slaby ? `Nejvíc teď pomůže: ${nazev}` : "Všech pět správně"}</h2>
        {pripraveno ? (
          <>
            <p className="text-[15px]" style={{ color: "var(--text-secondary)" }}>{akce.text}</p>
            <Link href={akce.href} className="mm-tlacitko min-h-[54px] rounded-xl grid place-items-center font-bold text-[17px]" style={{ background: "#F5A623", color: "#0D1B3E" }} data-testid="rychly-potrenovat">{akce.tlacitko}</Link>
          </>
        ) : <div className="skeleton rounded-xl" style={{ height: 88 }} />}
      </div>

      <div className="mm-karta px-5 py-1.5">
        {radky.map(({ c, b }, i) => {
          const ok = b === c.body, spravne = spravnaOdpoved(c);
          return (
            <details key={c.ex.id} className={i ? "border-t border-slate-100" : ""} data-testid={`rychly-uloha-${i + 1}`} data-ok={ok ? "1" : "0"}>
              <summary className="min-h-[52px] grid grid-cols-[24px_minmax(0,1fr)_auto_14px] gap-2.5 items-center list-none [&::-webkit-details-marker]:hidden font-semibold leading-tight" style={{ color: "var(--text-primary)" }}>
                <svg viewBox="0 0 22 22" width="22" height="22" role="img" aria-label={ok ? "správně" : "chyba"}>
                  <circle cx="11" cy="11" r="11" fill={ok ? "#1B7F57" : "#C8402F"} />
                  <path d={ok ? "M6 11.5l3.4 3.4L16 8" : "M7 7l8 8M15 7l-8 8"} fill="none" stroke="#fff" strokeWidth="2.4" />
                </svg>
                <span>{TEMA_LABELS[c.ex.tema] ?? c.ex.tema}</span>
                <span className="text-[15px] font-medium" style={{ color: "var(--text-secondary)" }}>{b} z {c.body} {bodu(c.body)}</span>
                <svg className="rychly-sipka" viewBox="0 0 14 14" width="14" height="14" aria-hidden="true"><path d="M2.5 5l4.5 4.5L11.5 5" fill="none" stroke="currentColor" strokeWidth="2" /></svg>
              </summary>
              <div className="pb-4 flex flex-col gap-2 text-[15.5px] leading-relaxed" style={{ color: "var(--text-primary)" }}>
                {c.ex.image && <TaskImageView image={c.ex.image} />}
                <p className="font-semibold"><Text ex={c.ex} text={c.ex.zadani} /></p>
                {!ok && <p>Tvoje odpověď: {tvojeOdpoved(c, odpovedi[c.ex.id])}</p>}
                {spravne && <p>Správně: <b><Text ex={c.ex} text={spravne} /></b></p>}
                <ol className="flex flex-col gap-1.5">
                  {c.ex.reseni_kroky.map((k, j) => <li key={j} className="grid grid-cols-[20px_minmax(0,1fr)]"><b>{j + 1}.</b><span><Text ex={c.ex} text={k} /></span></li>)}
                </ol>
              </div>
            </details>
          );
        })}
      </div>

      <button type="button" onClick={onNovy} className="mm-obrys min-h-12 rounded-2xl font-bold" style={{ color: "var(--text-primary)", border: "1.5px solid var(--border-color)" }} data-testid="rychly-znovu">Nový test, jiné úlohy</button>
      <Link href="/testy" className="min-h-11 grid place-items-center text-[15.5px] font-semibold underline underline-offset-4" style={{ color: "var(--text-primary)" }}>Zpátky na výběr testu</Link>
    </div>
  );
}
