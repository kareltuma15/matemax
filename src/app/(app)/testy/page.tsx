"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useTrida } from "@/lib/trida";
import { MINUT_CASTI, nactiStavDiag, type StavDiag } from "@/lib/diag-rozdelana";
import { supabase } from "@/lib/supabase";
import { nactiZTestu, obnovZTestu } from "@/lib/odhad-test";
import type { TestOdhadu } from "@/lib/odhad-vypocet";
import { temataPlanuLokalne } from "@/lib/plan-po-testu";
import { kratkeDatum } from "@/lib/doporuceni";
import { nactiHistorii5, nactiHistorii9, nactiHistoriiKratkeho, nactiHistoriiRychleho, jeRozdelanyRychly, type VysledekCvicnehoTestu5 } from "@/lib/testy-historie";

type Stitek = "Zdarma" | "První zdarma" | "Zvlášť";

interface Polozka {
  krok: string;
  ikona: string;
  nazev: string;
  popis: string;
  fakta: string[];
  stitek: Stitek;
  barva: string;
  tint: string;
  href?: string;
  tlacitko?: string;
  stav?: string;
  testid: string;
  /** Víc cest v jednom kroku (test nanečisto: v gymnáziu, nebo online z domova) */
  moznosti?: Moznost[];
  /** Test na čas ve třech délkách */
  delky?: { minut: number; popis: string; stitek: Stitek; href: string; stav?: string; testid: string }[];
}

interface Moznost {
  nazev: string;
  popis: string;
  href?: string;
  tlacitko?: string;
  /** místo tlačítka, když možnost zatím není */
  pripravujeme?: string;
  testid: string;
}


const TESTY_NANECISTO_WEB = "https://www.matematika-snadno.cz/prijimacky-nanecisto";

/**
 * Testy = ověř se. Tři kroky, každý jinou barvou a s tím, co obnáší:
 * 1. diagnostika (kde jsem), 2. test na čas (10, 25, nebo 70 minut), 3. test nanečisto jako generálka.
 * Kdo má v appce výsledek testu nanečisto, diagnostiku nepotřebuje (Karel 14. 12. 2026): nahradil ji test.
 * Krok, který je pro žáka teď na řadě, má štítek „Doporučujeme teď“ a plné tlačítko.
 * U každé možnosti je napsané, jestli je zdarma, nebo se platí zvlášť (cena testu nanečisto jen na jeho stránce).
 */
export default function TestyPage() {
  const { trida, ready } = useTrida();
  const [diagHotova, setDiagHotova] = useState(false);
  const [diag, setDiag] = useState<StavDiag | null>(null);
  const [kratky, setKratky] = useState<VysledekCvicnehoTestu5 | null>(null);
  const [rychly, setRychly] = useState<VysledekCvicnehoTestu5 | null>(null);
  const [rozdelany, setRozdelany] = useState(false);
  const [cely5, setCely5] = useState<VysledekCvicnehoTestu5 | null>(null);
  const [test, setTest] = useState<TestOdhadu | null>(null);
  const [zPlanu, setZPlanu] = useState(false);
  useEffect(() => {
    if (!ready) return;
    let zruseno = false;
    const nacti = () => { setTest(nactiZTestu(trida)?.test ?? null); setZPlanu(temataPlanuLokalne(trida).length > 0); };
    nacti();
    void (async () => {
      const uid = supabase ? (await supabase.auth.getSession()).data.session?.user.id : null;
      if (uid && await obnovZTestu(uid, trida) && !zruseno) nacti();
    })();
    return () => { zruseno = true; };
  }, [trida, ready]);
  useEffect(() => {
    try {
      setDiagHotova(localStorage.getItem("matemax-diag-done") === "1"); setDiag(nactiStavDiag(trida));
      setCely5((trida === 5 ? nactiHistorii5() : nactiHistorii9())[0] ?? null);
      setRychly(nactiHistoriiRychleho(trida)[0] ?? null); setRozdelany(jeRozdelanyRychly(trida));
      setKratky(nactiHistoriiKratkeho(trida)[0] ?? null);
    } catch { /* soukromé okno */ }
  }, [trida]);

  if (!ready) return null;
  const g5 = trida === 5;

  // Hotová jen první část: nabídnout druhou
  const druha = diagHotova && !!diag && diag.cast === 2 && !diag.vse;
  const nahrazena = !diagHotova && !!test;
  const diagnostika: Polozka = {
    krok: "Zjisti, kde jsi",
    ikona: "🧭",
    nazev: "Vstupní diagnostika",
    popis: g5
      ? "Krátký test ze všech osmi okruhů. Ukáže, čím začít."
      : "Pár příkladů z každého tématu. Zjistí, kde máš mezery, a appka podle toho vybere trénink.",
    fakta: [`2 části po ${MINUT_CASTI} minutách`, g5 ? "všech 8 okruhů" : "všech 8 témat", "výsledek: čím začít"],
    stitek: "Zdarma",
    barva: "#5B55D6",
    tint: "#EBEAFE",
    href: "/diagnostika",
    tlacitko: druha ? "Udělat druhou část" : diagHotova ? "Udělat znovu" : nahrazena ? "Přesto udělat diagnostiku" : "Spustit diagnostiku",
    stav: druha ? "✓ První část hotová" : diagHotova ? "✓ Hotovo" : nahrazena
      ? `✓ Nahradil ji tvůj test nanečisto ${kratkeDatum(test!.d)}${test!.celkem ? `: ${test!.celkem.pts} z ${test!.celkem.max} bodů` : ""}`
      : undefined,
    testid: "testy-diagnostika",
  };
  const nanecisto: Polozka = {
    krok: "Generálka",
    ikona: "🏫",
    nazev: "Test nanečisto",
    popis: g5
      ? "Celý test jako u přijímaček na víceleté gymnázium, naostro na papír. Vyber si, kde ho napíšeš."
      : "Celý test jako u přijímaček, naostro na papír. Vyber si, kde ho napíšeš.",
    fakta: g5 ? ["14 úloh", "70 minut", "50 bodů"] : ["16 úloh", "70 minut", "50 bodů"],
    stitek: "Zvlášť",
    barva: "#A66300",
    tint: "#FDF0DA",
    testid: "testy-nanecisto",
    // Dvě různé věci (Karel 17. 11.): sobotní test v učebně gymnázia (přihláška na webu, stejné soboty pro 5. i 9. třídu)
    // a online test z domova (vlastní stránka v MateMaxu; termíny zvlášť pro 5. a 9. třídu).
    moznosti: [
      {
        nazev: "🏫 V gymnáziu",
        popis: "V sobotu v učebně Gymnázia Týn nad Vltavou.",
        href: TESTY_NANECISTO_WEB,
        tlacitko: "Termíny a přihláška",
        testid: "nanecisto-gymnazium",
      },
      {
        nazev: "🏠 Online z domova",
        popis: "Zadání v appce, vyplníš doma na papír a nahraješ fotky.",
        href: "/testy-nanecisto",
        tlacitko: "Online termíny",
        testid: "nanecisto-online",
      },
    ],
  };
  // Jedna karta, tři délky (Karel schválil návrh 29. 12. 2026): 10 a 25 minut zdarma pro všechny, celý test 5. třída zdarma, simulace 9. třídy první zdarma
  const vysledek = (v: VysledekCvicnehoTestu5 | null) => (v ? `Naposledy ${v.body} z ${v.max} bodů` : undefined);
  const naCas: Polozka = {
    krok: "Zkoušej na čas",
    ikona: "⏱️",
    nazev: "Kolik máš času?",
    popis: "Úlohy na úrovni přijímaček. Body a řešení uvidíš hned po odevzdání.",
    fakta: [],
    stitek: "Zdarma",
    barva: "#2E6DA4",
    tint: "#E4EEF7",
    testid: "testy-cas",
    delky: [
      { minut: 10, popis: "5 úloh, každá z jiného tématu", stitek: "Zdarma", href: "/cermat-test?rychly=1", stav: rozdelany ? "Rozdělaný, můžeš ho dokončit" : vysledek(rychly), testid: "testy-rychly" },
      { minut: 25, popis: zPlanu ? "6 úloh ze 3 témat, témata z tvého plánu máš předvybraná" : "6 úloh ze 3 témat, která si vybereš", stitek: "Zdarma", href: "/cermat-test", stav: vysledek(kratky), testid: "testy-cermat" },
      { minut: 70, popis: g5 ? "14 úloh, celý test jako u přijímaček" : "16 úloh, celá simulace přijímaček", stitek: g5 ? "Zdarma" : "První zdarma", href: "/cermat-test?cely=1", stav: vysledek(cely5), testid: "testy-cely" },
    ],
  };
  const polozky: Polozka[] = [diagnostika, naCas, nanecisto];

  // Co je teď na řadě: bez diagnostiky i testu nanečisto diagnostika, potom cvičný test
  const doporuceno = !diagHotova && !nahrazena ? "testy-diagnostika" : "testy-cas";

  return (
    <div className="flex flex-col gap-5 max-w-xl lg:max-w-5xl mx-auto w-full" data-testid="testy">
      <div>
        <h1 className="text-[26px] lg:text-[32px] font-extrabold leading-tight" style={{ color: "#0D1B3E" }}>Testy</h1>
        <p className="text-sm lg:text-base mt-1" style={{ color: "#5F6982" }}>
          Tři kroky k přijímačkám: zjisti, kde jsi, zkoušej na čas a nakonec si napiš test nanečisto.
        </p>
      </div>

      <div className="grid gap-4 lg:grid-cols-[1fr_1.3fr_1fr]">
        {polozky.map((p, i) => {
          const doporucena = p.testid === doporuceno;
          return (
            <div
              key={p.nazev}
              className="mm-karta overflow-hidden flex flex-col"
              style={{ ["--tema-barva" as string]: p.barva, ...(doporucena ? { border: `2px solid ${p.barva}`, boxShadow: `0 14px 34px -16px ${p.barva}` } : {}) }}
              data-testid={p.testid}
            >
              <div className="px-4 py-3 flex items-center gap-3" style={{ background: p.tint }}>
                <span className="w-8 h-8 rounded-full flex items-center justify-center text-sm font-extrabold text-white shrink-0" style={{ background: p.barva }}>{i + 1}</span>
                <span className="text-xs font-extrabold uppercase tracking-wider" style={{ color: p.barva }}>{p.krok}</span>
                <span className="ml-auto text-2xl" aria-hidden>{p.ikona}</span>
              </div>
              <div className="p-4 lg:p-5 flex flex-col gap-3 flex-1">
                {doporucena && (
                  <span className="self-start text-[11px] font-extrabold px-2.5 py-1 rounded-full text-white" style={{ background: p.barva }} data-testid="testy-doporuceno">
                    ★ Doporučujeme teď
                  </span>
                )}
                <div className="flex items-start justify-between gap-2">
                  <b className="text-lg leading-tight" style={{ color: "#0D1B3E" }}>{p.nazev}</b>
                  {!p.delky && <span
                    className="shrink-0 text-[12px] font-extrabold px-2.5 py-1 rounded-lg"
                    style={p.stitek !== "Zvlášť" ? { background: "#E2F4E9", color: "#14753A" } : { background: "#EEF0F6", color: "#5F6982" }}
                  >
                    {p.stitek}
                  </span>}
                </div>
                <p className="text-sm" style={{ color: "#5F6982" }}>{p.popis}</p>
                {p.delky && (
                  <div className="flex flex-col gap-2.5">
                    {p.delky.map((d) => (
                      <Link key={d.testid} href={d.href} className={`mm-klik rounded-2xl px-4 py-3.5 flex flex-col gap-2 ${d.minut === 10 ? "delka-prvni" : ""}`} style={{ border: `2px solid ${d.minut === 10 ? "#F5A623" : "var(--border-color)"}` }} data-testid={d.testid}>
                        <span className="flex items-center justify-between gap-2">
                          <b className="text-[21px] leading-tight" style={{ color: "#0D1B3E" }}>{d.minut} minut</b>
                          <span className="shrink-0 text-[12px] font-extrabold px-2.5 py-1 rounded-lg" style={{ background: "#E2F4E9", color: "#14753A" }}>{d.stitek}</span>
                        </span>
                        <span className="delka-pruh" style={{ width: `${(d.minut / 70) * 100}%` }} />
                        <span className="text-sm" style={{ color: "#5F6982" }}>{d.popis}</span>
                        {d.stav && <span className="text-sm font-bold" style={{ color: p.barva }}>{d.stav}</span>}
                      </Link>
                    ))}
                  </div>
                )}
                {p.fakta.length > 0 && <ul className="flex flex-wrap gap-1.5">
                  {p.fakta.map((f) => (
                    <li key={f} className="text-xs font-semibold px-2.5 py-1 rounded-full" style={{ background: "var(--stitek, #F3F4F9)", color: "var(--stitek-text, #0D1B3E)" }}>{f}</li>
                  ))}
                </ul>}
                {p.stav && <p className="text-sm font-bold" style={{ color: p.stav.startsWith("✓") ? "#14753A" : p.barva }}>{p.stav}</p>}
                <div className="flex-1" />
                {p.moznosti && (
                  <div className="flex flex-col gap-2">
                    {p.moznosti.map((m) => (
                      <div key={m.testid} className="rounded-xl p-3 flex flex-col gap-2" style={{ border: "1.5px solid #E4E6EF" }} data-testid={m.testid}>
                        <div>
                          <b className="text-sm" style={{ color: "#0D1B3E" }}>{m.nazev}</b>
                          <p className="text-xs mt-0.5" style={{ color: "#5F6982" }}>{m.popis}</p>
                        </div>
                        {m.href && m.tlacitko ? (
                          <Link
                            href={m.href}
                            {...(m.href.startsWith("http") ? { target: "_blank", rel: "noopener" } : {})}
                            className="mm-obrys w-full py-2.5 rounded-xl text-center text-sm font-extrabold"
                            style={{ color: p.barva, border: `1.5px solid ${p.barva}` }}
                          >
                            {m.tlacitko} →
                          </Link>
                        ) : m.pripravujeme ? (
                          <span className="text-xs font-bold" style={{ color: "#8A93A8" }}>{m.pripravujeme}</span>
                        ) : null}
                      </div>
                    ))}
                  </div>
                )}
                {p.href && p.tlacitko ? (
                  <Link
                    href={p.href}
                    {...(p.href.startsWith("http") ? { target: "_blank", rel: "noopener" } : {})}
                    className={`w-full py-3 rounded-2xl text-center font-extrabold ${doporucena ? "mm-tlacitko text-white" : "mm-obrys"}`}
                    style={doporucena ? { background: p.barva } : { color: "#0D1B3E", border: "1.5px solid #E4E6EF" }}
                  >
                    {p.tlacitko} →
                  </Link>
                ) : null}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
