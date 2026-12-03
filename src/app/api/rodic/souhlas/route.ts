import { NextRequest, NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase-admin";
import { rateLimit } from "@/lib/rate-limit";
import { VERZE_PODMINEK } from "@/lib/souhlasy";
import { posledniSouhlasy } from "@/lib/soukromi-server";
import { vek15 } from "@/lib/ochrana";
import { jmenoDitete } from "@/lib/rodic-link";

/**
 * Rodič: souhlas za dítě s připomínkami tréninku, tipy e-mailem a upozorněními (Nastavení reportů, Karel 3. 12. 2026).
 * GET → { deti: [{ id, jmeno, pod15, souhlas }] } jen ověřená propojení · POST { dite, souhlas } → udělí nebo odvolá.
 */
async function rodic(req: NextRequest) {
  if (!supabaseAdmin) return null;
  const token = req.headers.get("authorization")?.replace(/^Bearer\s+/i, "");
  if (!token) return null;
  const { data: { user } } = await supabaseAdmin.auth.getUser(token);
  return user?.email ? user : null;
}

async function overeneDeti(email: string): Promise<string[]> {
  const { data } = await supabaseAdmin!.from("parent_child_link").select("child_user_id").eq("parent_email", email.toLowerCase()).eq("verified", true);
  return [...new Set((data ?? []).map((r) => r.child_user_id as string))];
}

export async function GET(req: NextRequest) {
  const u = await rodic(req);
  if (!u) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const ids = await overeneDeti(u.email!);
  const souhlasy = ids.length ? await posledniSouhlasy("rodic", ids) : new Map<string, boolean>();
  const deti = await Promise.all(ids.map(async (id) => {
    const { data } = await supabaseAdmin!.auth.admin.getUserById(id);
    const meta = (data.user?.user_metadata ?? {}) as Record<string, unknown>;
    return { id, jmeno: data.user ? jmenoDitete(data.user) : "Dítě", pod15: vek15(meta) !== true, souhlas: souhlasy.get(id) === true };
  }));
  return NextResponse.json({ deti });
}

export async function POST(req: NextRequest) {
  const u = await rodic(req);
  if (!u) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (!rateLimit(`rodic-souhlas:${u.id}`, 20, 10 * 60_000)) return NextResponse.json({ error: "Moc změn za sebou." }, { status: 429 });
  const b = (await req.json().catch(() => ({}))) as { dite?: string; souhlas?: boolean };
  if (!b.dite || typeof b.souhlas !== "boolean") return NextResponse.json({ error: "Chybí údaje." }, { status: 400 });
  if (!(await overeneDeti(u.email!)).includes(b.dite)) return NextResponse.json({ error: "Dítě není propojené." }, { status: 403 });
  const { error } = await supabaseAdmin!.from("souhlasy").insert({ user_id: b.dite, druh: "rodic", verze: VERZE_PODMINEK, udelen: b.souhlas, udelil: "rodic", zdroj: "nastaveni_rodice" });
  if (error) return NextResponse.json({ error: "Nepodařilo se uložit." }, { status: 500 });
  return NextResponse.json({ ok: true });
}
