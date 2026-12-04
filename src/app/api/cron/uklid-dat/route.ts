import { NextRequest, NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase-admin";
import { behCronu } from "@/lib/system-log";
import { hraniceRetence, TABULKY_RETENCE, RETENCE_MESICU, CHYBY_DNI } from "@/lib/ochrana";

/**
 * Měsíční úklid záznamů aktivity (Karel 4. 12. 2026, zásady ochrany osobních údajů), pravidla v TABULKY_RETENCE:
 * události a spárování návštěv s účtem starší 12 měsíců smazat, odpovědi starší 12 měsíců odpojit od účtu
 * (zůstanou jen pro statistiku úloh), záznamy chyb starší 90 dní smazat. Pokrok žáka (karty opakování, Sbírka,
 * denní souhrny tréninku, plán) zůstává, dokud účet existuje. Účty 3 roky bez aktivity řeší cron neaktivni-ucty.
 */
export const maxDuration = 300;

async function handler() {
  if (!supabaseAdmin) return NextResponse.json({ error: "Chybí service role" }, { status: 500 });
  const db = supabaseAdmin;
  const ted = Date.now();
  const vysledek: Record<string, { akce: string; starsiNez: string; pocet: number }> = {};
  const chyby: string[] = [];
  for (const { tabulka, sloupec, akce, dni } of TABULKY_RETENCE) {
    const pred = hraniceRetence(ted, dni);
    const { error, count } = akce === "odpojit"
      ? await db.from(tabulka).update({ user_id: null }, { count: "exact" }).lt(sloupec, pred).not("user_id", "is", null)
      : await db.from(tabulka).delete({ count: "exact" }).lt(sloupec, pred);
    if (error) { if (!/does not exist|schema cache/i.test(error.message)) chyby.push(`${tabulka}: ${error.message}`); continue; }
    vysledek[tabulka] = { akce, starsiNez: pred, pocet: count ?? 0 };
  }
  return NextResponse.json({ ok: chyby.length === 0, mesicu: RETENCE_MESICU, chybyDni: CHYBY_DNI, vysledek, ...(chyby.length ? { chyby } : {}) });
}

const povoleno = (req: NextRequest) => !!process.env.CRON_SECRET && req.headers.get("authorization") === `Bearer ${process.env.CRON_SECRET}`;
export async function GET(req: NextRequest) {
  if (!povoleno(req)) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  return behCronu("uklid-dat", handler);
}
