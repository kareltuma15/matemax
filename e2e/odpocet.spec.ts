import { test, expect } from "@playwright/test";
import { getDaysUntilCermat } from "../src/lib/cermat-date";
import { PRIJIMACKY } from "../src/lib/admin2/uceni";

test("odpočet pro 9. třídu míří na stejný den jako admin a e-maily", () => {
  const dnes = new Date(); dnes.setHours(0, 0, 0, 0);
  const [r, m, d] = PRIJIMACKY[9].split("-").map(Number);
  const termin = new Date(r, m - 1, d);
  test.skip(termin <= dnes, "termín 2027 už proběhl, doplň další rok");
  expect(getDaysUntilCermat()).toBe(Math.round((termin.getTime() - dnes.getTime()) / 86400000));
});
