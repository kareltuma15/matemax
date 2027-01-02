import { NextRequest, NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase-admin";
import { behCronu } from "@/lib/system-log";
import { upozorniAdmina } from "@/lib/admin-push";
import { nactiZaky } from "@/lib/admin2/data";
import { nactiNedokoncene } from "@/lib/admin2/nedokoncene";

/**
 * Nedokončené platby, každých 10 minut: hodinu po otevření nezaplacené platby přijde Karlovi upozornění na telefon.
 * Každá platba se hlásí jednou. V tichých hodinách se nepošle nic a zkusí se to ráno. Žákům ani rodičům tahle úloha nic neposílá.
 */
export const maxDuration = 60;

async function prace(): Promise<{ ok: true; odeslano: number }> {
  if (!supabaseAdmin) return { ok: true, odeslano: 0 };
  // Většinu běhů není co řešit: nejdřív jeden levný dotaz, až pak seznam žáků
  const { count, error } = await supabaseAdmin.from("analytics_events").select("id", { count: "exact", head: true }).eq("event_name", "platba_otevrena").gte("created_at", new Date(Date.now() - 86_400_000).toISOString());
  if (error) throw new Error(error.message);
  if (!count) return { ok: true, odeslano: 0 };
  const zaci = await nactiZaky({ demo: false, sdileni: false }), podleId = new Map(zaci.map((z) => [z.id, z]));
  let odeslano = 0;
  for (const n of await nactiNedokoncene(zaci, { demo: false })) {
    if (n.upozorneno || Date.now() - Date.parse(n.cas) > 86_400_000) continue;
    const z = podleId.get(n.userId)!;
    const doruceno = await upozorniAdmina("platba", `Nedokončená platba: ${z.jmeno ?? "Žák"} (${z.trida}. tř.)`, `${n.nazev}, ${n.castka} Kč. Platba otevřená před víc než hodinou, zatím nezaplaceno.`, `/admin/novy/zaci/${n.userId}`, `Nedokončená platba: ${n.nazev}, ${n.castka} Kč`);
    if (!doruceno) continue;
    await supabaseAdmin.from("analytics_events").insert({ user_id: n.userId, event_name: "platba_upozorneno", properties: { platba: n.platba } });
    odeslano++;
  }
  return { ok: true, odeslano };
}

/** Do přehledu běhů se zapíše jen běh, který něco poslal nebo selhal. */
async function handler() {
  try {
    const v = await prace();
    return v.odeslano ? behCronu("nedokoncene-platby", async () => NextResponse.json(v)) : NextResponse.json(v);
  } catch (e) {
    return behCronu("nedokoncene-platby", async () => { throw e; });
  }
}

export async function GET(req: NextRequest) {
  if (!process.env.CRON_SECRET || req.headers.get("authorization") !== `Bearer ${process.env.CRON_SECRET}`) return NextResponse.json({ endpoint: "nedokoncene-platby cron", requiresSecret: true });
  return handler();
}
