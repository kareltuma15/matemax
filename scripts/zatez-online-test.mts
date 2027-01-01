/**
 * Zátěžová zkouška online testu: desítky dětí začnou, nahrají a odevzdají ve stejnou chvíli.
 * Pustí vlastní vývojový server proti falešné databázi v paměti (e2e/falesna-db.ts), na ostrá data ani na
 * Vyhodnocení nesahá. Před spuštěním zastav vývojový server. Spuštění: node scripts/zatez-online-test.mts [počet dětí]
 * Měří správnost a souběh appky, ne výkon ostrého serveru.
 */
import { spawn, execSync } from "node:child_process";
import { randomUUID } from "node:crypto";
// @ts-expect-error Node načítá .ts přímo, kontrola typů příponu nezná
import { spustFalesnouDb } from "../e2e/falesna-db.ts";

const DETI = Number(process.argv[2] ?? 60), STRAN = 5, PORT = 3077, APP = `http://localhost:${PORT}`, TERMIN = randomUUID(), TAJNE = "zatez";
const db = await spustFalesnouDb({ zpozdeniMs: 25, noveOdevzdani: () => ({ vysledky_id: randomUUID(), submitted_at: null, psani_od: null, psani_do: null, vysledky_pokusy: 0 }) });
const H = 3_600_000, ted = Date.now(), iso = (t: number) => new Date(t).toISOString();
db.tabulky.online_test_sessions = [{ id: TERMIN, title: "Zátěž", scheduled_at: iso(ted - 2 * H), okno_do: iso(ted + 4 * H), duration_minutes: 70, tisk_minut: 15, nahrani_minut: 15, price_czk: 0, capacity: 1000, is_published: true, trida: 9, vysledky_g: "m9", vysledky_d: "2027-01-09", vysledky_zkouska: false, zadani_pdf_url: "z.pdf", zaznamovy_arch_pdf_url: "a.pdf", arch_stran: STRAN }];
const deti = Array.from({ length: DETI }, () => randomUUID());
db.tabulky.online_test_enrollments = deti.map((user_id) => ({ id: randomUUID(), session_id: TERMIN, user_id, payment_status: "paid", osloveni: "Zkouška", rodic_email: "zkouska@example.com" }));

const prostredi = { ...process.env, NEXT_PUBLIC_SUPABASE_URL: db.url, NEXT_PUBLIC_SUPABASE_ANON_KEY: "zkouska", SUPABASE_SERVICE_ROLE_KEY: "zkouska", CRON_SECRET: TAJNE, MATEMAX_API_KEY: "", RESEND_API_KEY: "", STRIPE_SECRET_KEY: "", VAPID_PRIVATE_KEY: "", LOOPS_API_KEY: "" };
const server = spawn(process.execPath, ["node_modules/next/dist/bin/next", "dev", "-p", String(PORT)], { env: prostredi, stdio: ["ignore", "pipe", "pipe"] });
let vypis = "";
server.stdout.on("data", (d) => { vypis += d; }); server.stderr.on("data", (d) => { vypis += d; });
const konec = () => { try { if (process.platform === "win32") execSync(`taskkill /pid ${server.pid} /T /F`, { stdio: "ignore" }); else server.kill(); } catch { /* už neběží */ } };

const casy: Record<string, number[]> = {};
const chyby: string[] = [];
async function volej(krok: string, url: string, init: RequestInit = {}) {
  const t = performance.now();
  try {
    const r = await fetch(url, init), j = await r.json().catch(() => null);
    (casy[krok] ??= []).push(performance.now() - t);
    if (!r.ok) chyby.push(`${krok}: HTTP ${r.status} ${JSON.stringify(j)}`);
    return j as Record<string, unknown> | null;
  } catch (e) { chyby.push(`${krok}: ${e instanceof Error ? e.message : e}`); return null; }
}
const akce = (d: string, telo: object, krok = String((telo as { akce?: string }).akce)) => volej(krok, `${APP}/api/testy/${TERMIN}/papir`, { method: "POST", headers: { Authorization: `Bearer ${d}`, "Content-Type": "application/json" }, body: JSON.stringify(telo) });
const mistnost = (d: string) => volej("místnost", `${APP}/api/testy/${TERMIN}`, { headers: { Authorization: `Bearer ${d}` } });

try {
  for (let i = 0; ; i++) { if (i > 80) throw new Error(`server nenaběhl:\n${vypis.slice(-1500)}`); try { await fetch(`${APP}/api/testy/${TERMIN}`); break; } catch { await new Promise((r) => setTimeout(r, 500)); } }
  // Zahřátí, ať se neměří překlad kódu ve vývojovém serveru
  await akce("nikdo", { akce: "nic" }, "zahřátí"); await fetch(`${APP}/api/cron/online-test`, { headers: { Authorization: "Bearer spatne" } });
  chyby.length = 0;

  await Promise.all(deti.map(mistnost));
  await Promise.all(deti.flatMap((d) => [akce(d, { akce: "zacit" })])); // všichni kliknou na Začít naráz
  await Promise.all(deti.map((d) => akce(d, { akce: "psat" })));
  await Promise.all(deti.map(mistnost));
  await Promise.all(deti.map((d) => akce(d, { akce: "dopsano" })));
  await Promise.all(deti.map(async (d, i) => {
    const soubory: object[] = [];
    for (let s = 0; s < STRAN; s++) {
      const r = await akce(d, { akce: "nahrat", typ: "image/jpeg", velikost: 900_000 });
      if (!r?.cesta) continue;
      await volej("fotka do úložiště", `${db.url}/storage/v1/object/upload/sign/submissions/${r.cesta}?token=${r.token}`, { method: "PUT", body: new Uint8Array(200_000) });
      soubory.push({ cesta: r.cesta, typ: "image/jpeg", stran: 1 });
    }
    if (i % 4 !== 0) await akce(d, { akce: "odevzdat", soubory }); // každé čtvrté dítě zapomene odeslat
  }));
  const odevzdano = () => db.tabulky.online_test_submissions.filter((s) => s.submitted_at).length;
  const samo = odevzdano();
  await new Promise((r) => setTimeout(r, 1500));

  // Uzávěrka: posunout celé okno do minulosti a pustit automatickou úlohu
  Object.assign(db.tabulky.online_test_sessions[0], { okno_do: iso(Date.now() - 0.5 * H) });
  const cron = await volej("úloha po uzávěrce", `${APP}/api/cron/online-test`, { headers: { Authorization: `Bearer ${TAJNE}` } });
  const subs = db.tabulky.online_test_submissions;
  const ok = (co: string, v: boolean) => { console.log(`${v ? "✓" : "✗"} ${co}`); if (!v) process.exitCode = 1; };
  console.log(`\n${DETI} dětí naráz, ${STRAN} stran na dítě, ${db.dotazu()} dotazů do falešné databáze`);
  ok(`žádná chyba v odpovědích (${chyby.length})`, chyby.length === 0);
  ok(`každé dítě má právě jeden záznam (${subs.length})`, subs.length === DETI && new Set(subs.map((s) => s.enrollment_id)).size === DETI);
  ok(`samo odeslalo ${samo}`, samo === DETI - Math.ceil(DETI / 4));
  ok(`pojistka doplnila zbytek, odevzdáno ${odevzdano()} z ${DETI}`, odevzdano() === DETI);
  ok("každý arch má všech pět stran a jen svoje", subs.every((s) => (s.arch_soubory as { cesta: string }[])?.length === STRAN && (s.arch_soubory as { cesta: string }[]).every((f) => f.cesta.startsWith(`${s.id}/`))));
  ok("každý arch čeká na odeslání do Vyhodnocení (tady je vypnuté)", subs.every((s) => s.vysledky_stav === "ceka"));
  console.log("dohledáno:", JSON.stringify((cron as { dohledano?: unknown } | null)?.dohledano));
  console.table(Object.fromEntries(Object.entries(casy).filter(([k]) => k !== "zahřátí").map(([k, v]) => { const x = [...v].sort((a, b) => a - b); return [k, { volání: x.length, "střed ms": Math.round(x[Math.floor(x.length / 2)]), "nejhorší ms": Math.round(x.at(-1)!) }]; })));
  if (chyby.length) console.log([...new Set(chyby)].slice(0, 8).join("\n"));
} finally { konec(); await db.zavri(); }
process.exit();
