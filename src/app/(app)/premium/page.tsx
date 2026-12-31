"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";
import { usePremium } from "@/lib/premium";
import { useTrida } from "@/lib/trida";
import { mer } from "@/components/Mereni";
import { PasekPlanu } from "@/components/plan/PlanCesty";
import { planJesteBezi, sestavPlan } from "@/lib/plan-prijimacky";
import { nahledPlanu } from "@/lib/plan-ucet";
import { nactiVyvoj } from "@/lib/odhad-bodu";
import { localDateStr } from "@/lib/date";
import { PAS_DO_TEXT, cenaPasu, dniDoKonce, prodejPasu, usporaPasu, MESICNE_KC } from "@/lib/pas";

/**
 * Premium = proč se vyplatí. Rozdělené na Pro tebe a Pro rodiče, ať důvod koupit vidí žák i rodič,
 * srovnání Zdarma / Premium v jedné tabulce a cena hned u tlačítka. Sem vedou všechny Premium karty.
 * Ceny jen z ověřených faktů (Premium 99 Kč měsíčně). Vedle měsíčního Pas do přijímaček (jednou platbou do 30. 4. 2027,
 * cena podle data koupě, lib/pas): předvybraný, dokud se prodává (mockup schválený 30. 11. 2026).
 */
export default function PremiumPage() {
  const router = useRouter();
  const { isPremium, pasDo, mesicne } = usePremium();
  const { trida, ready } = useTrida();
  const [stav, setStav] = useState<"idle" | "loading" | "error">("idle");
  const [chyba, setChyba] = useState<string | null>(null);
  const [ted] = useState(() => new Date());
  const pasNaProdej = prodejPasu(ted);
  const cena = cenaPasu(ted);
  const uspora = usporaPasu(ted);
  const [plan, setPlan] = useState<"pas" | "mesicne">(() => (prodejPasu() ? "pas" : "mesicne"));
  useEffect(() => { mer("premium_viewed"); }, []);

  // Plán do přijímaček má jen Pas (Karel 31. 12. 2026); pásek podle toho, co žákovi jde, bez dat obecný
  const nahled = useMemo(() => {
    if (!ready || !pasNaProdej || !planJesteBezi(trida, localDateStr())) return null;
    const { odhad } = nactiVyvoj(trida);
    return odhad.bezDat ? sestavPlan({ trida, ulozeny: null, temata: [], radky: [], dnes: localDateStr() }) : nahledPlanu(trida, odhad);
  }, [ready, pasNaProdej, trida]);

  async function zaplatit(co: "pas" | "mesicne" = plan) {
    if (!supabase) { router.push("/registrace?next=/premium"); return; }
    const { data } = await supabase.auth.getSession();
    if (!data.session) { router.push("/prihlaseni?next=/premium"); return; }
    setStav("loading");
    setChyba(null);
    mer("checkout_started", { plan: co });
    try {
      const res = await fetch(co === "pas" ? "/api/stripe/pas-checkout" : "/api/stripe/create-checkout", { method: "POST", headers: { Authorization: `Bearer ${data.session.access_token}` } });
      const j = await res.json().catch(() => ({}));
      if (!res.ok) { setChyba(j.error ?? null); throw new Error("checkout"); }
      window.location.href = j.url;
    } catch {
      setStav("error");
    }
  }

  if (!ready) return null;
  const g5 = trida === 5;
  const vse = g5 ? "Všech 8 okruhů" : "Všech 9 témat";
  const radky: [string, boolean][] = [
    [vse, false],
    [g5 ? "3 okruhy na vyzkoušení" : "3 témata na vyzkoušení", true],
    ["Testové příklady ve všech tématech", false],
    ["Týdenní report pro rodiče", false],
    ["XP, streak a odznaky", true],
    ["Všechny odznaky a výzvy", false],
  ];
  const karta = "bg-white rounded-[18px] p-4 flex flex-col gap-1.5";

  return (
    <div className="flex flex-col gap-3.5 max-w-xl mx-auto w-full" data-testid="premium">
      <button type="button" onClick={() => router.back()} className="self-start text-sm font-bold" style={{ color: "#5F6982" }}>← Zpět</button>

      <div className="rounded-[20px] p-4 flex flex-col gap-2.5 text-white" style={{ background: "linear-gradient(160deg, #1B2A5C, #0D1B3E)" }}>
        <span className="self-start text-[11px] font-extrabold px-2 py-0.5 rounded-full" style={{ background: "#F5A623", color: "#0D1B3E" }}>MateMax Premium</span>
        <h1 className="text-[23px] font-extrabold leading-tight">Celá příprava na přijímačky v jedné appce</h1>
        <span className="text-[13px]" style={{ color: "#D9D8FE" }}>{pasNaProdej ? `Pas do přijímaček ${cena} Kč jednou, nebo ${MESICNE_KC} Kč měsíčně` : `${MESICNE_KC} Kč měsíčně`}</span>
      </div>

      <span className="text-xs font-extrabold uppercase tracking-wider mt-1" style={{ color: "#8A93AA" }}>Pro tebe</span>
      <div className={karta} style={{ border: "1px solid #E4E6EF" }}>
        <b style={{ color: "#0D1B3E" }}>📚 {vse}</b>
        <span className="text-sm" style={{ color: "#5F6982" }}>
          {g5 ? "Všechny úlohy ve všech okruzích" : "Přes 1 200 úloh ve stylu CERMAT"}, každé téma rozdělené na dovednosti.
        </span>
      </div>
      <div className={karta} style={{ border: "1px solid #E4E6EF" }}>
        <b style={{ color: "#0D1B3E" }}>🎯 Testové příklady jako u přijímaček</b>
        <span className="text-sm" style={{ color: "#5F6982" }}>V každém tématu úlohy ve stylu CERMAT: úvaha, obrázky, výběr A–E.</span>
      </div>
      <div className={karta} style={{ border: "1px solid #E4E6EF" }}>
        <b style={{ color: "#0D1B3E" }}>📈 Přehled, kolik bodů bys teď získal</b>
        <span className="text-sm" style={{ color: "#5F6982" }}>Odhad bodů u přijímaček ze všech témat a kde se ti trénink vyplatí nejvíc.</span>
      </div>

      <span className="text-xs font-extrabold uppercase tracking-wider mt-1" style={{ color: "#8A93AA" }}>Pro rodiče</span>
      <div className={karta} style={{ border: "1px solid #E4E6EF" }}>
        <b style={{ color: "#0D1B3E" }}>📧 Report každé pondělí</b>
        <span className="text-sm" style={{ color: "#5F6982" }}>Kolik dítě vyřešilo, kde má mezery a co procvičit dál. Bez zkoušení u večeře.</span>
      </div>

      <table className="w-full text-sm bg-white rounded-[16px] overflow-hidden" style={{ borderCollapse: "collapse" }} data-testid="srovnani">
        <thead>
          <tr className="text-xs" style={{ color: "#5F6982" }}>
            <th className="text-left p-2.5" />
            <th className="p-2.5 w-[70px]">Zdarma</th>
            <th className="p-2.5 w-[70px]">Premium</th>
          </tr>
        </thead>
        <tbody>
          {radky.map(([nazev, zdarma]) => (
            <tr key={nazev} style={{ borderTop: "1px solid #E4E6EF" }}>
              <td className="p-2.5" style={{ color: "#0D1B3E" }}>{nazev}</td>
              <td className="p-2.5 text-center font-extrabold" style={{ color: zdarma ? "#14753A" : "#A0A8BD" }} aria-label={zdarma ? "ano" : "ne"}>{zdarma ? "✓" : "–"}</td>
              <td className="p-2.5 text-center font-extrabold" style={{ color: "#14753A" }} aria-label="ano">✓</td>
            </tr>
          ))}
        </tbody>
      </table>

      {isPremium && pasDo ? (
        <div className="rounded-2xl p-4 flex flex-col gap-1" style={{ background: "#E2F4E9", color: "#14753A" }} data-testid="pas-aktivni">
          <b className="text-base">Pas do přijímaček ✓</b>
          <span className="text-sm">Platí do {PAS_DO_TEXT}, ještě {dniDoKonce(pasDo, ted)} dní. Nic se neprodlužuje, nic nemusíš rušit.</span>
          {nahled && <Link href="/plan" className="text-sm font-extrabold underline underline-offset-2 py-1.5" data-testid="pas-plan-odkaz">Otevřít plán do přijímaček</Link>}
        </div>
      ) : isPremium ? (
        <div className="flex flex-col gap-2">
          <div className="w-full py-3.5 rounded-2xl text-center text-base font-extrabold" style={{ background: "#E2F4E9", color: "#14753A" }}>Premium máš aktivní ✓</div>
          {mesicne && pasNaProdej && (
            <div className="rounded-[18px] p-4 flex flex-col gap-1.5 relative" style={{ border: "2px solid #A66300", background: "#FFFBF3" }} data-testid="pas-prechod">
              <span className="absolute -top-2.5 right-3 text-[11px] font-extrabold px-2 py-0.5 rounded-full text-white" style={{ background: "#A66300" }}>do přijímaček</span>
              <b style={{ color: "#0D1B3E" }}>Přejít na Pas do přijímaček</b>
              <span className="text-[22px] font-extrabold" style={{ color: "#0D1B3E" }}>{cena} Kč <small className="text-xs font-bold" style={{ color: "#5F6982" }}>jednou platbou</small></span>
              <span className="text-sm" style={{ color: "#5F6982" }}>Měsíční předplatné se samo zruší ke konci zaplaceného měsíce, už se nic dalšího neplatí. Premium poběží bez přerušení do {PAS_DO_TEXT}.{nahled ? " Navíc dostaneš plán do přijímaček týden po týdnu." : ""}</span>
              <button type="button" onClick={() => zaplatit("pas")} disabled={stav === "loading"} className="mt-1 w-full py-3 rounded-2xl text-base font-extrabold press-scale disabled:opacity-70" style={{ background: "#F5A623", color: "#0D1B3E" }}>
                {stav === "loading" ? "Otevírám platbu…" : `Přejít na pas · ${cena} Kč`}
              </button>
            </div>
          )}
          <Link href="/cenik" className="text-center text-sm font-semibold" style={{ color: "#4741B8" }}>Spravovat předplatné</Link>
        </div>
      ) : (
        <div className="flex flex-col gap-3" data-testid="premium-plany">
          {pasNaProdej && (
            <>
              <span className="text-xs font-extrabold uppercase tracking-wider mt-1" style={{ color: "#8A93AA" }}>Vyber si</span>
              <button type="button" onClick={() => setPlan("pas")} aria-pressed={plan === "pas"} className="text-left rounded-[18px] p-4 flex flex-col gap-1 relative" style={{ border: `2px solid ${plan === "pas" ? "#A66300" : "#E4E6EF"}`, background: plan === "pas" ? "#FFFBF3" : "#fff" }} data-testid="plan-pas">
                <span className="absolute -top-2.5 right-3 text-[11px] font-extrabold px-2 py-0.5 rounded-full text-white" style={{ background: "#A66300" }}>do přijímaček</span>
                <b style={{ color: "#0D1B3E" }}>Pas do přijímaček</b>
                <span className="text-[22px] font-extrabold" style={{ color: "#0D1B3E" }}>{cena} Kč <small className="text-xs font-bold" style={{ color: "#5F6982" }}>jednou platbou</small></span>
                {nahled && (
                  <span className="pc-pruh-krajiny block rounded-[14px] px-3 py-2.5 my-1.5" data-testid="pas-plan">
                    <span className="block font-extrabold text-[15px]">Plán do přijímaček jen v Pasu</span>
                    <span className="block my-2"><PasekPlanu plan={nahled} /></span>
                    <span className="block text-sm leading-snug">Každý týden víš, co trénovat. Plán se mění podle tebe.</span>
                  </span>
                )}
                <span className="text-sm" style={{ color: "#5F6982" }}>{nahled ? "Pondělní e-mail rodičům je s plánem. " : ""}Platí do {PAS_DO_TEXT}. Nic se neprodlužuje.</span>
                {uspora && <span className="text-sm" style={{ color: "#5F6982" }} data-testid="pas-uspora">Měsíčně by to do konce dubna bylo {uspora.mesicu} × {MESICNE_KC} Kč = {uspora.mesicne} Kč.</span>}
              </button>
              <button type="button" onClick={() => setPlan("mesicne")} aria-pressed={plan === "mesicne"} className="text-left rounded-[18px] p-4 flex flex-col gap-1" style={{ border: `2px solid ${plan === "mesicne" ? "#A66300" : "#E4E6EF"}`, background: plan === "mesicne" ? "#FFFBF3" : "#fff" }} data-testid="plan-mesicne">
                <b style={{ color: "#0D1B3E" }}>Měsíčně</b>
                <span className="text-[22px] font-extrabold" style={{ color: "#0D1B3E" }}>{MESICNE_KC} Kč <small className="text-xs font-bold" style={{ color: "#5F6982" }}>/ měsíc</small></span>
                <span className="text-sm" style={{ color: "#5F6982" }}>{nahled ? "Bez plánu do přijímaček. " : ""}Platí se každý měsíc, zrušit jde kdykoli.</span>
              </button>
            </>
          )}
          <button
            type="button"
            onClick={() => zaplatit()}
            disabled={stav === "loading"}
            className="w-full py-3.5 rounded-2xl text-base font-extrabold press-scale disabled:opacity-70"
            style={{ background: "#F5A623", color: "#0D1B3E" }}
            data-testid="premium-zaplatit"
          >
            {stav === "loading" ? "Otevírám platbu…" : plan === "pas" && pasNaProdej ? `Pokračovat k platbě · ${cena} Kč` : `Pokračovat k platbě · ${MESICNE_KC} Kč/měs.`}
          </button>
        </div>
      )}
      {stav === "error" && <p className="text-sm text-center" style={{ color: "#B4232F" }}>{chyba ?? "Platbu se nepodařilo otevřít. Zkus to prosím za chvíli."}</p>}
      <p className="text-[13px] text-center" style={{ color: "#5F6982" }}>Platba kartou přes Stripe. Pokrok ti zůstane i po skončení Premium.</p>
    </div>
  );
}
