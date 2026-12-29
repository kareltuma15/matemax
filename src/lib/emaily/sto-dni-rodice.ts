import { supabaseAdmin } from "@/lib/supabase-admin";
import { pragueDateStr } from "@/lib/date";
import { odhadDitete, tridaUzivatele } from "@/lib/odhad-server";
import { maPremium } from "@/lib/premium-server";
import { normalizujFrekvenci, posunDen } from "@/lib/report-frekvence";
import { odkazyReportu, posliEmail, stoDniRodici } from "./rodice";
import { STO_DNI, ZACATEK_SEZONY } from "./rozhodnuti";

/**
 * „100 dní do přijímaček“ rodičům (schváleno 29. 12. 2026): potvrzené propojení, dítě s Premium, report nevypnutý,
 * ve stejný den jako dětem dané třídy. Komu ten den už přišel pondělní přehled, tomu se nic dalšího neposílá
 * (dva e-maily v jeden den ne; přehled má odhad, tréninky i téma také). Jednou na propojení, i když běh proběhne víckrát.
 */
export async function stoDniRodicum(nanecisto: boolean): Promise<{ posle: number; vysledky: string[] }> {
  const dnes = pragueDateStr();
  const vysledky: string[] = [];
  let posle = 0;
  if (!supabaseAdmin || !Object.values(STO_DNI).includes(dnes)) return { posle, vysledky };

  const [links, nastaveni, odeslane] = await Promise.all([
    supabaseAdmin.from("parent_child_link").select("id, parent_email, child_user_id").eq("verified", true),
    supabaseAdmin.from("parent_settings").select("parent_email, report_frequency"),
    supabaseAdmin.from("analytics_events").select("created_at, properties").eq("event_name", "email_sent")
      .in("properties->>e", ["report", "sto_dni_rodic"]).gte("created_at", new Date(Date.now() - 3 * 86400000).toISOString()).limit(1000),
  ]);
  // Bez nastavení nebo záznamů radši nic: jeden vynechaný e-mail je lepší než e-mail tomu, kdo ho odhlásil
  const chyba = links.error ?? nastaveni.error ?? odeslane.error;
  if (chyba) throw new Error(chyba.message);

  const vypnuto = new Set((nastaveni.data ?? []).filter((s) => normalizujFrekvenci(s.report_frequency) === "vypnuto").map((s) => String(s.parent_email).toLowerCase()));
  const uzOdeslano = new Set<string>();
  const dnesReport = new Set<string>();
  for (const e of odeslane.data ?? []) {
    const p = (e.properties ?? {}) as { e?: string; dite?: string; propojeni?: string };
    if (p.e === "sto_dni_rodic" && p.propojeni) uzOdeslano.add(p.propojeni);
    if (p.e === "report" && p.dite && pragueDateStr(new Date(e.created_at)) === dnes) dnesReport.add(p.dite);
  }

  for (const l of (links.data ?? []) as { id: string; parent_email: string | null; child_user_id: string }[]) {
    try {
      if (!l.parent_email || vypnuto.has(l.parent_email.toLowerCase()) || uzOdeslano.has(l.id) || dnesReport.has(l.child_user_id)) continue;
      const { data } = await supabaseAdmin.auth.admin.getUserById(l.child_user_id);
      const dite = data?.user;
      if (!dite || dite.app_metadata?.testovaci || pragueDateStr(new Date(dite.created_at)) < ZACATEK_SEZONY) continue;
      if (STO_DNI[tridaUzivatele(dite)] !== dnes || !(await maPremium(dite.id))) continue;
      posle++;
      if (nanecisto) continue;

      const [o, { data: dny, error }] = await Promise.all([
        odhadDitete(supabaseAdmin, dite, dnes),
        supabaseAdmin.from("sessions").select("date").eq("user_id", dite.id).gte("date", posunDen(dnes, -29)).limit(1000),
      ]);
      if (error) throw new Error(error.message);
      const obsah = stoDniRodici({
        odhad: o.bezDat ? null : { celkem: o.celkem, max: o.max, tema: o.nejvicBodu?.label ?? null },
        dnuTreninku: new Set((dny ?? []).map((r) => r.date)).size,
      });
      const ok = await posliEmail(l.parent_email, obsah, "sto_dni_rodic", odkazyReportu(l.id), { vlastnosti: { dite: dite.id, propojeni: l.id } });
      vysledky.push(ok ? "odesláno" : "chyba");
    } catch (e) {
      console.error("[sto-dni-rodice] propojení selhalo:", e);
      vysledky.push("chyba");
    }
  }
  return { posle, vysledky };
}
