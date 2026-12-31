import { NextRequest, NextResponse } from "next/server";
import type { User } from "@supabase/supabase-js";
import { pragueDateStr } from "@/lib/date";
import { pasPlati } from "@/lib/pas";
import { supabaseAdmin } from "@/lib/supabase-admin";
import { odhadDitete, ulozTydenniOdhad } from "@/lib/odhad-server";
import { buildReportHtml } from "@/lib/report-rodice";
import { tydenSbirky, type SbirkaStav } from "@/lib/sbirka";
import { odkazyReportu } from "@/lib/emaily/rodice";
import { adresaOdpovedi, posliResend } from "@/lib/zpravy-log";
import { planProEmail } from "@/lib/plan-email";
import { planDitete } from "@/lib/plan-server";
import { behCronu } from "@/lib/system-log";
import { DNI_OBDOBI, normalizujFrekvenci, obdobiReportu, posilatReport, posunDen, zmenaZaMesic, type FrekvenceReportu } from "@/lib/report-frekvence";

// Každé pondělí 06:00 UTC (7:00 v zimě, 8:00 v létě v Praze) přes Vercel Cron.
// E-mail rodičům s ověřeným propojením: odhad bodů u přijímaček, vývoj po týdnech, témata, tip.
// Jak často podle parent_settings.report_frequency (src/lib/report-frekvence.ts): weekly = každé pondělí,
// monthly = první pondělí v měsíci se shrnutím za 4 týdny, vypnuto = nic.

/**
 * Odesílání schválil Karel 15. 11. 2026 (podoba e-mailu i to, že jde jen rodičům dětí s Premium).
 * Cron každé pondělí také zapíše týdenní odhad dětí (i bez Premium), ať má e-mail s čím srovnávat.
 */
const ODESILAT = true;

/** Report pro rodiče je podle ceníku a obrazovky Premium výhoda Premium. */
const JEN_PREMIUM = true;
// Blok „Odměny za učení“ (Hexíkova Sbírka) v e-mailu: zapnout až po Karlově schválení návrhu.
const ODMENY_V_REPORTU = false;

function krestniJmeno(user: User | null | undefined): string {
  const meta = (user?.user_metadata ?? {}) as Record<string, unknown>;
  const full = String(meta.full_name ?? meta.name ?? "").trim();
  if (full) return full.split(/\s+/)[0];
  return (user?.email ?? "").split("@")[0] || "vaše dítě";
}

async function handler() {
  if (!supabaseAdmin) {
    return NextResponse.json({ error: "No admin client — add SUPABASE_SERVICE_ROLE_KEY" }, { status: 503 });
  }
  if (!process.env.RESEND_API_KEY) {
    return NextResponse.json({ error: "No RESEND_API_KEY" }, { status: 503 });
  }


  // All verified parent-child links
  const { data: links, error: linksError } = await supabaseAdmin
    .from("parent_child_link")
    .select("id, parent_email, child_user_id")
    .eq("verified", true);

  if (linksError) return NextResponse.json({ error: linksError.message }, { status: 500 });
  if (!links || links.length === 0) return NextResponse.json({ ok: true, sent: 0 });

  const weekDate = new Date().toLocaleDateString("cs-CZ", { day: "numeric", month: "long", year: "numeric" });

  let sent = 0;
  let failed = 0;
  let preskoceno = 0;
  let pripraveno = 0;
  let odhlaseno = 0;
  let mimoTermin = 0;

  const dnes = pragueDateStr(new Date());
  const zpracovaneDeti = new Set<string>();

  // Volba rodiče z /rodice/nastaveni nebo z odkazu „Odhlásit jedním klikem“ (bez řádku = týdně).
  const { data: nastaveni, error: nastaveniErr } = await supabaseAdmin.from("parent_settings").select("parent_email, report_frequency");
  // Bez nastavení nic neposílat: radši jeden vynechaný report než e-mail někomu, kdo ho odhlásil.
  if (nastaveniErr) return NextResponse.json({ error: nastaveniErr.message }, { status: 500 });
  const frekvence = new Map<string, FrekvenceReportu>(
    ((nastaveni ?? []) as { parent_email: string; report_frequency: string | null }[])
      .map((s) => [s.parent_email.toLowerCase(), normalizujFrekvenci(s.report_frequency)]),
  );

  for (const link of links as { id: string; parent_email: string; child_user_id: string }[]) {
    try {
      const parentEmail = link.parent_email;
      if (!parentEmail) continue;
      const { data: childAuth } = await supabaseAdmin.auth.admin.getUserById(link.child_user_id);
      const child = childAuth?.user;
      if (!child) continue;

      const odhad = await odhadDitete(supabaseAdmin, child, dnes);
      // Týdenní odhad zapsat jednou za dítě (víc rodičů = stejné dítě), i když rodič report tento týden nedostane:
      // měsíční report a graf „Vývoj odhadu po týdnech“ potřebují záznam z každého pondělí.
      if (!zpracovaneDeti.has(child.id)) {
        zpracovaneDeti.add(child.id);
        await ulozTydenniOdhad(supabaseAdmin, child, odhad, dnes);
      }

      const f = frekvence.get(parentEmail.toLowerCase()) ?? "weekly";
      if (f === "vypnuto") { odhlaseno++; continue; }
      if (!posilatReport(f, dnes)) { mimoTermin++; continue; }
      const obdobi = obdobiReportu(f);
      const dni = DNI_OBDOBI[obdobi];
      const odZacatku = posunDen(dnes, -dni);
      const odPredchozi = posunDen(dnes, -2 * dni);
      if (obdobi === "mesic") odhad.zmena = odhad.bezDat ? null : zmenaZaMesic(odhad.tydny, odhad.celkem, dnes);

      let sPasem = false;
      if (JEN_PREMIUM) {
        const { data: prem } = await supabaseAdmin
          .from("user_premium").select("is_premium, trial_expires_at, premium_do").eq("user_id", child.id).maybeSingle();
        const p = prem as { is_premium?: boolean; trial_expires_at?: string | null; premium_do?: string | null } | null;
        const aktivni = !!p?.is_premium && (!p.trial_expires_at || new Date(p.trial_expires_at) > new Date());
        if (!aktivni) { preskoceno++; continue; }
        sPasem = pasPlati(p?.premium_do);
      }

      const { data: sessions } = await supabaseAdmin
        .from("sessions").select("date, correct, total").eq("user_id", child.id).gte("date", odPredchozi);
      const rows = (sessions ?? []) as { date: string; correct: number; total: number }[];
      const tento = rows.filter((r) => r.date >= odZacatku);
      const weekTotal = tento.reduce((s, r) => s + r.total, 0);
      const weekCorrect = tento.reduce((s, r) => s + r.correct, 0);
      const lastWeekTotal = rows.filter((r) => r.date < odZacatku).reduce((s, r) => s + r.total, 0);
      const accuracy = weekTotal > 0 ? Math.round((weekCorrect / weekTotal) * 100) : null;

      const { data: allDates } = await supabaseAdmin
        .from("sessions").select("date").eq("user_id", child.id).order("date", { ascending: false }).limit(400);
      let streak = 0;
      if (allDates && allDates.length > 0) {
        const dateSet = new Set((allDates as { date: string }[]).map((r) => r.date));
        const today = new Date();
        for (let i = 0; i < 365; i++) {
          const d = new Date(today);
          d.setDate(today.getDate() - i);
          if (dateSet.has(pragueDateStr(d))) streak++;
          else if (i > 0) break;
        }
      }

      // Odměny za učení z Hexíkovy Sbírky za uplynulý týden (cron běží v pondělí, týden končí včera).
      // Vypnuto, dokud Karel neschválí nový blok e-mailu (návrh v MS Dashboardu).
      // Měsíční report blok nemá: tydenSbirky počítá jen poslední týden.
      let odmeny = null;
      if (ODMENY_V_REPORTU && obdobi === "tyden") {
        const { data: sb } = await supabaseAdmin.from("user_sbirka").select("state").eq("user_id", child.id).maybeSingle();
        odmeny = tydenSbirky((sb?.state ?? null) as Partial<SbirkaStav> | null, pragueDateStr(new Date(Date.now() - 86400000)));
      }

      // Plán do přijímaček (jen s Pasem). Chyba plánu nesmí zastavit celý report.
      const plan = sPasem ? await planDitete(supabaseAdmin, child, odhad, dnes).catch((e) => { console.error("[weekly-parent-report] plán", e); return null; }) : null;

      const childName = krestniJmeno(child);
      const html = buildReportHtml({ obdobi, childName, weekDate, weekTotal, lastWeekTotal, streak, accuracy, odhad, odmeny, plan: plan && planProEmail(plan), odhlasitHref: odkazyReportu(link.id).odhlasit });

      if (!ODESILAT) { pripraveno++; continue; }

      const nazev = obdobi === "mesic" ? "Měsíční přehled" : "Týdenní přehled";
      const subject = odhad.bezDat
        ? `${nazev}: ${childName} a příprava na přijímačky`
        : `${nazev}: ${childName} má odhad ${odhad.celkem} z ${odhad.max} bodů`;
      // Odeslání + log zpráv (admin → Zprávy, u dítěte i rodiče)
      const r = await posliResend({
        from: "MateMax <noreply@matematika-snadno.cz>",
        to: parentEmail,
        replyTo: adresaOdpovedi(),
        subject,
        html,
        headers: { "List-Unsubscribe": `<${odkazyReportu(link.id).api}>`, "List-Unsubscribe-Post": "List-Unsubscribe=One-Click" },
        tags: [{ name: "email", value: "report" }],
      }, { sablona: "report", prijemceTyp: "rodic", userId: child.id });
      if (!r.ok) throw new Error(r.chyba);
      sent++;
      // Záznam pro analytiku e-mailů (dítě kvůli návratu k tréninku)
      await supabaseAdmin.from("analytics_events").insert({ user_id: null, event_name: "email_sent", properties: { e: "report", dite: child.id } });
    } catch (err) {
      console.error("[weekly-parent-report] chyba u propojení", link.child_user_id, err);
      failed++;
    }
  }

  console.log(`[weekly-parent-report] odesláno=${sent} připraveno=${pripraveno} bez Premium=${preskoceno} odhlášeno=${odhlaseno} měsíční mimo termín=${mimoTermin} chyby=${failed}`);
  return NextResponse.json({ ok: true, odesilani: ODESILAT, sent, pripraveno, preskoceno, odhlaseno, mimoTermin, failed });
}

export async function GET(req: NextRequest) {
  const auth = req.headers.get("authorization");
  const expected = process.env.CRON_SECRET ? `Bearer ${process.env.CRON_SECRET}` : null;
  if (!expected || auth !== expected) {
    return NextResponse.json({ endpoint: "weekly-parent-report cron", requiresSecret: true });
  }
  return behCronu("weekly-parent-report", handler);
}

export async function POST(req: NextRequest) {
  const auth = req.headers.get("authorization");
  const expected = process.env.CRON_SECRET ? `Bearer ${process.env.CRON_SECRET}` : null;
  if (!expected || auth !== expected) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  return behCronu("weekly-parent-report", handler);
}
