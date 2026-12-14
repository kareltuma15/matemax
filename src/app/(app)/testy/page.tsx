"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useTrida } from "@/lib/trida";
import { supabase } from "@/lib/supabase";
import { nactiZTestu, obnovZTestu } from "@/lib/odhad-test";
import type { TestOdhadu } from "@/lib/odhad-vypocet";
import { temataPlanuLokalne } from "@/lib/plan-po-testu";
import { kratkeDatum } from "@/lib/doporuceni";
import { nactiHistorii5, nactiHistorii9, nactiHistoriiKratkeho, type VysledekCvicnehoTestu5 } from "@/components/CvicnyTest5";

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
 * Testy = ověř se. Tři kroky (u 5. třídy dva), každý jinou barvou a s tím, co obnáší:
 * 1. diagnostika (kde jsem), 2. cvičný test na čas, 3. test nanečisto jako generálka.
 * Kdo má v appce výsledek testu nanečisto, diagnostiku nepotřebuje (Karel 14. 12. 2026): nahradil ji test.
 * Krok, který je pro žáka teď na řadě, má štítek „Doporučujeme teď“ a plné tlačítko.
 * U každé možnosti je napsané, jestli je zdarma, nebo se platí zvlášť (cena testu nanečisto jen na jeho stránce).
 */
export default function TestyPage() {
  const { trida, ready } = useTrida();
  const [diagHotova, setDiagHotova] = useState(false);
  const [kratky, setKratky] = useState<VysledekCvicnehoTestu5 | null>(null);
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
      setDiagHotova(localStorage.getItem("matemax-diag-done") === "1");
      setCely5((trida === 5 ? nactiHistorii5() : nactiHistorii9())[0] ?? null);
      setKratky(nactiHistoriiKratkeho(trida)[0] ?? null);
    } catch { /* soukromé okno */ }
  }, [trida]);

  if (!ready) return null;
  const g5 = trida === 5;

  const nahrazena = !diagHotova && !!test;
  const diagnostika: Polozka = {
    krok: "Zjisti, kde jsi",
    ikona: "🧭",
    nazev: "Vstupní diagnostika",
    popis: g5
      ? "Krátký test ze všech osmi okruhů. Ukáže, čím začít."
      : "Pár příkladů z každého tématu. Zjistí, kde máš mezery, a appka podle toho vybere trénink.",
    fakta: g5 ? ["asi 25 minut", "všech 8 okruhů", "výsledek: čím začít"] : ["16 příkladů", "všech 8 témat", "výsledek: kde máš mezery"],
    stitek: "Zdarma",
    barva: "#5B55D6",
    tint: "#EBEAFE",
    href: "/diagnostika",
    tlacitko: diagHotova ? "Udělat znovu" : nahrazena ? "Přesto udělat diagnostiku" : "Spustit diagnostiku",
    stav: diagHotova ? "✓ Hotovo" : nahrazena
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
  // Krátký cvičný test (3 témata, 25 minut) pro obě třídy; celý test na 70 minut: 5. třída zdarma (29. 11. 2026), 9. třída simulace, první zdarma a další v Premium (13. 12. 2026)
  const cvicnyTest: Polozka = {
    krok: "Zkoušej na čas",
    ikona: "⏱️",
    nazev: "Cvičný test",
    popis: zPlanu
      ? "Témata z tvého plánu máš předvybraná. Dostaneš úlohy na úrovni přijímaček, body a řešení uvidíš hned po odevzdání."
      : "Vybereš si 3 témata a dostaneš úlohy na úrovni přijímaček. Body a řešení uvidíš hned po odevzdání.",
    fakta: ["3 témata", "6 úloh", "25 minut"],
    stitek: "Zdarma",
    barva: "#2E6DA4",
    tint: "#E4EEF7",
    href: "/cermat-test",
    tlacitko: "Vybrat témata",
    stav: kratky ? `Naposledy ${kratky.body} z ${kratky.max} bodů` : undefined,
    testid: "testy-cermat",
  };
  const celyTest: Polozka = {
    krok: "Generálka doma",
    ikona: "🏁",
    nazev: g5 ? "Celý test doma" : "Simulace přijímaček",
    popis: g5
      ? "Celý test jako u přijímaček na víceleté gymnázium. Jde přerušit a dokončit později."
      : "Stejné druhy úloh, stejný čas i body jako u přijímaček. Pokaždé nový test. Jde přerušit a dokončit později.",
    fakta: [g5 ? "14 úloh" : "16 úloh", "70 minut", "50 bodů"],
    stitek: g5 ? "Zdarma" : "První zdarma",
    barva: "#0D1B3E",
    tint: "#E8EAF2",
    href: "/cermat-test?cely=1",
    tlacitko: g5 ? (cely5 ? "Zkusit znovu" : "Spustit celý test") : cely5 ? "Otevřít simulaci" : "Vyzkoušet simulaci",
    stav: cely5 ? `Naposledy ${cely5.body} z ${cely5.max} bodů` : undefined,
    testid: "testy-cely",
  };
  const polozky: Polozka[] = [diagnostika, cvicnyTest, celyTest, nanecisto];

  // Co je teď na řadě: bez diagnostiky i testu nanečisto diagnostika, potom cvičný test
  const doporuceno = !diagHotova && !nahrazena ? "testy-diagnostika" : "testy-cermat";

  return (
    <div className="flex flex-col gap-5 max-w-xl lg:max-w-5xl mx-auto w-full" data-testid="testy">
      <div>
        <h1 className="text-[26px] lg:text-[32px] font-extrabold leading-tight" style={{ color: "#0D1B3E" }}>Testy</h1>
        <p className="text-sm lg:text-base mt-1" style={{ color: "#5F6982" }}>
          {g5 ? "Zjisti, kde jsi, zkoušej na čas po tématech, napiš si celý test doma a nakonec test nanečisto." : "Čtyři kroky k přijímačkám: zjisti, kde jsi, zkoušej na čas po tématech, napiš si simulaci doma a nakonec test nanečisto."}
        </p>
      </div>

      <div className={`grid gap-4 ${polozky.length === 4 ? "lg:grid-cols-2" : "lg:grid-cols-3"}`}>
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
                  <span
                    className="shrink-0 text-[12px] font-extrabold px-2.5 py-1 rounded-lg"
                    style={p.stitek !== "Zvlášť" ? { background: "#E2F4E9", color: "#14753A" } : { background: "#EEF0F6", color: "#5F6982" }}
                  >
                    {p.stitek}
                  </span>
                </div>
                <p className="text-sm" style={{ color: "#5F6982" }}>{p.popis}</p>
                <ul className="flex flex-wrap gap-1.5">
                  {p.fakta.map((f) => (
                    <li key={f} className="text-xs font-semibold px-2.5 py-1 rounded-full" style={{ background: "#F3F4F9", color: "#0D1B3E" }}>{f}</li>
                  ))}
                </ul>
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
