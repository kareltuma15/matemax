import { NextRequest, NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase-admin";
import { rateLimit } from "@/lib/rate-limit";
import { stavSoukromi } from "@/lib/soukromi-server";
import { nastavOdhlaseni } from "@/lib/emaily/odeslat";
import { VERZE_PODMINEK } from "@/lib/souhlasy";

/**
 * Soukromí žáka (Profil → E-maily a upozornění, karta s věkem na Domově; Karel 3. 12. 2026).
 * GET → stav (věk, souhlas rodiče, novinky, připomínky, upozornění).
 * POST { akce: "vek", vek15 } | { akce: "novinky", hodnota } | { akce: "pripominky", odhlaseno } | { akce: "push_vypnout", endpoint }.
 * Novinky smí žák mladší 15 let (nebo bez odpovědi na věk) zapnout jen se souhlasem rodiče.
 */
async function uzivatel(req: NextRequest) {
  if (!supabaseAdmin) return null;
  const token = req.headers.get("authorization")?.replace(/^Bearer\s+/i, "");
  if (!token) return null;
  const { data: { user } } = await supabaseAdmin.auth.getUser(token);
  return user ?? null;
}

export async function GET(req: NextRequest) {
  const user = await uzivatel(req);
  if (!user) return NextResponse.json({ error: "Nejsi přihlášený." }, { status: 401 });
  return NextResponse.json(await stavSoukromi(user));
}

export async function POST(req: NextRequest) {
  const user = await uzivatel(req);
  if (!user || !supabaseAdmin) return NextResponse.json({ error: "Nejsi přihlášený." }, { status: 401 });
  if (!rateLimit(`soukromi:${user.id}`, 30, 10 * 60_000)) return NextResponse.json({ error: "Moc změn za sebou, zkus to za chvíli." }, { status: 429 });
  const db = supabaseAdmin;
  const b = (await req.json().catch(() => ({}))) as { akce?: string; vek15?: unknown; hodnota?: unknown; odhlaseno?: unknown; zdroj?: unknown; endpoint?: unknown };
  const zdroj = b.zdroj === "domov" ? "domov" : "profil";

  if (b.akce === "vek" && typeof b.vek15 === "boolean") {
    const { error } = await db.auth.admin.updateUserById(user.id, { user_metadata: { ...user.user_metadata, vek15: b.vek15 } });
    if (error) return NextResponse.json({ error: "Nepodařilo se uložit." }, { status: 500 });
    await db.from("souhlasy").insert({ user_id: user.id, druh: "vek15", verze: VERZE_PODMINEK, udelen: b.vek15, zdroj });
  } else if (b.akce === "novinky" && typeof b.hodnota === "boolean") {
    if (b.hodnota && !(await stavSoukromi(user)).smiOslovovat) return NextResponse.json({ error: "Tipy a novinky ti může zapnout rodič.", rodic: true }, { status: 403 });
    const { error } = await db.from("souhlasy").insert({ user_id: user.id, druh: "novinky_email", verze: VERZE_PODMINEK, udelen: b.hodnota, zdroj });
    if (error) return NextResponse.json({ error: "Nepodařilo se uložit." }, { status: 500 });
  } else if (b.akce === "pripominky" && typeof b.odhlaseno === "boolean") {
    if (!(await nastavOdhlaseni(user.id, b.odhlaseno))) return NextResponse.json({ error: "Nepodařilo se uložit." }, { status: 500 });
  } else if (b.akce === "push_vypnout" && typeof b.endpoint === "string" && b.endpoint.length <= 2000) {
    // Jen tohle zařízení: smaže jeho adresu pro upozornění (Karel 4. 12. 2026), ostatní zařízení žáka zůstanou
    const { error } = await db.from("push_subscriptions").delete().eq("user_id", user.id).eq("endpoint", b.endpoint);
    if (error) return NextResponse.json({ error: "Nepodařilo se vypnout." }, { status: 500 });
  } else {
    return NextResponse.json({ error: "Neznámá akce." }, { status: 400 });
  }
  const { data } = await db.auth.admin.getUserById(user.id);
  return NextResponse.json(await stavSoukromi(data.user ?? user));
}
