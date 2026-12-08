"use client";

import { useMemo, useState } from "react";

/**
 * Tabulka s řazením klepnutím na záhlaví sloupce (styl Wixu, mockup 8. 12. 2026). Server pošle buňky už vykreslené (z)
 * a hodnotu pro řazení (v); prázdné hodnoty jdou vždy na konec. První sloupec drží při posouvání do strany.
 */
export interface SloupecTabulky { klic: string; nazev: string; cislo?: boolean; /** první klepnutí řadí sestupně (u čísel výchozí) */ sestupne?: boolean; titulek?: string }
export interface BunkaTabulky { v: number | string | null; z: React.ReactNode }
export interface RadekTabulky { id: string; bunky: Record<string, BunkaTabulky> }

export default function TabulkaRazeni({ sloupce, radky, vychozi, testid, minSirka = 720, popis }: {
  sloupce: SloupecTabulky[]; radky: RadekTabulky[]; vychozi?: { klic: string; sestupne: boolean }; testid?: string; minSirka?: number; popis: string;
}) {
  const [razeni, setRazeni] = useState(vychozi ?? null);
  const serazene = useMemo(() => {
    if (!razeni) return radky;
    return [...radky].sort((a, b) => {
      const x = a.bunky[razeni.klic]?.v ?? null, y = b.bunky[razeni.klic]?.v ?? null;
      if (x === null && y === null) return 0;
      if (x === null) return 1;
      if (y === null) return -1;
      const r = typeof x === "string" && typeof y === "string" ? x.localeCompare(y, "cs") : x < y ? -1 : x > y ? 1 : 0;
      return razeni.sestupne ? -r : r;
    });
  }, [radky, razeni]);
  const serad = (s: SloupecTabulky) => setRazeni((r) => (r?.klic === s.klic ? { klic: s.klic, sestupne: !r.sestupne } : { klic: s.klic, sestupne: s.sestupne ?? !!s.cislo }));

  return (
    <div className="a2-karta a2-tabzaku a2-tabr" data-testid={testid}>
      <table style={{ minWidth: minSirka }} aria-label={popis}>
        <thead>
          <tr>
            {sloupce.map((s, i) => (
              <th key={s.klic} scope="col" className={[i === 0 ? "lepi1" : "", s.cislo ? "c" : ""].join(" ").trim() || undefined} aria-sort={razeni?.klic === s.klic ? (razeni.sestupne ? "descending" : "ascending") : undefined} title={s.titulek}>
                <button type="button" onClick={() => serad(s)} data-testid={`${testid ?? "a2-tabr"}-razeni-${s.klic}`}>{s.nazev}{razeni?.klic === s.klic ? (razeni.sestupne ? " ▾" : " ▴") : ""}</button>
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {serazene.map((r) => (
            <tr key={r.id} data-testid={`${testid ?? "a2-tabr"}-radek`}>
              {sloupce.map((s, i) => <td key={s.klic} className={[i === 0 ? "lepi1" : "", s.cislo ? "c" : ""].join(" ").trim() || undefined}>{r.bunky[s.klic]?.z ?? "–"}</td>)}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
