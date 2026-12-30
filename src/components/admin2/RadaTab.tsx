"use client";

import { useEffect } from "react";
import Link, { useLinkStatus } from "next/link";
import { ObsahRady } from "./Rada";

function Stav({ children }: { children: React.ReactNode }) {
  const { pending } = useLinkStatus();
  return <span className="a2-rada" style={{ opacity: pending ? 0.5 : 1 }}>{children}</span>;
}

/**
 * Řádek karty žáka, který se rozbalí na místě. Obsah načte server až po klepnutí (adresa ?tab=…),
 * takže se nic nečte zbytečně a starší odkazy na záložky fungují dál.
 */
export function RadaTab({ klic, otevreno, zaklad, ikona, nazev, popis, ton, children }: { klic: string; otevreno: boolean; zaklad: string; ikona: string; nazev: string; popis?: string; ton?: "" | "ok" | "pozor" | "spatne"; children?: React.ReactNode }) {
  return (
    <div className={otevreno ? "a2-otevreno" : undefined} id={`k-${klic}`} data-testid={`a2-rada-${klic}`}>
      <Link href={otevreno ? zaklad : `${zaklad}?tab=${klic}`} scroll={false} prefetch={false} aria-expanded={otevreno} style={{ display: "block" }}>
        <Stav><ObsahRady ikona={ikona} nazev={nazev} popis={popis} ton={ton} /></Stav>
      </Link>
      {otevreno && <div className="a2-rozbal-obsah">{children}</div>}
    </div>
  );
}

/** Odkaz odjinud (?tab=zpravy) po otevření karty sjede na rozbalený řádek. */
export function SjedNa({ klic }: { klic: string | null }) {
  useEffect(() => { if (klic) document.getElementById(`k-${klic}`)?.scrollIntoView({ block: "start" }); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  return null;
}
