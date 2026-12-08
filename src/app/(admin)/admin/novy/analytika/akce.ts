"use server";

/**
 * Akce Analytiky: útrata za reklamu za den (přešla ze starého adminu /admin/analytika). Ukládá se stejně jako dřív do
 * analytics_events jako ad_spend_saved { den, zdroj, castka, kliky }, poslední zápis za den a zdroj vyhrává.
 */
import { refresh } from "next/cache";
import { zapisAudit } from "@/lib/admin-audit";
import { vyzadujAdmina, jeE2e } from "@/lib/admin2/auth";
import { supabaseAdmin } from "@/lib/supabase-admin";

export async function ulozUtratu(den: string, zdroj: string, castka: number, kliky: number): Promise<void> {
  const admin = await vyzadujAdmina();
  if (await jeE2e()) return; // testy s demo daty nic nezapisují
  if (!/^\d{4}-\d{2}-\d{2}$/.test(den)) throw new Error("Chybí den");
  const z = zdroj.trim().slice(0, 100);
  if (!z) throw new Error("Chybí zdroj");
  const c = Math.max(0, Math.min(1_000_000, Math.round(Number(castka) || 0)));
  const k = Math.max(0, Math.min(1_000_000, Math.round(Number(kliky) || 0)));
  if (!supabaseAdmin) throw new Error("Chybí připojení k databázi");
  const { error } = await supabaseAdmin.from("analytics_events").insert({ user_id: null, event_name: "ad_spend_saved", properties: { den, zdroj: z, castka: c, kliky: k } });
  if (error) throw new Error(error.message);
  await zapisAudit({ adminId: admin.id, akce: "utrata_zapsana", detail: { den, zdroj: z, castka: c, kliky: k } });
  refresh();
}

/** Poznámka do grafu návštěvníků (např. „spuštěna reklama“, „nová úvodní stránka“), ukládá se jako chart_note_added { den, text }. */
export async function ulozPoznamku(den: string, text: string): Promise<void> {
  const admin = await vyzadujAdmina();
  if (await jeE2e()) return;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(den)) throw new Error("Chybí den");
  const t = text.trim().slice(0, 120);
  if (!t) throw new Error("Napiš text poznámky");
  if (!supabaseAdmin) throw new Error("Chybí připojení k databázi");
  const { error } = await supabaseAdmin.from("analytics_events").insert({ user_id: null, event_name: "chart_note_added", properties: { den, text: t } });
  if (error) throw new Error(error.message);
  await zapisAudit({ adminId: admin.id, akce: "poznamka_grafu", detail: { den, text: t } });
  refresh();
}
