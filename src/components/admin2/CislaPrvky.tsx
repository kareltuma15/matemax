import Link from "next/link";
import { Ikona } from "./Rada";
import { Info } from "./Prvky";
import { Mini } from "./Grafy";
import { OBDOBI_ANALYTIKY, type DnyAnalytiky } from "@/lib/admin2/analytika";
import type { CastCisel, OblastCisel } from "@/lib/admin2/cisla";

/** Prvky stránky Čísla: výběr období, řádek oblasti s křivkou a rozpad s pruhy (návrh schválený 30. 12. 2026). */
export function ObdobiCisel({ dni, cesta, demo }: { dni: DnyAnalytiky; cesta: string; demo: boolean }) {
  const odkaz = (d: string) => { const q = new URLSearchParams(); if (demo) q.set("demo", "1"); if (d !== "30") q.set("dni", d); return `${cesta}${q.toString() ? `?${q}` : ""}`; };
  return (
    <nav className="a2-cipy" aria-label="Období">
      {[...OBDOBI_ANALYTIKY].reverse().map(([k, n]) => <Link key={k} className="a2-cip" aria-current={String(dni) === k ? "true" : undefined} href={odkaz(k)} data-testid={`a2-cisla-obdobi-${k}`}>{n}</Link>)}
    </nav>
  );
}

/** Změna proti minulému období. U malých čísel (základ pod 20) se místo procent píše, kolik to bylo minule. */
export function ZmenaCisla({ o }: { o: OblastCisel }) {
  if (o.predchozi === null || o.hodnota === o.predchozi) return null;
  const nahoru = o.hodnota > o.predchozi, styl = { color: nahoru ? "var(--a-ok)" : "var(--a-spatne)" };
  const z = o.hodnota - o.predchozi;
  if (o.body) return <small style={styl}>{nahoru ? "+" : ""}{z} b.</small>;
  if (o.predchozi < 20) return <small style={{ color: "var(--a-tlum)" }}>minule {o.predchozi.toLocaleString("cs-CZ")}</small>;
  return <small style={styl}>{nahoru ? "+" : ""}{Math.round((z / o.predchozi) * 100)} %</small>;
}

export function RadekOblasti({ o, href }: { o: OblastCisel; href: string }) {
  return (
    <Link href={href} className="a2-rada a2-rada-cislo" data-testid={`a2-cislo-${o.klic}`}>
      <span className="a2-rada-ik"><Ikona n={o.ikona} /></span>
      <span style={{ minWidth: 0 }}>
        <span className="a2-s" style={{ fontWeight: 700 }}>{o.nazev}</span>
        <span className="vel">{o.text} <ZmenaCisla o={o} /></span>
        <span className="a2-s">{o.popis}</span>
      </span>
      {o.rada.some((x) => x.v > 0) ? <Mini rada={o.rada.map((x) => x.v)} /> : <span className="sip"><Ikona n="sipka" velikost={16} /></span>}
    </Link>
  );
}

export function Rozpad({ cast }: { cast: CastCisel }) {
  const max = cast.procenta ? 100 : Math.max(1, ...cast.radky.map((r) => r.hodnota));
  return (
    <section className="a2-karta" style={{ gap: 10 }}>
      <h2 className="a2-h3"><span>{cast.nazev}</span>{cast.info && <Info>{cast.info}</Info>}</h2>
      {!cast.radky.length && <span className="a2-s">Za tohle období zatím nic.</span>}
      {cast.radky.map((r) => (
        <div key={r.nazev} className="a2-tema">
          <span>{r.href ? <Link href={r.href} style={{ color: "var(--a-modra)" }}>{r.nazev}</Link> : r.nazev}{r.pozn && <span className="a2-s"> {r.pozn}</span>}</span>
          <b>{r.text}</b>
          <div className="a2-pruh"><span style={{ width: `${Math.min(100, Math.round((r.hodnota / max) * 100))}%` }} /></div>
        </div>
      ))}
    </section>
  );
}
