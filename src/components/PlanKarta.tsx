"use client";

import Link from "next/link";
import RozehratOdkaz from "@/components/RozehratOdkaz";
import { temaStyl } from "@/lib/barvy-temat";
import { dniDo, kratkeDatum } from "@/lib/doporuceni";
import { DAREK_NA_TEMA } from "@/lib/ochutnavka";
import { prikladuNaDnes, type PlanPoTestu, type PolozkaPlanu } from "@/lib/plan-po-testu";

const bodu = (n: number) => (n === 1 ? "bodu" : "bodů");
const prikladu = (n: number) => (n === 1 ? "příklad" : n >= 2 && n <= 4 ? "příklady" : "příkladů");

/**
 * Plán z testu nanečisto na Domově (mockup schválil Karel 14. 12. 2026, docs/plan-z-testu-2026-12).
 * Dokud je co trénovat, je to jediná hlavní akce: jedno téma, jedno tlačítko, pod ním postup celého plánu.
 * Když žákovi bez Premium dojdou příklady z dárku, zůstane jen přehled postupu a hlavní akcí je zase Dnešní trénink.
 */
export default function PlanKarta({ plan, polozky }: { plan: PlanPoTestu; polozky: PolozkaPlanu[] }) {
  const dnes = polozky.find((p) => !p.hotovo && !p.vycerpano);
  const { test, dalsi } = plan.doporuceni;
  const zbyvaDni = dalsi ? dniDo(dalsi) : null;
  const ztraty = dnes ? dnes.max - dnes.pts : 0;
  const nejvic = !!dnes && polozky.every((p) => p.k === dnes.k || p.max - p.pts < ztraty);
  const pocet = dnes ? prikladuNaDnes(dnes) : 0;

  return (
    <div className="mm-karta p-4 lg:p-6 flex flex-col gap-3" style={dnes ? { border: "2px solid #F5A623" } : undefined} data-testid="domov-plan" data-dnes={dnes?.k ?? ""}>
      <span className="text-xs font-extrabold uppercase tracking-wider" style={{ color: "#8A5200" }}>Tvůj plán z testu {kratkeDatum(test.d)}</span>
      {dnes ? (
        <>
          <div>
            <h2 className="text-[21px] lg:text-[26px] font-extrabold leading-tight" style={{ color: "#0D1B3E" }}>Dnes: {dnes.nazev}</h2>
            <p className="text-sm lg:text-base mt-1" style={{ color: "#5F6982" }}>
              V testu {dnes.pts} z {dnes.max} {bodu(dnes.max)}. {nejvic ? "Tady můžeš získat nejvíc." : "Tady můžeš přidat."}
            </p>
          </div>
          {dnes.darek !== null && (
            <span className="text-sm font-bold px-3 py-2 rounded-xl" style={{ background: "#FFF1DC", color: "#7A4A00" }} data-testid="domov-plan-darek">
              🎁 {dnes.darek >= DAREK_NA_TEMA ? `Prvních ${DAREK_NA_TEMA} příkladů máš po testu zdarma.` : `Zdarma ti zbývá ${dnes.darek} z ${DAREK_NA_TEMA} příkladů.`}
            </span>
          )}
          <Link href={`/trenink?plan=1&start=${dnes.k}`} className="w-full lg:w-auto lg:self-start lg:px-10 py-3.5 rounded-2xl text-center text-base font-extrabold mm-tlacitko" style={{ background: "#F5A623", color: "#0D1B3E" }} data-testid="domov-plan-start">
            {dnes.pribylo > 0 ? "Pokračovat" : "Začít"}, {pocet} {prikladu(pocet)}
          </Link>
          <RozehratOdkaz tema={dnes.k} plan />
        </>
      ) : (
        <p className="text-sm lg:text-base" style={{ color: "#33405F" }} data-testid="domov-plan-vycerpano">
          Příklady zdarma z tohohle plánu máš hotové. Další jsou v Premium.
        </p>
      )}

      <ul className="flex flex-col gap-2.5 mt-1">
        {polozky.map((p) => (
          <li key={p.k} className="grid grid-cols-[minmax(0,1fr)_auto] gap-x-3 gap-y-1 text-sm" style={{ ...temaStyl(p.k), color: "#0D1B3E" }} data-tema={p.k}>
            <span className={p.k === dnes?.k ? "font-extrabold" : ""}>{p.nazev}</span>
            <b className="tabular-nums whitespace-nowrap" style={p.hotovo ? { color: "#14753A" } : undefined}>{p.hotovo ? "✓ Splněno" : `${p.pribylo} z ${p.cil}`}</b>
            <span className="col-span-2 h-2 rounded-full overflow-hidden" style={{ background: "var(--tema-tint)" }}>
              <i className="block h-full rounded-full" style={{ width: `${Math.max(2, Math.min(100, (p.pribylo / p.cil) * 100))}%`, background: "var(--tema-barva)" }} />
            </span>
          </li>
        ))}
      </ul>

      {dnes && (
        <p className="text-sm" style={{ color: "#5F6982" }}>
          Plán splníš {polozky[0].cil} správnými odpověďmi {polozky.length > 1 ? "v každém tématu" : "v tomhle tématu"}.{dalsi && zbyvaDni !== null && zbyvaDni > 3 ? ` Další test je ${kratkeDatum(dalsi)}` : ""}
        </p>
      )}
      {zbyvaDni !== null && zbyvaDni >= 0 && zbyvaDni <= 3 && (
        <span className="text-sm font-bold px-3 py-2 rounded-xl" style={{ background: "#FFF6E5", color: "#7A4A00" }} data-testid="domov-plan-pripominka">
          {zbyvaDni === 0 ? "Dnes je další test nanečisto." : zbyvaDni === 1 ? "Zítra je další test nanečisto." : `Za ${zbyvaDni} dny je další test nanečisto.`}{dnes ? ` Zopakuj si hlavně ${dnes.nazev.toLowerCase()}.` : ""}
        </span>
      )}
      {dnes && <Link href="/trenink" className="text-center lg:text-left text-sm font-semibold mm-odkaz py-2" style={{ color: "#4741B8" }}>Vybrat jiné téma</Link>}
    </div>
  );
}
