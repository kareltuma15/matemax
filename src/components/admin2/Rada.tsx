import Link from "next/link";

/** Řádek seznamu s ikonou, názvem a jednou větou, co je uvnitř (druhé kolo adminu, návrh 30. 12. 2026). */
const CESTY: Record<string, React.ReactNode> = {
  zpravy: <><rect x="3" y="5" width="18" height="14" rx="3" /><path d="M4 8l8 6 8-6" /></>,
  zaci: <><circle cx="9" cy="8" r="3.5" /><path d="M2.5 20c.5-4 3-6 6.5-6s6 2 6.5 6M16 5a3.5 3.5 0 0 1 0 6.5M18 14.5c2 .8 3.2 2.7 3.5 5.5" /></>,
  testy: <path d="M7 3h10v18H7zM10 8h4M10 12h4M10 16h2" />,
  cisla: <path d="M5 20v-7M12 20V5M19 20v-11" />,
  uceni: <path d="M3 9l9-4 9 4-9 4zM7 11v5c3 2 7 2 10 0v-5" />,
  hexik: <path d="M12 3l8 5v8l-8 5-8-5V8z" />,
  telefon: <><rect x="7" y="3" width="10" height="18" rx="2.5" /><path d="M11 18h2" /></>,
  cil: <><circle cx="12" cy="12" r="8" /><circle cx="12" cy="12" r="3" /></>,
  zamek: <><rect x="5" y="11" width="14" height="9" rx="2" /><path d="M8 11V8a4 4 0 0 1 8 0v3" /></>,
  zdravi: <path d="M3 12h4l3-7 4 14 3-7h4" />,
  cesta: <path d="M4 5h16l-6 8v6l-4 2v-8z" />,
  penize: <><rect x="3" y="6" width="18" height="12" rx="2" /><path d="M3 10h18M7 15h3" /></>,
  oko: <><path d="M2 12c3-5 6-7 10-7s7 2 10 7c-3 5-6 7-10 7s-7-2-10-7z" /><circle cx="12" cy="12" r="3" /></>,
  obsah: <path d="M5 4h11l3 3v13H5zM9 10h6M9 14h6" />,
  system: <><path d="M4 7h10M18 7h2M4 17h2M10 17h10" /><circle cx="16" cy="7" r="2" /><circle cx="8" cy="17" r="2" /></>,
  kalendar: <><rect x="4" y="5" width="16" height="16" rx="3" /><path d="M4 10h16M9 3v4M15 3v4" /></>,
  sipka: <path d="M9 5l7 7-7 7" />,
};
export type IkonaRady = keyof typeof CESTY;

export function Ikona({ n, velikost = 20 }: { n: string; velikost?: number }) {
  return <svg viewBox="0 0 24 24" width={velikost} height={velikost} fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{CESTY[n]}</svg>;
}

type Vnitrek = { ikona: string; nazev: React.ReactNode; popis?: React.ReactNode; vpravo?: React.ReactNode; ton?: "" | "ok" | "pozor" | "spatne" };

export function ObsahRady({ ikona, nazev, popis, vpravo, ton = "" }: Vnitrek) {
  return (
    <>
      <span className={`a2-rada-ik ${ton}`}><Ikona n={ikona} /></span>
      <span style={{ minWidth: 0 }}><b>{nazev}</b>{popis && <span className="a2-s">{popis}</span>}</span>
      <span className="v a2-s">{vpravo}<span className="sip"><Ikona n="sipka" velikost={16} /></span></span>
    </>
  );
}

export function Rada({ href, testid, ...v }: Vnitrek & { href: string; testid?: string }) {
  return <Link href={href} className="a2-rada" data-testid={testid}><ObsahRady {...v} /></Link>;
}

/** Řádek, který se rozbalí na místě. Otevřený zůstane i bez JavaScriptu (<details>). */
export function RadaRozbal({ children, id, otevreno, testid, ...v }: Vnitrek & { children: React.ReactNode; id?: string; otevreno?: boolean; testid?: string }) {
  return (
    <details className="a2-rozbal" id={id} open={otevreno} data-testid={testid}>
      <summary className="a2-rada"><ObsahRady {...v} /></summary>
      <div className="a2-rozbal-obsah">{children}</div>
    </details>
  );
}
