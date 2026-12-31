import { NextRequest, NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase-admin";
import { rateLimit } from "@/lib/rate-limit";
import { normalizujZapis, zapisSadu } from "@/lib/trenink-zapis-server";

/**
 * Průběžný zápis tréninku přihlášeného žáka (src/lib/trenink-zapis.ts). Sada = jeden řádek v procvicovani podle začátku
 * sady, opakované odeslání ho jen doplní. Do sessions (přehled pro rodiče, série, připomínky) jde vždy jen přírůstek.
 */
export async function POST(req: NextRequest) {
  if (!supabaseAdmin) return new NextResponse(null, { status: 503 });
  const token = req.headers.get("authorization")?.replace(/^Bearer\s+/i, "");
  if (!token) return new NextResponse(null, { status: 401 });
  const { data: { user } } = await supabaseAdmin.auth.getUser(token);
  if (!user) return new NextResponse(null, { status: 401 });
  if (!rateLimit(`trenink-zapis:${user.id}`, 60, 10 * 60_000)) return new NextResponse(null, { status: 429 });
  const z = normalizujZapis(await req.json().catch(() => null));
  if (!z) return new NextResponse(null, { status: 400 });

  return new NextResponse(null, { status: await zapisSadu(supabaseAdmin, user.id, z) });
}
