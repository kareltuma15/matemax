"use client";
import { MamKodZTestu } from "@/components/hexik/KodZTestu";

import { useState, useEffect, useRef } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { supabase } from "@/lib/supabase";
import { reportDbError } from "@/lib/db-error";
import { PENDING_REF_KEY } from "@/lib/referral";
import { saveLocalTrida } from "@/lib/trida";
import type { Trida } from "@/types";
import { mer, zdrojProUcet } from "@/components/Mereni";
import { navratPoRegistraci } from "@/lib/bezpecny-next";
import { ODKAZ_PODMINKY, ODKAZ_ZASADY, ODKUD_MOZNOSTI, ODKUD_NAZVY } from "@/lib/souhlasy";
import { dokonciRegistraci, ulozCekajici } from "@/lib/registrace-dokonceni";

export default function RegistraceForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [name, setName]             = useState(""); // „Jak ti říkat?“ (nepovinné)
  // 5. nebo 9. třída (povinné). Z osobního QR testu nanečisto přijde předvyplněná (?trida=5|9).
  const [trida, setTrida]           = useState<Trida | null>(() => { const t = searchParams.get("trida"); return t === "5" ? 5 : t === "9" ? 9 : null; });
  const [email, setEmail]           = useState("");
  const [password, setPassword]     = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError]           = useState<string | null>(null);
  // Souhlasy (podmínky povinné, novinky nepovinné) a „odkud ses o nás dozvěděl“ (nepovinné), admin 2.1 A1
  const [podminky, setPodminky]     = useState(false);
  const [novinky, setNovinky]       = useState(false);
  const [odkud, setOdkud]           = useState("");
  // Chyba u konkrétního pole (třída, podmínky) se ukáže u něj, ne až dole pod tlačítkem
  const [chybaPole, setChybaPole]   = useState<"trida" | "podminky" | "vek" | null>(null);
  // Věk (Karel 3. 12. 2026): mladším 15 let jen se souhlasem rodiče připomínky, tipy a upozornění (lib/ochrana.ts)
  const [vek, setVek]               = useState<boolean | null>(null);
  const tridaRef = useRef<HTMLDivElement>(null);
  // Měření: na čem se lidé v registraci / přihlášení zaseknou (jen naše texty chyb, žádné údaje)
  useEffect(() => { if (error) mer("form_error_shown", { c: error.slice(0, 80) }); }, [error]);
  const [loading, setLoading]       = useState(false);
  const [done, setDone]             = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  // Přišel z doporučení po testu nebo z propojení s Testy nanečisto → po registraci rovnou zpátky
  const pokracovat = navratPoRegistraci(searchParams.get("next"));
  const prihlaseniHref = pokracovat ? `/prihlaseni?next=${encodeURIComponent(pokracovat)}` : "/prihlaseni";

  useEffect(() => {
    const ref = searchParams.get("ref");
    if (ref) localStorage.setItem(PENDING_REF_KEY, ref.toUpperCase());
  }, [searchParams]);

  async function handleGoogleSignup() {
    if (!supabase) return;
    if (!trida) { oznacChybu("trida", "Vyber, jestli jsi v 5. nebo 9. třídě."); return; }
    if (vek === null) { oznacChybu("vek", "Vyber, jestli ti je aspoň 15 let."); return; }
    if (!podminky) { oznacChybu("podminky", "Potvrď souhlas s podmínkami a zásadami ochrany údajů."); return; }
    ulozCekajici({ podminky, novinky: vek === false ? false : novinky, odkud: odkud || null, vek15: vek });
    if (trida) saveLocalTrida(trida);
    setGoogleLoading(true);
    mer("signup_google_started");
    const ref = searchParams.get("ref");
    const next = pokracovat ?? (ref ? `/vitej?ref=${encodeURIComponent(ref)}` : "/vitej");
    await supabase.auth.signInWithOAuth({
      provider: "google",
      options: { redirectTo: `${window.location.origin}/auth/callback?next=${encodeURIComponent(next)}` },
    });
    setGoogleLoading(false);
  }

  function oznacChybu(pole: "trida" | "podminky" | "vek", text: string) {
    setChybaPole(pole);
    setError(text);
    if (pole === "trida") tridaRef.current?.scrollIntoView({ behavior: "smooth", block: "center" });
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!supabase) {
      setError("Registrace není dostupná – chybí konfigurace.");
      return;
    }
    if (!trida) {
      oznacChybu("trida", "Vyber, jestli jsi v 5. nebo 9. třídě.");
      return;
    }
    if (vek === null) {
      oznacChybu("vek", "Vyber, jestli ti je aspoň 15 let.");
      return;
    }
    if (!podminky) {
      oznacChybu("podminky", "Potvrď souhlas s podmínkami a zásadami ochrany údajů.");
      return;
    }
    if (password.length < 8) {
      setError("Heslo musí mít alespoň 8 znaků.");
      return;
    }
    setError(null);
    setChybaPole(null);
    setLoading(true);

    const callName = name.trim();
    const { data, error: authError } = await supabase.auth.signUp({
      email,
      password,
      options: {
        // Jedno pole „Jak ti říkat?“ — ukládá se jako křestní jméno i celé jméno (zbytek aplikace čte oboje).
        data: {
          first_name: callName,
          full_name: callName || undefined,
          trida,
          // Odkud žák přišel (reklama, post, Google…), ať jde v adminu spočítat, co která kampaň přinesla
          zdroj: zdrojProUcet(),
          // „Odkud ses o nás dozvěděl?“ (nepovinné): doplní zdroje, které měření nevidí
          ...(odkud ? { odkud } : {}),
        },
      },
    });

    setLoading(false);
    if (authError) {
      setError(authError.message === "User already registered"
        ? "Tento email je již registrován."
        : authError.message);
      return;
    }

    // Supabase při zapnutém potvrzování e-mailů u už registrované adresy NEVRÁTÍ chybu (kvůli ochraně
    // soukromí), jen „prázdného“ uživatele bez identit — a žádný e-mail neodešle. Bez této kontroly by
    // žák viděl „Zkontroluj email“ a čekal na zprávu, která nikdy nepřijde.
    if (data.user && Array.isArray(data.user.identities) && data.user.identities.length === 0) {
      setError("Tento e-mail už je registrovaný. Přihlas se, nebo si nech poslat nové heslo (odkaz Zapomenuté heslo).");
      return;
    }

    saveLocalTrida(trida);
    mer("signup_submitted", { c: `trida-${trida}` });

    if (data.user) {
      const firstName = data.user?.user_metadata?.full_name?.split(" ")[0] ?? "";
      fetch("/api/welcome-email", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, firstName, userId: data.user.id }),
      }).catch(() => {});
    }

    if (data.session) {
      // Souhlasy, odkud a spojení dnešních návštěv tohoto zařízení s novým účtem
      void dokonciRegistraci(data.session.access_token, { podminky, novinky: vek === false ? false : novinky, odkud: odkud || null, vek15: vek });
      supabase
        .from("user_onboarding")
        .upsert(
          { user_id: data.session.user.id, current_state: "registered" },
          { onConflict: "user_id" }
        )
        .then(({ error }) => reportDbError("user_onboarding.registered", error));

      router.push(pokracovat ?? "/vitej");
    } else {
      // Potvrzení e-mailem: souhlasy se odešlou po prvním přihlášení
      ulozCekajici({ podminky, novinky: vek === false ? false : novinky, odkud: odkud || null, vek15: vek });
      setDone(true);
    }
  }

  if (done) {
    return (
      <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-7 flex flex-col gap-5 text-center">
        <div className="text-4xl">📬</div>
        <div>
          <h2 className="text-xl font-bold" style={{ color: "var(--text-primary)" }}>Zkontroluj email</h2>
          <p className="text-sm text-slate-500 mt-2">
            Poslali jsme ti potvrzovací link na <strong>{email}</strong>.
            Po kliknutí se přihlas a začni trénovat.
          </p>
        </div>
        <Link
          href={prihlaseniHref}
          className="w-full py-3 text-white font-semibold rounded-xl text-sm text-center"
          style={{ background: "#0D1B3E" }}
        >
          Přejít na přihlášení →
        </Link>
      </div>
    );
  }

  const refCode = searchParams.get("ref");

  return (
    <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-7 flex flex-col gap-5">
      {refCode && (
        <div
          className="rounded-xl px-4 py-3 flex items-center gap-3 text-sm font-medium"
          style={{ background: "#f0fdf4", border: "1.5px solid #86efac", color: "#166534" }}
        >
          <span className="text-xl">🎁</span>
          <span>Kamarád tě zve! Registruj se a oba dostanete <strong>7 dní Premium zdarma</strong>.</span>
        </div>
      )}
      <div>
        <h1 className="text-xl font-bold" style={{ color: "var(--text-primary)" }}>Vytvořit účet</h1>
        <p className="text-sm text-slate-400 mt-0.5">Zadarmo, žádná karta nepotřebná</p>
      </div>

      <form onSubmit={handleSubmit} className="flex flex-col gap-3">
        <div ref={tridaRef} className="flex flex-col gap-1 rounded-xl" role="group" aria-label="Třída" aria-invalid={chybaPole === "trida"} style={chybaPole === "trida" ? { outline: "2px solid #dc2626", outlineOffset: 4 } : undefined}>
          <span className="text-xs font-medium text-slate-500">Jsi v 5. nebo 9. třídě? <span className="font-normal text-slate-400">(povinné)</span></span>
          <div className="grid grid-cols-2 gap-2">
            {([
              { t: 5 as Trida, ikona: "🎒", nadpis: "5. třída", popis: "Přijímačky na víceletá gymnázia" },
              { t: 9 as Trida, ikona: "🎓", nadpis: "9. třída", popis: "Přijímačky na střední školu" },
            ]).map((o) => (
              <button
                key={o.t}
                type="button"
                onClick={() => { setTrida(o.t); setError(null); setChybaPole(null); }}
                data-track={`registrace-trida-${o.t}`}
                aria-pressed={trida === o.t}
                data-testid={`trida-${o.t}`}
                className="rounded-xl border-2 px-3 py-3 text-center transition-colors"
                style={trida === o.t ? { borderColor: "#2E6DA4", background: "#eff6ff" } : { borderColor: "#e2e8f0", background: "#fff" }}
              >
                <span className="block text-2xl">{o.ikona}</span>
                <span className="block text-sm font-bold" style={{ color: "var(--text-primary)" }}>{o.nadpis}</span>
                <span className="block text-[11px] text-slate-400 leading-tight mt-0.5">{o.popis}</span>
              </button>
            ))}
          </div>
          {chybaPole === "trida" && <span className="text-xs font-semibold text-red-600" role="alert" data-testid="chyba-trida">{error}</span>}
        </div>

        <div className="flex flex-col gap-1">
          <label htmlFor="reg-name" className="text-xs font-medium text-slate-500">Jak ti říkat? <span className="font-normal text-slate-400">(nepovinné)</span></label>
          <input
            id="reg-name"
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            maxLength={40}
            autoComplete="given-name"
            placeholder="Tomáš"
            className="w-full px-4 py-2.5 rounded-xl border border-slate-200 text-sm outline-none focus:border-indigo-400 transition-colors"
          />
        </div>

        <div className="flex flex-col gap-1">
          <label className="text-xs font-medium text-slate-500">Email</label>
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
            placeholder="tvuj@email.cz"
            className="w-full px-4 py-2.5 rounded-xl border border-slate-200 text-sm outline-none focus:border-indigo-400 transition-colors"
          />
        </div>

        <div className="flex flex-col gap-1">
          <label className="text-xs font-medium text-slate-500">Heslo</label>
          <div className="relative">
            <input
              type={showPassword ? "text" : "password"}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              placeholder="alespoň 8 znaků"
              className="w-full px-4 py-2.5 pr-16 rounded-xl border border-slate-200 text-sm outline-none focus:border-indigo-400 transition-colors"
            />
            <button
              type="button"
              onClick={() => setShowPassword((v) => !v)}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-xs font-semibold"
              style={{ color: "#2E6DA4" }}
              aria-label={showPassword ? "Skrýt heslo" : "Zobrazit heslo"}
              data-track="registrace-heslo-zobrazit"
            >
              {showPassword ? "Skrýt" : "Zobrazit"}
            </button>
          </div>
        </div>

        <div className="flex flex-col gap-1">
          <label htmlFor="reg-odkud" className="text-xs font-medium text-slate-500">Odkud ses o nás dozvěděl? <span className="font-normal text-slate-400">(nepovinné)</span></label>
          <select
            id="reg-odkud"
            name="odkud"
            value={odkud}
            onChange={(e) => setOdkud(e.target.value)}
            className="w-full px-4 py-2.5 rounded-xl border border-slate-200 text-sm outline-none focus:border-indigo-400 transition-colors bg-white"
            data-testid="reg-odkud"
          >
            <option value="">Vyber…</option>
            {ODKUD_MOZNOSTI.map((k) => <option key={k} value={k}>{ODKUD_NAZVY[k]}</option>)}
          </select>
        </div>

        <fieldset className="flex flex-col gap-1.5 rounded-lg" style={chybaPole === "vek" ? { outline: "2px solid #dc2626", outlineOffset: 4 } : undefined} data-testid="reg-vek">
          <legend className="text-xs font-semibold text-slate-700 mb-1.5">Je ti aspoň 15 let?</legend>
          <div className="flex gap-2">
            {([[true, "Ano, 15 a víc"], [false, "Ne, méně"]] as const).map(([v, nazev]) => (
              <button key={nazev} type="button" onClick={() => { setVek(v); if (!v) setNovinky(false); if (chybaPole === "vek") { setChybaPole(null); setError(null); } }} aria-pressed={vek === v}
                className="flex-1 rounded-xl border-2 py-2 text-sm font-bold" style={vek === v ? { borderColor: "#2E6DA4", background: "#eff6ff", color: "#0D1B3E" } : { borderColor: "#e2e8f0", color: "#475569" }} data-testid={v ? "reg-vek-ano" : "reg-vek-ne"}>{nazev}</button>
            ))}
          </div>
          {vek === false && <span className="text-xs text-slate-500">Připomínky tréninku, tipy a upozornění ti může zapnout rodič.</span>}
        </fieldset>
        {chybaPole === "vek" && <span className="text-xs font-semibold text-red-600 -mt-1" role="alert" data-testid="chyba-vek">{error}</span>}

        <label className="flex items-start gap-2.5 text-xs text-slate-600 leading-snug cursor-pointer rounded-lg" style={chybaPole === "podminky" ? { outline: "2px solid #dc2626", outlineOffset: 4 } : undefined}>
          <input id="reg-podminky" name="podminky" type="checkbox" checked={podminky} onChange={(e) => { setPodminky(e.target.checked); if (e.target.checked && chybaPole === "podminky") { setChybaPole(null); setError(null); } }} className="mt-0.5 h-4 w-4 shrink-0 accent-[#2E6DA4]" data-testid="reg-podminky" />
          <span>Souhlasím s <a href={ODKAZ_PODMINKY} target="_blank" rel="noopener noreferrer" className="font-semibold underline" style={{ color: "#2E6DA4" }}>obchodními podmínkami</a> a <a href={ODKAZ_ZASADY} target="_blank" rel="noopener noreferrer" className="font-semibold underline" style={{ color: "#2E6DA4" }}>zásadami ochrany osobních údajů</a>. <span className="text-slate-400">(povinné)</span></span>
        </label>
        {chybaPole === "podminky" && <span className="text-xs font-semibold text-red-600 -mt-1" role="alert" data-testid="chyba-podminky">{error}</span>}

        {vek !== false && <label className="flex items-start gap-2.5 text-xs text-slate-600 leading-snug cursor-pointer">
          <input id="reg-novinky" name="novinky" type="checkbox" checked={novinky} onChange={(e) => setNovinky(e.target.checked)} className="mt-0.5 h-4 w-4 shrink-0 accent-[#2E6DA4]" data-testid="reg-novinky" />
          <span>Chci tipy a novinky z MateMaxu e-mailem. <span className="text-slate-400">(nepovinné, odhlásíš se jedním klepnutím)</span></span>
        </label>}

        {error && !chybaPole && (
          <p className="text-sm text-red-600 bg-red-50 border border-red-200 rounded-xl px-3 py-2">
            {error}
          </p>
        )}

        <button
          type="submit"
          disabled={loading}
          data-track="registrace-odeslat"
          className="w-full py-3 text-white font-semibold rounded-xl text-sm disabled:opacity-60 transition-opacity mt-1"
          style={{ background: "#0D1B3E" }}
        >
          {loading ? "Registruji…" : "Vytvořit účet →"}
        </button>
      </form>

      <div className="flex items-center gap-3">
        <div className="flex-1 h-px bg-slate-200" />
        <span className="text-xs text-slate-400 font-medium">nebo</span>
        <div className="flex-1 h-px bg-slate-200" />
      </div>
      <button
        type="button"
        onClick={handleGoogleSignup}
        disabled={googleLoading}
        data-track="registrace-google"
        className="w-full flex items-center justify-center gap-3 py-2.5 rounded-xl border-2 border-slate-200 bg-white text-sm font-semibold text-slate-700 hover:bg-slate-50 transition-colors disabled:opacity-60"
      >
        <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
          <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
          <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
          <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l3.66-2.84z"/>
          <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"/>
        </svg>
        {googleLoading ? "Přesměrovávám…" : "Registrovat se přes Google"}
      </button>

      <MamKodZTestu />

      <div className="text-center text-sm text-slate-400">
        Máš účet?{" "}
        <Link href={prihlaseniHref} className="font-semibold" style={{ color: "#2E6DA4" }}>
          Přihlásit se
        </Link>
      </div>

      <Link
        href="/"
        className="block text-center text-xs text-slate-300 hover:text-slate-400 transition-colors"
      >
        ← Zpět na úvod
      </Link>
    </div>
  );
}
