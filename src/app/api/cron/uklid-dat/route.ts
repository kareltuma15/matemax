import { NextRequest, NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase-admin";
import { behCronu } from "@/lib/system-log";
import { hraniceRetence, TABULKY_RETENCE, RETENCE_MESICU } from "@/lib/ochrana";

/**
 * Mazání záznamů aktivity starších 12 měsíců (Karel 3. 12. 2026, zásady ochrany osobních údajů). Jednou měsíčně:
 * události a signál „jsem v appce“ (analytics_events), log odpovědí (odpovedi), spárování návštěv s účtem
 * (navstevy_ucet) a záznamy chyb (chyby). Pokrok žáka (karty opakování, Sbírka, denní souhrny tréninku, plán)
 * zůstává, dokud účet existuje. Datum poslední aktivity drží ucet_aktivita (kvůli 3 letům bez aktivity).
 */
export const maxDuration = 300;

async function handler() {
  if (!supabaseAdmin) return NextResponse.json({ error: "Chybí service role" }, { status: 500 });
  const db = supabaseAdmin;
  const pred = hraniceRetence();
  const smazano: Record<string, number> = {};
  const chyby: string[] = [];
  for (const { tabulka, sloupec } of TABULKY_RETENCE) {
    const { error, count } = await db.from(tabulka).delete({ count: "exact" }).lt(sloupec, pred);
    if (error) { if (!/does not exist|schema cache/i.test(error.message)) chyby.push(`${tabulka}: ${error.message}`); continue; }
    smazano[tabulka] = count ?? 0;
  }
  return NextResponse.json({ ok: chyby.length === 0, starsiNez: pred, mesicu: RETENCE_MESICU, smazano, ...(chyby.length ? { chyby } : {}) });
}

const povoleno = (req: NextRequest) => !!process.env.CRON_SECRET && req.headers.get("authorization") === `Bearer ${process.env.CRON_SECRET}`;
export async function GET(req: NextRequest) {
  if (!povoleno(req)) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  return behCronu("uklid-dat", handler);
}
