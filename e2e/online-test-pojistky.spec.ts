import { test, expect } from "@playwright/test";
import { archZUloziste, kdyHlidatZadani } from "../src/lib/online-test-papir";
import { chybaZkousky, radekZkousky } from "../src/lib/admin2/testy-termin";
import { spustFalesnouDb, type Radek } from "./falesna-db";

// Pojistky online testu 9. 1. (Karel 31. 12. 2026): nahrané a neodeslané fotky, chybějící zadání, generálka.
// Vlastní proces a žádný modul s databází v importech nahoře: databáze se musí načíst až s adresou té falešné.
test.use({ launchOptions: { args: ["--mute-audio"] } });

const praha = (s: string) => new Date(`${s}+01:00`);
const cas = (s: string) => praha(`2027-01-09T${s}:00`).getTime();

test("arch z úložiště: pořadí nahrání, typy, prázdné a cizí soubory ven, nejvýš 12 posledních", () => {
  const t = cas("20:10");
  const a = archZUloziste("sub", [
    { nazev: `${t + 2000}-bbb.png`, velikost: 10 }, { nazev: `${t}-aaa.jpg`, velikost: 10 }, { nazev: `${t + 3000}-ccc.pdf`, velikost: 10 },
    { nazev: `${t + 4000}-ddd.jpg`, velikost: 0 }, { nazev: ".emptyFolderPlaceholder", velikost: 5 }, { nazev: `${t}-x.heic`, velikost: 5 }, { nazev: `${t}-y.jpg`, velikost: 11 * 1024 * 1024 },
  ]);
  expect(a.soubory.map((f) => [f.cesta, f.typ])).toEqual([[`sub/${t}-aaa.jpg`, "image/jpeg"], [`sub/${t + 2000}-bbb.png`, "image/png"], [`sub/${t + 3000}-ccc.pdf`, "application/pdf"]]);
  expect(a.nahrano).toBe(t + 3000);
  const moc = archZUloziste("s", Array.from({ length: 15 }, (_, i) => ({ nazev: `${t + i}-a.jpg`, velikost: 1 })));
  expect(moc.soubory).toHaveLength(12);
  expect(moc.soubory[0].cesta).toContain(String(t + 3));
  expect(archZUloziste("s", [])).toEqual({ soubory: [], nahrano: null });
});

test("chybějící zadání: v pátek od 15:00 a v sobotu od 8:00, jinak ticho", () => {
  const od = "2027-01-09T09:00:00Z";
  expect(kdyHlidatZadani(praha("2027-01-07T16:00:00"), od)).toBeNull();
  expect(kdyHlidatZadani(praha("2027-01-08T14:59:00"), od)).toBeNull();
  expect(kdyHlidatZadani(praha("2027-01-08T15:00:00"), od)).toBe("den-predem");
  expect(kdyHlidatZadani(praha("2027-01-08T23:59:00"), od)).toBe("den-predem");
  expect(kdyHlidatZadani(praha("2027-01-09T00:10:00"), od)).toBeNull();
  expect(kdyHlidatZadani(praha("2027-01-09T08:00:00"), od)).toBe("rano");
  expect(kdyHlidatZadani(praha("2027-01-10T09:00:00"), od)).toBeNull();
});

test("generálka: den se kontroluje, řádek je skrytý, zdarma a končí ve 20:00", () => {
  const ted = praha("2027-01-02T12:00:00").getTime();
  expect(chybaZkousky("2027-01-08", ted)).toBeNull();
  expect(chybaZkousky("2027-01-02", ted)).toBeNull();
  expect(chybaZkousky("2027-01-01", ted)).toContain("nestihne");
  expect(chybaZkousky("2027-01-02", praha("2027-01-02T18:36:00").getTime())).toContain("18:35");
  expect(chybaZkousky("2027-03-08", ted)).toContain("měsíc");
  expect(chybaZkousky("", ted)).toContain("den");
  expect(radekZkousky("2027-01-08", 5, ted)).toMatchObject({ okno_do: "2027-01-08T19:00:00.000Z", price_czk: 0, is_published: false, vysledky_zkouska: true, vysledky_g: "m5", vysledky_d: "2026-11-14" });
});

test("po 20:15 se odešlou nahrané a neodeslané archy, nikdy dvakrát a nic se nepřepíše", async () => {
  const db = await spustFalesnouDb();
  process.env.NEXT_PUBLIC_SUPABASE_URL = db.url;
  process.env.SUPABASE_SERVICE_ROLE_KEY = "zkouska";
  try {
    const { dohledejNeodeslane, hlidejZadani } = await import("../src/lib/online-test-papir-server");
    const zacatek = new Date(cas("18:00")).toISOString(), hotovo = new Date(cas("19:40")).toISOString();
    db.tabulky.online_test_sessions = [
      { id: "ostry", scheduled_at: "2027-01-09T09:00:00Z", okno_do: "2027-01-09T19:00:00Z", duration_minutes: 70, tisk_minut: 15, nahrani_minut: 15, vysledky_g: "m9", trida: 9, vysledky_zkouska: false, is_published: true, zadani_pdf_url: null },
      { id: "skryty", scheduled_at: "2027-01-09T09:00:00Z", okno_do: "2027-01-09T19:00:00Z", vysledky_g: "m5", trida: 5, vysledky_zkouska: false, is_published: false, zadani_pdf_url: null },
      { id: "stary", scheduled_at: "2026-12-01T09:00:00Z", okno_do: "2026-12-01T19:00:00Z", vysledky_g: "m9", trida: 9, vysledky_zkouska: true, is_published: false },
    ];
    db.tabulky.online_test_enrollments = ["nahral", "odeslal", "nic", "nezacal"].map((id) => ({ id: `e-${id}`, session_id: "ostry", payment_status: "paid" }));
    db.tabulky.online_test_enrollments.push({ id: "e-stary", session_id: "stary", payment_status: "paid" });
    const sub = (id: string, navic: Radek = {}) => ({ id, enrollment_id: `e-${id}`, zacatek_at: zacatek, submitted_at: null, vysledky_stav: null, ...navic });
    db.tabulky.online_test_submissions = [sub("nahral"), sub("odeslal", { submitted_at: hotovo, vysledky_stav: "odeslano", arch_soubory: [{ cesta: "odeslal/a.jpg" }] }), sub("nic"), sub("nezacal", { zacatek_at: null }), sub("stary")];
    for (const kdo of ["nahral", "odeslal", "stary"]) { db.soubory.set(`submissions/${kdo}/${cas("20:05")}-b.pdf`, 100); db.soubory.set(`submissions/${kdo}/${cas("20:02")}-a.jpg`, 100); }
    const zpravy: string[] = [];
    const upozorni = async (klic: string, titulek: string, text: string) => { zpravy.push(`${klic} | ${titulek} | ${text}`); return true; };

    // Před uzávěrkou a dvě minuty po ní se nic neděje
    expect(await dohledejNeodeslane(cas("20:14"), upozorni)).toEqual({ odeslano: 0, bezFotek: 0, chyby: 0 });
    expect(await dohledejNeodeslane(cas("20:16"), upozorni)).toEqual({ odeslano: 0, bezFotek: 0, chyby: 0 });
    expect(zpravy).toEqual([]);

    expect(await dohledejNeodeslane(cas("20:20"), upozorni)).toEqual({ odeslano: 1, bezFotek: 1, chyby: 0 });
    const najdi = (id: string) => db.tabulky.online_test_submissions.find((s) => s.id === id)!;
    expect(najdi("nahral")).toMatchObject({ status: "submitted", vysledky_stav: "ceka", submitted_at: new Date(cas("20:05")).toISOString() });
    expect(najdi("nahral").arch_soubory).toEqual([
      { cesta: `nahral/${cas("20:02")}-a.jpg`, typ: "image/jpeg", stran: 1 }, { cesta: `nahral/${cas("20:05")}-b.pdf`, typ: "application/pdf", stran: 2 },
    ]);
    expect(najdi("odeslal")).toMatchObject({ submitted_at: hotovo, vysledky_stav: "odeslano", arch_soubory: [{ cesta: "odeslal/a.jpg" }] });
    expect(najdi("nic").submitted_at).toBeNull();
    expect(najdi("stary").submitted_at).toBeNull();
    expect(zpravy).toHaveLength(2);
    expect(zpravy[0]).toContain("archy odeslané za děti");
    expect(zpravy[1]).toMatch(/^bezfotek:ostry \|.*chybí fotky archu.*: 1\./);

    // Další běh cronu už neodešle nic
    expect(await dohledejNeodeslane(cas("20:25"), upozorni)).toEqual({ odeslano: 0, bezFotek: 1, chyby: 0 });

    // Chybějící zadání: jen termín na webu a jen jednou (klíč se ukládá do databáze)
    expect(await hlidejZadani(praha("2027-01-08T12:00:00"))).toBe(0);
    expect(await hlidejZadani(praha("2027-01-08T15:05:00"))).toBe(1);
    expect(await hlidejZadani(praha("2027-01-08T15:10:00"))).toBe(0);
    expect(await hlidejZadani(praha("2027-01-09T08:05:00"))).toBe(1);
    expect(db.tabulky.admin_nastaveni[0].hodnota).toEqual({ poslano: ["zadani:ostry:den-predem", "zadani:ostry:rano"] });
    db.tabulky.online_test_sessions[0].zadani_pdf_url = "online/ostry/zadani.pdf";
    expect(await hlidejZadani(praha("2027-01-09T08:10:00"), async () => true)).toBe(0);
  } finally { await db.zavri(); }
});
