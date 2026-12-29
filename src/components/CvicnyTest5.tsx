"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { allExamples, examples, examples5 } from "@/data/examples";
import {
  sestavTest5, vyhodnotTest5, jeVyplnena, spravneCasti, bodyCasti, oznaceniCasti,
  TEST5_SEKUND, TEST5_MAX_BODU, TEST5_HISTORIE,
  type UlohaTestu, type CastTestu, type OdpovedCasti, type TypCasti,
} from "@/lib/cvicny-test-5";
import {
  sestavKratkyTest, predvybranaTemata, predvybranaZTestu, nactiDiagnostiku, temataKratkehoTestu,
  KRATKY_SEKUND, KRATKY_TEMAT, KRATKY_HISTORIE,
} from "@/lib/kratky-test";
import { jePostup, sestavSimulaci9, SIMULACE_HISTORIE, SIMULACE_POUZITE, SIMULACE_SEKUND, SIMULACE_ZDARMA } from "@/lib/simulace-9";
import { nactiPouzite, RYCHLY_HISTORIE, RYCHLY_SEKUND, sestavRychlyTest, vyberTemata, zapisPouzite } from "@/lib/rychly-test";
import { nactiSimulaceUctu, ulozSimulaceUctu } from "@/lib/simulace-ucet";
import PrehledVzorcu from "@/components/PrehledVzorcu";
import { supabase } from "@/lib/supabase";
import { trackEvent } from "@/lib/analytics";
import { localDateStr } from "@/lib/date";
import { usePremium } from "@/lib/premium";
import { isTopicLocked } from "@/lib/subscription";
import { vzhledTematu } from "@/lib/barvy-temat";
import { nactiZTestu } from "@/lib/odhad-test";
import { temataPlanuLokalne } from "@/lib/plan-po-testu";
import { TEMA_LABELS, type DBExample, type Trida } from "@/types";
import { bodu, formatCas, NAVY, PISMENA, spravnaOdpoved, Text, tvojeOdpoved } from "@/components/test-spolecne";
import RychlyVysledek from "@/components/RychlyVysledek";
import TaskImageView from "@/components/TaskImageView";
import ConstructionMarkCard from "@/components/ConstructionMarkCard";

/**
 * Testy na čas v MateMaxu. Během testu žádná kontrola, body (i dílčí) a řešení až po odevzdání.
 * - Test na 10 minut (druh "rychly", obě třídy, 29. 12. 2026): 5 úloh z 5 témat, která vybere appka; spustí se hned po otevření
 *   a má vlastní výsledek (RychlyVysledek.tsx).
 * - Krátký cvičný test (druh "kratky", obě třídy): žák vybere 3 témata, 6 úloh na úrovni přijímaček, 25 minut.
 * - Celý test (druh "cely"): 5. třída 14 úloh, 9. třída simulace přijímaček s 16 úlohami (lib/simulace-9.ts); oba 70 minut
 *   a 50 bodů. Vidět je jedna úloha, přechází se čísly nahoře (skryté úlohy zůstávají, ať nezmizí rýsování).
 * Čas běží jen při otevřeném testu: test jde přerušit a dokončit později, nedopsaný se nezapíše jako 0 bodů.
 * Rozpracovaný test přežije obnovení stránky (bez rýsování, to se kreslí znovu).
 */

/** Rozpracovaný test starší než 14 dní se zahodí. */
const ZAHODIT_PO_MS = 14 * 24 * 3600 * 1000;

export type DruhTestu = "rychly" | "kratky" | "cely";

export interface VysledekCvicnehoTestu5 { date: string; body: number; max: number; pct: number }

interface Nastaveni { sekund: number; rozpracovany: string; historie: string; pool: DBExample[] }
function nastaveni(druh: DruhTestu, trida: Trida): Nastaveni {
  if (druh === "rychly") return { sekund: RYCHLY_SEKUND, rozpracovany: `rychly-test-${trida}-rozpracovany`, historie: `${RYCHLY_HISTORIE}-${trida}`, pool: trida === 5 ? examples5 : examples };
  return druh === "cely"
    ? trida === 9
      ? { sekund: SIMULACE_SEKUND, rozpracovany: "simulace-9-rozpracovany", historie: SIMULACE_HISTORIE, pool: examples }
      : { sekund: TEST5_SEKUND, rozpracovany: "cvicny-test-5-rozpracovany", historie: TEST5_HISTORIE, pool: examples5 }
    : { sekund: KRATKY_SEKUND, rozpracovany: `kratky-test-${trida}-rozpracovany`, historie: `${KRATKY_HISTORIE}-${trida}`, pool: trida === 5 ? examples5 : examples };
}

interface Ulozeny {
  /** Kolik ms testu už uběhlo (čas běží jen při otevřeném testu). Starší uložení měla místo toho `start`. */
  ubehlo?: number;
  ulozeno?: number;
  temata?: string[];
  ulohy: { cislo: number; nazev: string; casti: { id: string; body: number; typ: TypCasti; skala?: number[] }[] }[];
  odpovedi: Record<string, OdpovedCasti>;
}

interface Rozpracovany { ulohy: UlohaTestu[]; odpovedi: Record<string, OdpovedCasti>; ubehlo: number; temata: string[] }

/** Odevzdaný celý test, ať se k rozboru jde vrátit. */
const klicRozboru = (n: Nastaveni) => `${n.historie}-rozbor`;

function nactiRozpracovany(n: Nastaveni, klic = n.rozpracovany): Rozpracovany | null {
  try {
    const u = JSON.parse(localStorage.getItem(klic) ?? "null") as Ulozeny | null;
    if (!u || (klic === n.rozpracovany && u.ulozeno && Date.now() - u.ulozeno > ZAHODIT_PO_MS)) return null;
    const podleId = new Map(allExamples.map((e) => [e.id, e]));
    const ulohy = u.ulohy.map((x) => ({ ...x, casti: x.casti.flatMap((c) => { const ex = podleId.get(c.id); return ex ? [{ ex, body: c.body, typ: c.typ, ...(c.skala ? { skala: c.skala } : {}) }] : []; }) }));
    // rýsování se po obnovení kreslí znovu
    const odpovedi = klic === n.rozpracovany ? Object.fromEntries(Object.entries(u.odpovedi).filter(([, o]) => o.rys === undefined)) : u.odpovedi;
    return { ulohy, odpovedi, ubehlo: Math.max(0, u.ubehlo ?? 0), temata: u.temata ?? [] };
  } catch { return null; }
}

function ulozRozpracovany(n: Nastaveni, r: Rozpracovany, klic = n.rozpracovany) {
  const data: Ulozeny = {
    ubehlo: r.ubehlo, ulozeno: Date.now(), temata: r.temata, odpovedi: r.odpovedi,
    ulohy: r.ulohy.map((u) => ({ cislo: u.cislo, nazev: u.nazev, casti: u.casti.map((c) => ({ id: c.ex.id, body: c.body, typ: c.typ, ...(c.skala ? { skala: c.skala } : {}) })) })),
  };
  try { localStorage.setItem(klic, JSON.stringify(data)); } catch { /* soukromé okno */ }
}

function smazRozpracovany(n: Nastaveni) { try { localStorage.removeItem(n.rozpracovany); } catch { /* nic */ } }

function nactiHistorii(klic: string): VysledekCvicnehoTestu5[] {
  try {
    const h = JSON.parse(localStorage.getItem(klic) ?? "[]");
    return Array.isArray(h) ? h : [];
  } catch { return []; }
}

/** Výsledky celého testu 5. třídy (nejnovější první). */
export function nactiHistorii5(): VysledekCvicnehoTestu5[] { return nactiHistorii(TEST5_HISTORIE); }
/** Výsledky simulace přijímaček 9. třídy (nejnovější první). */
export function nactiHistorii9(): VysledekCvicnehoTestu5[] { return nactiHistorii(SIMULACE_HISTORIE); }
/** Výsledky krátkého cvičného testu dané třídy (nejnovější první). */
export function nactiHistoriiKratkeho(trida: Trida): VysledekCvicnehoTestu5[] { return nactiHistorii(`${KRATKY_HISTORIE}-${trida}`); }
/** Výsledky testu na 10 minut dané třídy (nejnovější první). */
export function nactiHistoriiRychleho(trida: Trida): VysledekCvicnehoTestu5[] { return nactiHistorii(`${RYCHLY_HISTORIE}-${trida}`); }
/** Test na 10 minut je rozdělaný (jde dokončit). */
export function jeRozdelanyRychly(trida: Trida): boolean { return !!nactiRozpracovany(nastaveni("rychly", trida))?.ulohy.length; }

function Volba({ vybrano, onClick, children, testid }: { vybrano: boolean; onClick: () => void; children: React.ReactNode; testid?: string }) {
  return (
    <button type="button" onClick={onClick} data-testid={testid}
      data-vybrano={vybrano ? "1" : undefined} className="test-volba mm-obrys rounded-xl px-3 py-2 text-sm font-bold border-2 transition-colors text-left"
      style={{ borderColor: vybrano ? NAVY : "#e2e8f0", background: vybrano ? NAVY : "#fff", color: vybrano ? "#fff" : NAVY }}>
      {children}
    </button>
  );
}

/** Jedna část úlohy během testu (bez kontroly). */
function CastVTestu({ c, oznaceni, odpoved, zmena }: { c: CastTestu; oznaceni: string; odpoved: OdpovedCasti | undefined; zmena: (o: OdpovedCasti) => void }) {
  const ex = c.ex;
  const volby = odpoved?.volby ?? [];
  const nastavVolbu = (i: number, v: number) => { const n = [...volby]; n[i] = v; zmena({ volby: n }); };
  const hlavicka = (
    <div className="flex items-center gap-2">
      <span className="min-w-8 h-7 px-2 rounded-full flex items-center justify-center text-xs font-black text-white shrink-0" style={{ background: jeVyplnena(c, odpoved) ? "#2E6DA4" : "#94a3b8" }}>{oznaceni}</span>
      <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full" style={{ background: vzhledTematu(ex.tema).tint, color: vzhledTematu(ex.tema).barva }}>{TEMA_LABELS[ex.tema] ?? ex.tema}</span>
      <span className="ml-auto text-[11px] font-bold text-slate-400">{c.body} {bodu(c.body)}</span>
    </div>
  );

  if (c.typ === "rys") {
    return (
      <div className="flex flex-col gap-2" data-testid={`cast-${oznaceni}`}>
        <div className="px-1">{hlavicka}</div>
        <ConstructionMarkCard example={ex} cardNumber={0} total={0} onResult={() => {}} vTestu={(ok) => zmena({ rys: ok })} />
      </div>
    );
  }

  return (
    <div className="mm-karta p-5 flex flex-col gap-3" data-testid={`cast-${oznaceni}`}>
      {hlavicka}
      {ex.image && <TaskImageView image={ex.image} />}
      <div className="text-base font-semibold leading-snug" style={{ color: "var(--text-primary)" }}><Text ex={ex} text={ex.zadani} /></div>

      {c.typ === "text" && (
        <input type="text" value={odpoved?.text ?? ""} onChange={(e) => zmena({ text: e.target.value })} placeholder="Tvůj výsledek" autoComplete="off"
          className="w-full px-4 py-2.5 rounded-xl border border-slate-200 text-base outline-none focus:border-blue-400 transition-colors" data-testid={`vstup-${oznaceni}`} />
      )}

      {c.typ === "AE" && (
        <div className="flex flex-col gap-2">
          {ex.moznosti!.map((m, i) => (
            <Volba key={i} vybrano={volby[0] === i} onClick={() => zmena({ volby: [i] })} testid={`moznost-${oznaceni}-${PISMENA[i]}`}>
              <span className="mr-2">{PISMENA[i]})</span><Text ex={ex} text={m} />
            </Volba>
          ))}
        </div>
      )}

      {c.typ === "AN" && (
        <div className="flex flex-col gap-2">
          {ex.tvrzeni!.map((t, i) => (
            <div key={i} className="rounded-xl p-3 flex flex-col gap-2" style={{ background: "#f8fafc", border: "1px solid #e2e8f0" }}>
              <div className="text-sm" style={{ color: "#334155" }}><span className="font-black mr-1">{i + 1}.</span><Text ex={ex} text={t.text} /></div>
              <div className="flex gap-2">
                <Volba vybrano={volby[i] === 0} onClick={() => nastavVolbu(i, 0)} testid={`an-${oznaceni}-${i + 1}-ano`}>ANO</Volba>
                <Volba vybrano={volby[i] === 1} onClick={() => nastavVolbu(i, 1)} testid={`an-${oznaceni}-${i + 1}-ne`}>NE</Volba>
              </div>
            </div>
          ))}
        </div>
      )}

      {c.typ === "AF" && (
        <div className="flex flex-col gap-3">
          <div className="rounded-xl p-3 grid grid-cols-1 sm:grid-cols-2 gap-1" style={{ background: "#f8fafc", border: "1px solid #e2e8f0" }}>
            {ex.prirazeni!.nabidka.map((n, i) => (
              <div key={i} className="text-sm" style={{ color: "#334155" }}><span className="font-black mr-1">{PISMENA[i]})</span><Text ex={ex} text={n} /></div>
            ))}
          </div>
          {ex.prirazeni!.polozky.map((p, i) => (
            <div key={i} className="flex flex-col gap-2">
              <div className="text-sm" style={{ color: "var(--text-primary)" }}><span className="font-black mr-1">{i + 1}.</span><Text ex={ex} text={p.text} /></div>
              <div className="flex flex-wrap gap-1.5">
                {ex.prirazeni!.nabidka.map((_, j) => (
                  <Volba key={j} vybrano={volby[i] === j} onClick={() => nastavVolbu(i, j)} testid={`af-${oznaceni}-${i + 1}-${PISMENA[j]}`}>{PISMENA[j]}</Volba>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

/** Návrat k poslednímu odevzdanému testu, když je v prohlížeči uložený. */
function PosledniRozbor({ klic, onClick }: { klic: string; onClick: () => void }) {
  const [je] = useState(() => { try { return !!localStorage.getItem(klic); } catch { return false; } });
  return je ? <button type="button" onClick={onClick} className="min-h-11 text-sm font-bold underline" style={{ color: "#4741B8" }} data-testid="posledni-rozbor">Prohlédnout výsledek a řešení</button> : null;
}

/** Další simulace po té první zdarma. Cenu dítěti neukazujeme, je na stránce Premium. */
function DalsiVPremium() {
  return (
    <div className="mm-karta p-4 flex flex-col gap-3 text-center" data-testid="simulace-premium">
      <p className="text-sm" style={{ color: "var(--text-primary)" }}><b>První simulaci máš za sebou.</b> Další s novými úlohami jsou v Premium.</p>
      <Link href="/premium" className="mm-tlacitko block w-full py-3 rounded-xl font-black" style={{ background: "#F5A623", color: NAVY }}>Podívat se na Premium</Link>
    </div>
  );
}

function Rozbor({ c, oznaceni, odpoved, postup }: { c: CastTestu; oznaceni: string; odpoved: OdpovedCasti | undefined; postup?: boolean }) {
  const [reseni, setReseni] = useState(false);
  const b = bodyCasti(c, odpoved);
  const { ok, z } = spravneCasti(c, odpoved);
  const kroky = c.typ === "rys" ? (c.ex.konstrukce_scena?.steps ?? []).map((s) => s.text) : c.ex.reseni_kroky;
  const spravne = spravnaOdpoved(c);
  return (
    <div className="border-b border-slate-100 pb-4 last:border-0 last:pb-0 flex flex-col gap-2">
      <div className="flex items-center gap-2 text-xs font-semibold text-slate-500">
        <span className="font-black" style={{ color: NAVY }}>{oznaceni}</span>
        <span>{TEMA_LABELS[c.ex.tema] ?? c.ex.tema}</span>
        <span className="ml-auto font-bold" style={{ color: b > 0 ? "#a16207" : "#dc2626" }}>{b} z {c.body} {bodu(c.body)}{z > 1 ? ` · správně ${ok} z ${z}` : ""}</span>
      </div>
      {c.typ !== "rys" && c.ex.image && <TaskImageView image={c.ex.image} />}
      <div className="text-sm font-semibold text-slate-800"><Text ex={c.ex} text={c.ex.zadani} /></div>
      <p className="text-sm" style={{ color: "#dc2626" }}>Tvoje odpověď: <strong>{tvojeOdpoved(c, odpoved)}</strong></p>
      {spravne && <p className="text-sm" style={{ color: "#16a34a" }}>Správně: <strong><Text ex={c.ex} text={spravne} /></strong></p>}
      {postup && <p className="text-xs" style={{ color: "#5F6982" }}>U přijímaček se tady hodnotí i postup. Porovnej si svůj papír s řešením.</p>}
      {kroky.length > 0 && (
        reseni ? (
          <ol className="rounded-xl p-3 flex flex-col gap-1.5" style={{ background: "#f8fafc", border: "1px solid #e2e8f0" }}>
            {kroky.map((k, i) => (
              <li key={i} className="flex gap-2 text-sm" style={{ color: "#334155" }}><span className="font-black shrink-0" style={{ color: "#2E6DA4" }}>{i + 1}.</span><span><Text ex={c.ex} text={k} /></span></li>
            ))}
          </ol>
        ) : (
          <button type="button" onClick={() => setReseni(true)} className="self-start text-xs font-bold px-3 py-1.5 rounded-lg" style={{ background: "#eef2ff", color: "#4338ca" }}>Ukázat řešení</button>
        )
      )}
    </div>
  );
}

/** Výběr 3 témat před krátkým testem: předvybraná nejslabší podle diagnostiky. */
function VyberTemat({ trida, vybrana, slabsi, zmena }: { trida: Trida; vybrana: string[]; slabsi: string[]; zmena: (t: string[]) => void }) {
  const plno = vybrana.length >= KRATKY_TEMAT;
  return (
    <div className="flex flex-col gap-2" role="group" aria-label="Témata testu" data-testid="kratky-temata">
      {temataKratkehoTestu(trida).map((t) => {
        const ano = vybrana.includes(t);
        const zakazano = !ano && plno;
        return (
          <button key={t} type="button" aria-pressed={ano} disabled={zakazano}
            onClick={() => zmena(ano ? vybrana.filter((x) => x !== t) : [...vybrana, t])}
            className="mm-klik w-full text-left rounded-2xl px-3.5 py-3 grid items-center gap-3 disabled:opacity-45"
            style={{ gridTemplateColumns: "26px minmax(0, 1fr) auto", background: ano ? "#F6F5FF" : "var(--surface-0)", border: `2px solid ${ano ? "#5B55D6" : "var(--border-color)"}` }}
            data-testid={`kratky-tema-${t}`}>
            <span className="w-6 h-6 rounded-[7px] grid place-items-center text-sm font-black text-white" style={{ background: ano ? "#5B55D6" : "transparent", border: `2px solid ${ano ? "#5B55D6" : "#C9CEDC"}` }}>{ano ? "✓" : ""}</span>
            <span className="font-extrabold text-[15px]" style={{ color: ano ? NAVY : "var(--text-primary)" }}>{TEMA_LABELS[t] ?? t}</span>
            {slabsi.includes(t) ? <span className="text-[11px] font-extrabold rounded-full px-2 py-0.5" style={{ background: "#FFF3E0", color: "#B45309" }}>slabší</span> : <span />}
          </button>
        );
      })}
    </div>
  );
}

/** Sestaví test na 10 minut (nejvýš dvě slabší témata + ta, která v testu nebyla nejdéle) a zapíše start do měření. */
function novyRychly(pool: DBExample[], trida: Trida): UlohaTestu[] {
  const zTestu = predvybranaZTestu(trida, temataPlanuLokalne(trida), nactiZTestu(trida)?.test.temata ?? {});
  const minule = nactiPouzite(trida);
  const temata = vyberTemata(trida, zTestu.length ? zTestu : predvybranaTemata(trida, nactiDiagnostiku()), minule.temata);
  const ulohy = sestavRychlyTest(pool, temata, minule.ulohy);
  zapisPouzite(trida, ulohy);
  void supabase?.auth.getSession().then(({ data }) => trackEvent(data.session?.user.id ?? null, "mock_test_started", { druh: "rychly", trida, temata }).catch(() => {}));
  return ulohy;
}

export default function CvicnyTest5({ druh = "cely", trida = 5 }: { druh?: DruhTestu; trida?: Trida } = {}) {
  const { isPremium, loading: premiumNacita } = usePremium();
  const n = useMemo(() => nastaveni(druh, trida), [druh, trida]);
  const kratky = druh === "kratky", rychly = druh === "rychly";
  const simulace = druh === "cely" && trida === 9;
  /** Celý test: která úloha je vidět, jestli je otevřený přehled vzorců a jestli se ptáme na odevzdání. */
  const [cislo, setCislo] = useState(1);
  const [vzorce, setVzorce] = useState(false);
  const [dotaz, setDotaz] = useState(false);
  const [hotovych, setHotovych] = useState(0);
  const [minule, setMinule] = useState<VysledekCvicnehoTestu5 | null>(null);
  const zamceno = simulace && !isPremium && hotovych >= SIMULACE_ZDARMA;
  const [faze, setFaze] = useState<"uvod" | "test" | "vysledky">("uvod");
  const [ulohy, setUlohy] = useState<UlohaTestu[]>([]);
  const [odpovedi, setOdpovedi] = useState<Record<string, OdpovedCasti>>({});
  const [temata, setTemata] = useState<string[]>([]);
  const [slabsi, setSlabsi] = useState<string[]>([]);
  const [slabsiZTestu, setSlabsiZTestu] = useState(false);
  /** Uběhlý čas před tímto otevřením testu a kdy se test naposledy otevřel (čas běží jen při otevřeném testu). */
  const [ubehloPred, setUbehloPred] = useState(0);
  const [od, setOd] = useState(0);
  const [zbyva, setZbyva] = useState(n.sekund);
  const [vyprselo, setVyprselo] = useState(false);
  const [posledni, setPosledni] = useState<VysledekCvicnehoTestu5 | null>(null);
  /** Test na 10 minut: za jak dlouho byl odevzdaný. */
  const [trvalo, setTrvalo] = useState(0);
  const odevzdano = useRef(false);
  const ubehloTed = useCallback(() => ubehloPred + (od ? Date.now() - od : 0), [ubehloPred, od]);

  // Rozpracovaný test (obnovení stránky, návrat po přerušení), poslední výsledek a předvybraná témata
  useEffect(() => {
    const r = nactiRozpracovany(n);
    /* eslint-disable react-hooks/set-state-in-effect -- čtení z localStorage až po připojení */
    if (r && r.ulohy.length) { setUlohy(r.ulohy); setOdpovedi(r.odpovedi); setTemata(r.temata); setUbehloPred(r.ubehlo); setOd(Date.now()); setFaze("test"); }
    // Test na 10 minut nemá úvod: začne hned. Po odevzdání má adresa „hotovo“, aby obnovení stránky a návrat z tréninku ukázaly výsledek.
    else if (rychly) {
      const h = new URLSearchParams(window.location.search).has("hotovo") ? nactiRozpracovany(n, klicRozboru(n)) : null;
      if (h?.ulohy.length) { setUlohy(h.ulohy); setOdpovedi(h.odpovedi); setTrvalo(h.ubehlo); setFaze("vysledky"); }
      else {
        const nove = novyRychly(n.pool, trida);
        setUlohy(nove); setOd(Date.now()); setFaze("test");
        ulozRozpracovany(n, { ulohy: nove, odpovedi: {}, ubehlo: 0, temata: [] });
      }
    }
    setPosledni(nactiHistorii(n.historie)[0] ?? null);
    if (simulace) {
      setHotovych(nactiHistorii(n.historie).length);
      // Simulace z jiného zařízení (počítá se i do té jedné zdarma)
      nactiSimulaceUctu().then((z) => {
        if (z.length <= nactiHistorii(n.historie).length) return;
        try { localStorage.setItem(n.historie, JSON.stringify(z)); } catch { /* nic */ }
        setHotovych(z.length); setPosledni(z[0] ?? null);
      });
    }
    if (kratky) {
      const zTestu = predvybranaZTestu(trida, temataPlanuLokalne(trida), nactiZTestu(trida)?.test.temata ?? {});
      const p = zTestu.length ? zTestu : predvybranaTemata(trida, nactiDiagnostiku());
      setSlabsi(p); setSlabsiZTestu(zTestu.length > 0);
      if (!r) setTemata(p);
    }
    /* eslint-enable react-hooks/set-state-in-effect */
  }, [n, kratky, rychly, trida, simulace]);

  const casti = useMemo(() => ulohy.flatMap((u) => u.casti.map((c, i) => ({ c, oznaceni: oznaceniCasti(u, i) }))), [ulohy]);
  const vyplneno = casti.filter(({ c }) => jeVyplnena(c, odpovedi[c.ex.id])).length;
  const maxBodu = ulohy.reduce((s, u) => s + u.casti.reduce((t, c) => t + c.body, 0), 0);

  function spustit(vybrana = temata) {
    if (zamceno) return;
    let nedavne: string[] = [];
    if (simulace) { try { nedavne = JSON.parse(localStorage.getItem(SIMULACE_POUZITE) ?? "[]"); } catch { /* nic */ } }
    const nove = rychly ? novyRychly(n.pool, trida) : kratky ? sestavKratkyTest(n.pool, vybrana) : simulace ? sestavSimulaci9(n.pool, nedavne) : sestavTest5(n.pool);
    setCislo(1); setVzorce(false); setDotaz(false);
    odevzdano.current = false;
    setUlohy(nove); setOdpovedi({}); setUbehloPred(0); setOd(Date.now()); setZbyva(n.sekund); setVyprselo(false); setFaze("test");
    ulozRozpracovany(n, { ulohy: nove, odpovedi: {}, ubehlo: 0, temata: vybrana });
    if (rychly) window.history.replaceState(null, "", "/cermat-test?rychly=1");
    window.scrollTo({ top: 0 });
  }

  function zmena(id: string, o: OdpovedCasti) {
    setOdpovedi((cur) => {
      const nove = { ...cur, [id]: o };
      ulozRozpracovany(n, { ulohy, odpovedi: nove, ubehlo: ubehloTed(), temata });
      return nove;
    });
  }

  const odevzdat = useCallback((casVyprsel: boolean) => {
    if (odevzdano.current) return;
    odevzdano.current = true;
    const v = vyhodnotTest5(ulohy, odpovedi);
    const zaznam: VysledekCvicnehoTestu5 = { date: localDateStr(), body: v.body, max: v.max, pct: v.max ? Math.round((v.body / v.max) * 100) : 0 };
    const drive = nactiHistorii(n.historie);
    setMinule(drive[0] ?? null);
    try {
      const historie = [zaznam, ...drive].slice(0, 20);
      localStorage.setItem(n.historie, JSON.stringify(historie));
      if (!kratky) ulozRozpracovany(n, { ulohy, odpovedi, ubehlo: ubehloTed(), temata }, klicRozboru(n));
      if (simulace) {
        setHotovych(historie.length);
        void ulozSimulaceUctu(historie);
        const pouzite = JSON.parse(localStorage.getItem(SIMULACE_POUZITE) ?? "[]") as string[];
        localStorage.setItem(SIMULACE_POUZITE, JSON.stringify([...new Set([...ulohy.flatMap((u) => u.casti.map((c) => c.ex.id)), ...pouzite])].slice(0, 200)));
      }
      // 9. třída: profil a medaile čtou výsledky cvičného testu z dřívější historie
      if (trida === 9 && !rychly) {
        const stara = JSON.parse(localStorage.getItem("cermat-test-history") ?? "[]");
        localStorage.setItem("cermat-test-history", JSON.stringify([{ date: zaznam.date, score: v.body, total: v.max, pct: zaznam.pct }, ...(Array.isArray(stara) ? stara : [])].slice(0, 20)));
      }
    } catch { /* nic */ }
    smazRozpracovany(n);
    if (rychly) { setTrvalo(Math.min(ubehloTed(), n.sekund * 1000)); window.history.replaceState(null, "", "/cermat-test?rychly=1&hotovo=1"); }
    setPosledni(zaznam);
    setVyprselo(casVyprsel);
    if (supabase) {
      supabase.auth.getSession().then(({ data }) => {
        trackEvent(data.session?.user.id ?? null, "mock_test_completed", {
          trida, druh, body: v.body, max: v.max, pct: zaznam.pct, timed_out: casVyprsel,
          minut: Math.round(ubehloTed() / 60000), ...(kratky ? { temata } : rychly ? { temata: ulohy.map((u) => u.casti[0].ex.tema) } : {}),
        }).catch(() => {});
      });
    }
    setFaze("vysledky");
    window.scrollTo({ top: 0 });
  }, [ulohy, odpovedi, n, kratky, rychly, simulace, trida, druh, temata, ubehloTed]);

  // Odpočet: čas se průběžně ukládá, takže po zavření stránky stojí a po návratu běží dál
  useEffect(() => {
    if (faze !== "test") return;
    const tik = () => {
      const ub = ubehloTed();
      const s = Math.max(0, n.sekund - Math.floor(ub / 1000));
      setZbyva(s);
      ulozRozpracovany(n, { ulohy, odpovedi, ubehlo: ub, temata });
      if (s === 0) odevzdat(true);
    };
    tik();
    const id = setInterval(tik, 1000);
    return () => clearInterval(id);
  }, [faze, n, ulohy, odpovedi, temata, ubehloTed, odevzdat]);

  if (rychly && faze === "uvod") return null;
  if (rychly && faze === "vysledky") return <RychlyVysledek trida={trida} casti={casti.map((x) => x.c)} odpovedi={odpovedi} trvalo={trvalo} isPremium={isPremium} nacitaPremium={premiumNacita} onNovy={() => spustit()} />;

  // ── ÚVOD ──
  if (faze === "uvod" && kratky) {
    return (
      <div className="flex flex-col gap-4 max-w-2xl mx-auto w-full" data-testid="kratky-test">
        <div className="rounded-2xl p-6 text-white" style={{ background: "linear-gradient(135deg, #0D1B3E 0%, #1e3a6e 100%)" }}>
          <p className="text-4xl mb-3">⏱️</p>
          <h1 className="text-2xl font-black">Cvičný test</h1>
          <p className="text-blue-200 text-sm mt-2 leading-relaxed">
            Vyber si 3 témata. Dostaneš 6 úloh na úrovni přijímaček a 25 minut. Body a řešení uvidíš hned po odevzdání.
          </p>
        </div>
        <div className="flex flex-col gap-1">
          <h2 className="text-lg font-black" style={{ color: "var(--text-primary)" }}>Která 3 témata?</h2>
          <p className="text-sm" style={{ color: "var(--text-secondary)" }} data-testid="kratky-napoveda">
            {slabsiZTestu ? "Předvybral jsem ta, kde ti v testu nanečisto utekly body. Klidně je změň." : slabsi.length ? "Předvybral jsem ta, kde ti diagnostika šla nejmíň. Klidně je změň." : "Vyber přesně tři. Nejvíc ti test dá u témat, která ti zatím jdou nejmíň."}
          </p>
        </div>
        <VyberTemat trida={trida} vybrana={temata} slabsi={slabsi} zmena={setTemata} />
        {posledni && <p className="text-sm text-center text-slate-500" data-testid="kratky-posledni">Naposledy: {posledni.body} z {posledni.max} bodů ({posledni.date.split("-").reverse().map(Number).join(". ")})</p>}
        <button onClick={() => spustit()} disabled={temata.length !== KRATKY_TEMAT}
          className="mm-tlacitko w-full py-4 font-black rounded-2xl text-lg disabled:opacity-50" style={{ background: "#F5A623", color: NAVY }} data-testid="kratky-start">
          {temata.length === KRATKY_TEMAT ? "Začít test · 25 minut" : `Vyber ještě ${KRATKY_TEMAT - temata.length}`}
        </button>
        <p className="text-center text-xs text-slate-400">Úlohy s výsledkem i s výběrem odpovědi A–E, jako u přijímaček. Test jde přerušit a dokončit později.</p>
        <Link href="/testy" className="block text-center text-sm text-slate-400 hover:text-slate-600">← Zpět na testy</Link>
      </div>
    );
  }

  if (faze === "uvod") {
    return (
      <div className="flex flex-col gap-5 max-w-2xl mx-auto w-full" data-testid="cvicny-test-5">
        <div className="rounded-2xl p-6 text-white" style={{ background: "linear-gradient(135deg, #0D1B3E 0%, #1e3a6e 100%)" }}>
          <p className="text-4xl mb-3">🏁</p>
          <h1 className="text-2xl font-black">{simulace ? "Simulace přijímaček" : "Celý test doma"}</h1>
          <p className="text-blue-200 text-sm mt-2 leading-relaxed">
            {simulace
              ? "16 úloh, 70 minut, 50 bodů. Stejné druhy úloh jako u přijímaček. Výsledek a řešení uvidíš až po odevzdání."
              : "Stejný jako přijímačky na víceleté gymnázium: 14 úloh, 70 minut, 50 bodů. Výsledek a řešení uvidíš až po odevzdání."}
          </p>
        </div>
        <div className="mm-karta p-5 flex flex-col gap-3">
          {(simulace ? [
            ["✏️", "Připrav si papír, tužku a klid na 70 minut. Kalkulačka u přijímaček povolená není."],
            ["📝", "Počítáš na papír, do appky píšeš výsledky. U některých úloh vybíráš z A–E, ANO a NE nebo přiřazuješ."],
            ["📐", "Dvě úlohy narýsuješ pravítkem a kružítkem přímo v appce."],
            ["🔢", "Úlohy jdou přeskakovat. Čísla nahoře ukazují, co už máš vyplněné."],
            ["📋", "Přehled vzorců máš celou dobu po ruce, stejně jako u přijímaček."],
            ["🧮", "Za špatnou odpověď se nic neodečítá, proto vždycky něco zkus."],
            ["⏸️", "Test jde přerušit a dokončit později. Čas se zastaví a po návratu běží dál."],
          ] : [
            ["📝", "Úlohy 1–6 a 14: napíšeš jen výsledek. Některé mají dvě části, třeba 1.1 a 1.2."],
            ["📐", "Úloha 7: rýsování pravítkem a kružítkem přímo v appce."],
            ["✅", "Úloha 8: rozhodneš, jestli tvrzení platí (ANO, NE)."],
            ["🔤", "Úlohy 9–12: vybereš jednu odpověď z A–E. Úloha 13: přiřadíš odpovědi z nabídky A–F."],
            ["🧮", "Body dostaneš i za část úlohy. Za špatnou odpověď se nic neodečítá."],
            ["⏸️", "Test jde přerušit a dokončit později. Čas se zastaví a po návratu běží dál."],
            ["✏️", "Připrav si papír a tužku na výpočty, kalkulačka u přijímaček není povolená."],
          ]).map(([ikona, text]) => (
            <div key={text} className="flex items-start gap-3">
              <span className="text-lg shrink-0">{ikona}</span>
              <p className="text-sm text-slate-700">{text}</p>
            </div>
          ))}
        </div>
        {posledni && <p className="text-sm text-center text-slate-500" data-testid="cvicny-test-5-posledni">Naposledy: {posledni.body} z {posledni.max} bodů ({posledni.date.split("-").reverse().map(Number).join(". ")})</p>}
        {posledni && <PosledniRozbor klic={klicRozboru(n)} onClick={() => {
          const r = nactiRozpracovany(n, klicRozboru(n));
          if (!r?.ulohy.length) return;
          setUlohy(r.ulohy); setOdpovedi(r.odpovedi); setVyprselo(false); setMinule(nactiHistorii(n.historie)[1] ?? null); setFaze("vysledky");
          window.scrollTo({ top: 0 });
        }} />}
        {zamceno && !premiumNacita ? <DalsiVPremium /> : (
          <button onClick={() => spustit()} disabled={zamceno} className="mm-tlacitko w-full py-4 font-black rounded-2xl text-lg disabled:opacity-50" style={simulace ? { background: "#F5A623", color: NAVY } : { background: "linear-gradient(135deg, #0D1B3E 0%, #2E6DA4 100%)", color: "#fff" }} data-testid="cvicny-test-5-start">
            {simulace ? "Začít, 70 minut" : "Spustit test (70 minut) →"}
          </button>
        )}
        {simulace && !isPremium && !premiumNacita && !zamceno && <p className="text-center text-sm" style={{ color: "var(--text-secondary)" }} data-testid="simulace-zdarma">První simulace je zdarma, další jsou v Premium.</p>}
        <Link href="/testy" className="block text-center text-sm text-slate-400 hover:text-slate-600">← Zpět na testy</Link>
      </div>
    );
  }

  // ── VÝSLEDKY ──
  if (faze === "vysledky") {
    const v = vyhodnotTest5(ulohy, odpovedi);
    const pct = v.max ? Math.round((v.body / v.max) * 100) : 0;
    const chybne = casti.filter(({ c }) => bodyCasti(c, odpovedi[c.ex.id]) < c.body);
    // Kde uteklo nejvíc bodů (při shodě téma s horším podílem, okruhy jsou seřazené podle podílu)
    const nejslabsi = v.okruhy.filter((o) => o.body < o.max).sort((a, b) => (b.max - b.body) - (a.max - a.body))[0];
    const dostupny = nejslabsi && !isTopicLocked(nejslabsi.tema, isPremium);
    return (
      <div className="flex flex-col gap-5 max-w-2xl mx-auto w-full" data-testid="cvicny-test-5-vysledky">
        <div className="rounded-2xl p-7 text-center text-white" style={{ background: "linear-gradient(135deg, #0D1B3E 0%, #2E6DA4 100%)" }}>
          <p className="text-5xl mb-2">{pct >= 80 ? "🏆" : pct >= 50 ? "💪" : "📚"}</p>
          <p className="text-5xl font-black" data-testid="cvicny-test-5-body">{v.body} <span className="text-2xl">z {v.max}</span></p>
          <p className="text-lg font-bold mt-1">{bodu(v.body)} · {pct} %</p>
          {!kratky && minule && <p className="text-sm mt-2" style={{ color: "#D9E4F5" }} data-testid="vysledky-minule">Minule {minule.body} z {minule.max}. {v.body > minule.body ? `O ${v.body - minule.body} ${bodu(v.body - minule.body)} víc.` : v.body === minule.body ? "Stejně jako minule." : "Podívej se, kde body utekly."}</p>}
          {vyprselo && <p className="text-yellow-300 text-xs mt-2">⏱ Čas vypršel, test se odevzdal sám.</p>}
        </div>

        {!kratky && (
          <div className="mm-karta p-5">
            <p className="text-xs font-bold text-slate-500 uppercase tracking-wide mb-3">Body po úlohách</p>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {v.ulohy.map((u) => (
                <div key={u.cislo} className="rounded-xl px-3 py-2 flex items-center justify-between gap-2 text-sm" data-testid={`uloha-body-${u.cislo}`}
                  style={{ background: u.body === u.max ? "#f0fdf4" : u.body > 0 ? "#fffbeb" : "#fef2f2" }}>
                  <span className="leading-tight"><span className="font-black mr-1">{u.cislo}.</span><span className="text-slate-600">{u.nazev}</span></span>
                  <span className="font-black shrink-0" style={{ color: u.body === u.max ? "#16a34a" : u.body > 0 ? "#a16207" : "#dc2626" }}>{u.body}/{u.max}</span>
                </div>
              ))}
            </div>
          </div>
        )}

        <div className="mm-karta p-5" data-testid="vysledky-okruhy">
          <p className="text-xs font-bold text-slate-500 uppercase tracking-wide mb-4">{kratky || simulace ? "Body po tématech" : "Body po okruzích"}</p>
          <div className="flex flex-col gap-3">
            {v.okruhy.map((o) => {
              const p = Math.round((o.body / o.max) * 100);
              return (
                <div key={o.tema}>
                  <div className="flex items-center justify-between mb-1 text-sm">
                    <span className="font-semibold text-slate-700">{TEMA_LABELS[o.tema] ?? o.tema}</span>
                    <span className="text-xs font-bold text-slate-500">{o.body} z {o.max}</span>
                  </div>
                  <div className="h-2 rounded-full bg-slate-100 overflow-hidden">
                    <div className="h-full rounded-full" style={{ width: `${p}%`, background: vzhledTematu(o.tema).barva }} />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {nejslabsi && (
          <p className="text-sm text-center" style={{ color: "var(--text-secondary)" }} data-testid="vysledky-nejslabsi">
            Nejvíc bodů ti uteklo {kratky || simulace ? "v tématu" : "v okruhu"} <strong>{TEMA_LABELS[nejslabsi.tema] ?? nejslabsi.tema}</strong>. Projdi si řešení a pak pár úloh na trénink.
          </p>
        )}
        {nejslabsi && (dostupny ? (
          <Link href={`/trenink?tema=${nejslabsi.tema}`} className="mm-tlacitko block w-full py-3.5 text-center font-black text-white rounded-xl" style={{ background: NAVY }} data-testid="cvicny-test-5-procvicit">
            Trénovat {TEMA_LABELS[nejslabsi.tema] ?? nejslabsi.tema} →
          </Link>
        ) : (
          <Link href="/premium" className="block w-full py-3 text-center font-bold text-sm rounded-xl" style={{ background: "#fffbeb", color: "#92400e", border: "1px solid #fde68a" }}>
            Trénink tématu {TEMA_LABELS[nejslabsi.tema] ?? nejslabsi.tema} je v Premium →
          </Link>
        ))}

        {chybne.length > 0 && (
          <div className="mm-karta p-5 flex flex-col gap-4" data-testid="vysledky-reseni">
            <h2 className="text-sm font-bold" style={{ color: "var(--text-primary)" }}>Kde ti utekly body ({chybne.length})</h2>
            {chybne.map(({ c, oznaceni }) => <Rozbor key={c.ex.id} c={c} oznaceni={oznaceni} odpoved={odpovedi[c.ex.id]} postup={simulace && jePostup(Number(oznaceni.split(".")[0]))} />)}
          </div>
        )}

        <div className="flex flex-col gap-2">
          {kratky ? (
            <>
              <button onClick={() => spustit()} className="w-full py-2.5 rounded-xl border border-slate-200 text-slate-600 font-semibold text-sm hover:bg-slate-50 transition-colors" data-testid="kratky-znovu">🔄 Stejná témata, nové úlohy</button>
              <button onClick={() => { setFaze("uvod"); window.scrollTo({ top: 0 }); }} className="w-full py-2.5 rounded-xl border border-slate-200 text-slate-600 font-semibold text-sm hover:bg-slate-50 transition-colors" data-testid="kratky-jina-temata">Jiná 3 témata</button>
            </>
          ) : zamceno ? <DalsiVPremium /> : (
            <button onClick={() => spustit()} className="w-full py-2.5 rounded-xl border border-slate-200 text-slate-600 font-semibold text-sm hover:bg-slate-50 transition-colors" data-testid="novy-test">🔄 {simulace ? "Nová simulace" : "Nový test"}</button>
          )}
          <Link href="/testy" className="block text-center text-sm text-slate-400 hover:text-slate-600">← Zpět na testy</Link>
        </div>
      </div>
    );
  }

  // ── TEST ──
  const malo = zbyva < (rychly ? 2 : kratky ? 5 : 10) * 60, minuta = zbyva < 60;
  /** 0 = prázdná, 1 = zčásti, 2 = vyplněná */
  const stavUlohy = (u: UlohaTestu) => { const k = u.casti.filter((c) => jeVyplnena(c, odpovedi[c.ex.id])).length; return k === 0 ? 0 : k === u.casti.length ? 2 : 1; };
  const prazdne = ulohy.filter((u) => stavUlohy(u) !== 2).map((u) => u.cislo);
  const jdiNa = (c: number) => { setCislo(c); setVzorce(false); setDotaz(false); window.scrollTo({ top: 0 }); };
  return (
    <div className="flex flex-col gap-4 max-w-2xl mx-auto w-full" data-testid="cvicny-test-5-bezi">
      <div className="sticky top-0 z-30 rounded-2xl px-5 py-3 flex items-center justify-between gap-3"
        style={{ background: minuta ? "#fef2f2" : malo ? "#fff7ed" : NAVY, boxShadow: "0 2px 12px rgba(0,0,0,0.15)" }}>
        <div className="min-w-0">
          <p className="text-xs font-bold" style={{ color: minuta ? "#dc2626" : malo ? "#c2410c" : "rgba(255,255,255,0.6)" }}>
            {minuta ? "⚠️ Méně než minuta!" : malo ? "⏱ Zbývá málo času" : rychly ? "Test na 10 minut" : kratky ? "Cvičný test · 3 témata" : simulace ? "Simulace přijímaček" : "Celý test · 5. třída"}
          </p>
          <p className="text-sm font-semibold" style={{ color: minuta ? "#991b1b" : malo ? "#9a3412" : "rgba(255,255,255,0.75)" }} data-testid="cvicny-test-5-vyplneno">
            Vyplněno {kratky ? vyplneno : ulohy.length - prazdne.length} z {kratky ? casti.length : ulohy.length}
          </p>
        </div>
        <div className="text-3xl font-black font-mono" style={{ color: minuta ? "#dc2626" : malo ? "#ea580c" : "#fff" }} data-testid="cvicny-test-5-cas">{formatCas(zbyva)}</div>
      </div>

      {!kratky && (
        <nav className={`grid ${rychly ? "grid-cols-5" : "grid-cols-8"} gap-1.5`} aria-label="Úlohy testu" data-testid="cisla-uloh">
          {ulohy.map((u) => {
            const ted = u.cislo === cislo && !vzorce, s = stavUlohy(u);
            return (
              <button key={u.cislo} type="button" onClick={() => jdiNa(u.cislo)} aria-current={ted ? "step" : undefined} data-stav={s} data-testid={`cislo-${u.cislo}`}
                aria-label={`Úloha ${u.cislo}${s === 2 ? ", vyplněná" : s === 1 ? ", zčásti vyplněná" : ""}`}
                data-vybrano={ted ? "1" : undefined} className="test-volba h-11 rounded-xl text-sm font-extrabold"
                style={{ background: ted ? NAVY : s === 2 ? "#D9D7FB" : "#fff", color: ted ? "#fff" : s ? "#3F39AD" : NAVY, border: `2px solid ${ted ? NAVY : s ? "#A5A0F0" : "#E2E6F0"}` }}>
                {u.cislo}
              </button>
            );
          })}
        </nav>
      )}
      {vzorce && <PrehledVzorcu />}

      {ulohy.map((u) => (
        <section key={u.cislo} className={`flex-col gap-3 ${!kratky && (vzorce || u.cislo !== cislo) ? "hidden" : "flex"}`} data-testid={`uloha-${u.cislo}`}>
          <h2 className="text-sm font-black px-1" style={{ color: NAVY }}>
            Úloha {u.cislo} <span className="font-semibold text-slate-400">· {u.nazev} · {u.casti.reduce((s, c) => s + c.body, 0)} {bodu(u.casti.reduce((s, c) => s + c.body, 0))}</span>
          </h2>
          {u.casti.map((c, i) => (
            <CastVTestu key={c.ex.id} c={c} oznaceni={oznaceniCasti(u, i)} odpoved={odpovedi[c.ex.id]} zmena={(o) => zmena(c.ex.id, o)} />
          ))}
        </section>
      ))}

      {!kratky && (
        <div className={`flex gap-2 ${rychly ? "rychly-dole" : ""}`}>
          {rychly && <button type="button" onClick={() => jdiNa(cislo - 1)} disabled={cislo === 1} className="flex-1 min-h-12 rounded-2xl font-extrabold disabled:opacity-45" style={{ background: "#EBEAFE", color: "#312E81" }} data-testid="predchozi-uloha">Zpátky</button>}
          {rychly && cislo === ulohy.length && !dotaz && <button type="button" onClick={() => (prazdne.length ? setDotaz(true) : odevzdat(false))} className="mm-tlacitko flex-[1.6] min-h-12 rounded-2xl font-extrabold" style={{ background: "#F5A623", color: NAVY }} data-testid="cvicny-test-5-odevzdat">{prazdne.length ? `Odevzdat, ${prazdne.length} chybí` : "Odevzdat"}</button>}
          {simulace && <button type="button" onClick={() => { setVzorce((x) => !x); window.scrollTo({ top: 0 }); }} className="flex-1 min-h-12 rounded-2xl font-extrabold" style={{ background: "#EBEAFE", color: "#312E81" }} data-testid="vzorce">{vzorce ? "Zpět k úloze" : "Vzorce"}</button>}
          {!simulace && !rychly && cislo > 1 && <button type="button" onClick={() => jdiNa(cislo - 1)} className="flex-1 min-h-12 rounded-2xl font-extrabold" style={{ background: "#EBEAFE", color: "#312E81" }}>Předchozí</button>}
          {cislo < ulohy.length && <button type="button" onClick={() => jdiNa(cislo + 1)} className={`mm-tlacitko ${rychly ? "flex-[1.6]" : "flex-1"} min-h-12 rounded-2xl font-extrabold`} style={{ background: "#F5A623", color: NAVY }} data-testid="dalsi-uloha">{rychly ? "Další" : "Další úloha"}</button>}
        </div>
      )}
      {dotaz && prazdne.length > 0 ? (
        <div className="mm-karta p-4 flex flex-col gap-3" role="alert" data-testid="odevzdat-dotaz">
          <p className="text-sm" style={{ color: "var(--text-primary)" }}><b>{prazdne.length > 5 ? `Ještě ti chybí ${prazdne.length} úloh.` : `Ještě nemáš ${prazdne.length === 1 ? "celou úlohu" : "celé úlohy"} ${prazdne.join(", ")}.`}</b> Zbývá ti {Math.ceil(zbyva / 60)} min. Za špatnou odpověď se nic neodečítá.</p>
          <div className="flex gap-2">
            <button type="button" onClick={() => jdiNa(prazdne[0])} className="mm-tlacitko flex-1 min-h-12 rounded-2xl font-extrabold" style={{ background: "#F5A623", color: NAVY }}>Zpět k úloze {prazdne[0]}</button>
            <button type="button" onClick={() => odevzdat(false)} className="flex-1 min-h-12 rounded-2xl font-extrabold" style={{ background: "#EEF1F6", color: NAVY }} data-testid="odevzdat-i-tak">Odevzdat i tak</button>
          </div>
        </div>
      ) : rychly ? null : (
        <button onClick={() => (!kratky && prazdne.length ? setDotaz(true) : odevzdat(false))} className="mm-tlacitko w-full py-4 text-white font-black rounded-2xl text-base" style={{ background: "linear-gradient(135deg, #0D1B3E 0%, #2E6DA4 100%)" }} data-testid="cvicny-test-5-odevzdat">
          {!kratky || vyplneno === casti.length ? "Odevzdat test" : `Odevzdat (vyplněno ${vyplneno} z ${casti.length})`}
        </button>
      )}
      <Link href="/testy" className="block w-full py-2.5 rounded-xl border border-slate-200 text-center text-slate-600 font-semibold text-sm" data-testid="test-prerusit">
        ⏸️ Přerušit a dokončit později
      </Link>
      <p className="text-center text-xs text-slate-400">Čas běží jen při otevřeném testu. Až vyprší, test se sám odevzdá. Celkem {kratky || rychly ? maxBodu : TEST5_MAX_BODU} bodů.</p>
    </div>
  );
}
