/**
 * Záložka Hexík v kartě žáka (Karel schválil mockup 8. 12. 2026, docs/admin-2026-12/mockup-admin-wix.html, část 1).
 * Zdroje: Hexíkova Sbírka žáka (user_sbirka.state: krystaly, věci, truhly, mise, boss, sady, trofeje, statistika po dnech),
 * herní události (analytics_events od 1. 12. 2026: nákupy, truhly, čas v částech, mise/boss) a minutové heartbeaty
 * appky na stránce /sbirka (čas v sekci Hexík). Nic nového se o žákovi neukládá.
 * Krystaly získané po dnech Sbírka neukládá (jen dnešní kvůli stropu), proto graf ukazuje příklady a utracené krystaly.
 * Čistá logika je bez databáze, testuje e2e/admin-hexik-zak.spec.ts.
 */
import { supabaseAdmin } from "@/lib/supabase-admin";
import { ETAPY_HEXIKA, ODMENY, SADY, TROFEJE, etapaHexika, najdiOdmenu, postupSady, vychoziStav, type SbirkaStav } from "@/lib/sbirka";
import { VYBAVENI } from "@/lib/vybaveni";
import type { Trida } from "@/types";
import type { Kontext } from "./data";
import { NAZVY_CASTI, UDALOSTI_HEXIKA, nactiUdalosti, type Udalost } from "./hexik";
import { posunDen } from "./metriky";

const DNI_GRAFU = 30;
const cislo = (v: unknown) => (typeof v === "number" && Number.isFinite(v) ? v : 0);
const text = (v: unknown) => (typeof v === "string" ? v : null);
const denPraha = (iso: string) => new Date(iso).toLocaleDateString("sv-SE", { timeZone: "Europe/Prague" });

export interface DenHexika { d: string; n: number; ok: number; utraceno: number; truhly: number; mise: number; minut: number; trenoval: boolean }
export interface UdalostHry { cas: string; ikona: string; text: string; krystaly: number | null; stitek: string | null }

export interface HexikZaka {
  ma: boolean;
  etapa: number; etapaNazev: string; dalsiEtapa: { nazev: string; od: number } | null; maxOdhad: number;
  zustatek: number; ziskano: number; utraceno: number; nakupu: number; veci: number;
  nasazeno: string[]; vybaveni: number;
  /** Klíč podoby Hexíka pro obrázek (klasik = základní). */
  podoba: string;
  truhly: { celkem: number; denni: number; zlata: number; ostatni: number; vzacne: number; legendy: number; cekaDenni: boolean };
  mise: { serie: number; maxSerie: number; za30: number; dnes: number };
  boss: { pokusy: number; porazeno: number };
  sady: { nazev: string; ikona: string; mam: number; z: number; hotovo: string | null; polovina: boolean }[];
  trofeje: string[];
  comboRekord: number;
  minut30: number;
  casti: { klic: string; nazev: string; sekund: number; otevreni: number }[];
  dny: DenHexika[];
  udalosti: UdalostHry[];
  vhled: string[];
}

const TRUHLA: Record<string, string> = { denni: "Denní truhla", doporuceni: "Truhla za doporučení", generalka: "Truhla za generálku", legendarni: "Legendární truhla", sezonni: "Sezónní truhla", krystalova: "Krystalová truhla", velka: "Velká truhla", mistrovska: "Mistrovská truhla", zlata: "Zlatá truhla", tema: "Truhla za téma", plan: "Truhla za plán", zlepseni: "Truhla za zlepšení" };
export const VZACNOST: Record<string, string> = { bezna: "běžná", neobvykla: "neobvyklá", vzacna: "vzácná", legenda: "legendární" };
const MISE_F: Record<string, string> = { mise: "Splnil denní mise", boss: "Bojoval s bossem týdne", kalendar: "Otevřel adventní okénko", pokojicek: "Kouzlil v pokojíčku" };

const sklonuj = (n: number, a: string, b: string, c: string) => `${n} ${n === 1 ? a : n >= 2 && n <= 4 ? b : c}`;

/** Souhrn Hexíka jednoho žáka. `dnyTreninku` = dny s dokončeným tréninkem (z aktivity), `minutyPoDnech` = heartbeaty na /sbirka. */
export function hexikZaka(stav: Partial<SbirkaStav> | null, trida: Trida, udalosti: Udalost[], minutyPoDnech: Map<string, number>, dnyTreninku: Set<string>, dnes: string): HexikZaka {
  const s: SbirkaStav = { ...vychoziStav(), ...(stav ?? {}) } as SbirkaStav;
  const maxOdhad = s.maxOdhad?.[trida] ?? 0;
  const etapa = etapaHexika(maxOdhad);
  const dalsi = ETAPY_HEXIKA[etapa] ?? null;
  const ud = [...udalosti].sort((a, b) => b.created_at.localeCompare(a.created_at));
  const nakupy = ud.filter((u) => u.event_name === "obchod_nakup");
  const truhlyUd = ud.filter((u) => u.event_name === "truhla_otevrena");

  // graf: posledních 30 dní
  const od = posunDen(dnes, -(DNI_GRAFU - 1));
  const utracenoDen = new Map<string, number>();
  for (const u of nakupy) { const d = denPraha(u.created_at); utracenoDen.set(d, (utracenoDen.get(d) ?? 0) + cislo(u.properties?.cena)); }
  const dny: DenHexika[] = [];
  for (let i = 0; i < DNI_GRAFU; i++) {
    const d = posunDen(od, i);
    const x = s.dny?.[d];
    dny.push({ d, n: x?.n ?? 0, ok: x?.ok ?? 0, utraceno: utracenoDen.get(d) ?? 0, truhly: x?.tr ?? 0, mise: x?.m ?? 0, minut: minutyPoDnech.get(d) ?? 0, trenoval: dnyTreninku.has(d) || (x?.n ?? 0) > 0 });
  }

  // čas v částech sekce Hexík
  const casti = new Map<string, { sekund: number; otevreni: number }>();
  for (const u of ud) {
    if (u.event_name !== "hexik_cas") continue;
    const c = text(u.properties?.cast);
    if (!c) continue;
    const x = casti.get(c) ?? { sekund: 0, otevreni: 0 };
    x.sekund += cislo(u.properties?.s); x.otevreni++;
    casti.set(c, x);
  }

  // nasazené věci (aktuální třída) a vybavení pokojíčku
  const podobaId = s.nasazeno?.[trida]?.podoba;
  const podoba = (podobaId && najdiOdmenu(podobaId)?.klic) || "klasik";
  const nasazeno = Object.entries(s.nasazeno?.[trida] ?? {}).filter(([typ]) => typ !== "podoba").map(([, id]) => id).filter((id): id is string => !!id && najdiOdmenu(id)?.klic !== "nic").map((id) => najdiOdmenu(id)?.nazev ?? id);
  const vybaveni = (s.vybaveni?.mam ?? []).filter((id) => VYBAVENI.some((v) => v.id === id && v.cena > 0)).length;

  // truhly: druh z událostí (od 1. 12.), celkový počet ze Sbírky
  const druh = (t: string | null) => (t === "denni" ? "denni" : t === "zlata" ? "zlata" : "ostatni");
  const poDruhu = { denni: 0, zlata: 0, ostatni: 0 };
  for (const u of truhlyUd) poDruhu[druh(text(u.properties?.truhla))]++;
  const vzacne = truhlyUd.filter((u) => u.properties?.vzacnost === "vzacna").length;
  const legendy = truhlyUd.filter((u) => u.properties?.vzacnost === "legenda").length;
  const cekaDenni = !!s.denniOdemcena && s.denniOtevrena !== s.denniOdemcena;

  // sady aktuální třídy, které žák rozsbíral
  const sady = SADY[trida].map((sd) => ({ sd, p: postupSady(s, sd) })).filter(({ p }) => p.mam > 0 || p.hotovo)
    .map(({ sd, p }) => ({ nazev: sd.nazev, ikona: sd.ikona, mam: p.mam, z: p.z, hotovo: s.sady?.[sd.id] ?? (p.hotovo ? "" : null), polovina: p.efekt }))
    .sort((a, b) => Number(!!b.hotovo) - Number(!!a.hotovo) || b.mam / b.z - a.mam / a.z);

  const trofeje = TROFEJE.filter((t) => s.trofeje?.[t.id] || t.splneno(s)).map((t) => `${t.ikona} ${t.nazev}`);
  const mise30 = dny.reduce((a, x) => a + x.mise, 0);
  const minut30 = dny.reduce((a, x) => a + x.minut, 0);

  // herní události (nejnovější nahoře)
  const udalostiHry: UdalostHry[] = [];
  for (const u of ud) {
    const p = u.properties ?? {};
    if (u.event_name === "obchod_nakup") udalostiHry.push({ cas: u.created_at, ikona: "🛒", text: `Nákup: ${text(p.nazev) ?? text(p.id) ?? "věc"}${p.druh === "vybaveni" ? " (do pokojíčku)" : ""}`, krystaly: -cislo(p.cena), stitek: null });
    else if (u.event_name === "truhla_otevrena") udalostiHry.push({ cas: u.created_at, ikona: "🎁", text: `${TRUHLA[text(p.truhla) ?? ""] ?? "Truhla"}: ${text(p.odmena) ?? (cislo(p.krystaly) ? "krystaly" : "nic nového")}${p.nova === false ? " (už měl)" : ""}`, krystaly: cislo(p.krystaly) || null, stitek: text(p.vzacnost) })
    else if (u.event_name === "feature_used" && MISE_F[text(p.f) ?? ""]) udalostiHry.push({ cas: u.created_at, ikona: p.f === "boss" ? "⚔️" : p.f === "kalendar" ? "📅" : p.f === "pokojicek" ? "✨" : "✅", text: MISE_F[text(p.f)!], krystaly: null, stitek: null });
  }
  for (const [id, d] of Object.entries(s.sady ?? {})) { const sd = SADY[trida].find((x) => x.id === id); if (sd && d) udalostiHry.push({ cas: `${d}T12:00:00Z`, ikona: "🧩", text: `Dokončil sadu ${sd.nazev}`, krystaly: sd.bonus || null, stitek: null }); }
  for (const [id, d] of Object.entries(s.trofeje ?? {})) { const t = TROFEJE.find((x) => x.id === id); if (t && d) udalostiHry.push({ cas: `${d}T12:00:00Z`, ikona: "🏆", text: `Trofej ${t.nazev}`, krystaly: null, stitek: null }); }
  udalostiHry.sort((a, b) => b.cas.localeCompare(a.cas));

  const ma = !!stav && (s.ziskano > 0 || s.otevreno > 0 || s.mam.length > 0);
  const zustatek = s.ziskano - s.utraceno;
  return {
    ma, etapa, etapaNazev: ETAPY_HEXIKA[etapa - 1].nazev, dalsiEtapa: dalsi ? { nazev: dalsi.nazev, od: dalsi.od } : null, maxOdhad,
    zustatek, ziskano: s.ziskano, utraceno: s.utraceno, nakupu: nakupy.length, veci: new Set(s.mam).size,
    nasazeno, vybaveni, podoba,
    truhly: { celkem: s.otevreno, ...poDruhu, vzacne, legendy, cekaDenni },
    mise: { serie: s.mise?.serie ?? 0, maxSerie: s.mise?.maxSerie ?? 0, za30: mise30, dnes: s.mise?.d === dnes ? s.mise.hotove.length : 0 },
    boss: { pokusy: s.boss?.pokusy?.length ?? 0, porazeno: s.boss?.porazeno?.length ?? 0 },
    sady, trofeje, comboRekord: s.comboRekord ?? 0, minut30,
    casti: [...casti].map(([klic, c]) => ({ klic, nazev: NAZVY_CASTI[klic] ?? klic, ...c })).sort((a, b) => b.sekund - a.sekund),
    dny, udalosti: udalostiHry.slice(0, 40),
    vhled: vhledHexika({ dny, zustatek, utraceno: s.utraceno, sady, cekaDenni, minut30, ma }),
  };
}

/** Pár vět „pomáhá mu hra trénovat?“, jen z faktů (bez odhadů a domněnek o příčinách). */
export function vhledHexika(x: { dny: DenHexika[]; zustatek: number; utraceno: number; sady: HexikZaka["sady"]; cekaDenni: boolean; minut30: number; ma: boolean }): string[] {
  if (!x.ma) return ["Hexíka zatím nerozehrál: nemá krystaly ani věci. Sbírka se plní tréninkem."];
  const out: string[] = [];
  const trenoval = x.dny.filter((d) => d.trenoval);
  const sHrou = trenoval.filter((d) => d.truhly > 0 || d.mise > 0 || d.minut > 0);
  if (trenoval.length) out.push(`Za 30 dní trénoval ${sklonuj(trenoval.length, "den", "dny", "dní")}, v ${sHrou.length} z nich si otevřel truhlu, splnil misi nebo zašel do sekce Hexík.`);
  else out.push("Za posledních 30 dní netrénoval.");
  const jenHra = x.dny.filter((d) => !d.trenoval && (d.minut > 0 || d.truhly > 0)).length;
  if (jenHra) out.push(`${sklonuj(jenHra, "den", "dny", "dní")} přišel jen za Hexíkem bez tréninku.`);
  if (x.utraceno === 0 && x.zustatek >= 100) out.push(`Má ${x.zustatek} krystalů a ještě nic nekoupil.`);
  else if (x.utraceno > 0) out.push(`Utratil ${x.utraceno} krystalů, zůstatek ${x.zustatek}.`);
  const skoro = x.sady.find((s) => !s.hotovo && s.z - s.mam <= 2 && s.mam > 0);
  if (skoro) out.push(`Sadě ${skoro.nazev} chybí ${sklonuj(skoro.z - skoro.mam, "kus", "kusy", "kusů")}.`);
  if (x.cekaDenni) out.push("Čeká na něj neotevřená denní truhla.");
  return out;
}

// ── Načtení z databáze ─────────────────────────────────────────────────────

export async function nactiHexikZaka(k: Kontext, id: string, trida: Trida, dnyTreninku: Set<string>, dnes: string): Promise<HexikZaka> {
  const od = `${posunDen(dnes, -60)}T00:00:00Z`;
  if (k.demo) return hexikZaka(demoSbirka(id, dnyTreninku), trida, (await nactiUdalosti(k, UDALOSTI_HEXIKA)).filter((u) => u.user_id === id), demoMinuty(dnyTreninku), dnyTreninku, dnes);
  if (!supabaseAdmin) return hexikZaka(null, trida, [], new Map(), dnyTreninku, dnes);
  const [sb, ud, hb] = await Promise.all([
    supabaseAdmin.from("user_sbirka").select("state").eq("user_id", id).maybeSingle(),
    supabaseAdmin.from("analytics_events").select("event_name, user_id, created_at, properties").eq("user_id", id).in("event_name", [...UDALOSTI_HEXIKA]).gte("created_at", od).order("created_at", { ascending: false }).limit(1000),
    supabaseAdmin.from("analytics_events").select("created_at").eq("user_id", id).eq("event_name", "app_heartbeat").like("properties->>cesta", "/sbirka%").gte("created_at", `${posunDen(dnes, -DNI_GRAFU)}T00:00:00Z`).limit(1000),
  ]);
  const minuty = new Map<string, number>();
  for (const r of (hb.data ?? []) as { created_at: string }[]) { const d = denPraha(r.created_at); minuty.set(d, (minuty.get(d) ?? 0) + 1); }
  return hexikZaka((sb.data?.state ?? null) as Partial<SbirkaStav> | null, trida, (ud.data ?? []) as Udalost[], minuty, dnyTreninku, dnes);
}

function demoSbirka(id: string, dnyTreninku: Set<string>): Partial<SbirkaStav> | null {
  const i = Number(id.slice(-2)) || 0;
  if (i % 3 === 0) return null;
  const dny: SbirkaStav["dny"] = {};
  [...dnyTreninku].forEach((d, j) => { dny[d] = { n: 8 + ((i + j) % 9), ok: 6 + ((i + j) % 6), tr: j % 2, m: (i + j) % 4 }; });
  const veci = (t: 5 | 9) => ODMENY[t].filter((o) => o.typ !== "podoba" && (o.cena ?? 0) > 0).slice(i % 5, (i % 5) + 3).map((o) => o.id);
  return { ziskano: 240 + i * 41, utraceno: i % 2 ? 180 : 0, mam: [...veci(9), ...veci(5)], otevreno: 3 + (i % 6), maxOdhad: { 9: 18 + i, 5: 18 + i }, nasazeno: { 9: { [najdiOdmenu(veci(9)[0])!.typ]: veci(9)[0] }, 5: { [najdiOdmenu(veci(5)[0])!.typ]: veci(5)[0] } }, mise: { d: "", hotove: [], serie: i % 4, maxSerie: 2 + (i % 5), tezke: 0 }, boss: { pokusy: ["2026-11-23", "2026-11-30"], porazeno: i % 2 ? ["2026-11-30"] : [] }, trofeje: { prvni_truhla: "2026-11-21" }, comboRekord: 6 + i, dny };
}

function demoMinuty(dnyTreninku: Set<string>): Map<string, number> {
  const m = new Map<string, number>();
  [...dnyTreninku].forEach((d, j) => { if (j % 2 === 0) m.set(d, 2 + (j % 5)); });
  return m;
}
