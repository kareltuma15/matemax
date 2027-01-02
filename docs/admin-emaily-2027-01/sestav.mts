// Složí mockup.html (náhled e-mailu je opravdová šablona z appky) a vyfotí ho. Použití: npx tsx docs/admin-emaily-2027-01/sestav.mts
import fs from "node:fs"; import path from "node:path"; import { chromium } from "@playwright/test";
import { obsahEmailu, ukazkovaData } from "../../src/lib/emaily/katalog"; import { sestavHtml } from "../../src/lib/emaily/sablona";
const D = path.resolve("docs/admin-emaily-2027-01"), b = await chromium.launch();
const e = await b.newPage({ viewport: { width: 420, height: 400 }, deviceScaleFactor: 2 });
await e.setContent(sestavHtml(obsahEmailu("styska", ukazkovaData(9, "2027-01-04"))), { waitUntil: "load" }); await e.waitForTimeout(800);
const email = "data:image/png;base64," + (await e.screenshot()).toString("base64");
const C = { zak: ["z", "žák"], rodic: ["ro", "rodič"], ty: ["t", "ty"] } as const;
const R: [keyof typeof C, string, string, string][] = [
  ["zak", "Uvítání od Hexíka", "hned po registraci", "každý nový účet"],
  ["zak", "Hexík pořád čeká", "16:00, 3. až 7. den po registraci", "nemá diagnostiku ani trénink"],
  ["zak", "Plán je hotový", "16:00, 1. až 7. den po diagnostice", "ještě netrénoval"],
  ["zak", "Plán z testu nanečisto", "16:00 v den, kdy dorazí výsledek", "testy od 9. 1. 2027, z plánu ještě nic neřešil"],
  ["zak", "Stýská se mi", "16:00, 3. až 6. den bez tréninku", "dřív už trénoval, jednou za pauzu"],
  ["zak", "Hexík usnul", "16:00, 7. až 13. den bez tréninku", "poslední připomínka, potom ticho"],
  ["zak", "Zbývá 100 dní", "jednou v 16:00: 9. třída 2. 1., 5. třída 4. 1.", "trénoval nebo má diagnostiku a Hexík mu nespí"],
  ["zak", "Upozornění do telefonu", "každý den v 16:00", "zapnutá upozornění a dnes ještě netrénoval"],
  ["zak", "Účet bude smazán", "30 dní předem, kontrola každé pondělí", "tři roky bez aktivity"],
  ["rodic", "Potvrzení odběru přehledu", "hned, když dítě zadá e-mail rodiče", "jednou"],
  ["rodic", "Přehled o dítěti", "pondělí 7:00", "dítě s Premium; rodič si volí týdně, měsíčně nebo vůbec"],
  ["rodic", "Zbývá 100 dní", "stejný den jako dítěti", "dítě s Premium a ten den ještě nepřišel přehled"],
  ["rodic", "Pas nebo Premium aktivní a doklad", "hned po zaplacení", "každý nákup"],
  ["rodic", "Doklad za další měsíc", "při každém obnovení", "měsíční Premium"],
  ["rodic", "Platba se nepovedla", "hned", "banka odmítla obnovení"],
  ["rodic", "Online test: přihláška potvrzena", "hned po zaplacení", "každá přihláška"],
  ["rodic", "Online test: dnes píšeme", "v den testu od 8:00", "přihlášení na ten den"],
  ["ty", "Nový nákup", "hned po zaplacení", "každý nákup i obnovení"],
  ["ty", "Nedokončená platba", "hodinu po otevření platby, do telefonu", "nikdo nezaplatil; v tichých hodinách až ráno"],
  ["ty", "Denní souhrn", "v hodinu, kterou sis nastavil, do telefonu", "zapnuto v Systém, Upozornění"],
];
const radky = R.map(([k, z, d, p]) => `<tr><td><span class="c ${C[k][0]}">${C[k][1]}</span></td><td>${z}</td><td>${d}</td><td class="s">${p}</td></tr>`).join("");
fs.writeFileSync(`${D}/mockup.html`, fs.readFileSync(`${D}/sablona.html`, "utf8").replace("{{email}}", email).replace("{{radky}}", radky));
for (const [jm, w] of [["navrh", 1260], ["navrh-telefon", 375]] as const) {
  const p = await b.newPage({ viewport: { width: w, height: 900 }, deviceScaleFactor: w > 500 ? 1.5 : 1 }); await p.goto("file:///" + `${D}/mockup.html`.replace(/\\/g, "/")); await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(500);
  console.log(jm, await p.evaluate(() => [document.documentElement.scrollWidth, ...[...document.querySelectorAll(".tel")].map((x) => `${x.scrollHeight}/${x.clientHeight}`)])); await p.screenshot({ path: `${D}/${jm}.png`, fullPage: true });
}
await b.close();
