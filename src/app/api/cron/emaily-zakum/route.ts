import { NextRequest, NextResponse } from "next/server";
import { denniBeh } from "@/lib/emaily/denni-beh";
import { stoDniRodicum } from "@/lib/emaily/sto-dni-rodice";
import { behCronu } from "@/lib/system-log";

/** Denní připomínky žákům (každý den 15:00 UTC = 16:00 v Praze v zimě, po škole). Viz src/lib/emaily. */
export const maxDuration = 120;

const povoleno = (req: NextRequest) => !!process.env.CRON_SECRET && req.headers.get("authorization") === `Bearer ${process.env.CRON_SECRET}`;

async function handler(nanecisto: boolean) {
  try {
    const { dnes, polozky } = await denniBeh(nanecisto);
    console.log(`[emaily-zakum] ${dnes} ${nanecisto ? "nanečisto" : "ostře"}: ${polozky.map((p) => `${p.posle}=${p.vysledek ?? "-"}`).join(", ") || "nikdo"}`);
    // Rodiče zvlášť: chyba u nich nesmí shodit výsledek běhu pro žáky
    const rodice = await stoDniRodicum(nanecisto).catch((e) => { console.error("[emaily-zakum] rodiče selhali:", e); return { posle: 0, vysledky: ["chyba"] }; });
    return NextResponse.json({ ok: true, dnes, nanecisto, rodice, pocet: polozky.length, chyb: polozky.filter((p) => p.vysledek?.startsWith("chyba")).length, polozky: polozky.map((p) => ({ uid: p.uid, trida: p.trida, posle: p.posle, vysledek: p.vysledek })) });
  } catch (e) {
    console.error("[emaily-zakum] selhalo:", e);
    return NextResponse.json({ error: e instanceof Error ? e.message : String(e) }, { status: 500 });
  }
}

export async function GET(req: NextRequest) {
  if (!povoleno(req)) return NextResponse.json({ endpoint: "emaily-zakum cron", requiresSecret: true });
  { const n = req.nextUrl.searchParams.get("nanecisto") === "1"; return behCronu(n ? "emaily-zakum-nanecisto" : "emaily-zakum", () => handler(n)); }
}
export async function POST(req: NextRequest) {
  if (!povoleno(req)) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  { const n = req.nextUrl.searchParams.get("nanecisto") === "1"; return behCronu(n ? "emaily-zakum-nanecisto" : "emaily-zakum", () => handler(n)); }
}
