import { NextRequest, NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase-admin";
import { rateLimit, clientIp } from "@/lib/rate-limit";
import { smazUcetKompletne } from "@/lib/smazani-uctu";
import { jeAdminEmail } from "@/lib/admin-auth";
import { zapisChybu } from "@/lib/system-log";

/**
 * Žák si sám smaže účet (Profil → Smazat účet, Karel 3. 12. 2026). Potvrzení napsáním „SMAZAT“.
 * POST { potvrzeni: "SMAZAT" } s hlavičkou Authorization: Bearer <token> → { ok: true } · chyba → { error }.
 */
export async function POST(req: NextRequest) {
  if (!rateLimit(`ucet-smazat:${clientIp(req)}`, 5, 10 * 60_000)) return NextResponse.json({ error: "Příliš mnoho pokusů. Zkus to za chvíli." }, { status: 429 });
  if (!supabaseAdmin) return NextResponse.json({ error: "Smazání teď nejde, zkus to později." }, { status: 503 });
  const token = req.headers.get("authorization")?.replace(/^Bearer\s+/i, "");
  if (!token) return NextResponse.json({ error: "Nejsi přihlášený." }, { status: 401 });
  const { data: { user } } = await supabaseAdmin.auth.getUser(token);
  if (!user) return NextResponse.json({ error: "Nejsi přihlášený." }, { status: 401 });
  const b = (await req.json().catch(() => ({}))) as { potvrzeni?: string };
  if ((b.potvrzeni ?? "").trim().toUpperCase() !== "SMAZAT") return NextResponse.json({ error: "Pro smazání napiš SMAZAT." }, { status: 400 });
  if (jeAdminEmail(user.email)) return NextResponse.json({ error: "Účet admina se takhle smazat nedá." }, { status: 403 });
  const v = await smazUcetKompletne(user.id);
  if (!v.ok) {
    await zapisChybu({ zdroj: "server", zprava: `Smazání účtu žákem selhalo: ${v.chyby.join("; ").slice(0, 300)}`, cesta: "/api/ucet/smazat" });
    const text = v.predplatne === "chyba" ? "Nepodařilo se zrušit předplatné. Napiš nám prosím na info@matematika-snadno.cz, smažeme účet ručně." : "Účet se nepodařilo smazat. Zkus to znovu, nebo nám napiš na info@matematika-snadno.cz.";
    return NextResponse.json({ error: text }, { status: 500 });
  }
  return NextResponse.json({ ok: true, predplatne: v.predplatne });
}
