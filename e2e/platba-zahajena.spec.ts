import { expect, test } from "@playwright/test";
import { zapisOtevrenouPlatbu, zapisZaplacenouFakturu } from "../src/lib/platba-zahajena";

/** Náhrada databáze: pamatuje si zápisy a umí najít fakturu podle ID. */
function falesnaDb(chyba = false) {
  const radky: { user_id: string | null; event_name: string; properties: Record<string, unknown> }[] = [];
  const dotaz = (f: string | null) => ({
    eq: (k: string, v: string) => dotaz(k === "properties->>faktura" ? v : f),
    limit: async () => ({ data: radky.filter((r) => r.properties.faktura === f).map((_, i) => ({ id: i })) }),
  });
  const db = { from: () => ({ insert: async (r: (typeof radky)[number]) => { if (chyba) throw new Error("spadlo"); radky.push(r); return { error: null }; }, select: () => dotaz(null) }) };
  return { radky, db: db as unknown as Parameters<typeof zapisOtevrenouPlatbu>[0] };
}

test("otevřená platba se zapíše k účtu bez osobních údajů, zkušební ne", async () => {
  const { radky, db } = falesnaDb();
  expect(await zapisOtevrenouPlatbu(db, { userId: "u1", co: "pas", platba: { id: "cs_1", livemode: true, amount_total: 39900 } })).toBe(true);
  expect(await zapisOtevrenouPlatbu(db, { userId: "u1", co: "pas", platba: { id: "cs_2", livemode: false, amount_total: 39900 } })).toBe(false);
  expect(radky).toEqual([{ user_id: "u1", event_name: "platba_otevrena", properties: { co: "pas", castka: 39900, platba: "cs_1" } }]);
});

test("chyba zápisu nikdy neshodí platbu", async () => {
  const { db } = falesnaDb(true);
  expect(await zapisOtevrenouPlatbu(db, { userId: "u1", co: "mesicne", platba: { id: "cs_1", livemode: true, amount_total: 9900 } })).toBe(false);
  expect(await zapisZaplacenouFakturu(db, { userId: "u1", faktura: "in_1", castka: 9900, mena: "czk", duvod: null })).toBe(false);
});

test("stejná faktura ze dvou zpráv se zapíše jednou", async () => {
  const { radky, db } = falesnaDb();
  const f = { userId: "u1", faktura: "in_1", castka: 9900, mena: "czk", duvod: "subscription_create" };
  expect(await zapisZaplacenouFakturu(db, f)).toBe(true);
  expect(await zapisZaplacenouFakturu(db, f)).toBe(false);
  expect(radky).toHaveLength(1);
});
