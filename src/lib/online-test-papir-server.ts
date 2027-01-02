/**
 * Online test na papír: věci jen pro server. Volání Vyhodnocení testů (klíč MATEMAX_API_KEY jen ve Vercelu),
 * neveřejné úložiště PDF, odeslání fotek archu s opakováním a připomínka rodičům v den testu.
 */
import { supabaseAdmin } from "./supabase-admin";
import { pragueDateStr } from "./date";
import { sendPapirPotvrzeni, sendPapirPripominka, type PapirEmailOpts } from "./online-test-emails";
import type { Doklad } from "./emaily/doklad";
import { upozorniAdmina } from "./admin-push";
import {
  MIN, ARCH_DRZET_H, archKeSmazani, archZUloziste, dalsiPokus, kdyHlidatZadani, minutPsani, pocetStranPdf, posledniStart, stavMistnosti, uzaverkaNahrani, vyhodnotOdpoved,
  type ArchSoubor, type CasyTerminu, type VysledekProVyhodnoceni,
} from "./online-test-papir";

export const VYHODNOCENI = "https://vysledky.matematika-snadno.cz";
const BUCKET_PDF = "test-sessions";
const BUCKET_ARCH = "submissions";
/** Odkazy na fotky pro Vyhodnocení: chtějí aspoň 24 h, dáváme 72 h kvůli opakování. Pak se fotky smažou (smazOdeslaneArchy). */
const ARCH_URL_TTL = 60 * 60 * ARCH_DRZET_H;

/** Termín z online_test_sessions (select "*", nové sloupce jsou volitelné kvůli době před migrací). */
export interface PapirTermin {
  id: string;
  title: string;
  scheduled_at: string;
  duration_minutes: number;
  price_czk: number;
  capacity: number;
  is_published: boolean;
  trida?: number;
  zadani_pdf_url: string | null;
  zaznamovy_arch_pdf_url: string | null;
  okno_do?: string | null;
  tisk_minut?: number | null;
  nahrani_minut?: number | null;
  vysledky_g?: "m5" | "m9" | null;
  vysledky_d?: string | null;
  vysledky_n?: number | null;
  vysledky_zkouska?: boolean | null;
  arch_stran?: number | null;
  max_bodu?: number | null;
  definice_stazena_at?: string | null;
  definice_chyba?: string | null;
}

/** Je to test na papír s Vyhodnocením (ne starý test s pevným startem)? */
export const jePapir = (s: Partial<PapirTermin> | null | undefined): s is PapirTermin => !!s?.vysledky_g && !!s?.okno_do;

export function casyTerminu(s: PapirTermin): CasyTerminu {
  return {
    oknoOd: new Date(s.scheduled_at).getTime(),
    oknoDo: new Date(s.okno_do!).getTime(),
    tiskMin: s.tisk_minut ?? 15,
    psaniMin: s.duration_minutes || 70,
    nahraniMin: s.nahrani_minut ?? 15,
  };
}

export function emailOpts(s: PapirTermin, osloveni: string): PapirEmailOpts {
  const c = casyTerminu(s);
  return {
    osloveni, sessionId: s.id, zkouska: !!s.vysledky_zkouska,
    oknoOd: s.scheduled_at, oknoDo: s.okno_do!, posledniStart: new Date(posledniStart(c)).toISOString(),
  };
}

const klic = () => process.env.MATEMAX_API_KEY ?? "";

async function volej(cesta: string, init: RequestInit & { timeoutMs?: number } = {}): Promise<{ status: number | null; telo: unknown }> {
  if (!klic()) return { status: null, telo: { error: "chybi_klic" } };
  const ctl = new AbortController();
  const t = setTimeout(() => ctl.abort(), init.timeoutMs ?? 30_000);
  try {
    const res = await fetch(`${VYHODNOCENI}${cesta}`, {
      ...init,
      headers: { Authorization: `Bearer ${klic()}`, ...(init.body ? { "Content-Type": "application/json" } : {}), ...(init.headers ?? {}) },
      signal: ctl.signal,
      cache: "no-store",
    });
    const telo = await res.json().catch(() => null);
    return { status: res.status, telo };
  } catch {
    return { status: null, telo: null };
  } finally {
    clearTimeout(t);
  }
}

interface Definice { v: number; d: string; n?: number; g: "m5" | "m9"; limit_minut: number; max: number; zadani_pdf: string; arch_pdf: string; arch_stran: number; zkouska?: boolean }

/** Stáhne definici testu od Vyhodnocení a obě PDF uloží do neveřejného úložiště MateMaxu. */
export async function stahniDefinici(s: PapirTermin): Promise<{ ok: boolean; chyba?: string }> {
  if (!supabaseAdmin || !jePapir(s)) return { ok: false, chyba: "neni_papirovy_test" };
  const dotaz = s.vysledky_zkouska ? `zkouska=1&g=${s.vysledky_g}` : `d=${s.vysledky_d}&g=${s.vysledky_g}`;
  const { status, telo } = await volej(`/api/matemax/online-test?${dotaz}`);
  const def = telo as Definice | null;
  const zapisChybu = async (chyba: string) => {
    await supabaseAdmin!.from("online_test_sessions").update({ definice_chyba: `${new Date().toISOString()} ${chyba}` }).eq("id", s.id);
    return { ok: false, chyba };
  };
  if (status !== 200 || !def?.zadani_pdf || !def?.arch_pdf) {
    const e = (telo as { error?: string } | null)?.error;
    return zapisChybu(e ?? (status ? `HTTP ${status}` : "bez odpovědi"));
  }
  const ulozeno: Record<string, string> = {};
  for (const [nazev, url] of [["zadani", def.zadani_pdf], ["arch", def.arch_pdf]] as const) {
    try {
      const res = await fetch(url, { cache: "no-store" });
      if (!res.ok) return zapisChybu(`stažení ${nazev}.pdf: HTTP ${res.status}`);
      const data = await res.arrayBuffer();
      if (data.byteLength < 100) return zapisChybu(`${nazev}.pdf je prázdné`);
      const cesta = `online/${s.id}/${nazev}.pdf`;
      const { error } = await supabaseAdmin.storage.from(BUCKET_PDF).upload(cesta, data, { contentType: "application/pdf", upsert: true });
      if (error) return zapisChybu(`uložení ${nazev}.pdf: ${error.message}`);
      ulozeno[nazev] = cesta;
    } catch (e) {
      return zapisChybu(`stažení ${nazev}.pdf: ${e instanceof Error ? e.message : "chyba"}`);
    }
  }
  const { error } = await supabaseAdmin.from("online_test_sessions").update({
    zadani_pdf_url: ulozeno.zadani,
    zaznamovy_arch_pdf_url: ulozeno.arch,
    arch_stran: def.arch_stran,
    max_bodu: def.max,
    vysledky_n: def.n ?? null,
    vysledky_d: def.d,
    duration_minutes: def.limit_minut || 70,
    definice_stazena_at: new Date().toISOString(),
    definice_chyba: null,
  }).eq("id", s.id);
  if (error) return { ok: false, chyba: error.message };
  return { ok: true };
}

/** Stáhne chybějící definice: zkoušku hned, ostrý test od pátku před testem (Vyhodnocení ho uvolní nejpozději ve čtvrtek). */
export async function stahniChybejiciDefinice(ted = new Date()): Promise<{ stazeno: number; chyby: number; neniPripraveno: number }> {
  if (!supabaseAdmin) return { stazeno: 0, chyby: 0, neniPripraveno: 0 };
  const { data } = await supabaseAdmin.from("online_test_sessions").select("*")
    .not("vysledky_g", "is", null).is("zadani_pdf_url", null).gte("okno_do", ted.toISOString());
  let stazeno = 0, chyby = 0, neniPripraveno = 0;
  const dnes = pragueDateStr(ted);
  for (const s of (data ?? []) as PapirTermin[]) {
    if (!jePapir(s)) continue;
    // Skrytý ostrý termín (zrušený / odložený) se nestahuje – jinak by se celý den po 5 minutách ptal Vyhodnocení
    if (!s.vysledky_zkouska && !s.is_published) continue;
    const denTestu = pragueDateStr(new Date(s.scheduled_at));
    const patek = pragueDateStr(new Date(new Date(s.scheduled_at).getTime() - 24 * 60 * MIN));
    if (!s.vysledky_zkouska && dnes < patek && dnes !== denTestu) continue;
    const r = await stahniDefinici(s);
    if (r.ok) stazeno++;
    else if (r.chyba === "neni_pripraveno" || r.chyba === "zkusebni_test_neni") neniPripraveno++; // Vyhodnocení test ještě neuvolnilo, zkusí se za 5 minut
    else chyby++;
  }
  return { stazeno, chyby, neniPripraveno };
}

/** Stejné upozornění pošle Karlovi jen jednou (klíče už poslaných jsou v admin_nastaveni). */
async function upozorniJednou(klicUpozorneni: string, titulek: string, text: string, url: string): Promise<boolean> {
  if (!supabaseAdmin) return false;
  const { data, error } = await supabaseAdmin.from("admin_nastaveni").select("hodnota").eq("klic", "online_test_hlidani").maybeSingle();
  if (error) throw new Error(error.message);
  const poslano = ((data?.hodnota as { poslano?: unknown } | null)?.poslano ?? []) as string[];
  if (poslano.includes(klicUpozorneni)) return false;
  // Nejdřív zapsat, pak poslat: při chybě zápisu by jinak upozornění chodilo každých 5 minut
  const { error: e } = await supabaseAdmin.from("admin_nastaveni")
    .upsert({ klic: "online_test_hlidani", hodnota: { poslano: [...poslano, klicUpozorneni].slice(-100) }, upraveno_at: new Date().toISOString() });
  if (e) throw new Error(e.message);
  await upozorniAdmina("online_test", titulek, text, url, titulek); // titulky hlídání jsou bez jmen
  return true;
}

/** Den před testem od 15:00 a v den testu od 8:00: Vyhodnocení ještě neuvolnilo zadání termínu, který je na webu. */
export async function hlidejZadani(ted = new Date(), upozorni = upozorniJednou): Promise<number> {
  if (!supabaseAdmin) return 0;
  const { data, error } = await supabaseAdmin.from("online_test_sessions").select("*")
    .not("vysledky_g", "is", null).eq("vysledky_zkouska", false).eq("is_published", true).is("zadani_pdf_url", null).gte("okno_do", ted.toISOString());
  if (error) throw new Error(error.message);
  let n = 0;
  for (const s of ((data ?? []) as PapirTermin[]).filter(jePapir)) {
    const kdy = kdyHlidatZadani(ted, s.scheduled_at);
    if (!kdy) continue;
    const poslano = await upozorni(`zadani:${s.id}:${kdy}`, `Chybí zadání online testu, ${s.trida === 5 ? 5 : 9}. třída`,
      `${kdy === "rano" ? "Test je dnes" : "Test je zítra"}. Uvolni zadání ve Vyhodnocení testů, MateMax si ho pak do 5 minut stáhne sám.`, `/admin/novy/testy/${s.id}`);
    if (poslano) n++;
  }
  return n;
}

/**
 * Pojistka po uzávěrce fotek (test 9. 1.: 20:15): kdo fotky nahrál, ale neklepnul na Odeslat, tomu je appka zařadí k odeslání sama.
 * Kdo začal a nenahrál nic, na toho Karla jednou upozorní. Běží v cronu každých 5 minut, dva dny zpětně.
 */
export async function dohledejNeodeslane(ted = Date.now(), upozorni = upozorniJednou): Promise<{ odeslano: number; bezFotek: number; chyby: number }> {
  const r = { odeslano: 0, bezFotek: 0, chyby: 0 };
  if (!supabaseAdmin) return r;
  const { data: terminy, error } = await supabaseAdmin.from("online_test_sessions").select("*").not("vysledky_g", "is", null)
    .gte("okno_do", new Date(ted - 48 * 60 * MIN).toISOString()).lte("okno_do", new Date(ted).toISOString());
  if (error) throw new Error(error.message);
  for (const s of ((terminy ?? []) as PapirTermin[]).filter(jePapir)) {
    // Dvě minuty navíc: strana, která se začala nahrávat těsně před koncem, ještě doběhne
    if (ted <= uzaverkaNahrani(casyTerminu(s)) + 2 * MIN) continue;
    const { data: prihlasky, error: e1 } = await supabaseAdmin.from("online_test_enrollments").select("id").eq("session_id", s.id).eq("payment_status", "paid").limit(1000);
    if (e1) { r.chyby++; continue; }
    const ids = (prihlasky ?? []).map((p) => p.id as string);
    let bez = 0, doslo = 0;
    for (let i = 0; i < ids.length; i += 100) {
      const { data: rozepsane, error: e2 } = await supabaseAdmin.from("online_test_submissions").select("id")
        .in("enrollment_id", ids.slice(i, i + 100)).not("zacatek_at", "is", null).is("submitted_at", null);
      if (e2) { r.chyby++; continue; }
      for (const { id } of (rozepsane ?? []) as { id: string }[]) {
        const uloziste = supabaseAdmin.storage.from(BUCKET_ARCH);
        const { data: obsah, error: e3 } = await uloziste.list(id, { limit: 200 });
        if (e3) { r.chyby++; continue; }
        const { soubory, nahrano } = archZUloziste(id, (obsah ?? []).map((o) => ({ nazev: o.name, velikost: Number((o.metadata as { size?: number } | null)?.size ?? 0) })));
        if (!soubory.length || !nahrano) { bez++; continue; }
        for (const f of soubory) {
          if (f.typ !== "application/pdf") continue;
          const { data: pdf } = await uloziste.download(f.cesta);
          if (pdf) f.stran = pocetStranPdf(new TextDecoder("latin1").decode(await pdf.arrayBuffer()));
        }
        // Podmínka submitted_at = null hlídá, aby se nepřepsalo odevzdání, které mezitím přišlo od dítěte
        const { data: zapsano, error: e4 } = await supabaseAdmin.from("online_test_submissions").update({
          arch_soubory: soubory, photo_urls: soubory.map((f) => f.cesta), submitted_at: new Date(nahrano).toISOString(), status: "submitted",
          vysledky_stav: "ceka", vysledky_pokusy: 0, vysledky_chyba: null, vysledky_dalsi_pokus: new Date(ted).toISOString(),
        }).eq("id", id).is("submitted_at", null).select("id");
        if (e4) { r.chyby++; continue; }
        if (!zapsano?.length) continue;
        // Samotné předání Vyhodnocení dělá hned potom odesliCekajici, i s opakováním
        doslo++; r.odeslano++;
      }
    }
    r.bezFotek += bez;
    const co = s.vysledky_zkouska ? "Zkouška online testu" : "Online test", tr = `${s.trida === 5 ? 5 : 9}. třída`, url = `/admin/novy/testy/${s.id}`;
    if (doslo) await upozorni(`doslano:${s.id}:${ted}`, `${co}, ${tr}: archy odeslané za děti`, `Nahrané fotky bez klepnutí na Odeslat: ${doslo}. Appka je předává Vyhodnocení, zkontroluj počet stran.`, url);
    if (bez) await upozorni(`bezfotek:${s.id}`, `${co}, ${tr}: chybí fotky archu`, `Test začali, ale arch nenahráli: ${bez}. V detailu termínu najdeš e-mail rodiče.`, url);
  }
  return r;
}

/** Krátkodobý odkaz na PDF z neveřejného úložiště. */
export async function odkazNaPdf(cesta: string | null, platnostS: number): Promise<string | null> {
  if (!supabaseAdmin || !cesta) return null;
  const { data } = await supabaseAdmin.storage.from(BUCKET_PDF).createSignedUrl(cesta, Math.max(60, Math.round(platnostS)));
  return data?.signedUrl ?? null;
}

interface RadekOdevzdani {
  id: string;
  enrollment_id: string;
  submitted_at: string | null;
  zacatek_at: string | null;
  psani_od: string | null;
  psani_do: string | null;
  arch_soubory: ArchSoubor[] | null;
  vysledky_id: string | null;
  vysledky_stav: string | null;
  vysledky_odeslano_at: string | null;
  vysledky_pokusy: number | null;
}

/** Pošle jedno odevzdání do Vyhodnocení (stejné id při opakování). Výsledek zapíše k odevzdání. */
export async function posliVysledek(submissionId: string): Promise<{ stav: string; chyba: string | null }> {
  if (!supabaseAdmin) return { stav: "chyba", chyba: "Not configured" };
  const { data: sub } = await supabaseAdmin.from("online_test_submissions").select("*").eq("id", submissionId).maybeSingle();
  const o = sub as RadekOdevzdani | null;
  if (!o?.arch_soubory?.length || !o.vysledky_id) return { stav: "chyba", chyba: "chybí soubory nebo id" };
  if (o.arch_soubory.some((f) => f.smazano)) return { stav: "chyba", chyba: "fotky archu už jsou smazané (72 h po odeslání)" };
  const { data: enr } = await supabaseAdmin.from("online_test_enrollments").select("*").eq("id", o.enrollment_id).maybeSingle();
  const { data: ses } = enr ? await supabaseAdmin.from("online_test_sessions").select("*").eq("id", enr.session_id).maybeSingle() : { data: null };
  const s = ses as PapirTermin | null;
  if (!enr || !jePapir(s)) return { stav: "chyba", chyba: "chybí přihláška nebo termín" };

  const arch: string[] = [];
  for (const f of o.arch_soubory) {
    const { data } = await supabaseAdmin.storage.from(BUCKET_ARCH).createSignedUrl(f.cesta, ARCH_URL_TTL);
    if (!data?.signedUrl) return ulozStav(o, { stav: "ceka", chyba: `odkaz na ${f.cesta} nevznikl` });
    arch.push(data.signedUrl);
  }
  const { data: prop } = await supabaseAdmin.from("vysledky_propojeni").select("link_id, g").eq("user_id", enr.user_id).is("zruseno_at", null).maybeSingle();
  const c = casyTerminu(s);
  const odevzdano = o.submitted_at ? new Date(o.submitted_at).getTime() : null;
  const st = stavMistnosti(c, {
    zacatek: o.zacatek_at ? new Date(o.zacatek_at).getTime() : null,
    psaniOd: o.psani_od ? new Date(o.psani_od).getTime() : null,
    psaniDo: o.psani_do ? new Date(o.psani_do).getTime() : null,
    odevzdano,
  }, Date.now());
  const minut = minutPsani(c, st, odevzdano);
  const telo: VysledekProVyhodnoceni = {
    v: 1,
    id: o.vysledky_id,
    d: s.vysledky_d!,
    ...(s.vysledky_n ? { n: s.vysledky_n } : {}),
    g: s.vysledky_g!,
    zak: { osloveni: String(enr.osloveni ?? "").slice(0, 40) },
    rodic: { email: String(enr.rodic_email ?? ""), ...(enr.souhlas_at ? { souhlas: new Date(enr.souhlas_at).toISOString() } : {}) },
    link_id: prop && prop.g === s.vysledky_g ? prop.link_id : null,
    cas: {
      ...(st.psaniOd ? { start: new Date(st.psaniOd).toISOString() } : {}),
      ...(odevzdano ? { odevzdano: new Date(odevzdano).toISOString() } : {}),
      ...(minut != null ? { minut } : {}),
    },
    arch,
    zkouska: !!s.vysledky_zkouska,
  };
  const { status, telo: odp } = await volej("/api/matemax/online-vysledek", { method: "POST", body: JSON.stringify(telo), timeoutMs: 60_000 });
  return ulozStav(o, vyhodnotOdpoved(status, odp));
}

async function ulozStav(o: RadekOdevzdani, v: { stav: "odeslano" | "ceka" | "chyba"; chyba: string | null }) {
  const pokusy = (o.vysledky_pokusy ?? 0) + 1;
  await supabaseAdmin!.from("online_test_submissions").update({
    vysledky_stav: v.stav,
    vysledky_pokusy: pokusy,
    vysledky_chyba: v.chyba,
    vysledky_dalsi_pokus: v.stav === "ceka" ? new Date(dalsiPokus(pokusy, Date.now())).toISOString() : null,
    ...(v.stav === "odeslano" ? { vysledky_odeslano_at: new Date().toISOString() } : {}),
  }).eq("id", o.id);
  return v;
}

/** Zopakuje odeslání, kterým nastal čas dalšího pokusu (volá cron každých 5 minut a admin přehled). */
export async function odesliCekajici(limit = 15): Promise<{ odeslano: number; ceka: number; chyba: number }> {
  const r = { odeslano: 0, ceka: 0, chyba: 0 };
  if (!supabaseAdmin) return r;
  const { data } = await supabaseAdmin.from("online_test_submissions").select("id")
    .eq("vysledky_stav", "ceka").lte("vysledky_dalsi_pokus", new Date().toISOString())
    .order("vysledky_dalsi_pokus", { ascending: true }).limit(limit);
  for (const { id } of data ?? []) {
    const v = await posliVysledek(id as string);
    if (v.stav === "odeslano") r.odeslano++; else if (v.stav === "ceka") r.ceka++; else r.chyba++;
  }
  return r;
}

/**
 * Smaže z úložiště fotky archů, které už 72 h leží ve Vyhodnocení testů (Karel 4. 12. 2026, zásady ochrany osobních
 * údajů). V arch_soubory zůstane cesta, typ a počet stran s časem smazání, aby admin a žák viděli, že arch odevzdal.
 * Volá cron online-test každých 5 minut; mimo dny po testu nic nenajde.
 */
export async function smazOdeslaneArchy(ted = Date.now(), limit = 50): Promise<{ smazano: number; chyby: number }> {
  const r = { smazano: 0, chyby: 0 };
  if (!supabaseAdmin) return r;
  const hranice = new Date(ted - ARCH_DRZET_H * 60 * MIN).toISOString();
  const { data } = await supabaseAdmin.from("online_test_submissions").select("id, vysledky_stav, vysledky_odeslano_at, arch_soubory")
    .eq("vysledky_stav", "odeslano").lte("vysledky_odeslano_at", hranice).not("arch_soubory", "is", null)
    .order("vysledky_odeslano_at", { ascending: true }).limit(limit * 4);
  for (const o of (data ?? []) as Pick<RadekOdevzdani, "id" | "vysledky_stav" | "vysledky_odeslano_at" | "arch_soubory">[]) {
    if (r.smazano >= limit) break;
    if (!archKeSmazani(o, ted)) continue;
    const zbyva = (o.arch_soubory ?? []).filter((f) => !f.smazano);
    const { error } = await supabaseAdmin.storage.from(BUCKET_ARCH).remove(zbyva.map((f) => f.cesta));
    if (error) { r.chyby++; continue; }
    const kdy = new Date(ted).toISOString();
    await supabaseAdmin.from("online_test_submissions").update({ arch_soubory: (o.arch_soubory ?? []).map((f) => (f.smazano ? f : { ...f, smazano: kdy })) }).eq("id", o.id);
    r.smazano++;
  }
  return r;
}

/** Potvrzení přihlášky rodiči (po platbě i s dokladem, u zkoušky hned a bez něj). Hlídá se přes confirm_sent_at. */
export async function posliPotvrzeniPapir(enrollmentId: string, doklad: Doklad | null = null): Promise<boolean> {
  if (!supabaseAdmin) return false;
  const { data: e } = await supabaseAdmin.from("online_test_enrollments").select("*").eq("id", enrollmentId).maybeSingle();
  if (!e || e.confirm_sent_at || !e.rodic_email) return false;
  const { data: s } = await supabaseAdmin.from("online_test_sessions").select("*").eq("id", e.session_id).maybeSingle();
  if (!jePapir(s as PapirTermin)) return false;
  const ok = await sendPapirPotvrzeni(e.rodic_email, { ...emailOpts(s as PapirTermin, e.osloveni ?? ""), doklad });
  if (ok) await supabaseAdmin.from("online_test_enrollments").update({ confirm_sent_at: new Date().toISOString() }).eq("id", enrollmentId);
  return ok;
}

/** Připomínka rodičům v den testu od 8:00 (jen ostrý test, ne zkouška). */
export async function posliPripominkyDne(ted = new Date()): Promise<{ odeslano: number }> {
  if (!supabaseAdmin) return { odeslano: 0 };
  const hodina = Number(new Intl.DateTimeFormat("cs-CZ", { hour: "numeric", hour12: false, timeZone: "Europe/Prague" }).format(ted));
  if (hodina < 8) return { odeslano: 0 };
  const dnes = pragueDateStr(ted);
  const { data } = await supabaseAdmin.from("online_test_sessions").select("*")
    .not("vysledky_g", "is", null).eq("vysledky_zkouska", false).eq("is_published", true).gte("okno_do", ted.toISOString());
  let odeslano = 0;
  for (const s of (data ?? []) as PapirTermin[]) {
    if (!jePapir(s) || pragueDateStr(new Date(s.scheduled_at)) !== dnes) continue;
    if (ted.getTime() > posledniStart(casyTerminu(s))) continue;
    const { data: prihlasky } = await supabaseAdmin.from("online_test_enrollments").select("id, osloveni, rodic_email")
      .eq("session_id", s.id).eq("payment_status", "paid").is("pripominka_den_at", null);
    for (const e of prihlasky ?? []) {
      if (!e.rodic_email) continue;
      if (await sendPapirPripominka(e.rodic_email, emailOpts(s, e.osloveni ?? ""))) {
        await supabaseAdmin.from("online_test_enrollments").update({ pripominka_den_at: new Date().toISOString() }).eq("id", e.id);
        odeslano++;
      }
    }
  }
  return { odeslano };
}

/**
 * Kontroly ze zadání Vyhodnocení (zkouška do 3. 12.): špatný klíč → 401, opakované poslání se stejným id → 200,
 * soubor HEIC → 400 foto_typ. Jen pro zkoušku (zkouska: true), nic se nezapíše k ostrým výsledkům.
 */
export async function kontrolyZkousky(sessionId: string): Promise<{ nazev: string; ok: boolean; detail: string }[]> {
  const vysledky: { nazev: string; ok: boolean; detail: string }[] = [];
  if (!supabaseAdmin) return [{ nazev: "databáze", ok: false, detail: "Not configured" }];
  const { data: ses } = await supabaseAdmin.from("online_test_sessions").select("*").eq("id", sessionId).maybeSingle();
  const s = ses as PapirTermin | null;
  if (!jePapir(s) || !s.vysledky_zkouska) return [{ nazev: "termín", ok: false, detail: "kontroly jen u zkoušky" }];

  const spatny = await volej(`/api/matemax/online-test?zkouska=1&g=${s.vysledky_g}`, { headers: { Authorization: "Bearer spatny-klic" } });
  vysledky.push({ nazev: "špatný klíč", ok: spatny.status === 401, detail: `HTTP ${spatny.status ?? "bez odpovědi"} ${JSON.stringify(spatny.telo)}` });

  const { data: prihlasky } = await supabaseAdmin.from("online_test_enrollments").select("id").eq("session_id", s.id);
  const { data: sub } = (prihlasky ?? []).length
    ? await supabaseAdmin.from("online_test_submissions").select("id").in("enrollment_id", prihlasky!.map((p) => p.id)).eq("vysledky_stav", "odeslano").limit(1).maybeSingle()
    : { data: null };
  if (sub) {
    const v = await posliVysledek(sub.id as string);
    vysledky.push({ nazev: "opakované poslání se stejným id", ok: v.stav === "odeslano", detail: v.chyba ?? "přijato" });
  } else {
    vysledky.push({ nazev: "opakované poslání se stejným id", ok: false, detail: "nejdřív odevzdej zkoušku v testové místnosti" });
  }

  const cesta = `kontrola/${s.id}/foto.heic`;
  await supabaseAdmin.storage.from(BUCKET_ARCH).upload(cesta, new Uint8Array(2048).fill(7), { contentType: "image/heic", upsert: true });
  const { data: odkaz } = await supabaseAdmin.storage.from(BUCKET_ARCH).createSignedUrl(cesta, 3600);
  const heic = await volej("/api/matemax/online-vysledek", {
    method: "POST", timeoutMs: 60_000,
    body: JSON.stringify({
      v: 1, id: crypto.randomUUID(), d: s.vysledky_d, g: s.vysledky_g, zak: { osloveni: "Kontrola" },
      rodic: { email: "kontrola@example.com" }, link_id: null, arch: [odkaz?.signedUrl ?? ""], zkouska: true,
    }),
  });
  const detail = (heic.telo as { detail?: string } | null)?.detail;
  vysledky.push({ nazev: "fotka HEIC se odmítne", ok: heic.status === 400 && detail === "foto_typ", detail: `HTTP ${heic.status ?? "bez odpovědi"} ${JSON.stringify(heic.telo)}` });
  return vysledky;
}
