"use client";

import { useEffect, useRef, useState } from "react";
import { Ikona, vzhledTydne } from "./PlanCesty";
import { TERMIN, datumKratce, type Plan } from "@/lib/plan-prijimacky";
import HexikObrazek from "@/components/hexik/HexikObrazek";

const KROK = 104, NAHORE = 118;
const Y = (i: number) => NAHORE + i * KROK;
/** Poloha zastávky v procentech šířky. */
const X = (i: number) => 50 + 23.5 * Math.sin(i * 1.3 + 0.6);
const MESICE = ["Leden", "Únor", "Březen", "Duben", "Květen", "Červen", "Červenec", "Srpen", "Září", "Říjen", "Listopad", "Prosinec"];

function Strom({ jaro }: { jaro: boolean }) {
  return jaro ? (
    <svg width="40" height="50" viewBox="-20 -28 40 50"><path d="M0 0v18" stroke="#7A5230" strokeWidth="5" /><circle cy="-8" r="16" fill="#5BAE4A" /><circle cx="-6" cy="-12" r="3" fill="#fff" /><circle cx="6" cy="-5" r="3" fill="#FFD0E0" /></svg>
  ) : (
    <svg width="40" height="50" viewBox="-20 -28 40 50"><path d="M0-26L14 4H-14ZM0-12L18 18H-18Z" fill="#4E8C82" /><path d="M0-26L7-11L0-14L-7-11Z" fill="#fff" /></svg>
  );
}
function Kvetina({ barva }: { barva: string }) {
  return (
    <svg width="24" height="30" viewBox="-12 -12 24 30"><path d="M0 4v12" stroke="#3B7A24" strokeWidth="2.5" />{[0, 72, 144, 216, 288].map((u) => <circle key={u} r="4" cy="-5" transform={`rotate(${u})`} fill={barva} />)}<circle r="3" fill="#FFD34D" /></svg>
  );
}

/** Kde Hexík stál naposledy. Nový týden = při otevření přejde na další zastávku. */
function minulaZastavka(plan: Plan): number {
  const klic = `matemax-plan-hexik-${plan.trida}`, ted = plan.tydny[plan.ted];
  if (!ted) return plan.ted;
  try {
    const i = plan.tydny.findIndex((t) => t.od === localStorage.getItem(klic));
    localStorage.setItem(klic, ted.od);
    return i >= 0 && i < plan.ted ? i : plan.ted;
  } catch { return plan.ted; }
}

export default function MapaCesty({ plan, vybrany, onVyber, podoba, etapa }: { plan: Plan; vybrany: number; onVyber: (i: number) => void; podoba: string; etapa: number }) {
  const { tydny, ted } = plan, n = tydny.length;
  const vyska = Y(n) + 78;
  const [hexik, setHexik] = useState(() => minulaZastavka(plan));
  const zastavka = useRef<HTMLButtonElement | null>(null);

  // Otevřít rovnou u tohoto týdne a pak nechat Hexíka dojít
  useEffect(() => {
    if (ted > 1) zastavka.current?.scrollIntoView({ block: "center" });
    const t = setTimeout(() => setHexik(ted), 700);
    return () => clearTimeout(t);
  }, [ted]);

  const mesic = (i: number) => Number(tydny[i].od.slice(5, 7));
  const novyMesic = (i: number) => i === 0 || mesic(i) !== mesic(i - 1);
  const popisekVlevo = (i: number) => X(i) >= 38;
  const usek = (i: number) => { const a = i === n ? 50 : X(i), b = X(i - 1); return `C${b} ${Y(i - 1) + 56} ${a} ${Y(i) - 56} ${a} ${Y(i)}`; };
  const cela = `M${X(0)} ${Y(0)}${tydny.map((_, i) => usek(i + 1)).join("")}`;
  const usla = ted > 0 ? `M${X(0)} ${Y(0)}${Array.from({ length: ted }, (_, i) => usek(i + 1)).join("")}` : "";
  // Kdo si Pas koupí v březnu, začíná rovnou na jaře: z obrazu krajiny se ukáže jen zbývající část
  const zacatek = Math.min(0.8, Math.max(0, (Date.parse(tydny[0].od) - Date.parse("2027-01-01")) / (Date.parse(TERMIN[plan.trida]) - Date.parse("2027-01-01"))));
  const snih = tydny.filter((t) => t.od < "2027-02-08").length * KROK;

  return (
    <div className="pc pc-krajina pc-mapa -mx-4 lg:mx-0 lg:rounded-[22px]" style={{ height: vyska, backgroundSize: `100% ${Math.round(100 / (1 - zacatek))}%` }} data-testid="plan-mapa">
      {snih > 0 && Array.from({ length: 20 }, (_, i) => (
        <span key={i} className="pc-vlocka" style={{ left: `${(i * 17.9 + 3) % 98}%`, top: (i * 47) % Math.min(snih, 420), width: 4 + (i % 3) * 2, height: 4 + (i % 3) * 2, animationDelay: `${-i * 0.8}s` }} aria-hidden />
      ))}
      {tydny.map((t, i) => {
        const vlevo = X(i) > 50, x = vlevo ? 8 : 92, jaro = t.od >= "2027-02-22";
        // Pod strom téhle zastávky přijde popisek dalšího měsíce: na stejné straně by se překryly
        if (i + 1 < n && novyMesic(i + 1) && popisekVlevo(i + 1) === vlevo) return null;
        return (
          <span key={t.od} aria-hidden>
            <span className="pc-ozdoba" style={{ left: `${x}%`, top: Y(i) + 48 }}><Strom jaro={jaro} /></span>
            {t.od >= "2027-03-01" && <span className="pc-ozdoba" style={{ left: `${vlevo ? 19 : 81}%`, top: Y(i) + 62 }}><Kvetina barva={["#F277A6", "#fff", "#A78BFA"][i % 3]} /></span>}
          </span>
        );
      })}
      <svg className="pc-cara" viewBox={`0 0 100 ${vyska}`} preserveAspectRatio="none" aria-hidden>
        <path d={cela} stroke="#fff" strokeWidth="17" />
        <path d={cela} stroke="#9AA6C4" strokeWidth="3" strokeDasharray="2 11" />
        {usla && <path d={usla} stroke="#F5A623" strokeWidth="9" />}
      </svg>
      {tydny.map((t, i) => {
        return novyMesic(i) && <span key={t.od} className="pc-mesic" style={{ top: i === 0 ? 12 : Y(i) - 62, ...(popisekVlevo(i) ? { left: 12 } : { right: 12 }) }}>{MESICE[mesic(i) - 1]}</span>;
      })}
      <ol className="contents">
        {tydny.map((t, i) => {
          const v = vzhledTydne(t), x = X(i);
          return (
            <li key={t.od} className="contents">
              <button ref={i === ted ? zastavka : undefined} type="button" className="pc-zastavka" style={{ left: `${x}%`, top: Y(i), ["--b" as string]: v.barva }}
                aria-pressed={vybrany === i} aria-label={`${i + 1}. týden, ${datumKratce(t.od)} až ${datumKratce(t.do)}: ${v.nazev}${i === ted ? ", tento týden" : t.stav === "hotovy" ? ", splněno" : ""}`}
                data-hotovo={t.stav === "hotovy" || t.stav === "castecny" ? "" : undefined} data-testid={`plan-tyden-${i + 1}`} onClick={() => onVyber(i)}>
                <Ikona d={v.ikona} />
              </button>
              <span className="pc-popis" aria-hidden style={{ top: Y(i), ...(x < 50 ? { left: `calc(${x}% + 38px)` } : { right: `calc(${100 - x}% + 38px)`, textAlign: "right" }) }}>
                {v.nazev}<small>{datumKratce(t.od)} až {datumKratce(t.do)}</small>
              </span>
            </li>
          );
        })}
      </ol>
      {ted >= 0 && <span className="pc-hexik" style={{ left: `${X(hexik)}%`, top: Y(hexik) }} aria-hidden><span><HexikObrazek podoba={podoba} etapa={etapa} px={192} className="w-full h-full" /></span></span>}
      <div className="pc-cil" style={{ top: Y(n) }}>Přijímačky<br />{Number(TERMIN[plan.trida].slice(8))}. dubna</div>
    </div>
  );
}
