import { test, expect, type BrowserContext, type Page } from "@playwright/test";
import {
  MIN, stavMistnosti, posledniStart, uzaverkaNahrani, minutPsani, vyhodnotOdpoved, dalsiPokus,
  pocetStranPdf, upravOsloveni, platnyEmail, nahranoStran, archKeSmazani, ARCH_DRZET_H, type CasyTerminu,
} from "../src/lib/online-test-papir";
import { buildPapirPotvrzeni, buildPapirPripominka } from "../src/lib/online-test-emails";
import type { PapirRoomData } from "../src/lib/online-test-papir-room";

// Online test nanečisto na papír 12. 12. 2026 (zadání od Vyhodnocení z 30. 11., mockup schválený 30. 11.):
// 15 min tisk mimo 70 min psaní, poslední start 18:35, fotky archu do Vyhodnocení s opakováním.

const OD = Date.parse("2026-12-12T09:00:00Z"); // 10:00 Praha
const DO = Date.parse("2026-12-12T19:00:00Z"); // 20:00 Praha
const C: CasyTerminu = { oknoOd: OD, oknoDo: DO, tiskMin: 15, psaniMin: 70, nahraniMin: 15 };
const praha = (ms: number) => new Date(ms).toLocaleTimeString("cs-CZ", { hour: "2-digit", minute: "2-digit", timeZone: "Europe/Prague" });
const nic = { zacatek: null, psaniOd: null, psaniDo: null, odevzdano: null };

test("okno: start do 18:35, fotky do 20:15", () => {
  expect(praha(posledniStart(C))).toBe("18:35");
  expect(praha(uzaverkaNahrani(C))).toBe("20:15");
  expect(stavMistnosti(C, nic, OD - 1).faze).toBe("pred");
  expect(stavMistnosti(C, nic, OD).faze).toBe("otevreno");
  expect(stavMistnosti(C, nic, posledniStart(C)).faze).toBe("otevreno");
  expect(stavMistnosti(C, nic, posledniStart(C) + 1000).faze).toBe("zavreno");
});

test("průběh: 15 min tisk, 70 min psaní, pak fotky; tisk se do času psaní nepočítá", () => {
  const z = OD + 30 * MIN;
  const o = { ...nic, zacatek: z };
  expect(stavMistnosti(C, o, z + 14 * MIN).faze).toBe("tisk");
  const s = stavMistnosti(C, o, z + 16 * MIN);
  expect(s.faze).toBe("psani");
  expect(s.psaniOd).toBe(z + 15 * MIN);
  expect(s.psaniKonec).toBe(z + 85 * MIN);
  expect(stavMistnosti(C, o, z + 86 * MIN).faze).toBe("nahrani");
  // „Mám vytištěno“ po 5 minutách posune psaní dřív
  const driv = stavMistnosti(C, { ...o, psaniOd: z + 5 * MIN }, z + 76 * MIN);
  expect(driv.faze).toBe("nahrani");
  // „Mám hotovo dřív“ ukončí psaní hned
  expect(stavMistnosti(C, { ...o, psaniDo: z + 40 * MIN }, z + 41 * MIN).faze).toBe("nahrani");
  // Minuty pro Vyhodnocení: jen psaní, nejvýš 70
  expect(minutPsani(C, stavMistnosti(C, o, z + 200 * MIN), z + 100 * MIN)).toBe(70);
  expect(minutPsani(C, stavMistnosti(C, { ...o, psaniDo: z + 55 * MIN }, z + 60 * MIN), z + 60 * MIN)).toBe(40);
  // Odevzdáno
  expect(stavMistnosti(C, { ...o, odevzdano: z + 90 * MIN }, z + 91 * MIN).faze).toBe("odevzdano");
  // Poslední start 18:35: psaní skončí přesně ve 20:00
  expect(stavMistnosti(C, { ...nic, zacatek: posledniStart(C) }, DO - 1).faze).toBe("psani");
});

test("odpovědi Vyhodnocení: 200 hotovo, 502/503/timeout znovu (1, 5, 15, 60 min), 400 neopakovat", () => {
  expect(vyhodnotOdpoved(200, { ok: true }).stav).toBe("odeslano");
  expect(vyhodnotOdpoved(502, { error: "stazeni_fotek" })).toEqual({ stav: "ceka", chyba: "stazeni_fotek" });
  expect(vyhodnotOdpoved(503, { error: "docasna_chyba" }).stav).toBe("ceka");
  expect(vyhodnotOdpoved(null, null).stav).toBe("ceka");
  expect(vyhodnotOdpoved(400, { error: "neplatna_data", detail: "foto_typ" })).toEqual({ stav: "chyba", chyba: "neplatna_data: foto_typ" });
  expect(vyhodnotOdpoved(401, { error: "neplatny_klic" }).stav).toBe("chyba");
  expect([1, 2, 3, 4, 5].map((n) => (dalsiPokus(n, 0)) / MIN)).toEqual([1, 5, 15, 60, 60]);
});

test("fotky archu: smazat až 72 h po úspěšném odeslání do Vyhodnocení, ne dřív a ne bez odeslání (Karel 4. 12. 2026)", () => {
  const odeslano = "2026-12-12T19:00:00Z", t = Date.parse(odeslano);
  const f = [{ cesta: "s/1.jpg", typ: "image/jpeg" as const, stran: 1 }];
  expect(ARCH_DRZET_H).toBe(72);
  expect(archKeSmazani({ vysledky_stav: "odeslano", vysledky_odeslano_at: odeslano, arch_soubory: f }, t + 71 * 60 * MIN)).toBe(false);
  expect(archKeSmazani({ vysledky_stav: "odeslano", vysledky_odeslano_at: odeslano, arch_soubory: f }, t + 72 * 60 * MIN)).toBe(true);
  expect(archKeSmazani({ vysledky_stav: "ceka", vysledky_odeslano_at: null, arch_soubory: f }, t + 500 * 60 * MIN)).toBe(false);
  expect(archKeSmazani({ vysledky_stav: "chyba", vysledky_odeslano_at: null, arch_soubory: f }, t + 500 * 60 * MIN)).toBe(false);
  expect(archKeSmazani({ vysledky_stav: "odeslano", vysledky_odeslano_at: odeslano, arch_soubory: [{ ...f[0], smazano: "2026-12-15T19:05:00Z" }] }, t + 100 * 60 * MIN)).toBe(false);
  const smazany = { ...f[0], smazano: "2026-12-15T19:05:00Z" };
  expect(nahranoStran([smazany])).toBe(1);
});

test("soubory a přihláška: strany PDF, jméno, e-mail", () => {
  expect(pocetStranPdf("<< /Type /Pages /Count 3 >> /Type /Page /Type /Page /Type/Page")).toBe(3);
  expect(pocetStranPdf("nic")).toBe(1);
  expect(nahranoStran([{ stran: 1 }, { stran: 3 }])).toBe(4);
  expect(upravOsloveni("  Tomáš ")).toBe("Tomáš");
  expect(upravOsloveni("")).toBeNull();
  expect(upravOsloveni("x".repeat(41))).toBeNull();
  expect(platnyEmail("rodic@example.cz")).toBe(true);
  expect(platnyEmail("rodic@")).toBe(false);
});

test("e-maily rodičům: okno 10:00–18:35, pomůcky, hodnocení do 14. 12.", () => {
  const o = { osloveni: "Tomáš", sessionId: "abc", oknoOd: new Date(OD).toISOString(), oknoDo: new Date(DO).toISOString(), posledniStart: new Date(posledniStart(C)).toISOString() };
  const p = buildPapirPotvrzeni(o);
  expect(p.subject).toContain("12. 12.");
  expect(p.html).toContain("sobota 12. 12.");
  expect(p.html).toContain("od 10:00 do 18:35");
  expect(p.html).toContain("rýsovací potřeby");
  expect(p.html).toContain("do pondělí 14. 12.");
  expect(p.html).toContain("gymnáziu v Týně");
  expect(p.html).not.toContain("undefined");
  const d = buildPapirPripominka(o);
  expect(d.subject).toBe("Dnes online test nanečisto (start 10:00–18:35)");
  expect(d.html).toContain("do 20:00");
});

// ── Obrazovky (falešná relace, API odpovídá z testu) ─────────────────────────

async function falesnaRelace(context: BrowserContext) {
  const fs = await import("fs");
  const env = fs.readFileSync(".env.local", "utf8");
  const ref = new URL(env.match(/NEXT_PUBLIC_SUPABASE_URL=(\S+)/)![1].replace(/["']/g, "")).hostname.split(".")[0];
  const user = { id: "00000000-0000-4000-8000-000000000000", aud: "authenticated", role: "authenticated", email: "zak@example.com", app_metadata: {}, user_metadata: { first_name: "Tomáš", trida: 9 }, created_at: "2026-10-01T00:00:00Z" };
  const relace = { access_token: "x", refresh_token: "y", token_type: "bearer", expires_in: 3600, expires_at: Math.floor(Date.now() / 1000) + 86400, user };
  await context.addCookies([{ name: `sb-${ref}-auth-token`, value: "base64-" + Buffer.from(JSON.stringify(relace)).toString("base64url"), domain: "localhost", path: "/" }]);
  await context.route("**/auth/v1/user**", (r) => r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(user) }));
  await context.route("**/rest/v1/**", (r) => r.fulfill({ status: 200, contentType: "application/json", body: "[]" }));
}

function mistnost(faze: PapirRoomData["faze"], navic: Partial<PapirRoomData> = {}): PapirRoomData {
  const ted = Date.now();
  return {
    rezim: "papir", id: "t1", title: "Online test nanečisto 12. 12. – 9. třída", trida: 9, zkouska: false,
    serverNow: new Date(ted).toISOString(), oknoOd: new Date(ted - 60 * MIN).toISOString(), oknoDo: new Date(ted + 5 * 60 * MIN).toISOString(),
    posledniStart: new Date(ted + 3 * 60 * MIN).toISOString(), uzaverka: new Date(ted + 6 * 60 * MIN).toISOString(),
    tiskMin: 15, psaniMin: 70, nahraniMin: 15, archStran: 4, maxBodu: 50, pripraveno: true, faze,
    psaniOd: faze === "tisk" ? new Date(ted + 12 * MIN).toISOString() : new Date(ted - 30 * MIN).toISOString(),
    psaniKonec: faze === "tisk" ? new Date(ted + 82 * MIN).toISOString() : faze === "psani" ? new Date(ted + 40 * MIN).toISOString() : new Date(ted - 2 * MIN).toISOString(),
    nahraniDo: new Date(ted + 13 * MIN).toISOString(), poUzaverce: false,
    zadaniUrl: faze === "tisk" || faze === "psani" ? "https://example.com/zadani.pdf" : null,
    archUrl: faze === "tisk" || faze === "psani" ? "https://example.com/arch.pdf" : null,
    osloveni: "Tomáš", rodicEmail: "rodic@example.cz", soubory: [], odevzdano: null, vysledkyStav: null,
    ...navic,
  };
}

async function bezVodorovnehoPosunu(page: Page) {
  for (const w of [320, 375]) {
    await page.setViewportSize({ width: w, height: 800 });
    const sirka = await page.evaluate(() => document.documentElement.scrollWidth);
    expect(sirka, `vodorovný posun při ${w} px`).toBeLessThanOrEqual(w + 1);
  }
}

test("místnost: otevřené okno → Začít s potvrzením → tisk se zadáním a archem", async ({ page, context }) => {
  await falesnaRelace(context);
  let faze: PapirRoomData["faze"] = "otevreno";
  const akce: string[] = [];
  await page.route("**/api/testy/t1", (r) => r.fulfill({ json: mistnost(faze) }));
  await page.route("**/api/testy/t1/papir", async (r) => {
    const b = r.request().postDataJSON();
    akce.push(b.akce);
    if (b.akce === "zacit") faze = "tisk";
    if (b.akce === "psat") faze = "psani";
    await r.fulfill({ json: { ok: true } });
  });
  await page.goto("/test/t1");
  await expect(page.getByTestId("papir-mistnost")).toHaveAttribute("data-faze", "otevreno", { timeout: 20_000 });
  await expect(page.getByTestId("papir-pdf-zadani")).toHaveCount(0);
  await expect(page.getByText("Stejný test jako na gymnáziu v Týně")).toBeVisible();
  await bezVodorovnehoPosunu(page);
  await page.getByTestId("papir-zacit").click();
  await expect(page.getByRole("dialog")).toContainText("Na tisk máš 15 minut");
  await page.getByTestId("papir-zacit-potvrdit").click();
  await expect(page.getByTestId("papir-mistnost")).toHaveAttribute("data-faze", "tisk");
  await expect(page.getByTestId("papir-pdf-zadani")).toHaveAttribute("href", "https://example.com/zadani.pdf");
  await expect(page.getByTestId("papir-pdf-arch")).toContainText("4 strany");
  await expect(page.getByTestId("papir-odpocet")).toContainText("na tisk, pak začne psaní");
  await bezVodorovnehoPosunu(page);
  await page.getByTestId("papir-psat").click();
  await expect(page.getByTestId("papir-mistnost")).toHaveAttribute("data-faze", "psani");
  await expect(page.getByTestId("papir-odpocet")).toContainText("zbývá do konce psaní");
  expect(akce).toEqual(["zacit", "psat"]);
});

test("místnost: nahrání stran (nahráno 1 ze 4), odeslání a možnost poslat lepší fotku", async ({ page, context }) => {
  await falesnaRelace(context);
  let data = mistnost("nahrani");
  let odeslano: unknown = null;
  await page.route("**/api/testy/t1", (r) => r.fulfill({ json: data }));
  await page.route("**/api/testy/t1/papir", async (r) => {
    const b = r.request().postDataJSON();
    if (b.akce === "nahrat") {
      expect(b.typ).toBe("image/jpeg");
      return r.fulfill({ json: { cesta: "sub1/1-a.jpg", token: "tok" } });
    }
    if (b.akce === "odevzdat") {
      odeslano = b.soubory;
      data = mistnost("odevzdano", { soubory: b.soubory, odevzdano: new Date().toISOString(), vysledkyStav: "odeslano" });
      return r.fulfill({ json: { ok: true } });
    }
    return r.fulfill({ json: { ok: true } });
  });
  await page.route("**/storage/v1/object/upload/sign/**", (r) => r.fulfill({ json: { Key: "submissions/sub1/1-a.jpg" } }));
  await page.goto("/test/t1");
  await expect(page.getByTestId("papir-mistnost")).toHaveAttribute("data-faze", "nahrani", { timeout: 20_000 });
  await expect(page.getByText("Čas vypršel, odlož tužku.")).toBeVisible();
  // 1×1 PNG → v prohlížeči se převede na JPEG
  const png = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8DwHwAFBQIAX8jx0gAAAABJRU5ErkJggg==", "base64");
  await page.getByTestId("papir-soubor").setInputFiles({ name: "strana1.png", mimeType: "image/png", buffer: png });
  await expect(page.getByText("Nahráno 1 z 4 stran. Chybí strany 2–4.")).toBeVisible();
  await bezVodorovnehoPosunu(page);
  await page.getByTestId("papir-odeslat").click();
  await expect(page.getByTestId("papir-odeslano")).toHaveText("Arch je u Karla");
  await expect(page.getByText("Hodnocení přijde na")).toContainText("rodic@example.cz");
  expect(odeslano).toEqual([{ cesta: "sub1/1-a.jpg", typ: "image/jpeg", stran: 1 }]);
  await page.getByTestId("papir-lepsi").click();
  await expect(page.getByTestId("papir-strany")).toContainText("Strana 1 ✓");
});

test("přihláška: jméno, e-mail rodiče, pomůcky, souhlas; zkouška zdarma vede rovnou do místnosti", async ({ page, context }) => {
  await falesnaRelace(context);
  await page.addInitScript(() => localStorage.setItem("matemax-trida", "9"));
  const ted = Date.now();
  await page.route("**/api/testy?**", (r) => r.fulfill({ json: { sessions: [{
    id: "t1", title: "Zkouška online testu (1. test 14. 11.) – 9. třída", scheduled_at: new Date(ted - MIN).toISOString(), duration_minutes: 70,
    price_czk: 0, capacity: 1000, remaining: 1000, enrolled: false, past: false,
    papir: { oknoDo: new Date(ted + 9 * 60 * MIN).toISOString(), posledniStart: new Date(ted + 8 * 60 * MIN).toISOString(), zkouska: true },
  }] } }));
  let telo: Record<string, unknown> | null = null;
  await page.route("**/api/stripe/test-checkout", async (r) => { telo = r.request().postDataJSON(); await r.fulfill({ json: { url: "/test/t1?prihlaska=ok" } }); });
  await page.route("**/api/testy/t1", (r) => r.fulfill({ json: mistnost("otevreno", { zkouska: true }) }));
  await page.goto("/testy-nanecisto?zkouska=1");
  await expect(page.getByText("Zkouška na 1. testu ze 14. 11.")).toBeVisible({ timeout: 20_000 });
  await expect(page.getByText(/Zbývá \d+ míst/)).toHaveCount(0);
  await page.getByRole("button", { name: "Přihlásit se" }).click();
  const f = page.getByTestId("papir-prihlaska");
  await expect(f).toContainText("rýsovací potřeby (pravítko, kružítko)");
  await expect(page.getByTestId("papir-jmeno")).toHaveValue("Tomáš");
  await bezVodorovnehoPosunu(page);
  await page.getByTestId("papir-email").fill("rodic@example.cz");
  await page.getByTestId("papir-zaplatit").click();
  await expect(f).toContainText("Bez souhlasu rodiče");
  await page.getByTestId("papir-souhlas").check();
  await page.getByTestId("papir-zaplatit").click();
  await page.waitForURL(/\/test\/t1/);
  expect(telo).toEqual({ sessionId: "t1", osloveni: "Tomáš", rodicEmail: "rodic@example.cz", souhlas: true });
  await expect(page.getByText("Zkouška online testu")).toBeVisible();
});

test("admin přehled: počty, stav odeslání, režim sdílení skryje jména a e-maily", async ({ page, context }) => {
  await falesnaRelace(context);
  const ted = Date.now();
  await page.route("**/api/admin/online-test", (r) => r.fulfill({ json: { terminy: [{
    id: "t1", title: "Online test nanečisto 12. 12. – 9. třída", trida: 9, zkouska: false,
    oknoOd: new Date(OD).toISOString(), oknoDo: new Date(DO).toISOString(), posledniStart: new Date(posledniStart(C)).toISOString(), cena: 199,
    pripraveno: true, archStran: 4, definiceStazena: new Date(ted).toISOString(), definiceChyba: null,
    pocty: { prihlaseno: 2, zaplaceno: 2, pise: 1, odevzdano: 1, veVyhodnoceni: 0, chyba: 0 },
    radky: [
      { submissionId: "s1", osloveni: "Tomáš", rodicEmail: "rodic@example.cz", zaplaceno: true, faze: "odevzdano", psaniKonec: null, odevzdano: new Date(ted).toISOString(), stran: 3, vysledkyStav: "ceka", vysledkyChyba: "stazeni_fotek", dalsiPokus: new Date(ted + 5 * MIN).toISOString() },
      { submissionId: "s2", osloveni: "Eliška", rodicEmail: "mama@example.cz", zaplaceno: true, faze: "psani", psaniKonec: new Date(ted + 20 * MIN).toISOString(), odevzdano: null, stran: 0, vysledkyStav: null, vysledkyChyba: null, dalsiPokus: null },
    ],
  }] } }));
  await page.goto("/admin/testy/online");
  const t = page.getByTestId("online-termin");
  await expect(t).toContainText("poslední start 18:35", { timeout: 20_000 });
  await expect(t).toContainText("3/4");
  await expect(t).toContainText("čeká, další pokus");
  await expect(t).toContainText("Poslat hned");
  await expect(t).toContainText("rodic@example.cz");
  await page.getByTestId("online-sdileni").check();
  await expect(t).not.toContainText("Tomáš");
  await expect(t).not.toContainText("rodic@example.cz");
  await expect(t).toContainText("Dítě 1");
  await bezVodorovnehoPosunu(page);
});
