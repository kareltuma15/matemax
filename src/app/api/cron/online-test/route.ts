import { NextRequest, NextResponse } from "next/server";
import { behCronu } from "@/lib/system-log";
import { odesliCekajici, posliPripominkyDne, stahniChybejiciDefinice } from "@/lib/online-test-papir-server";

/**
 * Online test na papír, každých 5 minut: stáhne chybějící zadání a arch od Vyhodnocení (zkoušku hned,
 * ostrý test od pátku), zopakuje neodeslané výsledky (1, 5, 15, 60 min) a v den testu od 8:00 pošle rodičům připomínku.
 * Mimo dny testu skončí hned (nic nenajde).
 */
export const maxDuration = 300;

async function prace() {
  const definice = await stahniChybejiciDefinice();
  const vysledky = await odesliCekajici();
  const pripominky = await posliPripominkyDne();
  return { ok: true, definice, vysledky, pripominky };
}

/** Do přehledu běhů (Systém → Zdraví) se zapíše jen běh, který něco udělal nebo selhal, ne 288 prázdných běhů denně. */
async function handler() {
  let vysledek: Awaited<ReturnType<typeof prace>> | null = null;
  let chyba: unknown = null;
  try { vysledek = await prace(); } catch (e) { chyba = e; }
  const neco = !vysledek || vysledek.definice.stazeno + vysledek.definice.chyby + vysledek.vysledky.odeslano + vysledek.vysledky.ceka + vysledek.vysledky.chyba + vysledek.pripominky.odeslano > 0;
  if (!neco) return NextResponse.json(vysledek);
  return behCronu("online-test", async () => {
    if (chyba) throw chyba;
    const v = vysledek!;
    const selhalo = v.definice.chyby > 0 || v.vysledky.chyba > 0;
    return NextResponse.json(selhalo ? { ...v, error: "něco se nepovedlo, viz admin → Online test" } : v);
  });
}

const povoleno = (req: NextRequest) => !!process.env.CRON_SECRET && req.headers.get("authorization") === `Bearer ${process.env.CRON_SECRET}`;
export async function GET(req: NextRequest) {
  if (!povoleno(req)) return NextResponse.json({ endpoint: "online-test cron", requiresSecret: true });
  return handler();
}
export async function POST(req: NextRequest) {
  if (!povoleno(req)) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  return handler();
}
