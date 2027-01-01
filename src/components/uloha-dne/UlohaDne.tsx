"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import PracticeCard from "@/components/PracticeCard";
import MoznostiCard from "@/components/MoznostiCard";
import VicOdpovediCard from "@/components/VicOdpovediCard";
import ConstructionMarkCard from "@/components/ConstructionMarkCard";
import CekaniNaUlohy from "@/components/CekaniNaUlohy";
import HexikParta from "@/components/hexik/HexikParta";
import HexikObrazek from "@/components/hexik/HexikObrazek";
import TruhlaScena from "@/components/hexik/TruhlaScena";
import { maVicOdpovedi } from "@/data/druh-ulohy";
import { merFunkci } from "@/lib/analytics";
import { localDateStr } from "@/lib/date";
import { nastavRezim, ukonciRezim } from "@/lib/odpovedi-log";
import { aktualniSezona, etapaHexika, nasadOdmenu, nasazena, slotyHexika, upravSbirku, type VysledekTruhly } from "@/lib/sbirka";
import { useSbirka } from "@/lib/use-sbirka";
import { druhTruhlyTydne, jeHotovaUloha, KRYSTALY_ULOHA_DNE, nactiSeznamDne, nazevTruhlyTydne, otevriTruhluTydne, truhlaZaTyden, ulohaDne, type PolozkaDne } from "@/lib/uloha-dne";
import { dokonciUlohuDne } from "@/lib/uloha-dne-zapis";
import { ulohaPodleId, useUlohyTrid } from "@/lib/ulohy-tridy";
import { temaLabel, type DBExample, type Trida } from "@/types";
import TydenUloh from "./TydenUloh";
import { datumSlovy } from "./UlohaDneKarta";

const krystalu = (n: number) => (n === 1 ? "krystal" : n >= 2 && n <= 4 ? "krystaly" : "krystalů");

function Karta({ ex, onResult }: { ex: DBExample; onResult: (ok: boolean) => void }) {
  const spolecne = { example: ex, cardNumber: 1, total: 1 };
  if (ex.konstrukce_scena) return <ConstructionMarkCard {...spolecne} onResult={onResult} />;
  if (maVicOdpovedi(ex)) return <VicOdpovediCard {...spolecne} onResult={onResult} napovedaPoKrocich />;
  if (ex.moznosti?.length) return <MoznostiCard {...spolecne} onResult={onResult} napovedaPoKrocich />;
  return <PracticeCard {...spolecne} consecutiveCorrect={0} onResult={(ok) => onResult(ok)} napovedaPoKrocich />;
}

/** Stránka /uloha-dne: dnešní úloha stejnou kartou jako v tréninku (bez časovače), pak výsledek, týden a truhla. */
export default function UlohaDne({ trida }: { trida: Trida }) {
  const { hotovo: ulohyHotove, chyba } = useUlohyTrid([trida]);
  const { stav } = useSbirka();
  const [den] = useState(() => localDateStr()); // i po půlnoci dítě dokončí úlohu, kterou začalo
  const [seznam, setSeznam] = useState<PolozkaDne[] | null>(null);
  const [vysledek, setVysledek] = useState<{ ok: boolean; krystalu: number } | null>(null);
  const [truhla, setTruhla] = useState<{ v: VysledekTruhly | null } | null>(null);
  const zacatek = useRef(0);
  const nadpis = useRef<HTMLHeadingElement>(null);
  const [chybaSeznamu, setChybaSeznamu] = useState(false);

  useEffect(() => { nastavRezim("vyzva"); zacatek.current = Date.now(); return () => ukonciRezim(); }, []);
  useEffect(() => { let zruseno = false; nactiSeznamDne(trida).then((s) => { if (!zruseno) setSeznam(s); }).catch(() => { if (!zruseno) setChybaSeznamu(true); }); return () => { zruseno = true; }; }, [trida]);
  useEffect(() => { if (vysledek) { nadpis.current?.focus({ preventScroll: true }); window.scrollTo({ top: 0 }); } }, [vysledek]);

  const ex = seznam && ulohyHotove ? ulohaPodleId(ulohaDne(seznam, den).id) : undefined;
  const onResult = useCallback((ok: boolean) => {
    if (!ex) return;
    const sekund = Math.min(3600, Math.max(1, Math.round((Date.now() - zacatek.current) / 1000)));
    setVysledek({ ok, krystalu: dokonciUlohuDne(ex, den, ok, sekund) });
    merFunkci("uloha_dne");
  }, [ex, den]);

  if (!seznam || !ulohyHotove) return <CekaniNaUlohy chyba={chyba || chybaSeznamu} />;
  if (!ex) return <CekaniNaUlohy chyba />;
  const podoba = nasazena(stav, trida, "podoba").klic, etapa = etapaHexika(stav.maxOdhad[trida]);

  if (!vysledek && !jeHotovaUloha(stav, den)) {
    return (
      <div className="flex flex-col gap-4" data-testid="uloha-dne" data-uloha={ex.id}>
        <div className="flex items-start justify-between gap-3">
          <div>
            <h1 className="text-2xl font-extrabold leading-tight" style={{ color: "var(--text-primary)" }}>Úloha dne</h1>
            <p className="text-sm" style={{ color: "var(--text-secondary)" }}>{datumSlovy(den)}, {temaLabel(ex.tema)}</p>
          </div>
          <span className="shrink-0 rounded-full px-3 py-1.5 text-sm font-bold flex items-center gap-1.5" style={{ background: "#EBEAFE", color: "#413BB3" }}><i className="hx-krystal" aria-hidden="true" /> {KRYSTALY_ULOHA_DNE} krystalů</span>
        </div>
        <div><HexikParta trida={trida} /><Karta ex={ex} onResult={onResult} /></div>
      </div>
    );
  }

  const zitra = ulohaDne(seznam, localDateStr(new Date(new Date(den + "T12:00:00").getTime() + 86_400_000)));
  const ceka = truhlaZaTyden(stav, den);
  const hlavni = "mm-tlacitko w-full py-3.5 rounded-2xl text-center text-base font-extrabold";
  return (
    <div className="flex flex-col gap-4" data-testid="uloha-dne-hotovo">
      <div className="rounded-[26px] px-5 pt-6 pb-5 flex flex-col items-center text-center text-white" style={{ background: "radial-gradient(circle at 50% 30%,#33399A,#14184C 70%)" }}>
        <HexikObrazek podoba={podoba} etapa={etapa} className="w-36 h-36 object-contain" />
        <h1 ref={nadpis} tabIndex={-1} className="text-[26px] font-extrabold leading-tight outline-none">
          {!vysledek ? "Dnešní úlohu máš hotovou" : vysledek.ok ? "Úloha dne vyřešena!" : "Dnes to nevyšlo, den se ale počítá"}
        </h1>
        {vysledek && (
          <p className="mt-1 text-base" style={{ color: "#D9D8FE" }} data-testid="uloha-dne-vysledek">
            {vysledek.krystalu > 0 ? <><b className="text-white">+{vysledek.krystalu} {krystalu(vysledek.krystalu)}</b> pro Hexíka</> : vysledek.ok ? "S celým řešením jsou krystaly až příště." : "Zítra přijde další a zkusíme to znovu."}
          </p>
        )}
      </div>
      <div className="mm-karta p-4 flex flex-col gap-3">
        <TydenUloh stav={stav} den={den} />
        {ceka && (
          <button type="button" className={hlavni} style={{ background: "#F5A623", color: "#0D1B3E" }} data-testid="uloha-dne-truhla"
            onClick={() => { merFunkci("truhla"); setTruhla({ v: upravSbirku((s) => otevriTruhluTydne(s, trida, den)) }); }}>
            Otevřít truhlu
          </button>
        )}
      </div>
      <div className="mm-karta p-4">
        <b style={{ color: "#0D1B3E" }}>Zítra tě čeká</b>
        <p className="text-sm" style={{ color: "#5F6982" }}>Úloha z tématu {temaLabel(zitra.tema)}.</p>
      </div>
      <Link href="/trenink" className={hlavni} style={ceka ? { background: "#fff", color: "#0D1B3E", border: "1.5px solid #CBD3E6" } : { background: "#5B55D6", color: "#fff" }} data-testid="uloha-dne-trenink">Pokračovat v tréninku</Link>
      <Link href="/" className="text-center text-sm font-semibold py-2 mm-odkaz" style={{ color: "#4741B8" }}>Zpět na Domů</Link>

      {truhla && (
        <TruhlaScena druh={druhTruhlyTydne(den)} nazev={nazevTruhlyTydne(den)} podnadpis="Za pět úloh dne v týdnu" sezona={aktualniSezona(den)?.id ?? null}
          vysledek={truhla.v} podoba={podoba} etapa={etapa} sloty={slotyHexika(stav, trida)}
          onNasadit={() => { const id = truhla.v?.odmena?.id; if (id) upravSbirku((s) => nasadOdmenu(s, id)); }} onZavrit={() => setTruhla(null)} />
      )}
    </div>
  );
}
