import { NextRequest, NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase-admin";
import { runTestReminders } from "@/lib/test-reminders";
import { posliPushZakum } from "@/lib/push-zakum-server";
import { behCronu } from "@/lib/system-log";

// ─── Handler ───────────────────────────────────────────────────────────────

async function odesli(req: NextRequest) {
  const auth = req.headers.get("authorization");
  const expected = process.env.CRON_SECRET ? `Bearer ${process.env.CRON_SECRET}` : null;
  if (!expected || auth !== expected) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  // Připomínky na testy nanečisto se vezou s tímhle cronem. Běží první a ve vlastním try/catch, aby je nezablokoval problém s upozorněními níž.
  let reminders: unknown = null;
  try {
    reminders = await runTestReminders();
  } catch (err) {
    console.error("[daily-push] test-reminders selhaly", err);
    reminders = { ok: false, error: "exception" };
  }

  // Pas do přijímaček: po 30. 4. 2027 Premium skončí (nové měsíční předplatné datum pasu smaže, viz webhook). Před migrací 20261201 se nic nestane.
  let pasyUkonceno = 0;
  try {
    if (supabaseAdmin) {
      const { data } = await supabaseAdmin.from("user_premium").update({ is_premium: false })
        .lt("premium_do", new Date().toISOString()).eq("is_premium", true).select("user_id");
      pasyUkonceno = data?.length ?? 0;
    }
  } catch (err) {
    console.error("[daily-push] konec pasů selhal", err);
  }

  // Upozornění žákům: Úloha dne (Po, St, Pá). Sérii v ohrožení posílá /api/cron/push-serie v 18:00.
  const push = await posliPushZakum("uloha");
  return NextResponse.json({ ok: true, ...push, reminders, pasyUkonceno });
}

export async function POST(req: NextRequest) {
  // Bez tajemství se běh nezapisuje (cizí volání nesmí plnit log cronů)
  if (!process.env.CRON_SECRET || req.headers.get("authorization") !== `Bearer ${process.env.CRON_SECRET}`) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  return behCronu("daily-push", () => odesli(req));
}

export async function GET(req: NextRequest) {
  const auth = req.headers.get("authorization");
  const expected = process.env.CRON_SECRET ? `Bearer ${process.env.CRON_SECRET}` : null;
  if (!expected || auth !== expected) {
    return NextResponse.json({ endpoint: "daily-push cron", requiresSecret: true });
  }
  return behCronu("daily-push", () => odesli(req));
}
