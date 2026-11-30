import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { supabaseAdmin } from "@/lib/supabase-admin";
import { jeAdminEmail } from "@/lib/admin-auth";
import { casyTerminu, jePapir, type PapirTermin } from "@/lib/online-test-papir-server";
import { posledniStart, uzaverkaNahrani } from "@/lib/online-test-papir";

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
const SUPABASE_ANON_KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? "";

export interface PublicTestSession {
  id: string;
  title: string;
  scheduled_at: string;
  duration_minutes: number;
  price_czk: number;
  capacity: number;
  remaining: number;
  enrolled: boolean; // přihlášen a zaplaceno (jen pro přihlášeného uživatele)
  past: boolean;     // termín už proběhl — žák sem chodí nahrát arch / pro výsledky
  /** online test na papír (12. 12. 2026): okno místo pevného startu */
  papir?: { oknoDo: string; posledniStart: string; zkouska: boolean };
}

// GET — publikované termíny + zbývající kapacita.
// Auth header je volitelný — s ním vrací i stav přihlášení žáka a jeho
// už proběhlé termíny (aby se dostal do místnosti nahrát arch a pro výsledky).
// ?trida=5 vrátí vypsané termíny pro 5. třídu, jinak pro 9. třídu (třídy se nemíchají).
export async function GET(req: Request) {
  if (!supabaseAdmin) return NextResponse.json({ error: "Not configured" }, { status: 503 });
  const trida = new URL(req.url).searchParams.get("trida") === "5" ? 5 : 9;

  const nowIso = new Date().toISOString();

  // Kdo volá (volitelně) + na které termíny má zaplaceno
  let userId: string | null = null;
  let admin = false;
  const ukazZkousku = new URL(req.url).searchParams.get("zkouska") === "1";
  const myPaidSessionIds = new Set<string>();
  const authHeader = req.headers.get("authorization");
  if (authHeader?.startsWith("Bearer ")) {
    const caller = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
      global: { headers: { Authorization: authHeader } },
    });
    const { data: { user } } = await caller.auth.getUser();
    if (user) {
      userId = user.id;
      admin = jeAdminEmail(user.email);
      const { data: mine } = await supabaseAdmin
        .from("online_test_enrollments")
        .select("session_id")
        .eq("user_id", user.id)
        .eq("payment_status", "paid");
      for (const e of mine ?? []) myPaidSessionIds.add(e.session_id as string);
    }
  }

  // Nadcházející publikované termíny pro danou třídu
  const nadchazejici = (sTridou: boolean) => {
    const q = supabaseAdmin!
      .from("online_test_sessions")
      .select("*")
      .eq("is_published", true)
      .or(`scheduled_at.gte.${nowIso},okno_do.gte.${nowIso}`);
    return (sTridou ? q.eq("trida", trida) : q).order("scheduled_at", { ascending: true });
  };
  let { data: upcoming, error } = await nadchazejici(true);
  // Před migrací (sloupec trida chybí) jsou všechny termíny pro 9. třídu
  if (error?.code === "42703" || error?.code === "PGRST100") {
    // před migrací 20261201 (sloupec okno_do chybí)
    const q = supabaseAdmin.from("online_test_sessions").select("*").eq("is_published", true).gte("scheduled_at", nowIso);
    ({ data: upcoming, error } = await q.eq("trida", trida).order("scheduled_at", { ascending: true }));
  }
  if (error?.code === "42703") {
    ({ data: upcoming, error } = trida === 9 ? await nadchazejici(false) : { data: [], error: null });
  }

  if (error) {
    console.error("testy GET error:", error);
    return NextResponse.json({ error: "Database error" }, { status: 500 });
  }

  // Zkoušku online testu vidí jen admin a kdo má odkaz se ?zkouska=1 (generálka s dětmi)
  // Zkouška je v databázi skrytá (is_published = false), aby ji neukázala starší verze appky naostro.
  const sessions = [...(upcoming ?? [])].filter((s) => !(s as PapirTermin).vysledky_zkouska || admin || ukazZkousku);
  if (admin || ukazZkousku) {
    const { data: zkousky } = await supabaseAdmin.from("online_test_sessions").select("*")
      .eq("vysledky_zkouska", true).eq("trida", trida).gte("okno_do", nowIso).order("scheduled_at", { ascending: true });
    for (const z of zkousky ?? []) if (!sessions.some((s) => s.id === z.id)) sessions.push(z);
  }
  const seen = new Set(sessions.map((s) => s.id));

  // Plus proběhlé termíny, na které je žák přihlášen — jinak by ztratil
  // přístup do místnosti (upload archu, výsledky) hned po skončení testu.
  if (userId && myPaidSessionIds.size > 0) {
    const missing = [...myPaidSessionIds].filter((id) => !seen.has(id));
    if (missing.length > 0) {
      const { data: pastMine } = await supabaseAdmin
        .from("online_test_sessions")
        .select("*")
        .in("id", missing)
        .order("scheduled_at", { ascending: false });
      sessions.push(...(pastMine ?? []).filter((s) => s.is_published || (s as PapirTermin).vysledky_zkouska));
    }
  }

  const ids = sessions.map((s) => s.id);

  // Zaplacené přihlášky per termín (kapacita)
  const counts = new Map<string, number>();
  if (ids.length > 0) {
    const { data: paid } = await supabaseAdmin
      .from("online_test_enrollments")
      .select("session_id")
      .in("session_id", ids)
      .eq("payment_status", "paid");
    for (const e of paid ?? []) {
      counts.set(e.session_id, (counts.get(e.session_id) ?? 0) + 1);
    }
  }

  const result: PublicTestSession[] = sessions.map((s) => {
    const p = jePapir(s as PapirTermin) ? casyTerminu(s as PapirTermin) : null;
    return {
      id: s.id, title: s.title, scheduled_at: s.scheduled_at, duration_minutes: s.duration_minutes,
      price_czk: s.price_czk, capacity: s.capacity,
      remaining: Math.max(0, s.capacity - (counts.get(s.id) ?? 0)),
      enrolled: myPaidSessionIds.has(s.id),
      past: p ? Date.now() > uzaverkaNahrani(p) : new Date(s.scheduled_at).getTime() < Date.now(),
      ...(p ? { papir: { oknoDo: new Date(p.oknoDo).toISOString(), posledniStart: new Date(posledniStart(p)).toISOString(), zkouska: !!(s as PapirTermin).vysledky_zkouska } } : {}),
    };
  });

  return NextResponse.json({ sessions: result });
}
