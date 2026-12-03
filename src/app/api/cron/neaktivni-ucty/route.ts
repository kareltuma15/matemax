import { NextRequest, NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase-admin";
import { behCronu } from "@/lib/system-log";
import { posliResend, adresaOdpovedi } from "@/lib/zpravy-log";
import { sestavHtml, sestavText, APP_URL, type ObsahEmailu } from "@/lib/emaily/sablona";
import { neaktivniUcty, NEAKTIVNI_LET, UPOZORNIT_DNI_PREDEM, type AktivitaUctu } from "@/lib/ochrana";
import { smazUcetKompletne } from "@/lib/smazani-uctu";
import { pragueDateStr } from "@/lib/date";
import { jeAdminEmail } from "@/lib/admin-auth";

/**
 * Účty bez aktivity 3 roky (Karel 3. 12. 2026, zásady ochrany osobních údajů). Každé pondělí:
 *  - kdo bude za 30 dní 3 roky bez aktivity, dostane e-mail „účet bude smazán, stačí se přihlásit“,
 *  - kdo upozornění dostal před 30 a více dny a od té doby se nepřihlásil, toho účet se smaže (lib/smazani-uctu.ts).
 * Poslední aktivitu zapisuje /api/zive do ucet_aktivita (migrace 20261203_ochrana_udaju.sql). Admin se nikdy nemaže.
 */
export const maxDuration = 300;
const OD = "Hexík z MateMaxu <noreply@matematika-snadno.cz>";

function emailUpozorneni(): ObsahEmailu {
  return {
    predmet: "Tvůj účet v MateMaxu bude smazán",
    pre: `Do MateMaxu ses nepřihlásil(a) skoro ${NEAKTIVNI_LET} roky.`,
    nadpis: "Chceš si účet nechat?",
    odstavce: [
      `Do MateMaxu ses nepřihlásil(a) skoro ${NEAKTIVNI_LET} roky. Údaje o účtech, které nikdo nepoužívá, mažeme, proto tvůj účet i s pokrokem za ${UPOZORNIT_DNI_PREDEM} dní smažeme.`,
      "Jestli si ho chceš nechat, stačí se do MateMaxu přihlásit. Pak se nic nesmaže.",
    ],
    tlacitko: { text: "Přihlásit se", href: `${APP_URL}/prihlaseni` },
  };
}

async function handler() {
  if (!supabaseAdmin) return NextResponse.json({ error: "Chybí service role" }, { status: 500 });
  const db = supabaseAdmin;
  const dnes = pragueDateStr();
  const radky: AktivitaUctu[] = [];
  for (let i = 0; i < 100_000; i += 1000) {
    const { data, error } = await db.from("ucet_aktivita").select("user_id, posledni, upozorneno_smazani").range(i, i + 999);
    if (error) return NextResponse.json({ ok: true, preskoceno: /does not exist|schema cache/i.test(error.message) ? "chybí migrace" : error.message });
    radky.push(...((data ?? []) as AktivitaUctu[]));
    if ((data ?? []).length < 1000) break;
  }
  const { upozornit, smazat } = neaktivniUcty(radky, dnes);
  let upozorneno = 0, smazano = 0;
  const chyby: string[] = [];
  for (const id of upozornit) {
    const { data } = await db.auth.admin.getUserById(id);
    const u = data.user;
    if (!u?.email || jeAdminEmail(u.email)) continue;
    const e = emailUpozorneni();
    const r = await posliResend({ from: OD, to: u.email, replyTo: adresaOdpovedi(), subject: e.predmet, html: sestavHtml(e), text: sestavText(e), tags: [{ name: "email", value: "smazani_upozorneni" }] }, { sablona: "smazani_upozorneni", prijemceTyp: "zak", userId: id });
    if (!r.ok) { chyby.push(`upozornění ${id.slice(0, 8)}: ${r.chyba}`); continue; }
    await db.from("ucet_aktivita").update({ upozorneno_smazani: dnes }).eq("user_id", id);
    upozorneno++;
  }
  for (const id of smazat) {
    const { data } = await db.auth.admin.getUserById(id);
    if (data.user?.email && jeAdminEmail(data.user.email)) continue;
    const v = await smazUcetKompletne(id);
    if (v.ok) smazano++; else chyby.push(`smazání ${id.slice(0, 8)}: ${v.chyby.join("; ").slice(0, 200)}`);
  }
  return NextResponse.json({ ok: chyby.length === 0, uctu: radky.length, upozorneno, smazano, ...(chyby.length ? { chyby } : {}) });
}

const povoleno = (req: NextRequest) => !!process.env.CRON_SECRET && req.headers.get("authorization") === `Bearer ${process.env.CRON_SECRET}`;
export async function GET(req: NextRequest) {
  if (!povoleno(req)) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  return behCronu("neaktivni-ucty", handler);
}
