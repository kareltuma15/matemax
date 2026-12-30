"use client";

/**
 * Testová místnost pro online test na papír (12. 12. 2026, mockup schválený 30. 11.).
 * Začít → 15 min tisk → 70 min psaní na papír → fotky archu (15 min) → MateMax je pošle do Vyhodnocení.
 */
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { supabase } from "@/lib/supabase";
import type { PapirRoomData } from "@/lib/online-test-papir-room";
import { hodnoceniDo, nahranoStran, POMUCKY, type ArchSoubor } from "@/lib/online-test-papir";
import { FotkaChyba, pripravSoubor } from "@/lib/online-test-foto";

const NAVY = "#0D1B3E", BLUE = "#2E6DA4", GOLD = "#A66300", CREAM = "#FDF0DA";

const cas = (iso: string | number) => new Date(iso).toLocaleTimeString("cs-CZ", { hour: "2-digit", minute: "2-digit", timeZone: "Europe/Prague" });
const den = (iso: string) => new Date(iso).toLocaleDateString("cs-CZ", { weekday: "long", day: "numeric", month: "numeric", timeZone: "Europe/Prague" });

/** Čas, u vícedenního okna (zkouška) i s datem. */
const kdy = (iso: string, oknoOd: string) => {
  const d = (x: string) => new Date(x).toLocaleDateString("cs-CZ", { day: "numeric", month: "numeric", timeZone: "Europe/Prague" });
  return d(iso) === d(oknoOd) ? cas(iso) : `${d(iso)} ${cas(iso)}`;
};

function mmss(ms: number) {
  const d = Math.max(0, ms);
  const h = Math.floor(d / 3_600_000), m = Math.floor((d % 3_600_000) / 60_000), s = Math.floor((d % 60_000) / 1000);
  const p = (n: number) => String(n).padStart(2, "0");
  return h > 0 ? `${h}:${p(m)}:${p(s)}` : `${p(m)}:${p(s)}`;
}

function Odpocet({ do: cil, ted, popis, varovani = 10 }: { do: number; ted: number; popis: string; varovani?: number }) {
  const zbyva = cil - ted;
  const malo = zbyva <= varovani * 60_000;
  return (
    <div className="rounded-2xl p-5 text-center" style={{ background: malo ? "#fef2f2" : "#f0f6fc", border: `2px solid ${malo ? "#fca5a5" : "#bfd6ec"}` }} data-testid="papir-odpocet">
      <div className="text-5xl font-black tabular-nums" style={{ color: malo ? "#dc2626" : NAVY }}>{mmss(zbyva)}</div>
      <div className="text-sm font-bold mt-1" style={{ color: malo ? "#dc2626" : "#475569" }}>{popis}</div>
    </div>
  );
}

const Karta = ({ children, styl }: { children: React.ReactNode; styl?: React.CSSProperties }) => (
  <div className="rounded-2xl p-5 flex flex-col gap-3" style={{ background: "#fff", border: "1px solid #e2e8f0", ...styl }}>{children}</div>
);

const Pozn = ({ children, tone = "info" }: { children: React.ReactNode; tone?: "info" | "warn" | "ok" }) => {
  const s = tone === "warn" ? { background: "#fff7ed", color: "#9a3412", border: "1px solid #fed7aa" }
    : tone === "ok" ? { background: "#f0fdf4", color: "#166534", border: "1px solid #bbf7d0" }
    : { background: "#eff6ff", color: "#1e3a8a", border: "1px solid #bfdbfe" };
  return <div className="rounded-xl px-4 py-3 text-sm" style={s}>{children}</div>;
};

function Pdf({ href, nazev, popis }: { href: string | null; nazev: string; popis: string }) {
  if (!href) return <Pozn tone="warn">{nazev}: odkaz se nepodařilo připravit. Obnov stránku.</Pozn>;
  return (
    <a href={href} target="_blank" rel="noopener noreferrer" className="mm-klik rounded-xl p-3 flex items-center gap-3" style={{ border: "1px solid #e2e8f0", background: "#f8fafc" }} data-testid={`papir-pdf-${nazev === "Zadání" ? "zadani" : "arch"}`}>
      <span className="rounded-lg px-2 py-1.5 text-xs font-black text-white" style={{ background: "#dc2626" }}>PDF</span>
      <span className="flex-1 min-w-0"><b className="block text-sm" style={{ color: NAVY }}>{nazev}</b><span className="text-xs" style={{ color: "#64748b" }}>{popis}</span></span>
      <span className="text-sm font-bold" style={{ color: BLUE }}>Stáhnout</span>
    </a>
  );
}

const Tlacitko = ({ children, onClick, disabled, tone = "blue", testid }: { children: React.ReactNode; onClick?: () => void; disabled?: boolean; tone?: "blue" | "gold" | "ghost"; testid?: string }) => {
  const s = tone === "gold" ? { background: "#F5A623", color: NAVY } : tone === "ghost" ? { background: "#fff", color: BLUE, border: `1.5px solid ${BLUE}` } : { background: BLUE, color: "#fff" };
  return <button type="button" onClick={onClick} disabled={disabled} className="mm-klik rounded-xl px-4 py-3 text-base font-extrabold disabled:opacity-40 w-full" style={s} data-testid={testid}>{children}</button>;
};

export default function PapirRoom({ data, reload }: { data: PapirRoomData; reload: () => Promise<void> }) {
  // Hodiny podle serveru (rozdíl proti hodinám v telefonu se dopočítá v efektu)
  const offset = useRef(0);
  const [ted, setTed] = useState(() => Date.parse(data.serverNow));
  const [potvrdit, setPotvrdit] = useState<null | "zacit" | "dopsano">(null);
  const [pracuji, setPracuji] = useState(false);
  const [chyba, setChyba] = useState<string | null>(null);
  const [lepsiFotka, setLepsiFotka] = useState(false);

  useEffect(() => { offset.current = Date.parse(data.serverNow) - Date.now(); }, [data.serverNow]);
  useEffect(() => { const t = setInterval(() => setTed(Date.now() + offset.current), 1000); return () => clearInterval(t); }, []);

  // Při přechodu fáze (otevření okna, konec tisku, konec psaní) načíst znovu ze serveru
  const hranice = data.faze === "pred" ? Date.parse(data.oknoOd)
    : data.faze === "tisk" ? Date.parse(data.psaniOd!)
    : data.faze === "psani" ? Date.parse(data.psaniKonec!)
    : data.faze === "otevreno" ? Date.parse(data.posledniStart) + 1000 : null;
  const prekroceno = hranice != null && ted >= hranice;
  useEffect(() => { if (prekroceno) void reload(); }, [prekroceno, reload]);

  async function akce(a: "zacit" | "psat" | "dopsano") {
    if (!supabase || pracuji) return;
    setPracuji(true); setChyba(null);
    try {
      const { data: s } = await supabase.auth.getSession();
      const res = await fetch(`/api/testy/${data.id}/papir`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${s.session?.access_token ?? ""}` },
        body: JSON.stringify({ akce: a }),
      });
      const j = await res.json().catch(() => ({}));
      if (!res.ok) setChyba(j.error ?? "Něco se nepovedlo, zkus to znovu.");
      setPotvrdit(null);
      await reload();
    } catch {
      setChyba("Nepodařilo se spojit se serverem. Zkontroluj internet a zkus to znovu.");
    } finally {
      setPracuji(false);
    }
  }

  const strany = data.archStran ?? 4;
  const f = data.faze;

  return (
    <div className="flex flex-col gap-4" data-testid="papir-mistnost" data-faze={f}>
      <div className="rounded-2xl p-5" style={{ background: `linear-gradient(135deg,${NAVY} 0%,${BLUE} 100%)` }}>
        <div className="text-xs font-bold uppercase tracking-widest mb-1" style={{ color: "#93c5fd" }}>{data.zkouska ? "Zkouška · test ze 14. 11." : "Online test nanečisto"} · {data.trida}. třída</div>
        <h1 className="text-xl font-black text-white mb-1">{data.zkouska ? "Zkouška online testu" : "Stejný test jako na gymnáziu v Týně"}</h1>
        <div className="text-sm" style={{ color: "#cbd5e1" }}>
          <span className="capitalize">{den(data.oknoOd)}</span>, začít {cas(data.oknoOd)}–{kdy(data.posledniStart, data.oknoOd)} · {data.tiskMin} min tisk + {data.psaniMin} min psaní + {data.nahraniMin} min fotky
        </div>
      </div>

      {chyba && <Pozn tone="warn">{chyba}</Pozn>}

      {f === "pred" && (
        <>
          <Odpocet do={Date.parse(data.oknoOd)} ted={ted} popis={`do otevření testu (${cas(data.oknoOd)})`} varovani={0} />
          <Karta>
            <b style={{ color: NAVY }}>Připrav se předem</b>
            <ul className="text-sm flex flex-col gap-1.5 list-disc pl-5" style={{ color: "#334155" }}>
              {POMUCKY.map((p) => <li key={p}>{p}</li>)}
              <li>zkontroluj, že tiskárna tiskne</li>
              <li>stáhni si do mobilu skenovací aplikaci: Google Disk, Adobe Scan, nebo v iPhonu Poznámky → Skenovat dokumenty</li>
            </ul>
          </Karta>
          <Pozn>Zadání ani arch tady zatím nejsou. Ukážou se až po kliknutí na Začít, aby test nikdo neviděl dřív.</Pozn>
        </>
      )}

      {f === "otevreno" && (
        <>
          <div className="rounded-2xl p-6 text-center" style={{ background: CREAM }}>
            <div className="text-xs font-bold uppercase tracking-widest" style={{ color: GOLD }}>Test je otevřený</div>
            <div className="text-2xl font-black my-1" style={{ color: NAVY }}>Můžeš začít</div>
            <div className="text-sm" style={{ color: "#475569" }}>Začít můžeš do {kdy(data.posledniStart, data.oknoOd)}. Psaní musí skončit do {kdy(data.oknoDo, data.oknoOd)}.</div>
          </div>
          {data.pripraveno
            ? <Tlacitko tone="gold" onClick={() => setPotvrdit("zacit")} testid="papir-zacit">Začít test</Tlacitko>
            : <Pozn tone="warn">Zadání ještě připravujeme. Zkus to prosím za pár minut.</Pozn>}
        </>
      )}

      {f === "zavreno" && (
        <Karta><b style={{ color: NAVY }}>Na začátek testu je už pozdě</b><p className="text-sm" style={{ color: "#475569" }}>Začít šlo do {cas(data.posledniStart)}, aby psaní skončilo do {cas(data.oknoDo)}. Napiš Karlovi na karel.tuma@matematika-snadno.cz.</p></Karta>
      )}

      {(f === "tisk" || f === "psani") && (
        <>
          {f === "tisk"
            ? <Odpocet do={Date.parse(data.psaniOd!)} ted={ted} popis="na tisk, pak začne psaní" varovani={3} />
            : <Odpocet do={Date.parse(data.psaniKonec!)} ted={ted} popis="zbývá do konce psaní" />}
          <Karta>
            <Pdf href={data.zadaniUrl} nazev="Zadání" popis={data.maxBodu ? `max ${data.maxBodu} bodů` : "vytiskni"} />
            <Pdf href={data.archUrl} nazev="Záznamový arch" popis={`${strany} ${strany === 1 ? "strana" : strany < 5 ? "strany" : "stran"} · piš jen sem`} />
            {f === "tisk"
              ? <Pozn>Vytiskni obojí. Do zadání se zatím nedívej. Psaní začne, až klikneš níž, nebo samo za {data.tiskMin} minut.</Pozn>
              : <Pozn>Odpovědi piš do archu. Na fotce musí být vidět všechny čtyři rohové značky.</Pozn>}
          </Karta>
          {f === "tisk"
            ? <Tlacitko tone="gold" onClick={() => akce("psat")} disabled={pracuji} testid="papir-psat">Mám vytištěno, začínám psát</Tlacitko>
            : <Tlacitko tone="ghost" onClick={() => setPotvrdit("dopsano")} testid="papir-dopsano">Mám hotovo dřív → nahrát fotky</Tlacitko>}
        </>
      )}

      {(f === "nahrani" || (f === "odevzdano" && lepsiFotka)) && (
        <>
          {f === "nahrani" && (data.nahraniDo && ted < Date.parse(data.nahraniDo)
            ? <Pozn tone="warn"><b>Čas vypršel, odlož tužku.</b> Teď arch vyfoť. Na fotky máš ještě {mmss(Date.parse(data.nahraniDo) - ted)}.</Pozn>
            : <Pozn tone="warn"><b>Psaní skončilo.</b> Pošli fotky archu co nejdřív, nejpozději do {cas(data.uzaverka)}.</Pozn>)}
          <Nahravani data={data} strany={strany} onHotovo={async () => { setLepsiFotka(false); await reload(); }} />
        </>
      )}

      {f === "odevzdano" && !lepsiFotka && (
        <Karta styl={{ border: "2px solid #16a34a", textAlign: "center", alignItems: "center" }}>
          <div className="w-14 h-14 rounded-full flex items-center justify-center text-3xl font-black text-white" style={{ background: "#16a34a" }}>✓</div>
          <b className="text-lg" style={{ color: NAVY }} data-testid="papir-odeslano">{data.zkouska ? "Zkouška odeslána" : "Arch je u Karla"}</b>
          {!data.zkouska && data.rodicEmail && <span className="text-sm" style={{ color: "#334155" }}>Hodnocení přijde na <b>{data.rodicEmail}</b> do {hodnoceniDo(data.oknoDo)}</span>}
          <span className="text-xs" style={{ color: "#64748b" }}>
            Odesláno {nahranoStran(data.soubory)} z {strany} stran v {data.odevzdano ? cas(data.odevzdano) : ""}
            {data.vysledkyStav === "odeslano" ? " · přijato" : data.vysledkyStav === "chyba" ? " · Karel to zkontroluje" : " · předává se Karlovi"}
          </span>
          {!data.poUzaverce && (
            <>
              <Tlacitko tone="ghost" onClick={() => setLepsiFotka(true)} testid="papir-lepsi">Poslat lepší fotku strany</Tlacitko>
              <span className="text-xs" style={{ color: "#94a3b8" }}>Jde do {cas(data.uzaverka)}, pošle se znovu celý arch.</span>
            </>
          )}
          <Pozn>Až Karel test opraví, u propojeného účtu se ti v MateMaxu ukáže plán tréninku podle výsledku.</Pozn>
          <Link href="/" className="text-sm font-bold" style={{ color: BLUE }}>Zpět na trénink</Link>
        </Karta>
      )}

      <Link href="/testy-nanecisto" className="text-sm font-bold text-center py-2" style={{ color: "#94a3b8" }}>← Zpět na testy nanečisto</Link>

      {potvrdit && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-4" style={{ background: "rgba(13,27,62,.55)" }} role="dialog" aria-modal="true">
          <div className="rounded-2xl p-5 w-full max-w-md flex flex-col gap-3" style={{ background: "#fff" }}>
            {potvrdit === "zacit" ? (
              <>
                <b className="text-lg" style={{ color: NAVY }}>Začít test?</b>
                <span className="text-sm" style={{ color: "#334155" }}>Po kliknutí se ti ukáže zadání a arch. Na tisk máš <b>{data.tiskMin} minut</b>, pak běží <b>{data.psaniMin} minut</b> psaní. Čas nejde zastavit.</span>
                <ul className="text-sm list-disc pl-5 flex flex-col gap-1" style={{ color: "#334155" }}>
                  <li>tiskárna je zapnutá</li>
                  <li>propiska, tužka a rýsovací potřeby jsou na stole</li>
                  <li>mobil odlož, budeš ho potřebovat až na fotky</li>
                </ul>
                <Tlacitko tone="gold" onClick={() => akce("zacit")} disabled={pracuji} testid="papir-zacit-potvrdit">{pracuji ? "Spouštím…" : "Začít, čas běží"}</Tlacitko>
              </>
            ) : (
              <>
                <b className="text-lg" style={{ color: NAVY }}>Máš hotovo?</b>
                <span className="text-sm" style={{ color: "#334155" }}>Psaní tím skončí a přejdeš k focení archu. Vrátit se k psaní už nepůjde.</span>
                <Tlacitko onClick={() => akce("dopsano")} disabled={pracuji} testid="papir-dopsano-potvrdit">Ano, jdu fotit arch</Tlacitko>
              </>
            )}
            <Tlacitko tone="ghost" onClick={() => setPotvrdit(null)}>Ještě ne</Tlacitko>
          </div>
        </div>
      )}
    </div>
  );
}

type Polozka = ArchSoubor & { nahled: string | null };

function Nahravani({ data, strany, onHotovo }: { data: PapirRoomData; strany: number; onHotovo: () => Promise<void> }) {
  const [soubory, setSoubory] = useState<Polozka[]>(() => data.soubory.map((s) => ({ ...s, nahled: null })));
  const [nahravam, setNahravam] = useState(0);
  const [odesilam, setOdesilam] = useState(false);
  const [chyba, setChyba] = useState<string | null>(null);
  const vstup = useRef<HTMLInputElement>(null);
  const pocet = nahranoStran(soubory);

  async function token() {
    const { data: s } = await supabase!.auth.getSession();
    return s.session?.access_token ?? "";
  }

  async function pridej(list: FileList | null) {
    if (!list || !supabase) return;
    setChyba(null);
    for (const file of Array.from(list)) {
      setNahravam((n) => n + 1);
      try {
        const p = await pripravSoubor(file);
        const res = await fetch(`/api/testy/${data.id}/papir`, {
          method: "POST",
          headers: { "Content-Type": "application/json", Authorization: `Bearer ${await token()}` },
          body: JSON.stringify({ akce: "nahrat", typ: p.typ, velikost: p.blob.size }),
        });
        const j = await res.json().catch(() => ({}));
        if (!res.ok) throw new FotkaChyba(j.error ?? "Nahrání se nepovedlo.");
        const { error } = await supabase.storage.from("submissions").uploadToSignedUrl(j.cesta, j.token, p.blob, { contentType: p.typ });
        if (error) throw new FotkaChyba("Nahrání se nepovedlo. Zkontroluj internet a zkus to znovu.");
        setSoubory((s) => [...s, { cesta: j.cesta, typ: p.typ, stran: p.stran, nahled: p.nahled }]);
      } catch (e) {
        setChyba(e instanceof FotkaChyba ? e.message : "Nahrání se nepovedlo. Zkus to znovu.");
      } finally {
        setNahravam((n) => n - 1);
      }
    }
  }

  async function odesli() {
    if (!soubory.length || odesilam) return;
    setOdesilam(true); setChyba(null);
    try {
      const res = await fetch(`/api/testy/${data.id}/papir`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${await token()}` },
        body: JSON.stringify({ akce: "odevzdat", soubory: soubory.map(({ cesta, typ, stran }) => ({ cesta, typ, stran })) }),
      });
      const j = await res.json().catch(() => ({}));
      if (!res.ok) { setChyba(j.error ?? "Odeslání se nepovedlo, zkus to znovu."); return; }
      await onHotovo();
    } catch {
      setChyba("Odeslání se nepovedlo. Zkontroluj internet a zkus to znovu.");
    } finally {
      setOdesilam(false);
    }
  }

  // Políčka stran: soubor s víc stranami (PDF) zabere víc políček
  const policka: { nazev: string; polozka: number | null }[] = [];
  soubory.forEach((s, i) => {
    const od = policka.length + 1;
    policka.push({ nazev: s.stran > 1 ? `Strany ${od}–${od + s.stran - 1}` : `Strana ${od}`, polozka: i });
  });
  for (let n = pocet + 1; n <= strany; n++) policka.push({ nazev: `Strana ${n}`, polozka: null });

  return (
    <Karta>
      <b style={{ color: NAVY }}>Nahraj záznamový arch</b>
      <div className="grid grid-cols-2 gap-2" data-testid="papir-strany">
        {policka.map((p, i) => {
          const s = p.polozka != null ? soubory[p.polozka] : null;
          return s ? (
            <div key={i} className="relative rounded-xl overflow-hidden flex flex-col items-center justify-center text-xs font-bold" style={{ minHeight: 96, border: "2px solid #16a34a", background: "#f0fdf4", color: "#166534" }}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              {s.nahled ? <img src={s.nahled} alt={p.nazev} className="absolute inset-0 w-full h-full object-cover opacity-60" /> : null}
              <span className="relative">{s.typ === "application/pdf" ? "PDF · " : ""}{p.nazev} ✓</span>
              <button type="button" onClick={() => setSoubory((x) => x.filter((_, j) => j !== p.polozka))} className="absolute top-1 right-1 w-6 h-6 rounded-full text-white text-xs font-black" style={{ background: "rgba(220,38,38,.9)" }} aria-label={`Odebrat ${p.nazev}`}>✕</button>
            </div>
          ) : (
            <button key={i} type="button" onClick={() => vstup.current?.click()} className="mm-klik rounded-xl flex flex-col items-center justify-center text-xs font-bold" style={{ minHeight: 96, border: "2px dashed #cbd5e1", background: "#f8fafc", color: BLUE }}>
              <span className="text-2xl">＋</span>{p.nazev}
            </button>
          );
        })}
      </div>
      <input ref={vstup} type="file" accept="image/*,application/pdf,.pdf" multiple className="hidden" data-testid="papir-soubor"
        onChange={(e) => { void pridej(e.target.files); e.target.value = ""; }} />
      {nahravam > 0 && <Pozn>Nahrávám {nahravam === 1 ? "stranu" : `${nahravam} soubory`}…</Pozn>}
      {soubory.length > 0 && pocet < strany && <Pozn tone="warn" >Nahráno {pocet} z {strany} stran. Chybí {strany - pocet === 1 ? `strana ${pocet + 1}` : `strany ${pocet + 1}–${strany}`}.</Pozn>}
      {pocet >= strany && <Pozn tone="ok">Nahráno {pocet} z {strany} stran.</Pozn>}
      <span className="text-xs" style={{ color: "#64748b" }}>Celá strana, rovně, ostře, všechny čtyři rohové značky vidět. Jde i PDF ze skenovací aplikace, každá strana PDF se počítá.</span>
      {chyba && <Pozn tone="warn">{chyba}</Pozn>}
      <Tlacitko onClick={odesli} disabled={!soubory.length || odesilam || nahravam > 0} testid="papir-odeslat">{odesilam ? "Odesílám…" : "Odeslat Karlovi"}</Tlacitko>
    </Karta>
  );
}
