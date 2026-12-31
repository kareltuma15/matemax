/**
 * Plán do přijímaček na serveru (pondělní e-mail rodičům dětí s Pasem). Stejný výpočet jako v appce.
 * Začátek týdne se rovnou uloží k účtu, ať e-mail i appka ukazují totéž téma.
 */
import type { SupabaseClient, User } from "@supabase/supabase-js";
import type { OdhadDitete } from "./odhad-server";
import { klicPlanu, normalizujPlan, planJesteBezi, sestavPlan, zapisTydne, type Plan, type RadekProcvicovani } from "./plan-prijimacky";
import { posunDen } from "./report-frekvence";

export async function planDitete(admin: SupabaseClient, user: User, odhad: OdhadDitete, dnes: string): Promise<Plan | null> {
  const { trida } = odhad;
  // Bez jediného vyřešeného příkladu není podle čeho plánovat
  if (odhad.bezDat || !planJesteBezi(trida, dnes)) return null;
  const ulozeny = normalizujPlan(user.user_metadata?.[klicPlanu(trida)], trida);
  const { data, error } = await admin.from("procvicovani").select("datum, temata").eq("user_id", user.id).gte("datum", posunDen(dnes, -125)).order("datum", { ascending: false }).limit(1000);
  if (error) throw new Error(error.message);
  const plan = sestavPlan({ trida, ulozeny, temata: odhad.temata, radky: (data ?? []) as RadekProcvicovani[], dnes });
  const z = zapisTydne(plan, ulozeny, dnes);
  if (z) {
    const { error: e } = await admin.auth.admin.updateUserById(user.id, { user_metadata: { ...(user.user_metadata ?? {}), [klicPlanu(trida)]: z } });
    if (e) console.error("[plan-server] uložení týdne selhalo:", e.message);
  }
  return plan;
}
