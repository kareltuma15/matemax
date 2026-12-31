import { test, expect } from "@playwright/test";
import type { SupabaseClient, User } from "@supabase/supabase-js";
import { buildReportHtml } from "../src/lib/report-rodice";
import { planProEmail } from "../src/lib/plan-email";
import type { Plan } from "../src/lib/plan-prijimacky";
import { planDitete } from "../src/lib/plan-server";
import { premiumAktivni } from "../src/lib/emaily/rodice";
import { BODY_TEMAT } from "../src/lib/odhad-vypocet";
import type { OdhadDitete } from "../src/lib/odhad-server";
import { TEMA_LABELS } from "../src/types";

// Plán do přijímaček v pondělním e-mailu rodičům: jen děti s Pasem, e-mail i appka ukazují stejné téma.
const odhad = (bezDat = false): OdhadDitete => ({
  trida: 9, celkem: 20, max: 50, bezDat, cil: null, nejvicBodu: null, tydny: [], zmena: null,
  temata: Object.entries(BODY_TEMAT[9]).map(([tema, max]) => ({ tema, label: tema, max, body: max * (tema === "rovnice" ? 0 : 0.6) })),
});
const report = (plan: Plan | null, obdobi: "tyden" | "mesic" = "tyden") => buildReportHtml({ obdobi, childName: "Tomáš", weekDate: "11. ledna 2027", weekTotal: 20, lastWeekTotal: 0, streak: 3, accuracy: 70, odhad: odhad(), plan: plan && planProEmail(plan) });
function falesnaDb(radky: unknown[]) {
  const zapsano: { user_metadata: Record<string, unknown> }[] = [];
  const dotaz = { select: () => dotaz, eq: () => dotaz, gte: () => dotaz, order: () => dotaz, limit: async () => ({ data: radky, error: null }) };
  return { zapsano, admin: { from: () => dotaz, auth: { admin: { updateUserById: async (_: string, d: { user_metadata: Record<string, unknown> }) => { zapsano.push(d); return { error: null }; } } } } as unknown as SupabaseClient };
}
const zak = (meta: Record<string, unknown>) => ({ id: "x", user_metadata: meta }) as unknown as User;

test("pondělí: minulý týden, pásek a nové téma; nový týden se uloží a ostatní údaje účtu zůstanou", async () => {
  const { admin, zapsano } = falesnaDb([4, 5, 6].map((d) => ({ datum: `2027-01-0${d}`, temata: [{ k: "geometrie", n: 5, ok: 4 }] })));
  const plan = await planDitete(admin, zak({ first_name: "Tomáš", trida: 9, plan_9: { g: 9, n: 4, z: "2027-01-04", w: { "2027-01-04": "geometrie" }, h: [] } }), odhad(), "2027-01-11");
  expect(plan!.tydny[1].tema).toBe("rovnice");
  expect(zapsano).toHaveLength(1);
  expect(zapsano[0].user_metadata.first_name).toBe("Tomáš");
  expect((zapsano[0].user_metadata.plan_9 as { w: Record<string, string> }).w).toEqual({ "2027-01-04": "geometrie", "2027-01-11": "rovnice+geometrie" });
  const html = report(plan);
  expect(html).toContain("týden 2 z 14");
  expect(html).toContain(`Minulý týden: <b>${TEMA_LABELS.geometrie}</b>, splněno 3 z 4.`);
  expect(html).toContain(TEMA_LABELS.rovnice);
  expect(report(plan, "mesic")).not.toContain("Minulý týden:");
});

test("vynechaný týden bez výčitek, bez Pasu se blok neukáže", async () => {
  const { admin } = falesnaDb([]);
  const plan = await planDitete(admin, zak({ plan_9: { g: 9, n: 4, z: "2027-01-04", w: { "2027-01-04": "geometrie" }, h: [] } }), odhad(), "2027-01-11");
  expect(report(plan)).toContain("Minulý týden zůstal volný, plán se podle toho sám přeskládal.");
  expect(report(null)).not.toContain("Cesta do přijímaček");
});

test("bez dat nebo po přijímačkách plán není a nic se nezapisuje", async () => {
  const { admin, zapsano } = falesnaDb([]);
  expect(await planDitete(admin, zak({}), odhad(true), "2027-01-11")).toBeNull();
  expect(await planDitete(admin, zak({}), odhad(), "2027-04-12")).toBeNull();
  expect(zapsano).toHaveLength(0);
});

test("potvrzení platby: plán zmíní jen u Pasu", () => {
  expect(premiumAktivni("30. 4. 2027").box).toContain("Plán do přijímaček");
  expect(premiumAktivni().box).not.toContain("Plán do přijímaček");
});
