/**
 * Admin „Hexík a hra“ a záložka „Jak se učí“ (Karel schválil mockup 1. 12. 2026, docs/admin-2026-12/mockup-hexik-analytika.html).
 * Zdroje: události v analytics_events (měření z lib/mereni-hexik.ts od 1. 12. 2026, použití funkcí feature_used, minuty
 * v appce app_heartbeat s cestou), Hexíkova Sbírka (user_sbirka) a log odpovědí (odpovedi, stupeň nápovědy od 1. 12. 2026).
 * Čistá logika výpočtů je bez databáze, testuje e2e/admin-hexik.spec.ts.
 */
import { supabaseAdmin } from "@/lib/supabase-admin";
import type { SbirkaStav } from "@/lib/sbirka";
import type { Kontext } from "./data";
import type { Odpoved } from "./uceni";

export interface Udalost { event_name: string; user_id: string | null; created_at: string; properties: Record<string, unknown> | null }

export const UDALOSTI_HEXIKA = ["obchod_nakup", "truhla_otevrena", "hexik_cas", "feature_used"] as const;
export const UDALOSTI_UCENI = ["uroven_zmena", "trenink_odchod", "training_completed"] as const;
export const MERI_SE_OD_HEXIK = "2026-12-01";

/** Názvy částí sekce Hexík (záložky Sbírky a herní funkce). */
export const NAZVY_CASTI: Record<string, string> = {
  truhly: "Truhly", satnik: "Šatník", obchudek: "Obchůdek", trofeje: "Trofeje", sady: "Sady", urovne: "Cesta úrovní",
  kalendar: "Adventní kalendář", mise: "Denní mise", boss: "Boss týdne", pokojicek: "Pokojíček (kouzla)", truhla: "Otevření truhly",
};

export async function nactiUdalosti(k: Kontext, nazvy: readonly string[], od?: string): Promise<Udalost[]> {
  if (k.demo) return demoUdalosti().filter((u) => nazvy.includes(u.event_name));
  if (!supabaseAdmin) return [];
  const out: Udalost[] = [];
  for (let i = 0; i < 50_000; i += 1000) {
    let q = supabaseAdmin.from("analytics_events").select("event_name, user_id, created_at, properties").in("event_name", [...nazvy]).order("created_at", { ascending: false }).range(i, i + 999);
    if (od) q = q.gte("created_at", od);
    const { data, error } = await q;
    if (error) return out;
    out.push(...((data ?? []) as Udalost[]));
    if ((data ?? []).length < 1000) break;
  }
  return out;
}

/** Minuty v sekci Hexík (stránka /sbirka) podle minutových heartbeatů appky. */
export async function nactiMinutyHexika(k: Kontext, od?: string): Promise<Map<string, number>> {
  const m = new Map<string, number>();
  if (k.demo) { demoUdalosti().filter((u) => u.event_name === "feature_used").forEach((u, i) => { if (u.user_id) m.set(u.user_id, (m.get(u.user_id) ?? 0) + 2 + (i % 4)); }); return m; }
  if (!supabaseAdmin) return m;
  for (let i = 0; i < 100_000; i += 1000) {
    let q = supabaseAdmin.from("analytics_events").select("user_id, properties").eq("event_name", "app_heartbeat").like("properties->>cesta", "/sbirka%").range(i, i + 999);
    if (od) q = q.gte("created_at", od);
    const { data, error } = await q;
    if (error) break;
    for (const r of data ?? []) if (r.user_id) m.set(r.user_id as string, (m.get(r.user_id as string) ?? 0) + 1);
    if ((data ?? []).length < 1000) break;
  }
  return m;
}

const cislo = (v: unknown) => (typeof v === "number" && Number.isFinite(v) ? v : 0);
const text = (v: unknown) => (typeof v === "string" ? v : null);

export interface PrehledHexika {
  ziskano: number; utraceno: number; truhly: number; minut: number; mise: number; boss: number;
  casti: { klic: string; nazev: string; otevreni: number; sekund: number }[];
  zaci: { id: string; zustatek: number; veci: number; nasazeno: boolean; truhly: number; utraceno: number; stav: "neutraci" | "utraci" | "malo" }[];
  nakupy: { id: string; kdo: string; nazev: string; cena: number; druh: string; kdy: string }[];
  truhlyLog: { kdo: string; truhla: string; odmena: string | null; vzacnost: string; kdy: string }[];
}

type S = Partial<SbirkaStav>;

/** Souhrn sekce Hexík pro vybrané žáky (bez admina a testovacích účtů) za období. */
export function prehledHexika(zaci: string[], sbirky: Map<string, S>, udalosti: Udalost[], minuty: Map<string, number>): PrehledHexika {
  const moji = new Set(zaci);
  const ud = udalosti.filter((u) => u.user_id && moji.has(u.user_id));
  let ziskano = 0, utraceno = 0, truhly = 0;
  const radky: PrehledHexika["zaci"] = [];
  for (const id of zaci) {
    const s = sbirky.get(id);
    if (!s) continue;
    ziskano += s.ziskano ?? 0; utraceno += s.utraceno ?? 0; truhly += s.otevreno ?? 0;
    const zustatek = (s.ziskano ?? 0) - (s.utraceno ?? 0);
    const nasazeno = Object.values(s.nasazeno ?? {}).some((t) => t && Object.keys(t).length > 0);
    radky.push({ id, zustatek, veci: new Set(s.mam ?? []).size, nasazeno, truhly: s.otevreno ?? 0, utraceno: s.utraceno ?? 0, stav: (s.utraceno ?? 0) > 0 ? "utraci" : zustatek >= 100 ? "neutraci" : "malo" });
  }
  radky.sort((a, b) => b.zustatek - a.zustatek);
  const casti = new Map<string, { otevreni: number; sekund: number }>();
  const pridej = (klic: string, otevreni: number, sekund: number) => { const c = casti.get(klic) ?? { otevreni: 0, sekund: 0 }; c.otevreni += otevreni; c.sekund += sekund; casti.set(klic, c); };
  let mise = 0, boss = 0;
  for (const u of ud) {
    const p = u.properties ?? {};
    if (u.event_name === "hexik_cas") { const c = text(p.cast); if (c) pridej(c, 1, cislo(p.s)); }
    if (u.event_name === "feature_used") {
      const f = text(p.f);
      if (f === "mise") mise++;
      if (f === "boss") boss++;
      if (f && ["mise", "boss", "kalendar", "pokojicek"].includes(f)) pridej(f, 1, 0);
    }
  }
  const kdy = (u: Udalost) => u.created_at;
  return {
    ziskano, utraceno, truhly, mise, boss,
    minut: [...minuty].filter(([id]) => moji.has(id)).reduce((s, [, n]) => s + n, 0),
    casti: [...casti].map(([klic, c]) => ({ klic, nazev: NAZVY_CASTI[klic] ?? klic, ...c })).sort((a, b) => b.sekund - a.sekund || b.otevreni - a.otevreni),
    zaci: radky,
    nakupy: ud.filter((u) => u.event_name === "obchod_nakup").map((u) => ({ id: text(u.properties?.id) ?? "", kdo: u.user_id!, nazev: text(u.properties?.nazev) ?? text(u.properties?.id) ?? "?", cena: cislo(u.properties?.cena), druh: text(u.properties?.druh) ?? "", kdy: kdy(u) })),
    truhlyLog: ud.filter((u) => u.event_name === "truhla_otevrena").map((u) => ({ kdo: u.user_id!, truhla: text(u.properties?.truhla) ?? "?", odmena: text(u.properties?.odmena), vzacnost: text(u.properties?.vzacnost) ?? "", kdy: kdy(u) })),
  };
}

export interface JakSeUci {
  odpovedi: number; napoprve: number | null; medianMs: number | null;
  napoveda: { sNapovedou: number; stupne: [number, number, number, number]; spravneSNapovedou: number; ulohy: { id: string; tema: string | null; pocet: number; prumer: number; spravne: number }[] };
  posuny: { kdo: string; tema: string | null; dovednost: string | null; od: number; do: number; zmena: string; zdroj: string; kdy: string }[];
  souhrnPosunu: { nahoru: number; dolu: number; testova: number };
  dokonceno: number; odchody: { kdo: string; tema: string | null; odpovedi: number; celkem: number; spravne: number; kdy: string }[]; medianOdchodu: number | null;
}

const median = (a: number[]) => { if (!a.length) return null; const b = [...a].sort((x, y) => x - y); const m = Math.floor(b.length / 2); return b.length % 2 ? b[m] : Math.round((b[m - 1] + b[m]) / 2); };

/** Záložka Jak se učí: odpovědi, nápověda po krocích, posuny úrovní a kde trénink končí. */
export function jakSeUci(odp: Odpoved[], udalosti: Udalost[], zaci: string[]): JakSeUci {
  const moji = new Set(zaci);
  const prvni = odp.filter((r) => r.spravne_napoprve !== null || r.preskoceno);
  const ok = prvni.filter((r) => r.spravne_napoprve === true).length;
  const sN = odp.filter((r) => (r.napoveda_uroven ?? 0) > 0);
  const stupne: [number, number, number, number] = [0, 0, 0, 0];
  for (const r of sN) stupne[Math.min(4, r.napoveda_uroven ?? 1) - 1]++;
  const poUloze = new Map<string, { tema: string | null; pocet: number; soucet: number; spravne: number }>();
  for (const r of sN) { const u = poUloze.get(r.uloha_id) ?? { tema: r.tema, pocet: 0, soucet: 0, spravne: 0 }; u.pocet++; u.soucet += r.napoveda_uroven ?? 0; if (r.spravne) u.spravne++; poUloze.set(r.uloha_id, u); }
  const ud = udalosti.filter((u) => u.user_id && moji.has(u.user_id));
  const posuny = ud.filter((u) => u.event_name === "uroven_zmena").map((u) => ({ kdo: u.user_id!, tema: text(u.properties?.tema), dovednost: text(u.properties?.dovednost), od: cislo(u.properties?.od), do: cislo(u.properties?.do), zmena: text(u.properties?.zmena) ?? "", zdroj: text(u.properties?.zdroj) ?? "", kdy: u.created_at }));
  const odchody = ud.filter((u) => u.event_name === "trenink_odchod").map((u) => ({ kdo: u.user_id!, tema: text(u.properties?.tema), odpovedi: cislo(u.properties?.odpovedi), celkem: cislo(u.properties?.celkem), spravne: cislo(u.properties?.spravne), kdy: u.created_at }));
  return {
    odpovedi: odp.length,
    napoprve: prvni.length ? Math.round((ok / prvni.length) * 100) : null,
    medianMs: median(odp.map((r) => r.cas_ms).filter((x): x is number => typeof x === "number" && x > 0)),
    napoveda: {
      sNapovedou: sN.length, stupne, spravneSNapovedou: sN.filter((r) => r.spravne).length,
      ulohy: [...poUloze].map(([id, u]) => ({ id, tema: u.tema, pocet: u.pocet, prumer: Math.round((u.soucet / u.pocet) * 10) / 10, spravne: u.spravne })).sort((a, b) => b.pocet - a.pocet || b.prumer - a.prumer).slice(0, 10),
    },
    posuny,
    souhrnPosunu: { nahoru: posuny.filter((p) => p.zmena === "nahoru").length, dolu: posuny.filter((p) => p.zmena === "dolu").length, testova: posuny.filter((p) => p.zmena === "testova").length },
    dokonceno: ud.filter((u) => u.event_name === "training_completed").length,
    odchody,
    medianOdchodu: median(odchody.map((o) => o.odpovedi)),
  };
}

let demoCache: Udalost[] | null = null;
export function demoUdalosti(): Udalost[] {
  if (demoCache) return demoCache;
  const uid = (i: number) => `00000000-0000-4000-8000-${String(i + 1).padStart(12, "0")}`;
  const t = (h: number) => new Date(Date.now() - h * 3_600_000).toISOString();
  const out: Udalost[] = [];
  const casti = ["truhly", "satnik", "obchudek", "sady", "urovne"];
  for (let i = 0; i < 10; i++) {
    out.push({ event_name: "hexik_cas", user_id: uid(i), created_at: t(i * 5 + 1), properties: { cast: casti[i % casti.length], s: 20 + i * 17 } });
    out.push({ event_name: "feature_used", user_id: uid(i), created_at: t(i * 6 + 2), properties: { f: ["mise", "mise", "boss", "kalendar", "pokojicek"][i % 5] } });
    if (i % 3 === 0) out.push({ event_name: "obchod_nakup", user_id: uid(i), created_at: t(i * 7 + 3), properties: { id: "k9-cepice-zimni", nazev: i % 2 ? "Zimní čepice" : "Lampička", cena: 60 + i * 10, druh: i % 2 ? "odmena" : "vybaveni" } });
    if (i % 2 === 0) out.push({ event_name: "truhla_otevrena", user_id: uid(i), created_at: t(i * 4 + 4), properties: { truhla: i % 4 ? "denni" : "zlata", vzacnost: i % 4 ? "bezna" : "vzacna", odmena: "Šála", nova: true, krystaly: 0 } });
    out.push({ event_name: "uroven_zmena", user_id: uid(i), created_at: t(i * 3 + 1), properties: { tema: i % 2 ? "zlomky" : "rovnice", dovednost: null, od: 1 + (i % 2), do: i % 3 ? 2 + (i % 2) : i % 2, zmena: i % 3 ? "nahoru" : "dolu", zdroj: i % 3 && i % 4 === 1 ? "chci_tezsi" : "algoritmus" } });
    if (i % 3 === 1) out.push({ event_name: "trenink_odchod", user_id: uid(i), created_at: t(i * 8 + 2), properties: { odpovedi: 2 + (i % 4), celkem: 10, spravne: 1 + (i % 3), tema: "zlomky", dovednost: null } });
    out.push({ event_name: "training_completed", user_id: uid(i), created_at: t(i * 9 + 5), properties: { correct: 7, total: 10 } });
  }
  demoCache = out;
  return out;
}
