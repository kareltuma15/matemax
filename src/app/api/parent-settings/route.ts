import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { supabaseAdmin } from "@/lib/supabase-admin";
import { jePlatnaFrekvence, normalizujFrekvenci } from "@/lib/report-frekvence";

// Nastavení reportu rodiče (/rodice/nastaveni). Frekvence jen weekly | monthly | vypnuto, protože jen ty
// pondělní cron opravdu umí (src/lib/report-frekvence.ts). Den odeslání se nevybírá: report chodí v pondělí ráno.

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
const SUPABASE_ANON_KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? "";

export async function GET(req: NextRequest) {
  const authHeader = req.headers.get("Authorization");
  if (!authHeader) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const supabaseParent = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
    global: { headers: { Authorization: authHeader } },
  });
  const { data: { user }, error } = await supabaseParent.auth.getUser();
  if (error || !user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  if (!supabaseAdmin) return NextResponse.json({ error: "Admin not configured" }, { status: 503 });

  const { data } = await supabaseAdmin
    .from("parent_settings")
    .select("report_frequency, inactive_alert")
    .eq("parent_email", user.email)
    .maybeSingle();
  const d = data as { report_frequency?: string | null; inactive_alert?: boolean | null } | null;

  // Stará hodnota „twice“ (Dvakrát týdně) se vrací jako weekly: tak ji cron vždycky posílal.
  return NextResponse.json({
    report_frequency: normalizujFrekvenci(d?.report_frequency),
    inactive_alert: d?.inactive_alert ?? true,
  });
}

export async function POST(req: NextRequest) {
  const authHeader = req.headers.get("Authorization");
  if (!authHeader) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = (await req.json().catch(() => ({}))) as {
    report_frequency?: unknown;
    inactive_alert?: unknown;
  };
  if (body.report_frequency !== undefined && !jePlatnaFrekvence(body.report_frequency)) {
    return NextResponse.json({ error: "Neznámá frekvence reportu." }, { status: 400 });
  }
  if (body.inactive_alert !== undefined && typeof body.inactive_alert !== "boolean") {
    return NextResponse.json({ error: "Neplatná hodnota upozornění." }, { status: 400 });
  }

  const supabaseParent = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
    global: { headers: { Authorization: authHeader } },
  });
  const { data: { user }, error } = await supabaseParent.auth.getUser();
  if (error || !user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  if (!supabaseAdmin) return NextResponse.json({ error: "Admin not configured" }, { status: 503 });

  // Upsert zapíše jen poslané sloupce, ostatní (třeba send_day ze staré verze stránky) zůstanou.
  const zmena: Record<string, unknown> = { parent_email: user.email, updated_at: new Date().toISOString() };
  if (body.report_frequency !== undefined) zmena.report_frequency = body.report_frequency;
  if (body.inactive_alert !== undefined) zmena.inactive_alert = body.inactive_alert;
  const { error: upsertErr } = await supabaseAdmin.from("parent_settings").upsert(zmena, { onConflict: "parent_email" });

  if (upsertErr) return NextResponse.json({ error: upsertErr.message }, { status: 500 });
  return NextResponse.json({ ok: true });
}
