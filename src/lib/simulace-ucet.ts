/**
 * Výsledky simulací v účtu žáka (user_metadata.simulace9), ať první simulace zdarma platí na účet, ne na zařízení,
 * a ať je výsledek vidět i po přihlášení jinde. Jen datum a body, posledních 5. Bez nové tabulky.
 */
import { supabase } from "./supabase";

interface Zaznam { date: string; body: number; max: number; pct: number }

export async function nactiSimulaceUctu(): Promise<Zaznam[]> {
  if (!supabase) return [];
  try {
    const { data } = await supabase.auth.getSession();
    const z = data.session?.user.user_metadata?.simulace9;
    return Array.isArray(z) ? z.filter((x): x is Zaznam => typeof x?.date === "string" && typeof x?.body === "number" && typeof x?.max === "number") : [];
  } catch { return []; }
}

export async function ulozSimulaceUctu(historie: Zaznam[]): Promise<void> {
  if (!supabase) return;
  try {
    const { data } = await supabase.auth.getSession();
    if (data.session) await supabase.auth.updateUser({ data: { simulace9: historie.slice(0, 5) } });
  } catch { /* výsledek zůstane v prohlížeči */ }
}
