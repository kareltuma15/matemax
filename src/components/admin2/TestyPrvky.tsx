"use client";

import { useEffect, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { useToast } from "./Toast";
import { CENA_ONLINE, FOTKY_MINUT, ODKAZ_ZKOUSKY, PSANI_MINUT, TISK_MINUT, ZKOUSKA_KONEC, chybaTerminu, chybaZkousky, posledniZacatek, type NovyTermin } from "@/lib/admin2/testy-termin";
import { nastavWeb, otevriZkousku, posliArch, smazTermin, stahniZadani, zalozTermin, zkontrolujSpojeni, type Vysledek } from "@/app/(admin)/admin/novy/testy/akce";

function useAkce() {
  const toast = useToast();
  const [pracuji, start] = useTransition();
  const proved = (fn: () => Promise<Vysledek>, potom?: (v: Vysledek) => void) => start(async () => {
    try { const v = await fn(); toast({ text: v.zprava }); potom?.(v); }
    catch { toast({ text: "Nepovedlo se, zkus to znovu." }); }
  });
  return { pracuji, proved };
}

/** Tlačítko a okno pro nový online test. Hodnoty jsou předvyplněné, vzniká vždy skrytě. */
export function NovyTerminTestu({ den, dnes, popisek, hlavni = true }: { den: string; dnes: string; popisek: string; hlavni?: boolean }) {
  const [okno, setOkno] = useState(false);
  const [n, setN] = useState<NovyTermin>({ tridy: [5, 9], den, od: "10:00", do: "20:00", cena: CENA_ONLINE });
  const [cena, setCena] = useState(String(CENA_ONLINE));
  const [chyba, setChyba] = useState<string | null>(null);
  const { pracuji, proved } = useAkce();
  const posledni = posledniZacatek(n.do);
  const uprav = (x: Partial<NovyTermin>) => { setN({ ...n, ...x }); setChyba(null); };
  useEffect(() => {
    if (!okno) return;
    const k = (e: KeyboardEvent) => { if (e.key === "Escape") setOkno(false); };
    document.addEventListener("keydown", k);
    return () => document.removeEventListener("keydown", k);
  }, [okno]);

  const odesli = () => {
    const novy = { ...n, cena: cena.trim() === "" ? NaN : Number(cena) };
    const ch = chybaTerminu(novy, dnes);
    if (ch) { setChyba(ch); return; }
    proved(() => zalozTermin(novy), (v) => { if (v.ok) setOkno(false); else setChyba(v.zprava); });
  };

  return (
    <>
      <button type="button" className={`a2-btn${hlavni ? "" : " a2-sek"}`} onClick={() => setOkno(true)} data-testid="a2-test-novy">{popisek}</button>
      {okno && (
        <>
          <div className="a2-okno-zavoj" onClick={() => setOkno(false)} />
          <div className="a2-okno" role="dialog" aria-modal="true" aria-label="Nový online test" data-testid="a2-test-okno">
            <b className="a2-t">Nový online test</b>
            <div className="a2-cipy" role="group" aria-label="Třída">
              {([["Obě třídy", [5, 9]], ["5. třída", [5]], ["9. třída", [9]]] as [string, (5 | 9)[]][]).map(([t, v]) => (
                <button key={t} type="button" className="a2-cip" aria-pressed={n.tridy.join() === v.join()} onClick={() => uprav({ tridy: v })}>{t}</button>
              ))}
            </div>
            <label className="a2-pole">Den<input type="date" value={n.den} min={dnes} onChange={(e) => uprav({ den: e.target.value })} data-testid="a2-test-den" /></label>
            <div className="a2-pole2">
              <label className="a2-pole">Začít jde od<input type="time" value={n.od} onChange={(e) => uprav({ od: e.target.value })} data-testid="a2-test-od" /></label>
              <label className="a2-pole">Psaní končí v<input type="time" value={n.do} onChange={(e) => uprav({ do: e.target.value })} data-testid="a2-test-do" /></label>
            </div>
            <label className="a2-pole">Cena za třídu (Kč)<input type="number" inputMode="numeric" min={0} value={cena} onChange={(e) => { setCena(e.target.value); setChyba(null); }} data-testid="a2-test-cena" /></label>
            <div className="a2-zaver" data-testid="a2-test-souhrn">
              {TISK_MINUT} minut na tisk, {PSANI_MINUT} minut psaní a {FOTKY_MINUT} minut na fotky.{posledni && <> <b>Poslední chvíle na začátek: {posledni}.</b></>}
            </div>
            {chyba && <span role="alert" style={{ color: "var(--a-spatne)", fontWeight: 700, fontSize: 14 }}>{chyba}</span>}
            <button type="button" className="a2-btn" disabled={pracuji} onClick={odesli} data-testid="a2-test-zalozit">{pracuji ? "Zakládám…" : "Založit skrytě"}</button>
            <button type="button" className="a2-btn a2-sek" onClick={() => setOkno(false)}>Zrušit</button>
            <span className="a2-s">Na webu se neobjeví, dokud ho sám neukážeš.</span>
          </div>
        </>
      )}
    </>
  );
}

/** Generálka: otevřít do zvoleného dne, nebo u běžící změnit konec a zkopírovat odkaz pro děti. */
export function Zkouska({ den, dnes, bezi }: { den: string; dnes: string; bezi: boolean }) {
  const [upravuji, setUpravuji] = useState(false);
  const [d, setD] = useState(den);
  const [chyba, setChyba] = useState<string | null>(null);
  const toast = useToast();
  const { pracuji, proved } = useAkce();
  const odesli = () => {
    const ch = chybaZkousky(d, Date.now());
    if (ch) { setChyba(ch); return; }
    proved(() => otevriZkousku(d), (v) => { if (v.ok) setUpravuji(false); else setChyba(v.zprava); });
  };
  return (
    <>
      {bezi && (
        <>
          <div className="a2-bublina" style={{ fontFamily: "ui-monospace, monospace", fontSize: 12, wordBreak: "break-all" }} data-testid="a2-zkouska-odkaz">{ODKAZ_ZKOUSKY}</div>
          <span className="a2-s">Dítě se nejdřív přihlásí do MateMaxu a pak otevře tenhle odkaz. Ukáže se mu zkouška pro jeho třídu.</span>
        </>
      )}
      {(!bezi || upravuji) && (
        <label className="a2-pole">Otevřená do (konec ve {ZKOUSKA_KONEC})<input type="date" value={d} min={dnes} onChange={(e) => { setD(e.target.value); setChyba(null); }} data-testid="a2-zkouska-den" /></label>
      )}
      {chyba && <span role="alert" style={{ color: "var(--a-spatne)", fontWeight: 700, fontSize: 14 }}>{chyba}</span>}
      <div className="a2-tlacitka">
        {bezi && !upravuji && <button type="button" className="a2-btn" onClick={async () => { try { await navigator.clipboard.writeText(ODKAZ_ZKOUSKY); toast({ text: "Odkaz je zkopírovaný." }); } catch { toast({ text: "Zkopíruj odkaz ručně z rámečku." }); } }} data-testid="a2-zkouska-kopie">Zkopírovat odkaz</button>}
        {bezi && !upravuji && <button type="button" className="a2-btn a2-sek" onClick={() => setUpravuji(true)} data-testid="a2-zkouska-zmenit">Změnit konec</button>}
        {(!bezi || upravuji) && <button type="button" className={`a2-btn${bezi ? "" : " a2-sek"}`} disabled={pracuji} onClick={odesli} data-testid="a2-zkouska-otevrit">{pracuji ? "Otevírám…" : bezi ? "Uložit konec" : "Otevřít zkoušku"}</button>}
        {upravuji && <button type="button" className="a2-btn a2-sek" onClick={() => { setUpravuji(false); setChyba(null); }}>Zrušit</button>}
      </div>
    </>
  );
}

/** Ukázat na webu / skrýt, stáhnout zadání, smazat. Ukázání a smazání chtějí potvrzení. */
export function AkceTerminu({ id, naWebu, probehl, papir, zkouska, zadani, lzeSmazat, veta }: { id: string; naWebu: boolean; probehl: boolean; papir: boolean; zkouska: boolean; zadani: boolean; lzeSmazat: boolean; veta: string }) {
  const [ptam, setPtam] = useState<null | "web" | "smazat">(null);
  const [kontroly, setKontroly] = useState<string | null>(null);
  const router = useRouter();
  const { pracuji, proved } = useAkce();
  if (ptam) {
    const web = ptam === "web";
    return (
      <div className="a2-zaver" style={{ display: "flex", flexDirection: "column", gap: 10 }} data-testid="a2-test-potvrzeni">
        <span>{web ? <><b>Ukázat na webu?</b> Rodiče termín uvidí a můžou se přihlásit a zaplatit. {veta}</> : <><b>Smazat termín?</b> Nejde to vrátit.</>}</span>
        <span className="a2-tlacitka">
          <button type="button" className={`a2-btn${web ? "" : " a2-cervene"}`} disabled={pracuji} data-testid="a2-test-ano"
            onClick={() => proved(() => (web ? nastavWeb(id, true) : smazTermin(id)), (v) => { setPtam(null); if (!web && v.ok) router.push("/admin/novy/testy"); })}>{web ? "Ukázat na webu" : "Smazat"}</button>
          <button type="button" className="a2-btn a2-sek" onClick={() => setPtam(null)}>Zpět</button>
        </span>
      </div>
    );
  }
  return (
    <>
      <div className="a2-tlacitka">
        {!naWebu && !probehl && !zkouska && <button type="button" className="a2-btn" disabled={pracuji} onClick={() => setPtam("web")} data-testid="a2-test-web">Ukázat na webu</button>}
        {naWebu && !probehl && <button type="button" className="a2-btn a2-sek" disabled={pracuji} onClick={() => proved(() => nastavWeb(id, false))} data-testid="a2-test-skryt">Skrýt z webu</button>}
        {papir && !probehl && <button type="button" className="a2-btn a2-sek" disabled={pracuji} onClick={() => proved(() => stahniZadani(id))} data-testid="a2-test-stahnout">{zadani ? "Stáhnout zadání znovu" : "Stáhnout zadání teď"}</button>}
        {zkouska && <button type="button" className="a2-btn a2-sek" disabled={pracuji} onClick={() => proved(() => zkontrolujSpojeni(id), (v) => setKontroly(v.zprava))}>Zkontrolovat spojení</button>}
        {lzeSmazat && <button type="button" className="a2-btn a2-sek" disabled={pracuji} onClick={() => setPtam("smazat")} data-testid="a2-test-smazat">Smazat</button>}
      </div>
      {kontroly && <div className="a2-bublina">{kontroly}</div>}
    </>
  );
}

export function PoslatArch({ id }: { id: string }) {
  const { pracuji, proved } = useAkce();
  return <button type="button" className="a2-btn a2-sek a2-male" disabled={pracuji} onClick={() => proved(() => posliArch(id))}>{pracuji ? "Posílám…" : "Poslat hned"}</button>;
}

/** V den testu se stránka každou minutu obnoví sama. */
export function Obnovuj() {
  const router = useRouter();
  useEffect(() => { const t = setInterval(() => { if (!document.hidden) router.refresh(); }, 60_000); return () => clearInterval(t); }, [router]);
  return null;
}
