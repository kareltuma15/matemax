import { NextRequest, NextResponse } from "next/server";
import { behCronu } from "@/lib/system-log";
import { posliPushZakum } from "@/lib/push-zakum-server";

/** Série v ohrožení: každý den v 17:00 UTC (18:00 v zimě, 19:00 v létě), pravidla v lib/push-zakum.ts. */
export const maxDuration = 60;

const povoleno = (req: NextRequest) => !!process.env.CRON_SECRET && req.headers.get("authorization") === `Bearer ${process.env.CRON_SECRET}`;
const beh = () => behCronu("push-serie", async () => NextResponse.json({ ok: true, ...(await posliPushZakum("serie")) }));
export async function GET(req: NextRequest) {
  if (!povoleno(req)) return NextResponse.json({ endpoint: "push-serie cron", requiresSecret: true });
  return beh();
}
export async function POST(req: NextRequest) {
  if (!povoleno(req)) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  return beh();
}
