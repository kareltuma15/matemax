/**
 * Odeslání upozornění žákům (jen server). Odběry čte service role: anonymnímu klientovi je databáze nevydá,
 * takže dřívější verze by neposlala nic, ani kdyby si je někdo zapnul.
 */
import { supabaseAdmin } from "./supabase-admin";
import { pragueDateStr } from "./date";
import { zapisPush } from "./zpravy-log";
import { nactiVstupy } from "./emaily/denni-beh";
import { coPoslat } from "./emaily/rozhodnuti";
import { jeHotovaUloha, nactiSeznamDne, ulohaDne } from "./uloha-dne";
import type { SbirkaStav } from "./sbirka";
import { temaLabel } from "@/types";
import { casyTerminu, jePapir, type PapirTermin } from "./online-test-papir-server";
import { posledniStart } from "./online-test-papir";
import { pushProZaka, textTestu, type BehPush, type ZpravaPush } from "./push-zakum";

interface Odber { endpoint: string; subscription: string; user_id: string }
export interface VysledekPush { sent: number; failed: number; skipped: number; removed: number }

async function nactiOdbery(uids?: string[]): Promise<Odber[]> {
  let q = supabaseAdmin!.from("push_subscriptions").select("endpoint, subscription, user_id").not("user_id", "is", null);
  if (uids) q = q.in("user_id", uids);
  const { data, error } = await q.limit(1000);
  if (error) throw new Error(error.message);
  return (data ?? []) as Odber[];
}

/** Komu už dnes nějaké upozornění odešlo. */
async function dnesUzPrislo(uids: string[], dnes: string): Promise<Set<string>> {
  const { data, error } = await supabaseAdmin!.from("zpravy").select("user_id, odeslano_at, stav").eq("kanal", "push").in("user_id", uids)
    .gte("odeslano_at", new Date(Date.now() - 30 * 3600_000).toISOString()).limit(1000);
  if (error) throw new Error(error.message);
  return new Set((data ?? []).filter((x) => x.stav !== "selhalo" && pragueDateStr(new Date(x.odeslano_at as string)) === dnes).map((x) => x.user_id as string));
}

/** Pošle každému jeho zprávu na všechna zapnutá zařízení, zapíše je do logu a smaže zařízení, která už neexistují. */
async function posli(odbery: Odber[], zpravy: Map<string, ZpravaPush>): Promise<VysledekPush> {
  const v: VysledekPush = { sent: 0, failed: 0, skipped: new Set(odbery.map((o) => o.user_id)).size - zpravy.size, removed: 0 };
  const komu = odbery.filter((o) => zpravy.has(o.user_id));
  if (!komu.length) return v;
  const webpush = (await import("web-push")).default;
  webpush.setVapidDetails("mailto:noreply@matematika-snadno.cz", process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY!, process.env.VAPID_PRIVATE_KEY!);
  const mrtve: string[] = [];
  await Promise.all(komu.map(async (o) => {
    const z = zpravy.get(o.user_id)!, id = crypto.randomUUID();
    let chyba: string | undefined;
    try {
      // Připomínka platí jen dnes: vypnutému telefonu se nedoručí až zítra
      await webpush.sendNotification(JSON.parse(o.subscription), JSON.stringify({ title: z.titulek, body: z.text, url: z.url, z: id }), { TTL: 4 * 3600 });
      v.sent++;
    } catch (e) {
      const kod = (e as { statusCode?: number })?.statusCode;
      chyba = String(kod ?? e);
      if (kod === 404 || kod === 410) { mrtve.push(o.endpoint); v.removed++; }
      v.failed++;
    }
    await zapisPush({ sablona: z.sablona, prijemceTyp: "zak", userId: o.user_id, predmet: z.titulek, ok: !chyba, chyba }, id);
  }));
  if (mrtve.length) await supabaseAdmin!.from("push_subscriptions").delete().in("endpoint", mrtve);
  return v;
}

const klice = () => !!process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY && !!process.env.VAPID_PRIVATE_KEY;

/** Běh v 16:00 (Úloha dne) a v 18:00 (série v ohrožení). */
export async function posliPushZakum(beh: BehPush): Promise<VysledekPush> {
  if (!supabaseAdmin) throw new Error("Chybí service role");
  if (!klice()) throw new Error("Chybí klíče VAPID");
  const odbery = await nactiOdbery();
  if (!odbery.length) return { sent: 0, failed: 0, skipped: 0, removed: 0 };
  const dnes = pragueDateStr();
  const uids = [...new Set(odbery.map((o) => o.user_id))];
  const [vstupy, prislo, sbirky, s5, s9] = await Promise.all([
    nactiVstupy(), dnesUzPrislo(uids, dnes),
    supabaseAdmin.from("user_sbirka").select("user_id, state").in("user_id", uids).limit(1000),
    nactiSeznamDne(5), nactiSeznamDne(9),
  ]);
  if (sbirky.error) throw new Error(sbirky.error.message);
  const sbirka = new Map((sbirky.data ?? []).map((x) => [x.user_id as string, x.state as SbirkaStav]));
  const zpravy = new Map<string, ZpravaPush>();
  for (const { u, vstup } of vstupy) {
    if (!uids.includes(u.id)) continue;
    const st = sbirka.get(u.id);
    const z = pushProZaka({
      beh, dnes, treninky: vstup.treninky,
      ulohaHotova: !!st && jeHotovaUloha(st, dnes),
      // e-maily odcházejí ve stejnou chvíli jako běh v 16:00: počítá se odeslaný i ten, který teprve odejde
      emailDnes: coPoslat(vstup) !== null || (vstup.stav.historie ?? []).some((t) => pragueDateStr(new Date(t)) === dnes),
      pushDnes: prislo.has(u.id),
      tema: temaLabel(ulohaDne(vstup.trida === 5 ? s5 : s9, dnes).tema),
    });
    if (z) zpravy.set(u.id, z);
  }
  return posli(odbery, zpravy);
}

/** „Test je otevřený“: první hodinu po otevření okna, jen zaplaceným přihláškám, které ještě nezačaly (cron online testu). */
export async function posliPushTestu(ted = new Date()): Promise<number> {
  if (!supabaseAdmin || !klice()) return 0;
  const { data, error } = await supabaseAdmin.from("online_test_sessions").select("*")
    .not("vysledky_g", "is", null).eq("vysledky_zkouska", false).eq("is_published", true)
    .lte("scheduled_at", ted.toISOString()).gte("scheduled_at", new Date(ted.getTime() - 3600_000).toISOString());
  if (error) throw new Error(error.message);
  let n = 0;
  for (const s of ((data ?? []) as PapirTermin[]).filter(jePapir)) {
    const konec = posledniStart(casyTerminu(s));
    if (ted.getTime() > konec) continue;
    const { data: pr, error: e1 } = await supabaseAdmin.from("online_test_enrollments").select("id, user_id").eq("session_id", s.id).eq("payment_status", "paid");
    if (e1) throw new Error(e1.message);
    if (!pr?.length) continue;
    const { data: sub, error: e2 } = await supabaseAdmin.from("online_test_submissions").select("enrollment_id").in("enrollment_id", pr.map((x) => x.id as string));
    if (e2) throw new Error(e2.message);
    const zacali = new Set((sub ?? []).map((x) => x.enrollment_id as string));
    const uids = [...new Set(pr.filter((x) => x.user_id && !zacali.has(x.id as string)).map((x) => x.user_id as string))];
    if (!uids.length) continue;
    const odbery = await nactiOdbery(uids);
    if (!odbery.length) continue;
    const prislo = await dnesUzPrislo(uids, pragueDateStr(ted));
    const z = textTestu(new Date(konec).toLocaleTimeString("cs-CZ", { hour: "numeric", minute: "2-digit", timeZone: "Europe/Prague" }), `/test/${s.id}`);
    n += (await posli(odbery, new Map(odbery.filter((o) => !prislo.has(o.user_id)).map((o) => [o.user_id, z])))).sent;
  }
  return n;
}
