"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { supabase } from "@/lib/supabase";
import { usePremium } from "@/lib/premium";
import { useTrida } from "@/lib/trida";
import { useSbirka } from "@/lib/use-sbirka";
import { etapaHexika, nasazena } from "@/lib/sbirka";
import { localDateStr } from "@/lib/date";
import { nactiVyvoj } from "@/lib/odhad-bodu";
import { obnovZTestu } from "@/lib/odhad-test";
import type { Odhad } from "@/lib/odhad-vypocet";
import { TEMPA, dniDoTerminu, planJesteBezi } from "@/lib/plan-prijimacky";
import { nahledPlanu, usePlanPrijimacky } from "@/lib/plan-ucet";
import { prodejPasu } from "@/lib/pas";
import MapaCesty from "@/components/plan/MapaCesty";
import { IkonaTydne, KrokyTydne, TlacitkoTydne, UpoutavkaPlanu, duvodTydne, vzhledTydne } from "@/components/plan/PlanCesty";

/** Plán do přijímaček: celá cesta po týdnech. Jen s Pasem (Karel 31. 12. 2026), bez něj jen upoutávka. */
export default function PlanStranka() {
  const { pasDo, loading } = usePremium();
  const { trida, ready } = useTrida();
  const { stav: sbirka } = useSbirka();
  const [uid, setUid] = useState<string | null | undefined>(undefined);
  const [odhad, setOdhad] = useState<Odhad>();
  const [vybrany, setVybrany] = useState<number | null>(null);
  const [dlouho, setDlouho] = useState(false);
  const dnes = localDateStr();

  useEffect(() => {
    if (!supabase) { setUid(null); return; } // eslint-disable-line react-hooks/set-state-in-effect
    void supabase.auth.getSession().then(({ data }) => setUid(data.session?.user.id ?? null));
    const t = setTimeout(() => setDlouho(true), 8000);
    return () => clearTimeout(t);
  }, []);
  useEffect(() => {
    if (!uid || !ready) return;
    let zruseno = false;
    const nacti = () => { if (!zruseno) setOdhad(nactiVyvoj(trida).odhad); };
    nacti();
    void obnovZTestu(uid, trida).then(nacti);
    window.addEventListener("matemax-progress-update", nacti);
    return () => { zruseno = true; window.removeEventListener("matemax-progress-update", nacti); };
  }, [uid, ready, trida]);

  const { plan, zmenTempo } = usePlanPrijimacky({ uid, trida, aktivni: !!pasDo && ready, odhad });

  if (uid === null) return <Zprava text="Plán do přijímaček uvidíš po přihlášení." odkaz="/prihlaseni?next=/plan" tlacitko="Přihlásit se" />;
  if (ready && !planJesteBezi(trida, dnes)) return <Zprava text="Plán končí přijímačkami. Trénovat můžeš dál, všechna témata máš po ruce." odkaz="/trenink" tlacitko="Otevřít trénink" />;
  if (!loading && uid && odhad && !pasDo) {
    return prodejPasu()
      ? <div className="max-w-xl mx-auto flex flex-col gap-4"><UpoutavkaPlanu plan={nahledPlanu(trida, odhad)} /></div>
      : <Zprava text="Plán do přijímaček je součást Pasu, ten už se neprodává." odkaz="/trenink" tlacitko="Otevřít trénink" />;
  }
  if (!plan) {
    return dlouho
      ? <Zprava text="Plán se nepodařilo načíst. Zkontroluj připojení a zkus to znovu." odkaz="/" tlacitko="Zpět na Domů" />
      : <div className="skeleton rounded-[22px]" style={{ height: 520 }} aria-label="Načítám plán" />;
  }

  const i = vybrany ?? plan.ted, t = plan.tydny[i], ted = plan.tydny[plan.ted];
  const o = odhad?.temata.find((x) => x.tema === t.tema);
  const umi = o && !odhad?.bezDat ? Math.round((o.body / o.max) * 100) : null;

  return (
    <div className="-mt-8 lg:mt-0 lg:grid lg:grid-cols-[minmax(0,1fr)_360px] lg:gap-6 lg:items-start pb-[210px] lg:pb-0" data-testid="plan-stranka">
      <div className="lg:col-start-1">
        <header className="-mx-4 lg:mx-0 px-4 lg:px-6 py-3.5 lg:mb-4 lg:rounded-[20px] grid grid-cols-[minmax(0,1fr)_auto] gap-3 items-center text-white" style={{ background: "#0d1b3e" }}>
          <div>
            <h1 className="text-lg lg:text-2xl font-extrabold leading-tight">Plán do přijímaček</h1>
            <p className="text-[13px] lg:text-sm" style={{ color: "#D9D8FE" }}>Týden {plan.ted + 1} z {plan.tydny.length}</p>
          </div>
          <p className="text-right leading-tight"><b className="text-[26px] lg:text-[32px] leading-none tabular-nums">{dniDoTerminu(trida, dnes)}</b><br /><span className="text-[13px]" style={{ color: "#D9D8FE" }}>dní zbývá</span></p>
        </header>
        <MapaCesty key={trida} plan={plan} vybrany={i} onVyber={setVybrany} podoba={nasazena(sbirka, trida, "podoba").klic} etapa={etapaHexika(sbirka.maxOdhad[trida])} />
        <Tempo tempo={plan.tempo} onZmena={zmenTempo} className="mt-4 lg:hidden" />
      </div>
      <aside className="lg:sticky lg:top-6 lg:flex lg:flex-col lg:gap-4 lg:col-start-2 lg:row-start-1">
        <section className="pc-panel flex flex-col gap-3" aria-live="polite" aria-label="Vybraný týden" data-testid="plan-panel">
          <div className="flex items-center gap-3">
            <IkonaTydne tyden={t} />
            <div className="min-w-0">
              <h2 className="text-lg lg:text-xl font-extrabold leading-tight" style={{ color: "#0D1B3E" }}>{vzhledTydne(t).nazev}</h2>
              <p className="text-sm leading-snug pc-tlumeny">{duvodTydne(plan, t, umi)}</p>
            </div>
          </div>
          {t.kroky.length > 0 && t.stav !== "volny" && <KrokyTydne tyden={t} />}
          {i === plan.ted
            ? <TlacitkoTydne tyden={ted} dalsiTyden={plan.tydny[plan.ted + 1]} />
            : <button type="button" onClick={() => setVybrany(null)} className="min-h-11 text-center text-[15px] font-bold mm-odkaz pc-odkaz">Zpět na tento týden</button>}
        </section>
        <Tempo tempo={plan.tempo} onZmena={zmenTempo} className="hidden lg:block" />
      </aside>
    </div>
  );
}

function Tempo({ tempo, onZmena, className }: { tempo: number; onZmena: (n: 3 | 4 | 5) => void; className: string }) {
  return (
    <section className={`mm-karta p-4 lg:p-5 ${className}`}>
      <h2 className="text-base font-extrabold" style={{ color: "#0D1B3E" }}>Kolikrát týdně chceš trénovat?</h2>
      <div className="grid grid-cols-3 gap-2 mt-2.5" role="group" aria-label="Počet tréninků týdně" data-testid="plan-tempo">
        {TEMPA.map((n) => (
          <button key={n} type="button" aria-pressed={n === tempo} onClick={() => onZmena(n)} className="min-h-12 rounded-2xl text-base font-extrabold press-scale" style={n === tempo ? { background: "#5B55D6", color: "#fff" } : { background: "#EBEAFE", color: "#4741B8" }}>{n}×</button>
        ))}
      </div>
      <p className="text-sm mt-2.5 pc-tlumeny">Jeden trénink má 5 příkladů a trvá asi 7 minut. Změnit to můžeš kdykoli. Když nějaký týden vynecháš, plán se sám přeskládá.</p>
    </section>
  );
}

function Zprava({ text, odkaz, tlacitko }: { text: string; odkaz: string; tlacitko: string }) {
  return (
    <div className="mm-karta p-6 max-w-xl mx-auto flex flex-col gap-4" data-testid="plan-zprava">
      <h1 className="text-xl font-extrabold" style={{ color: "#0D1B3E" }}>Plán do přijímaček</h1>
      <p className="pc-tlumeny">{text}</p>
      <Link href={odkaz} className="w-full py-3.5 rounded-2xl text-center text-base font-extrabold mm-tlacitko" style={{ background: "#F5A623", color: "#0D1B3E" }}>{tlacitko}</Link>
    </div>
  );
}
