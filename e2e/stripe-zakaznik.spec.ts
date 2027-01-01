import { test, expect } from "@playwright/test";
import { ceskyZakaznik } from "../src/lib/stripe-zakaznik";

/** Online test platí zákazník s češtinou, aby účtenka ze Stripe nebyla anglicky (Karel 1. 1. 2027). */
function napodobenina(row: Record<string, unknown> | null, o: { smazany?: boolean; spadne?: boolean } = {}) {
  const zalozeno: Record<string, unknown>[] = [], zapsano: Record<string, unknown>[] = [];
  const stripe = { customers: {
    create: async (x: Record<string, unknown>) => { if (o.spadne) throw new Error("Stripe neodpovídá"); zalozeno.push(x); return { id: "cus_novy" }; },
    retrieve: async (id: string) => ({ id, deleted: o.smazany }),
  } } as unknown as Parameters<typeof ceskyZakaznik>[0];
  const db = { from: () => ({
    select: () => ({ eq: () => ({ maybeSingle: async () => ({ data: row, error: null }) }) }),
    upsert: async (x: Record<string, unknown>) => { zapsano.push(x); return { error: null }; },
  }) } as unknown as Parameters<typeof ceskyZakaznik>[1];
  return { stripe, db, zalozeno, zapsano };
}
const user = { id: "u1", email: "zak@example.cz" };

test("nový zákazník má češtinu a uloží se k účtu, Premium se nezapne", async () => {
  const n = napodobenina(null);
  expect(await ceskyZakaznik(n.stripe, n.db, user)).toBe("cus_novy");
  expect(n.zalozeno).toEqual([{ email: "zak@example.cz", preferred_locales: ["cs"], metadata: { supabase_user_id: "u1" } }]);
  expect(n.zapsano).toEqual([{ user_id: "u1", stripe_customer_id: "cus_novy", is_premium: false }]);
});
test("účet s Premium: použije se stejný zákazník, jinak se Premium nemění", async () => {
  const a = napodobenina({ stripe_customer_id: "cus_stary" });
  expect(await ceskyZakaznik(a.stripe, a.db, user)).toBe("cus_stary");
  expect(a.zalozeno.length + a.zapsano.length).toBe(0);
  const b = napodobenina({ stripe_customer_id: null });
  await ceskyZakaznik(b.stripe, b.db, user);
  expect(b.zapsano).toEqual([{ user_id: "u1", stripe_customer_id: "cus_novy" }]);
});
test("když Stripe neodpoví nebo je zákazník smazaný, platba se otevře jen s e-mailem", async () => {
  const a = napodobenina(null, { spadne: true });
  expect(await ceskyZakaznik(a.stripe, a.db, user)).toBeNull();
  const b = napodobenina({ stripe_customer_id: "cus_smazany" }, { smazany: true });
  expect(await ceskyZakaznik(b.stripe, b.db, user)).toBeNull();
});
