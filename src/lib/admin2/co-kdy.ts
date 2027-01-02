/**
 * Co kdy chodí (návrh schválený 1. 1. 2027): kdo co dostane při nejbližším odeslání a proč ostatní ne, co přijde v dalších
 * dnech, příští e-mail jednoho žáka a karta „Dnes samo“. Pravidla se tu nepíšou podruhé: bere je z rozhodnuti.ts
 * a vstupy ze stejné funkce jako ostrý běh (denni-beh.ts), takže admin ukazuje to, co se opravdu pošle.
 */
import { supabaseAdmin } from "@/lib/supabase-admin";
import { pragueDateStr } from "@/lib/date";
import { nactiVstupy } from "@/lib/emaily/denni-beh";
import { rozhodni, STO_DNI, type KlicDuvodu, type VstupRozhodnuti } from "@/lib/emaily/rozhodnuti";
import { casBehu, hodinaPrahy, nejblizsiBeh, posun, vyhled } from "@/lib/emaily/vyhled";
import type { EmailZaka } from "@/lib/emaily/katalog";
import { jePapir } from "@/lib/online-test-papir-server";
import { jePrvniPondeliMesice } from "@/lib/report-frekvence";
import { nactiUpozorneniNastaveni, VYCHOZI_UPOZORNENI } from "@/lib/admin-push";
import type { Kontext } from "./data";
import type { Zak } from "./typy";
import { denZ, type DnyAktivity } from "./metriky";
import { demoZpravy } from "./zpravy";
import { nactiRodice, type Rodic } from "./rodiny";
import { zpravaPodleSablony } from "./automaticke-zpravy";

interface Zaklad { k: Kontext; zaci: Zak[]; dny: DnyAktivity }
export interface VstupZaka { id: string; vstup: VstupRozhodnuti }

/** Demo data: vstup pravidel poskládaný z ukázkových žáků a ukázkových zpráv. */
export function vstupyZDemo(zaci: Zak[], dny: DnyAktivity, dnes: string): VstupZaka[] {
  const zpravy = demoZpravy(zaci).zpravy.filter((z) => z.kanal === "email" && z.prijemce_typ === "zak");
  return zaci.map((z) => {
    const moje = zpravy.filter((m) => m.user_id === z.id).sort((a, b) => a.odeslano_at.localeCompare(b.odeslano_at));
    return { id: z.id, vstup: {
      trida: z.trida, registrace: denZ(z.registrace), emailPotvrzen: !!z.email_overen, testovaci: false, diagnostika: z.diagnostika ? denZ(z.diagnostika) : null,
      treninky: [...(dny.get(z.id) ?? [])], planTest: null, dnes, ted: casBehu(dnes),
      stav: { odhlaseno: z.odhlasen_emaily, odeslano: Object.fromEntries(moje.map((m) => [m.sablona, m.odeslano_at])), historie: moje.filter((m) => m.sablona !== "uvitani").map((m) => m.odeslano_at) },
    } as VstupRozhodnuti };
  });
}

async function vstupy(z: Zaklad, jen?: string): Promise<VstupZaka[]> {
  if (z.k.demo || !supabaseAdmin) return vstupyZDemo(jen ? z.zaci.filter((x) => x.id === jen) : z.zaci, z.dny, pragueDateStr());
  return (await nactiVstupy(jen)).map((x) => ({ id: x.u.id, vstup: x.vstup }));
}

// ── Nejbližší odeslání ──

export interface Prijemce { id: string; posle: EmailZaka; duvod: string }
export interface SkupinaBez { klic: KlicDuvodu; nazev: string; ids: string[] }

const SKUPINY: [KlicDuvodu, string][] = [
  ["trenoval", "Ten den už trénovali"], ["pauza", "Mají pauzu kratší než 3 dny"], ["ceka", "Účet nebo diagnostika jsou čerstvé"], ["dnes_uz", "Jedna připomínka jim už přišla"],
  ["strop", "Tento týden už dostali 2 připomínky"], ["uz_prislo", "E-mail k téhle situaci už dostali"], ["ticho", "Ticho: dlouhá pauza, čeká se, až se sami vrátí"],
  ["odhlaseno", "Připomínky si odhlásili"], ["nepotvrzeno", "Nemají potvrzený e-mail"], ["sezona", "Účet z minulé sezóny"],
];

/** Kdo při běhu v daný den něco dostane a proč ostatní ne (testovací účty se vynechávají). */
export function rozdelPrijemce(vse: VstupZaka[], den: string): { dostanou: Prijemce[]; bez: SkupinaBez[] } {
  const dostanou: Prijemce[] = [];
  const skupiny = new Map<KlicDuvodu, string[]>();
  for (const { id, vstup } of vse) {
    const r = rozhodni({ ...vstup, dnes: den, ted: casBehu(den) });
    if (r.posle) dostanou.push({ id, posle: r.posle, duvod: r.duvod });
    else if (r.klic !== "testovaci") skupiny.set(r.klic, [...(skupiny.get(r.klic) ?? []), id]);
  }
  return { dostanou, bez: SKUPINY.filter(([k]) => skupiny.has(k)).map(([klic, nazev]) => ({ klic, nazev, ids: skupiny.get(klic)! })) };
}

// ── Další dny ──

export interface PolozkaDne { id: string; nazev: string; popis: string; stitek?: string }
export interface DenVyhledu { den: string; polozky: PolozkaDne[] }

const zaku = (n: number) => `${n} ${n === 1 ? "žák" : n < 5 ? "žáci" : "žáků"}`;
const rodicu = (n: number) => `${n} ${n === 1 ? "rodič" : n < 5 ? "rodiče" : "rodičů"}`;

/** Kolik přehledů v dané pondělí odejde: potvrzené propojení, dítě s Premium, podle volby rodiče. */
export function pocetPrehledu(rodice: Rodic[], zaci: Zak[], den: string): number {
  const konec = new Map(zaci.filter((x) => x.premium !== "zdarma").map((x) => [x.id, x.premium_do]));
  return rodice.filter((r) => r.overeno && (r.report === "tydne" || (r.report === "mesicne" && jePrvniPondeliMesice(den))))
    .reduce((n, r) => n + r.deti.filter((d) => konec.has(d) && (!konec.get(d) || denZ(konec.get(d)!) >= den)).length, 0);
}

/** Dny od `od` (včetně): první čtyři vždy, dál jen ty, kdy se děje něco zvláštního. Připomínky jsou odhad, kdyby nikdo nepřišel trénovat. */
export function dalsiDny(vse: VstupZaka[], o: { od: string; dnu: number; rodice: Rodic[]; zaci: Zak[]; testy: string[] }): DenVyhledu[] {
  const pripominky = new Map<string, number>();
  const sto = new Map<string, number>();
  const start = posun(o.od, -1); // den nejbližšího běhu: co odejde tehdy, počítá se do stropu i do pauz
  for (const { vstup } of vse) for (const p of vyhled(vstup, start, o.dnu + 1)) {
    const m = p.posle === "sto_dni" ? sto : pripominky;
    m.set(p.den, (m.get(p.den) ?? 0) + 1);
  }
  const out: DenVyhledu[] = [];
  for (let i = 0; i < o.dnu; i++) {
    const den = posun(o.od, i);
    const polozky: PolozkaDne[] = [];
    let zvlastni = false;
    if (new Date(`${den}T12:00:00Z`).getUTCDay() === 1) {
      const n = pocetPrehledu(o.rodice, o.zaci, den);
      if (n) { polozky.push({ id: "report", nazev: "Přehled rodičům", popis: `${hodinaPrahy(den, 6)}, ${rodicu(n)}, dítě s Premium` }); zvlastni = true; }
    }
    if (o.testy.includes(den)) { polozky.push({ id: "test_den", nazev: "Online test: dnes píšeme", popis: "od 8:00, rodiče přihlášených" }); zvlastni = true; }
    for (const t of [9, 5] as const) if (STO_DNI[t] === den) {
      polozky.push({ id: "sto_dni", nazev: `Zbývá 100 dní, ${t}. třída`, popis: `${hodinaPrahy(den)}, ${zaku(sto.get(den) ?? 0)}`, stitek: "i rodiče s Premium" }); zvlastni = true;
    }
    const n = pripominky.get(den) ?? 0;
    if (n && (i < 4 || zvlastni)) polozky.push({ id: "", nazev: "Připomínky", popis: `${hodinaPrahy(den)}, asi ${zaku(n)}, když do té doby nepřijdou trénovat` });
    if (polozky.length) out.push({ den, polozky });
  }
  return out;
}

async function dnyTestu(k: Kontext, od: string): Promise<string[]> {
  if (k.demo || !supabaseAdmin) return [];
  const { data } = await supabaseAdmin.from("online_test_sessions").select("*").eq("is_published", true).gte("scheduled_at", `${od}T00:00:00Z`).limit(50);
  return [...new Set((data ?? []).filter((s) => jePapir(s) && !s.vysledky_zkouska).map((s) => pragueDateStr(new Date(s.scheduled_at))))];
}

export interface CoKdy { beh: string; dnes: boolean; hodina: string; dostanou: Prijemce[]; bez: SkupinaBez[]; dalsi: DenVyhledu[] }

export async function nactiCoKdy(z: Zaklad): Promise<CoKdy> {
  const ted = new Date(), dnes = pragueDateStr(ted), beh = nejblizsiBeh(ted, dnes);
  const [vse, rodice, testy] = await Promise.all([vstupy(z), nactiRodice(z.k, z.zaci), dnyTestu(z.k, dnes)]);
  return { beh, dnes: beh === dnes, hodina: hodinaPrahy(beh), ...rozdelPrijemce(vse, beh), dalsi: dalsiDny(vse, { od: posun(beh, 1), dnu: 13, rodice, zaci: z.zaci, testy }) };
}

// ── Karta žáka ──

export interface PristiEmail { pristi: { den: string; hodina: string; posle: EmailZaka; duvod: string } | null; proc: string; kdy: "dnes" | "zitra"; posledniTrenink: string | null; rodic: string | null }

export async function pristiEmailZaka(z: Zaklad, zak: Zak): Promise<PristiEmail | null> {
  const [vse, rodice] = await Promise.all([vstupy(z, zak.id), nactiRodice(z.k, z.zaci)]);
  const ted = new Date(), dnes = pragueDateStr(ted), beh = nejblizsiBeh(ted, dnes);
  const v = vse[0]?.vstup;
  if (!v) return null;
  const r = rozhodni({ ...v, dnes: beh, ted: casBehu(beh) });
  const p = vyhled(v, beh, 21)[0] ?? null;
  const moji = rodice.filter((x) => x.deti.includes(zak.id));
  const plny = moji.find((x) => x.overeno) ?? moji[0];
  const rodic = !plny ? null : !plny.overeno ? "Rodič zatím odběr přehledu nepotvrdil" : plny.report === "vypnuto" ? "Rodič má přehled vypnutý"
    : zak.premium === "zdarma" ? "Rodič přehled nedostává, chodí jen k Premium" : plny.report === "mesicne" ? "Rodič dostává přehled první pondělí v měsíci" : "Rodič dostává přehled každé pondělí";
  return { pristi: p && { ...p, hodina: hodinaPrahy(p.den) }, proc: r.posle ? "" : r.duvod, kdy: beh === dnes ? "dnes" : "zitra", posledniTrenink: [...v.treninky].sort().at(-1) ?? null, rodic };
}

// ── Dnes samo ──

export interface RadekSamo { cas: string; nazev: string; stav: "ok" | "ceka" | "nic" | "chyba"; text: string; proc?: string; href: string }
export interface Beh { uloha: string; zacatek: string; konec: string | null; ok: boolean | null; vysledek: Record<string, unknown> | null; chyba: string | null }

const TRPELIVOST = 20 * 60_000; // běh může začít o chvíli později; teprve potom je „neproběhlo“ chyba

/** Stav jedné dnešní úlohy z jejího běhu. `pocty` vytáhne z výsledku, kolik odešlo a kolik ne. */
export function stavUlohy(b: Beh | undefined, maBezet: number, ted: number, pocty: (v: Record<string, unknown>) => { odeslo: number; neodeslo: number }, ceka = "čeká"): Pick<RadekSamo, "stav" | "text" | "proc"> {
  if (!b) return ted < maBezet + TRPELIVOST ? { stav: "ceka", text: ceka } : { stav: "chyba", text: "neproběhlo", proc: "Úloha se v daný čas nespustila. Podrobnosti jsou v Systému, Zdraví." };
  if (b.ok === false) return { stav: "chyba", text: "nepovedlo se", proc: b.chyba ?? "Úloha skončila chybou." };
  if (!b.konec) return ted - Date.parse(b.zacatek) < TRPELIVOST ? { stav: "ceka", text: "běží" } : { stav: "chyba", text: "nedokončeno", proc: "Úloha začala, ale nedoběhla." };
  const { odeslo, neodeslo } = pocty(b.vysledek ?? {});
  if (neodeslo) return { stav: "chyba", text: `${neodeslo} neodešlo`, proc: `Odešlo ${odeslo}, neodešlo ${neodeslo}.` };
  return odeslo ? { stav: "ok", text: `odešlo ${odeslo}` } : { stav: "nic", text: "nikomu" };
}

const cislo = (x: unknown) => (typeof x === "number" ? x : 0);

export async function nactiDnesSamo(z: Zaklad): Promise<{ radky: RadekSamo[]; vPoradku: boolean }> {
  const ted = new Date(), dnes = pragueDateStr(ted), T = ted.getTime();
  const predBehem = nejblizsiBeh(ted, dnes) === dnes;
  const zacatekDne = new Date(T - 30 * 3600_000).toISOString();
  const db = z.k.demo ? null : supabaseAdmin;
  const [vse, rodice, testy, nast, b, vr, ot] = await Promise.all([
    predBehem ? vstupy(z) : Promise.resolve([] as VstupZaka[]),
    nactiRodice(z.k, z.zaci), dnyTestu(z.k, dnes),
    db ? nactiUpozorneniNastaveni() : Promise.resolve({ ...VYCHOZI_UPOZORNENI, odbery: [{}] }),
    db?.from("behy_cronu").select("uloha, zacatek, konec, ok, vysledek, chyba").in("uloha", ["emaily-zakum", "daily-push", "push-serie", "weekly-parent-report", "admin-souhrn"]).gte("zacatek", zacatekDne).order("zacatek", { ascending: false }).limit(200),
    db?.from("zpravy").select("odeslano_at, chyba, stav").eq("kanal", "email").eq("testovaci", false).in("stav", ["vraceno", "selhalo", "spam"]).gte("odeslano_at", zacatekDne).limit(200),
    db?.from("zpravy").select("odeslano_at").eq("sablona", "online_test_papir_den").gte("odeslano_at", zacatekDne).limit(1000),
  ]);
  const behy = ((b?.data ?? []) as Beh[]).filter((x) => pragueDateStr(new Date(x.zacatek)) === dnes);
  const beh = (u: string) => behy.find((x) => x.uloha === u);
  const radky: RadekSamo[] = [];
  const utc = (h: number) => Date.parse(`${dnes}T${String(h).padStart(2, "0")}:00:00Z`);
  const zp = "/admin/novy/zpravy";

  if (new Date(`${dnes}T12:00:00Z`).getUTCDay() === 1) {
    const n = pocetPrehledu(rodice, z.zaci, dnes);
    radky.push({ cas: hodinaPrahy(dnes, 6), nazev: "Přehled rodičům", href: `${zp}?tab=odeslane&sablona=report`, ...stavUlohy(beh("weekly-parent-report"), utc(6), T, (v) => ({ odeslo: cislo(v.sent), neodeslo: cislo(v.failed) }), n ? `půjde ${n}` : "čeká") });
  }
  if (testy.includes(dnes)) {
    const n = (ot?.data ?? []).filter((x) => pragueDateStr(new Date(x.odeslano_at)) === dnes).length;
    radky.push({ cas: "8:00", nazev: "Rodičům: dnes píšeme", href: `${zp}?tab=odeslane&sablona=online_test_papir_den`, stav: n ? "ok" : "ceka", text: n ? `odešlo ${n}` : "čeká" });
  }
  const pujde = rozdelPrijemce(vse, dnes).dostanou.length;
  radky.push({
    cas: hodinaPrahy(dnes), nazev: "E-maily žákům", href: predBehem ? zp : `${zp}?tab=odeslane&filtr=zak`,
    ...stavUlohy(beh("emaily-zakum"), utc(15), T, (v) => {
      const chyb = cislo(v.chyb);
      return { odeslo: cislo(v.pocet) - chyb, neodeslo: chyb };
    }, predBehem ? (pujde ? `půjde ${pujde}` : "dnes nikomu") : "čeká"),
  });
  for (const [uloha, h, nazev] of [["daily-push", 15, "Do telefonu: Úloha dne"], ["push-serie", 17, "Do telefonu: série"]] as const)
    radky.push({ cas: hodinaPrahy(dnes, h), nazev, href: `${zp}?tab=odeslane&filtr=push`, ...stavUlohy(beh(uloha), utc(h), T, (v) => ({ odeslo: cislo(v.sent), neodeslo: cislo(v.failed) - cislo(v.removed) })) });
  if (nast.typy.souhrn && nast.odbery.length) {
    const s = behy.find((x) => x.uloha === "admin-souhrn" && !(x.vysledek && "preskoceno" in x.vysledek));
    const hod = Number(ted.toLocaleString("en-GB", { hour: "2-digit", hour12: false, timeZone: "Europe/Prague" })) % 24;
    const uz = hod > nast.souhrnHodina;
    radky.push({
      cas: `${nast.souhrnHodina}:00`, nazev: "Tvůj denní souhrn", href: "/admin/novy/nastaveni/telefon",
      ...(s ? (s.ok === false ? { stav: "chyba" as const, text: "nepovedlo se", proc: s.chyba ?? undefined } : { stav: "ok" as const, text: "odešel" }) : uz && db ? { stav: "chyba" as const, text: "neproběhlo", proc: "Souhrn se v nastavenou hodinu neposlal." } : { stav: "nic" as const, text: "jen tobě" }),
    });
  }
  const vracene = (vr?.data ?? []).filter((x) => pragueDateStr(new Date(x.odeslano_at)) === dnes);
  if (vracene.length) radky.push({ cas: "dnes", nazev: "Nedoručené e-maily", href: `${zp}?tab=odeslane&filtr=problemy`, stav: "chyba", text: String(vracene.length), proc: vracene.some((x) => x.stav === "vraceno") ? "E-mail se vrátil, adresa nejspíš neexistuje." : "E-mail neodešel nebo skončil ve spamu." });
  return { radky, vPoradku: radky.every((r) => r.stav !== "chyba") };
}

/** Odhlášení za posledních 30 dní (dřív jen na staré stránce E-maily) a po které připomínce. */
export async function nactiOdhlaseni(k: Kontext): Promise<{ zaci: number; rodice: number; po: string | null }> {
  if (k.demo || !supabaseAdmin) return { zaci: 2, rodice: 1, po: "Stýská se mi" };
  const { data } = await supabaseAdmin.from("analytics_events").select("properties").eq("event_name", "email_unsubscribed").gte("created_at", new Date(Date.now() - 30 * 86400000).toISOString()).limit(1000);
  const p = (data ?? []).map((x) => (x.properties ?? {}) as { druh?: string; posledni?: string });
  const po = new Map<string, number>();
  for (const x of p) if (x.posledni) po.set(x.posledni, (po.get(x.posledni) ?? 0) + 1);
  const nej = [...po].sort((a, b) => b[1] - a[1])[0];
  return { zaci: p.filter((x) => x.druh !== "report").length, rodice: p.filter((x) => x.druh === "report").length, po: nej ? zpravaPodleSablony(nej[0])?.nazev ?? null : null };
}
