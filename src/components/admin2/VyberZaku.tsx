"use client";

import Link from "next/link";
import { useEffect, useMemo, useState, useTransition } from "react";
import { usePathname, useSearchParams } from "next/navigation";
import { useToast } from "./Toast";
import { posliSablonu, stitky, ulozSegment } from "@/app/(admin)/admin/novy/akce";
import type { EmailZaka } from "@/lib/emaily/katalog";

/**
 * Tabulka žáků s řazením klepnutím na sloupec (mockup 8. 12. 2026), výběrem a hromadnými akcemi (ZA-03): šablona e-mailu (testovací režim je výchozí),
 * štítek, export CSV. Pamatuje si adresu seznamu, ať karta žáka umí „← Žáci“ se stejnými filtry (KO-05).
 */
export interface KartaZaka {
  id: string; jmeno: string; trida: 5 | 9; prisel: string; stav: string; stavTon: string; posledni: string;
  treninky: string; kroky: { nazev: string; ok: boolean }[]; stitky: string[];
  zdroj: string; registrace: string; naposledy: number | null; dny: number; uspesnost: number | null; odpovedi: number;
  krystaly: number | null; aktivita: number[]; poradiStavu: number;
  premium: { klic: string; nazev: string; ton: string; detail: string; poradi: number };
}

type Sloupec = "jmeno" | "premium" | "zdroj" | "naposledy" | "dny" | "uspesnost" | "krystaly" | "stav" | "registrace";
const SLOUPCE: [Sloupec, string, boolean][] = [["jmeno", "Žák", false], ["premium", "Premium", false], ["zdroj", "Zdroj", false], ["naposledy", "Naposledy", true], ["registrace", "Aktivita 4 týdny", false], ["dny", "Dní", true], ["uspesnost", "Úspěšnost", true], ["krystaly", "💎", true], ["stav", "Stav", false]];
/** Hodnota pro řazení; null (netrénoval, nemá Sbírku) jde vždy na konec. */
function klic(z: KartaZaka, s: Sloupec): string | number | null {
  switch (s) {
    case "jmeno": return z.jmeno.toLowerCase();
    case "premium": return z.premium.poradi;
    case "zdroj": return z.zdroj.toLowerCase();
    case "naposledy": return z.naposledy;
    case "dny": return z.dny;
    case "uspesnost": return z.uspesnost;
    case "krystaly": return z.krystaly;
    case "stav": return z.poradiStavu;
    case "registrace": return z.registrace;
  }
}
const naposledy = (n: number | null) => (n === null ? "netrénoval" : n === 0 ? "dnes" : n === 1 ? "včera" : `před ${n} d`);

function Aktivita({ dny }: { dny: number[] }) {
  const tydny = [0, 1, 2, 3].map((t) => dny.slice(t * 7, t * 7 + 7).reduce((a, b) => a + b, 0));
  return (
    <span className="a2-akt4" title={`Dny s tréninkem po týdnech (nejstarší vlevo): ${tydny.join(", ")}`} aria-label={`Dny s tréninkem za 4 týdny: ${tydny.join(", ")}`}>
      {dny.map((d, i) => <i key={i} className={d ? "ano" : ""} style={i % 7 === 0 && i ? { marginLeft: 3 } : undefined} />)}
    </span>
  );
}

const SABLONY: [EmailZaka, string][] = [["nezacal", "Připomínka: ještě nezačal"], ["plan", "Plán po diagnostice"], ["styska", "Stýská se mi (3 dny)"], ["spi", "Poslední připomínka (7 dní)"], ["uvitani", "Uvítání"]];
export const SEZNAM_KLIC = "admin2-seznam";

export default function VyberZaku({ zaci, naostro, exportHref, demo }: { zaci: KartaZaka[]; naostro: boolean; exportHref: string; demo: boolean }) {
  const toast = useToast();
  const pathname = usePathname();
  const sp = useSearchParams();
  const [vybrane, setVybrane] = useState<Set<string>>(new Set());
  const [rezim, setRezim] = useState<null | "email" | "stitek" | "segment">(null);
  const [sablona, setSablona] = useState<EmailZaka>("nezacal");
  const [stitek, setStitek] = useState("");
  const [nazevSeg, setNazevSeg] = useState("");
  const [potvrzeno, setPotvrzeno] = useState(false);
  const [vybirani, setVybirani] = useState(false); // na telefonu se zaškrtávátka ukážou až po klepnutí
  const [pending, start] = useTransition();
  const [razeni, setRazeni] = useState<{ s: Sloupec; sestupne: boolean } | null>(null);
  const serazeni = useMemo(() => {
    if (!razeni) return zaci;
    return [...zaci].sort((a, b) => {
      const x = klic(a, razeni.s), y = klic(b, razeni.s);
      if (x === null && y === null) return 0;
      if (x === null) return 1;
      if (y === null) return -1;
      const r = x < y ? -1 : x > y ? 1 : 0;
      return razeni.sestupne ? -r : r;
    });
  }, [zaci, razeni]);
  const seradPodle = (s: Sloupec, sestupneNejdriv: boolean) => setRazeni((r) => (r?.s === s ? { s, sestupne: !r.sestupne } : { s, sestupne: sestupneNejdriv }));

  useEffect(() => { try { sessionStorage.setItem(SEZNAM_KLIC, `${pathname}${sp.toString() ? `?${sp}` : ""}`); } catch { /* nic */ } }, [pathname, sp]);

  const prepni = (id: string) => setVybrane((s) => { const n = new Set(s); if (n.has(id)) n.delete(id); else n.add(id); return n; });
  const vse = vybrane.size === zaci.length && zaci.length > 0;
  const ids = [...vybrane];

  return (
    <div className="a2-sekce">
      <button type="button" className="a2-btn a2-sek a2-male a2-jenmobil" style={{ alignSelf: "flex-start", order: vybirani ? undefined : 1 }} aria-expanded={vybirani} onClick={() => { setVybirani(!vybirani); if (vybirani) setVybrane(new Set()); }}>{vybirani ? "Zrušit výběr" : "Vybrat a poslat"}</button>
      <div className={`a2-radek a2-mezi a2-vyberlista${vybirani ? " zap" : ""}`}>
        <label className="a2-check" style={{ alignItems: "center" }}><input type="checkbox" checked={vse} onChange={() => setVybrane(vse ? new Set() : new Set(zaci.map((z) => z.id)))} aria-label="Vybrat všechny" /> <span className="a2-s">{vybrane.size ? `Vybráno ${vybrane.size}` : "Vybrat všechny"}</span></label>
        <span className="a2-radek" style={{ gap: 6 }}>
          <a className="a2-btn a2-sek a2-male" href={`${exportHref}${vybrane.size ? `${exportHref.includes("?") ? "&" : "?"}ids=${ids.join(",")}` : ""}`} data-testid="a2-export">Export CSV</a>
          <button type="button" className="a2-btn a2-sek a2-male" onClick={() => setRezim("segment")}>Uložit jako segment</button>
        </span>
      </div>
      {vybrane.size > 0 && !demo && (
        <div className="a2-karta" data-testid="a2-hromadne">
          <span className="a2-radek"><b>Hromadně ({vybrane.size}):</b>
            <button type="button" className="a2-btn a2-male" onClick={() => setRezim("email")}>Poslat šablonu</button>
            <button type="button" className="a2-btn a2-sek a2-male" onClick={() => setRezim("stitek")}>Přidat štítek</button>
          </span>
          {rezim === "email" && (
            <form className="a2-sekce" onSubmit={(e) => { e.preventDefault(); start(async () => { try { const r = await posliSablonu(ids, sablona, potvrzeno); toast({ text: r.zprava }); setRezim(null); setPotvrzeno(false); } catch (er) { toast({ text: er instanceof Error ? er.message : "Chyba" }); } }); }}>
              <label className="a2-pole">Šablona<select id="hromadne-sablona" value={sablona} onChange={(e) => setSablona(e.target.value as EmailZaka)}>{SABLONY.map(([k, n]) => <option key={k} value={k}>{n}</option>)}</select></label>
              <a className="a2-s" href={`/admin/emaily`} style={{ color: "var(--a-modra)" }}>Náhled šablon v sekci E-maily</a>
              {naostro ? (
                <label className="a2-check"><input type="checkbox" checked={potvrzeno} onChange={(e) => setPotvrzeno(e.target.checked)} /><span><b>Ostrý režim:</b> odeslat {vybrane.size} {vybrane.size === 1 ? "žákovi" : "žákům"} (nejvýš 50, odhlášení se přeskočí). Nejde vzít zpět.</span></label>
              ) : <span className="a2-s">Testovací režim: přijde jedna ukázka na tvou adresu s „TEST“ v předmětu, žákům nic.</span>}
              <div className="a2-radek"><button type="submit" className="a2-btn a2-male" disabled={pending || (naostro && !potvrzeno)}>{naostro ? "Odeslat" : "Poslat test"}</button><button type="button" className="a2-btn a2-sek a2-male" onClick={() => setRezim(null)}>Zrušit</button></div>
            </form>
          )}
          {rezim === "stitek" && (
            <form className="a2-radek" onSubmit={(e) => { e.preventDefault(); start(async () => { await stitky(ids, stitek, true); toast({ text: `Štítek „${stitek}“ přidán`, zpet: async () => { await stitky(ids, stitek, false); } }); setRezim(null); setStitek(""); }); }}>
              <input type="text" id="hromadne-stitek" value={stitek} onChange={(e) => setStitek(e.target.value)} placeholder="Štítek" maxLength={40} required style={{ flex: 1 }} />
              <button type="submit" className="a2-btn a2-male" disabled={pending}>Přidat</button>
            </form>
          )}
        </div>
      )}
      {rezim === "segment" && (
        <form className="a2-karta" onSubmit={(e) => { e.preventDefault(); start(async () => { await ulozSegment(nazevSeg, sp.toString()); toast({ text: `Segment „${nazevSeg}“ uložen` }); setRezim(null); setNazevSeg(""); }); }}>
          <label className="a2-pole">Název segmentu (uloží současné filtry)<input type="text" id="segment-nazev" value={nazevSeg} onChange={(e) => setNazevSeg(e.target.value)} required maxLength={40} /></label>
          <div className="a2-radek"><button type="submit" className="a2-btn a2-male" disabled={pending}>Uložit</button><button type="button" className="a2-btn a2-sek a2-male" onClick={() => setRezim(null)}>Zrušit</button></div>
        </form>
      )}

      <div className={`a2-karta a2-tabzaku a2-seznamzaku${vybirani ? " vybirani" : ""}`} data-testid="a2-tabulka-zaku">
        <table>
          <thead>
            <tr>
              <th className="lepi" aria-label="Výběr" />
              {SLOUPCE.map(([s, n, sest]) => (
                <th key={s} className={s === "jmeno" ? "lepi2" : ["naposledy", "dny", "uspesnost", "krystaly"].includes(s) ? "c" : undefined} aria-sort={razeni?.s === s ? (razeni.sestupne ? "descending" : "ascending") : undefined}>
                  <button type="button" onClick={() => seradPodle(s, sest)} data-testid={`a2-razeni-${s}`}>{n}{razeni?.s === s ? (razeni.sestupne ? " ▾" : " ▴") : ""}</button>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {serazeni.map((z) => (
              <tr key={z.id} data-testid="a2-zak">
                <td className="lepi"><input type="checkbox" checked={vybrane.has(z.id)} onChange={() => prepni(z.id)} aria-label={`Vybrat ${z.jmeno}`} style={{ width: 20, height: 20, accentColor: "var(--a-ok)" }} /></td>
                <td className="lepi2">
                  <Link href={`/admin/novy/zaci/${z.id}`} title={z.prisel} style={{ display: "flex", flexDirection: "column", gap: 2, minWidth: 0 }}>
                    <span className="a2-radek" style={{ gap: 5, flexWrap: "nowrap" }}><b style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{z.jmeno}</b><span className={`a2-tr t${z.trida}`}>{z.trida}.</span></span>
                    {z.stitky.length > 0 && <span className="a2-radek" style={{ gap: 4 }}>{z.stitky.map((s) => <span key={s} className="a2-stitek seda">{s}</span>)}</span>}
                  </Link>
                </td>
                <td className="prem" data-testid="a2-zak-premium">
                  <span className={`a2-stitek ${z.premium.ton}`}>{z.premium.nazev}</span>
                  {z.premium.detail && <span className="a2-s">{z.premium.detail}</span>}
                </td>
                <td className="a2-s jendesk" style={{ maxWidth: 180, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }} title={z.prisel}>{z.zdroj}</td>
                <td className="c nap">{naposledy(z.naposledy)}</td>
                <td className="akt"><Aktivita dny={z.aktivita} /></td>
                <td className="c jendesk"><b>{z.dny}</b></td>
                <td className="c jendesk" title={z.odpovedi ? `${z.odpovedi} odpovědí` : undefined}>{z.uspesnost !== null ? `${z.uspesnost} %` : "–"}</td>
                <td className="c jendesk">{z.krystaly !== null ? z.krystaly.toLocaleString("cs-CZ") : "–"}</td>
                <td className="stav">
                  <span className="a2-radek" style={{ gap: 6, flexWrap: "nowrap" }}>
                    <span className={`a2-stitek ${z.stavTon}`}>{z.stav}</span>
                    <span className="a2-tecky" title={z.kroky.map((k) => `${k.ok ? "✓" : "✗"} ${k.nazev}`).join(", ")} aria-label={z.kroky.map((k) => `${k.nazev} ${k.ok ? "ano" : "ne"}`).join(", ")}>{z.kroky.map((k) => <b key={k.nazev} className={k.ok ? "ok" : ""} />)}</span>
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <span className="a2-s a2-jendesktop">Klepnutím na název sloupce se řadí (podruhé obráceně). Aktivita a Naposledy: trénink nebo diagnostika, každý čtvereček je den (nejstarší vlevo). Dní = dny s tréninkem celkem.</span>
    </div>
  );
}
