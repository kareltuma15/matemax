// Obrázky a animace Hexíka pro posty a rozbory testů (Karel 2. 12. 2026). Kreslí přes stránku /hexik-studio (3D model
// z appky, průhledné pozadí, čas řízený po snímcích, takže animace jsou plynulé a přesné).
// Spuštění (běží dev server): node scripts/hexik-pozy.mjs <výstupní složka> [--base http://localhost:3000]
// Výstup:
//   vyrazy/        6 výrazů v klidu (neutrální, radost, překvapení, povzbuzení, ospalý, smutný), PNG 2048 × 2048
//   pozy/          vrchol každé z 15 animací (jásot, mávání, salto, tanec…), PNG 2048 × 2048
//   podoby/        všech 36 podob Hexíka (kočička, dráček, sněhulák…), PNG 1024 × 1024
//   etapy/         5 stupňů růstu (Nováček → Mistr přijímaček), PNG 1024 × 1024
//   animace/       každá animace jako animovaný WebP a GIF s průhledným pozadím, 512 × 512, 30 snímků za sekundu
//   prehled.png    náhled všeho na jednom obrázku
import { chromium } from "@playwright/test";
import sharp from "sharp";
import fs from "node:fs";
import path from "node:path";

const out = process.argv[2];
if (!out) { console.error("Použití: node scripts/hexik-pozy.mjs <výstupní složka>"); process.exit(1); }
const ai = process.argv.indexOf("--base");
const base = ai > 0 ? process.argv[ai + 1] : "http://localhost:3000";

const VYRAZY = [["neutral", "neutralni"], ["radost", "radost"], ["prekvapeni", "prekvapeni"], ["povzbuzeni", "povzbuzeni"], ["ospaly", "ospaly"], ["smutny", "smutny"]];
// [animace, délka v s, kdy je nejhezčí okamžik (0–1)]
const ANIMACE = [
  ["jasot", 1.1, 0.42], ["radost", 1.5, 0.35], ["poskok", 1.2, 0.4], ["povzbud", 2.0, 0.5], ["tanec", 2.8, 0.3], ["salto", 1.5, 0.2],
  ["teleport", 1.3, 0.9], ["disco", 2.6, 0.35], ["robot", 3.2, 0.3], ["vlnka", 2.6, 0.4], ["pirueta", 1.6, 0.1], ["breakdance", 3.0, 0.12],
  ["hvezdne", 2.0, 0.22], ["mavani", 2.0, 0.4], ["rolnicky", 2.4, 0.4],
];
const PODOBY = "klasik mata malina citron boruvka kocicka lisak robutek dracek jednorozec chrom diamant duhovy finisher grafit kralovsky kyber ledovy maskac neon ninja ohnivy pernicek polarni sampion santa skritek snehulak street toxic vcelka yeti zlaty".split(" ");
const ETAPY = [[1, "1-novacek"], [2, "2-ucen"], [3, "3-zkuseny"], [4, "4-expert"], [5, "5-mistr"]];
const FPS = 30;

// --jen pozy|vyrazy|podoby|animace: přefotí jen jednu skupinu
const ji = process.argv.indexOf("--jen");
const jen = ji > 0 ? process.argv[ji + 1] : null;
const kreslit = (g) => !jen || jen === g;
for (const d of ["vyrazy", "pozy", "podoby", "etapy", "animace"]) fs.mkdirSync(path.join(out, d), { recursive: true });

const b = await b0();
async function b0() { return chromium.launch({ args: ["--use-angle=d3d11", "--enable-gpu", "--ignore-gpu-blocklist"] }); }

/** Nová stránka studia v dané velikosti; vrací funkce pro ovládání a snímek. */
async function studio(px, scale, podoba = "klasik", etapa = 1) {
  const ctx = await b.newContext({ viewport: { width: px, height: px }, deviceScaleFactor: scale });
  const p = await ctx.newPage();
  await p.goto(`${base}/hexik-studio?podoba=${podoba}&etapa=${etapa}`, { waitUntil: "networkidle", timeout: 120_000 });
  await p.waitForFunction(() => window.__studio?.pripraveno, null, { timeout: 60_000 });
  // Vývojový odznak Next.js a podobné vrstvy pryč, ať nejsou na obrázku
  await p.addStyleTag({ content: "nextjs-portal, [data-nextjs-toast], #__next-build-watcher { display: none !important; }" });
  const krok = (n, dt = 1 / FPS) => p.evaluate(([n, dt]) => { for (let i = 0; i < n; i++) window.__studio.krok(dt); }, [n, dt]);
  const snimek = (soubor) => p.locator("canvas").screenshot({ path: soubor, omitBackground: true });
  const fotka = () => p.locator("canvas").screenshot({ omitBackground: true });
  return { p, ctx, krok, snimek, fotka, ev: (fn, arg) => p.evaluate(fn, arg) };
}

// ── výrazy a vrcholy animací (velké) ──
if (kreslit("vyrazy") || kreslit("pozy")) {
  const s = await studio(1024, 2);
  for (const [v, jmeno] of VYRAZY) {
    await s.ev((v) => window.__studio.nalada(v), v);
    await s.krok(45);
    await s.snimek(path.join(out, "vyrazy", `hexik-${jmeno}.png`));
  }
  await s.ev(() => window.__studio.nalada("neutral"));
  await s.krok(45);
  for (const [a, delka, vrchol] of ANIMACE) {
    await s.ev((a) => window.__studio.reaguj(a), a);
    await s.krok(Math.max(1, Math.round(delka * vrchol * FPS)));
    await s.snimek(path.join(out, "pozy", `hexik-${a}.png`));
    await s.krok(Math.round(delka * FPS) + 30); // doběhnout a uklidnit
  }
  await s.ctx.close();
  console.log("výrazy a pózy hotové");
}

// ── podoby a etapy ──
if (kreslit("podoby")) {
  const s = await studio(512, 2);
  for (const pod of PODOBY) {
    await s.ev((pod) => window.__studio.nastav(pod, 1), pod);
    await s.krok(20);
    await s.snimek(path.join(out, "podoby", `hexik-${pod}.png`));
  }
  for (const [e, jmeno] of ETAPY) {
    await s.ev((e) => window.__studio.nastav("klasik", e), e);
    await s.krok(20);
    await s.snimek(path.join(out, "etapy", `hexik-etapa-${jmeno}.png`));
  }
  await s.ctx.close();
  console.log("podoby a etapy hotové");
}

// ── animace (snímek po snímku → animovaný WebP a GIF) ──
const animaceOK = kreslit("animace");
async function ulozAnimaci(snimky, jmeno) {
  const delay = Array(snimky.length).fill(Math.round(1000 / FPS));
  const anim = () => sharp(snimky, { join: { animated: true } });
  await anim().webp({ quality: 88, alphaQuality: 100, loop: 0, delay }).toFile(path.join(out, "animace", `${jmeno}.webp`));
  await anim().gif({ loop: 0, delay, dither: 0.5 }).toFile(path.join(out, "animace", `${jmeno}.gif`));
}
if (animaceOK) {
  const s = await studio(512, 1);
  await s.krok(30);
  // Klid: jedno nadechnutí (perioda 2π / 2,2 s ≈ 2,86 s), smyčka bez cuknutí
  const klid = [];
  for (let i = 0; i < Math.round(2.856 * FPS); i++) { await s.krok(1); klid.push(await s.fotka()); }
  await ulozAnimaci(klid, "hexik-klid");
  for (const [a, delka] of ANIMACE) {
    await s.ev((a) => window.__studio.reaguj(a), a);
    const snimky = [];
    for (let i = 0; i < Math.round((delka + 0.4) * FPS); i++) { await s.krok(1); snimky.push(await s.fotka()); }
    await ulozAnimaci(snimky, `hexik-${a}`);
    await s.krok(40);
  }
  await s.ctx.close();
  console.log("animace hotové");
}

// ── přehled na jednom obrázku ──
{
  const skupiny = ["vyrazy", "pozy", "etapy", "podoby"];
  const dlazdice = [];
  for (const g of skupiny) for (const f of fs.readdirSync(path.join(out, g)).filter((x) => x.endsWith(".png")).sort()) dlazdice.push(path.join(out, g, f));
  const T = 220, sl = 8, radku = Math.ceil(dlazdice.length / sl);
  const vstupy = await Promise.all(dlazdice.map(async (f, i) => ({ input: await sharp(f).resize(T, T).png().toBuffer(), left: (i % sl) * T, top: Math.floor(i / sl) * T })));
  await sharp({ create: { width: sl * T, height: radku * T, channels: 4, background: "#EEF1FA" } }).composite(vstupy).png().toFile(path.join(out, "prehled.png"));
  console.log(`přehled: ${dlazdice.length} obrázků`);
}
await b.close();
