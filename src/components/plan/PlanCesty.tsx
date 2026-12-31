"use client";

/**
 * Plán do přijímaček (schválený návrh docs/pas-plan-2027-01): části společné pro Domov, stránku /plan a Premium.
 * KartaPlanu = hlavní karta na Domově s Pasem, UpoutavkaPlanu = barevná karta pro ty, kdo Pas nemají.
 */
import Link from "next/link";
import "./plan.css";
import { vzhledTematu } from "@/lib/barvy-temat";
import { dalsiKrok, nazevDruhu, nazevKroku, odkazKroku, tlacitkoKroku, type Plan, type Tyden } from "@/lib/plan-prijimacky";
import { BODY_TEMAT } from "@/lib/odhad-vypocet";
import { temaLabel } from "@/types";
import HexikObrazek from "@/components/hexik/HexikObrazek";
import RozehratOdkaz from "@/components/RozehratOdkaz";

const LIST = "M6 3h12v18H6ZM9 8h6M9 12h6M9 16h4";
const SRDCE = "M12 21C2 14 4 5 9 6c2 0 3 2 3 2s1-2 3-2c5-1 7 8-3 15Z";
const HODINY = "M12 3a9 9 0 1 0 0 18a9 9 0 0 0 0-18ZM12 7v5l3.5 2";

/** Název, barva a ikona týdne. */
export function vzhledTydne(t: Tyden): { nazev: string; barva: string; ikona: string } {
  if (t.stav === "volny") return { nazev: "Volný týden", barva: "#6B7490", ikona: HODINY };
  if (t.druh === "cely") return { nazev: nazevDruhu.cely, barva: "#44507A", ikona: LIST };
  if (t.druh === "lehky") return { nazev: nazevDruhu.lehky, barva: "#C2366B", ikona: SRDCE };
  return { nazev: temaLabel(t.tema!), ...vzhledTematu(t.tema!) };
}

export function IkonaTydne({ tyden, velikost = 44 }: { tyden: Tyden; velikost?: number }) {
  const { barva, ikona } = vzhledTydne(tyden);
  return (
    <span className="grid place-items-center rounded-2xl text-white shrink-0" style={{ background: barva, width: velikost, height: velikost }} aria-hidden>
      <Ikona d={ikona} />
    </span>
  );
}

export function Ikona({ d }: { d: string }) {
  return <svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d={d} /></svg>;
}

export function KrokyTydne({ tyden }: { tyden: Tyden }) {
  const dalsi = tyden.stav === "ted" ? dalsiKrok(tyden) : null;
  return (
    <div className="pc-kroky" data-pocet={tyden.kroky.length} data-testid="plan-kroky">
      {tyden.kroky.map((k, i) => (
        <span key={i} className="pc-krok" data-stav={k.hotovo ? "hotovo" : k === dalsi ? "dalsi" : "ceka"}>
          {k.hotovo && <><span aria-hidden>✓ </span><span className="sr-only">Hotovo: </span></>}{nazevKroku(k, tyden.druh)}
        </span>
      ))}
    </div>
  );
}

/** Barevný pásek celé cesty, jeden dílek = jeden týden. Budoucí týdny jsou světlejší. */
export function PasekPlanu({ plan }: { plan: Plan }) {
  return (
    <span className="pc-pasek" role="img" aria-label={`Cesta do přijímaček: ${plan.ted + 1}. týden z ${plan.tydny.length}`} data-testid="plan-pasek">
      {plan.tydny.map((t, i) => <i key={t.od} style={{ ["--b" as string]: vzhledTydne(t).barva }} data-ceka={i > plan.ted ? "" : undefined} data-ted={i === plan.ted ? "" : undefined} />)}
    </span>
  );
}

/** Proč je téma v plánu zrovna teď. `umi` = na kolik procent téma žákovi jde (null = zatím nevíme). */
export function duvodTydne(plan: Plan, t: Tyden, umi: number | null): string {
  if (t.stav === "volny") return "Tenhle týden zůstal volný. Plán se podle toho přeskládal.";
  if (t.druh === "cely") return "Celý test na 70 minut a k tomu témata, kde ještě jdou přidat body.";
  if (t.druh === "lehky") return "Už nic nového. Jen krátce, ať je hlava odpočatá.";
  const bodu = BODY_TEMAT[plan.trida][t.tema!];
  return `Za téma bývá ${bodu} ${bodu >= 5 ? "bodů" : "body"} z 50${umi === null ? "." : `, teď umíš asi ${umi}\u00a0%.`}`;
}

/** Co dál: další krok týdne, nebo klid, když je týden splněný. */
export function TlacitkoTydne({ tyden, dalsiTyden }: { tyden: Tyden; dalsiTyden?: Tyden }) {
  const k = dalsiKrok(tyden);
  if (k) {
    return (
      <Link href={odkazKroku(k)} className="block w-full py-3.5 px-3 rounded-2xl text-center text-base font-extrabold mm-tlacitko" style={{ background: "#F5A623", color: "#0D1B3E" }} data-testid="plan-start" data-track="plan-start">
        {tlacitkoKroku(k)}
      </Link>
    );
  }
  const navic = tyden.kroky.findLast((x) => x.tema);
  return (
    <div className="flex flex-col gap-2">
      <p className="rounded-2xl px-4 py-3 text-[15px] font-bold" style={{ background: "#E2F4E9", color: "#14753A" }} data-testid="plan-tyden-hotovy">
        ✓ Tento týden je splněný.{dalsiTyden ? ` V pondělí začíná: ${vzhledTydne(dalsiTyden).nazev}.` : ""}
      </p>
      {navic && <Link href={odkazKroku(navic)} className="text-center text-sm font-semibold mm-odkaz pc-odkaz py-2">Dát si trénink navíc</Link>}
    </div>
  );
}

/** Hlavní karta Domova s Pasem. */
export function KartaPlanu({ plan }: { plan: Plan }) {
  const t = plan.tydny[plan.ted];
  const v = vzhledTydne(t), k = dalsiKrok(t);
  return (
    <section className="mm-karta p-4 lg:p-6 flex flex-col gap-3.5" style={{ ["--tema-barva" as string]: v.barva, border: `2px solid ${v.barva}` }} aria-label="Plán do přijímaček" data-testid="domov-plan-cesty">
      <div className="flex items-center gap-3">
        <IkonaTydne tyden={t} velikost={56} />
        <div className="min-w-0">
          <p className="tema-text text-sm font-bold">Tvůj plán, týden {plan.ted + 1} z {plan.tydny.length}</p>
          <h2 className="text-[21px] lg:text-[26px] font-extrabold leading-tight" style={{ color: "#0D1B3E" }}>{v.nazev}</h2>
        </div>
      </div>
      <KrokyTydne tyden={t} />
      {k?.typ === "opakovani" && k.tema && t.druh === "tema" && <p className="text-sm pc-tlumeny">Teď krátký návrat k dřívějšímu tématu: {temaLabel(k.tema)}.</p>}
      <TlacitkoTydne tyden={t} dalsiTyden={plan.tydny[plan.ted + 1]} />
      {k?.tema && <RozehratOdkaz tema={k.tema} />}
      <PasekPlanu plan={plan} />
      <div className="flex flex-wrap justify-center lg:justify-start gap-x-6">
        <Link href="/plan" className="text-sm font-bold mm-odkaz pc-odkaz py-2.5" data-testid="plan-cela-cesta">Zobrazit celou cestu</Link>
        <Link href="/trenink" className="text-sm font-semibold mm-odkaz pc-odkaz py-2.5">Vybrat jiné téma</Link>
      </div>
    </section>
  );
}

/** Domov bez Pasu: plán už existuje, tento týden je vidět, zbytek cesty odemkne Pas. */
export function UpoutavkaPlanu({ plan }: { plan: Plan }) {
  const t = plan.tydny[plan.ted];
  return (
    <section className="pc-pruh-krajiny rounded-[20px] p-4 lg:p-6 flex flex-col gap-3" style={{ border: "2px solid #fff" }} data-testid="domov-plan-upoutavka">
      <div className="grid grid-cols-[minmax(0,1fr)_64px] lg:grid-cols-[minmax(0,1fr)_84px] gap-2 items-center">
        <div>
          <h2 className="text-xl lg:text-2xl font-extrabold leading-tight">Tvůj plán do přijímaček je připravený</h2>
          <p className="text-[15px] mt-1">Tento týden: <b>{vzhledTydne(t).nazev}</b>. Tady můžeš přidat body.</p>
        </div>
        <HexikObrazek podoba="klasik" etapa={3} px={192} className="w-full h-auto" />
      </div>
      <PasekPlanu plan={plan} />
      <p className="text-sm">Zbytek cesty odemkne Pas do přijímaček.</p>
      <Link href="/premium" className="w-full lg:w-auto lg:self-start lg:px-10 py-3.5 rounded-2xl text-center text-base font-extrabold mm-tlacitko text-white" style={{ background: "#1B2A5C" }} data-testid="plan-zobrazit-pas" data-track="plan-zobrazit-pas">
        Zobrazit Pas
      </Link>
    </section>
  );
}
