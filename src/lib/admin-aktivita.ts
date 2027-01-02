/**
 * Upozornění pro Karla z aktivity žáků (Karel 30. 11. 2026: chodit se jménem, při každém začátku tréninku).
 * Volá se ze signálu „jsem v appce“ (/api/zive, jednou za minutu): nový trénink = první signál ze stránky tréninku
 * po víc než 20 minutách; návrat = první signál po víc než 7 dnech bez appky.
 */
import type { User } from "@supabase/supabase-js";
import { supabaseAdmin } from "./supabase-admin";
import { upozorniAdmina } from "./admin-push";

const TRENINK = /^\/(trenink|rychly-mod|uloha-dne|vyzva|cermat-test|rozehrivacka|diagnostika)/;
const NAZEV_CESTY: [RegExp, string][] = [[/^\/rychly-mod/, "rychlý trénink"], [/^\/uloha-dne/, "úlohu dne"], [/^\/vyzva/, "výzvu"], [/^\/cermat-test/, "cvičný test"], [/^\/rozehrivacka/, "rozehřívačku"], [/^\/diagnostika/, "diagnostiku"], [/^\/trenink/, "trénink"]];
const MIN = 60_000, DEN = 86_400_000;

export async function upozorniNaAktivitu(user: User, cesta: string | undefined): Promise<void> {
  if (!supabaseAdmin) return;
  const ted = Date.now();
  // Předchozí signál (bez právě vloženého)
  const { data: pred } = await supabaseAdmin.from("analytics_events").select("created_at, properties")
    .eq("user_id", user.id).eq("event_name", "app_heartbeat").lt("created_at", new Date(ted - 30_000).toISOString())
    .order("created_at", { ascending: false }).limit(30);
  const meta = (user.user_metadata ?? {}) as Record<string, unknown>;
  const jmeno = (typeof meta.first_name === "string" && meta.first_name) || (typeof meta.full_name === "string" && meta.full_name.split(" ")[0]) || (user.email ?? "Žák").split("@")[0];
  const trida = meta.trida === 5 || meta.trida === "5" ? 5 : 9;
  const kdo = `${jmeno} (${trida}. tř.)`;
  const posledni = pred?.[0] ? Date.parse(pred[0].created_at as string) : null;
  const odRegistrace = ted - Date.parse(user.created_at);

  if (posledni !== null && ted - posledni > 7 * DEN && odRegistrace > 7 * DEN) {
    const dni = Math.floor((ted - posledni) / DEN);
    await upozorniAdmina("navrat", `Návrat: ${kdo}`, `Po ${dni} dnech zpátky v MateMaxu.`, `/admin/novy/zaci/${user.id}`, `Návrat po ${dni} dnech, ${trida}. třída`);
  }
  if (cesta && TRENINK.test(cesta)) {
    const predTrenink = (pred ?? []).find((p) => TRENINK.test(String((p.properties as { cesta?: string } | null)?.cesta ?? "")));
    const naposled = predTrenink ? Date.parse(predTrenink.created_at as string) : null;
    // nový trénink: v posledních 20 minutách žádný signál ze stránky tréninku (dotaz bere posledních 30 signálů, tj. asi 30 minut)
    if (naposled === null || ted - naposled > 20 * MIN) {
      const co = NAZEV_CESTY.find(([re]) => re.test(cesta))?.[1] ?? "trénink";
      await upozorniAdmina("trenink", `Trénuje: ${kdo}`, `Začíná ${co}.`, `/admin/novy/zaci/${user.id}`, `${trida}. třída začíná ${co}`);
    }
  }
}
