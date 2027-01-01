"use server";

/** Akce s online testy. Každá ověří admina a zapíše se do auditu, v demu a testech se nic nezapisuje. */
import { refresh } from "next/cache";
import { supabaseAdmin } from "@/lib/supabase-admin";
import { zapisAudit } from "@/lib/admin-audit";
import { vyzadujAdmina } from "@/lib/admin2/auth";
import { kontext } from "@/lib/admin2/data";
import { radekTerminu } from "@/lib/admin2/testy";
import { ZKOUSKA_KONEC, chybaTerminu, chybaZkousky, prahaNaIso, radekZkousky, type NovyTermin } from "@/lib/admin2/testy-termin";
import { kontrolyZkousky, posliVysledek, stahniDefinici, type PapirTermin } from "@/lib/online-test-papir-server";
import { pragueDateStr } from "@/lib/date";

export type Vysledek = { ok: boolean; zprava: string };
const ne = (zprava: string): Vysledek => ({ ok: false, zprava });
const ano = (zprava: string): Vysledek => ({ ok: true, zprava });
const UUID = /^[0-9a-f-]{36}$/i;
const UKAZKA = ano("Ukázka: v demu se nic nezapsalo.");

async function termin(id: string): Promise<PapirTermin | null> {
  if (!UUID.test(id) || !supabaseAdmin) return null;
  const { data } = await supabaseAdmin.from("online_test_sessions").select("*").eq("id", id).maybeSingle();
  return data as PapirTermin | null;
}

/** Založí termín pro vybrané třídy, vždy skrytě. */
export async function zalozTermin(n: NovyTermin): Promise<Vysledek> {
  const admin = await vyzadujAdmina();
  const tridy = ([5, 9] as const).filter((t) => n?.tridy?.includes(t));
  const novy: NovyTermin = { tridy, den: String(n?.den), od: String(n?.od), do: String(n?.do), cena: Number(n?.cena) };
  const chyba = chybaTerminu(novy, pragueDateStr());
  if (chyba) return ne(chyba);
  if ((await kontext()).demo) return UKAZKA;
  if (!supabaseAdmin) return ne("Chybí připojení k databázi.");
  const radky = tridy.map((t) => radekTerminu(novy, t));
  const { data: uz, error: e1 } = await supabaseAdmin.from("online_test_sessions").select("trida")
    .eq("vysledky_d", novy.den).eq("vysledky_zkouska", false).in("vysledky_g", radky.map((r) => r.vysledky_g));
  if (e1) return ne(`Nepovedlo se: ${e1.message}`);
  if (uz?.length) return ne(`Na tenhle den už termín je (${uz.map((x) => `${x.trida}. třída`).join(", ")}).`);
  const { error } = await supabaseAdmin.from("online_test_sessions").insert(radky);
  if (error) return ne(`Nepovedlo se: ${error.message}`);
  await zapisAudit({ adminId: admin.id, akce: "test_zmenen", detail: { co: "zalozen", den: novy.den, tridy, cena: novy.cena } });
  refresh();
  return ano("Založeno. Na webu zatím není vidět.");
}

/**
 * Otevře generálku pro obě třídy do zvoleného dne 20:00 a hned stáhne zadání. Když už zkouška běží, jen změní konec.
 * Zakládá nové skryté termíny, aby v nich nezůstaly přihlášky a archy z minulé zkoušky.
 */
export async function otevriZkousku(den: string): Promise<Vysledek> {
  const admin = await vyzadujAdmina();
  const ted = Date.now(), chyba = chybaZkousky(String(den), ted);
  if (chyba) return ne(chyba);
  if ((await kontext()).demo) return UKAZKA;
  if (!supabaseAdmin) return ne("Chybí připojení k databázi.");
  const { data: bezi, error: e1 } = await supabaseAdmin.from("online_test_sessions").select("id, trida").eq("vysledky_zkouska", true).gte("okno_do", new Date(ted).toISOString());
  if (e1) return ne(`Nepovedlo se: ${e1.message}`);
  if (bezi?.length) {
    const { error } = await supabaseAdmin.from("online_test_sessions").update({ okno_do: prahaNaIso(den, ZKOUSKA_KONEC) }).in("id", bezi.map((b) => b.id));
    if (error) return ne(`Nepovedlo se: ${error.message}`);
  }
  const chybi = ([5, 9] as const).filter((t) => !bezi?.some((b) => b.trida === t));
  let bezZadani = 0;
  if (chybi.length) {
    const { data: nove, error } = await supabaseAdmin.from("online_test_sessions").insert(chybi.map((t) => radekZkousky(den, t, ted))).select("*");
    if (error) return ne(`Nepovedlo se: ${error.message}`);
    const stazeno = await Promise.all(((nove ?? []) as PapirTermin[]).map((s) => stahniDefinici(s).catch(() => ({ ok: false }))));
    bezZadani = stazeno.filter((r) => !r.ok).length;
  }
  await zapisAudit({ adminId: admin.id, akce: "test_zmenen", detail: { co: "zkouska_otevrena", do: den, zalozeno: chybi.length } });
  refresh();
  if (bezZadani) return ano("Zkouška je otevřená, ale zadání se nestáhlo. Appka to zkusí znovu do 5 minut.");
  return ano(chybi.length ? "Zkouška je otevřená a zadání stažené." : "Konec zkoušky je změněný.");
}

/** Ukáže nebo skryje termín na webu. Ukázáním se otevřou přihlášky a platby. */
export async function nastavWeb(id: string, naWebu: boolean): Promise<Vysledek> {
  const admin = await vyzadujAdmina();
  if ((await kontext()).demo) return UKAZKA;
  const s = await termin(id);
  if (!s || !supabaseAdmin) return ne("Termín nenalezen.");
  if (naWebu && Date.parse(s.okno_do ?? s.scheduled_at) < Date.now()) return ne("Termín už proběhl.");
  if (naWebu && s.vysledky_zkouska) return ne("Zkouška zůstává skrytá, otevírá se odkazem.");
  const { error } = await supabaseAdmin.from("online_test_sessions").update({ is_published: naWebu }).eq("id", id);
  if (error) return ne(`Nepovedlo se: ${error.message}`);
  await zapisAudit({ adminId: admin.id, akce: "test_zmenen", detail: { co: naWebu ? "na_web" : "skryt", termin: id } });
  refresh();
  return ano(naWebu ? "Je na webu, přihlášky jsou otevřené." : "Skryto z webu.");
}

/** Smaže skrytý termín, na který se nikdo nepřihlásil. */
export async function smazTermin(id: string): Promise<Vysledek> {
  const admin = await vyzadujAdmina();
  if ((await kontext()).demo) return UKAZKA;
  const s = await termin(id);
  if (!s || !supabaseAdmin) return ne("Termín nenalezen.");
  if (s.is_published) return ne("Nejdřív termín skryj z webu.");
  const { count, error: e1 } = await supabaseAdmin.from("online_test_enrollments").select("id", { count: "exact", head: true }).eq("session_id", id);
  if (e1 || count === null) return ne("Nepovedlo se ověřit přihlášky, termín zůstává.");
  if (count > 0) return ne("Termín má přihlášky, smazat nejde.");
  const { error } = await supabaseAdmin.from("online_test_sessions").delete().eq("id", id).eq("is_published", false);
  if (error) return ne(`Nepovedlo se: ${error.message}`);
  await zapisAudit({ adminId: admin.id, akce: "test_zmenen", detail: { co: "smazan", nazev: s.title } });
  refresh();
  return ano("Termín je smazaný.");
}

/** Stáhne zadání a arch z Vyhodnocení hned, nečeká na den před testem. */
export async function stahniZadani(id: string): Promise<Vysledek> {
  await vyzadujAdmina();
  if ((await kontext()).demo) return UKAZKA;
  const s = await termin(id);
  if (!s) return ne("Termín nenalezen.");
  const r = await stahniDefinici(s);
  refresh();
  if (r.ok) return ano("Zadání a arch jsou stažené.");
  return ne(r.chyba === "neni_pripraveno" ? "Vyhodnocení testů zadání ještě neuvolnilo." : `Nepovedlo se stáhnout: ${r.chyba ?? "neznámá chyba"}`);
}

/** Pošle odevzdaný arch do Vyhodnocení hned, nečeká na další automatický pokus. */
export async function posliArch(submissionId: string): Promise<Vysledek> {
  await vyzadujAdmina();
  if ((await kontext()).demo) return UKAZKA;
  if (!UUID.test(submissionId)) return ne("Odevzdání nenalezeno.");
  const r = await posliVysledek(submissionId);
  refresh();
  return r.stav === "odeslano" ? ano("Vyhodnocení arch přijalo.") : ne(`Nepovedlo se: ${r.chyba ?? r.stav}`);
}

/** Kontroly spojení s Vyhodnocením, jen u zkoušky. */
export async function zkontrolujSpojeni(id: string): Promise<Vysledek> {
  await vyzadujAdmina();
  if ((await kontext()).demo) return UKAZKA;
  if (!UUID.test(id)) return ne("Termín nenalezen.");
  const k = await kontrolyZkousky(id);
  return { ok: k.every((x) => x.ok), zprava: k.map((x) => `${x.ok ? "✓" : "✗"} ${x.nazev}: ${x.detail}`).join("\n") };
}
