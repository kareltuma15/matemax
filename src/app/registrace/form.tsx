"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { CoBudeDal } from "./CoBudeDal";
import { MamKodZTestu } from "@/components/hexik/KodZTestu";
import { mer, zdrojProUcet } from "@/components/Mereni";
import { navratPoRegistraci } from "@/lib/bezpecny-next";
import { reportDbError } from "@/lib/db-error";
import { PENDING_REF_KEY } from "@/lib/referral";
import { dokonciRegistraci, ulozCekajici } from "@/lib/registrace-dokonceni";
import { ODKAZ_PODMINKY, ODKAZ_ZASADY } from "@/lib/souhlasy";
import { supabase } from "@/lib/supabase";
import { readLocalTrida, saveLocalTrida, subscribe } from "@/lib/trida";
import { cekaUvodniPriklad } from "@/lib/uvod-priklad";
import { navrhJmena } from "@/lib/vokativ";
import type { Trida } from "@/types";
import "./registrace.css";

/**
 * Registrace na jednu obrazovku (Karel schválil 28. 12. 2026, návrh docs/registrace-2026-12): e-mail a heslo, nebo Google.
 *  - Třída je předvyplněná z odkazu nebo z prohlížeče. Kdo ji nemá (přišel z reklamy), vybere ji až posledním klepnutím.
 *  - Souhlas s podmínkami a zásadami je věta u tlačítka; ukládá se stejně jako dřív (dokonciRegistraci → tabulka souhlasy).
 *  - Jméno a „odkud nás znáte“ se ptá až uvítání (/vitej). Kdo jde z propojení nebo doporučení, uvítání přeskakuje,
 *    proto má nepovinné jméno tady.
 */
interface Props { tridaZOdkazu: Trida | null; kodKamarada: string | null; next: string | null; google: boolean }
type Chyby = { email?: string; heslo?: string; jine?: string };
type Zpusob = "email" | "google";

const nikdy = () => () => {};
const SOUHLASY = { podminky: true, novinky: false, odkud: null };

export default function RegistraceForm({ tridaZOdkazu, kodKamarada, next, google }: Props) {
  const router = useRouter();
  const zProhlizece = useSyncExternalStore(subscribe, readLocalTrida, () => null);
  const priklad = useSyncExternalStore(nikdy, cekaUvodniPriklad, () => false);
  // Do načtení skriptu nejde odeslat: prohlížeč by jinak poslal formulář sám, i s heslem v adrese
  const pripraveno = useSyncExternalStore(nikdy, () => true, () => false);
  const [volba, setVolba] = useState<Trida | null>(null);
  const trida = volba ?? tridaZOdkazu ?? zProhlizece;
  const [ptamSe, setPtamSe] = useState<Zpusob | null>(null);
  const [ukazHeslo, setUkazHeslo] = useState(false);
  const [jmeno, setJmeno] = useState("");
  const [chyby, setChyby] = useState<Chyby>({});
  const [uzMaUcet, setUzMaUcet] = useState(false);
  const [ceka, setCeka] = useState<Zpusob | null>(null);
  const [potvrdit, setPotvrdit] = useState<string | null>(null);
  const email = useRef<HTMLInputElement>(null), heslo = useRef<HTMLInputElement>(null), otazka = useRef<HTMLDivElement>(null);

  // Přišel z doporučení po testu nebo z propojení s Testy nanečisto → po registraci rovnou zpátky
  const pokracovat = navratPoRegistraci(next);
  const prihlaseni = pokracovat ? `/prihlaseni?next=${encodeURIComponent(pokracovat)}` : "/prihlaseni";

  useEffect(() => { if (kodKamarada) localStorage.setItem(PENDING_REF_KEY, kodKamarada.toUpperCase()); }, [kodKamarada]);
  useEffect(() => { if (ptamSe) otazka.current?.querySelector("button")?.focus(); }, [ptamSe]);

  /** Ukáže chyby u polí a do měření pošle jen náš text, nikdy obsah polí. */
  function ukazChyby(c: Chyby) {
    setChyby(c);
    const text = Object.values(c).filter(Boolean).join(" ");
    if (text) mer("form_error_shown", { c: text.slice(0, 80) });
    if (c.email) email.current?.focus(); else if (c.heslo) heslo.current?.focus();
  }
  const smaz = (k: keyof Chyby) => { if (chyby[k]) setChyby((c) => ({ ...c, [k]: undefined })); if (k === "email") setUzMaUcet(false); };

  function poleVPoradku(): boolean {
    const c: Chyby = {}, h = heslo.current?.value ?? "";
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.current?.value.trim() ?? "")) c.email = "Tady patří celý e-mail, třeba ema@seznam.cz.";
    if (h.length < 8) c.heslo = h ? "Heslo je krátké, potřebuje aspoň 8 znaků." : "Zvolte heslo, aspoň 8 znaků.";
    ukazChyby(c);
    return !c.email && !c.heslo;
  }

  function pokracuj(zpusob: Zpusob, t: Trida | null = trida) {
    if (ceka) return;
    if (!supabase) { ukazChyby({ jine: "Registrace teď není dostupná. Zkuste to prosím později." }); return; }
    if (zpusob === "email" && !poleVPoradku()) return;
    if (!t) { setPtamSe(zpusob); return; }
    setPtamSe(null);
    void (zpusob === "email" ? zalozEmailem(t) : presGoogle(t));
  }

  async function presGoogle(t: Trida) {
    ulozCekajici(SOUHLASY);
    saveLocalTrida(t);
    setCeka("google");
    mer("signup_google_started");
    const cil = pokracovat ?? (kodKamarada ? `/vitej?ref=${encodeURIComponent(kodKamarada)}` : "/vitej");
    const { error } = await supabase!.auth.signInWithOAuth({ provider: "google", options: { redirectTo: `${window.location.origin}/auth/callback?next=${encodeURIComponent(cil)}` } });
    if (error) { setCeka(null); ukazChyby({ jine: "Přihlášení přes Google se nepovedlo. Zkuste to znovu, nebo zadejte e-mail." }); }
  }

  async function zalozEmailem(t: Trida) {
    const adresa = email.current!.value.trim(), krestni = jmeno.trim();
    setCeka("email");
    const { data, error } = await supabase!.auth.signUp({
      email: adresa,
      password: heslo.current!.value,
      options: {
        data: {
          ...(krestni ? { first_name: krestni, full_name: krestni } : {}),
          trida: t,
          // Odkud žák přišel (reklama, post, Google…), ať jde v adminu spočítat, co která kampaň přinesla
          zdroj: zdrojProUcet(),
        },
      },
    }).catch(() => ({ data: { user: null, session: null }, error: { message: "síť", code: "" } }));

    // Se zapnutým potvrzováním e-mailů Supabase u už registrované adresy nevrátí chybu, jen uživatele bez identit
    const obsazeny = error?.message === "User already registered" || (!!data.user && Array.isArray(data.user.identities) && data.user.identities.length === 0);
    if (error || obsazeny) {
      setCeka(null);
      if (obsazeny) { setUzMaUcet(true); ukazChyby({ email: "Tenhle e-mail už účet má." }); }
      else if (error?.code === "weak_password") ukazChyby({ heslo: "Tohle heslo je moc jednoduché. Zvolte jiné." });
      else if (error?.code === "email_address_invalid" || error?.code === "validation_failed") ukazChyby({ email: "Tenhle e-mail nejde použít. Zkontrolujte, jestli v něm není překlep." });
      else { console.error("[registrace]", error?.message); ukazChyby({ jine: "Účet se nepodařilo založit. Zkontrolujte připojení a zkuste to za chvíli znovu." }); }
      return;
    }

    saveLocalTrida(t);
    mer("signup_submitted", { c: `trida-${t}` });
    if (data.user) {
      fetch("/api/welcome-email", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ email: adresa, userId: data.user.id }), keepalive: true }).catch(() => {});
    }
    if (data.session) {
      // Souhlasy a spojení dnešních návštěv tohoto zařízení s novým účtem
      void dokonciRegistraci(data.session.access_token, SOUHLASY);
      supabase!.from("user_onboarding").upsert({ user_id: data.session.user.id, current_state: "registered" }, { onConflict: "user_id" })
        .then(({ error: e }) => reportDbError("user_onboarding.registered", e));
      router.push(pokracovat ?? "/vitej");
    } else {
      // Potvrzení e-mailem: souhlasy se odešlou po prvním přihlášení
      ulozCekajici(SOUHLASY);
      setPotvrdit(adresa);
    }
  }

  const navrh = navrhJmena(jmeno);
  return (
    <div className="rg">
      <header>
        <Link href="/">Zpátky</Link>
        <Link href={prihlaseni} data-testid="reg-prihlasit">Přihlásit se</Link>
      </header>
      <CoBudeDal />
      <main>
        {potvrdit ? (
          <div className="ob">
            <h1>Zkontrolujte e-mail</h1>
            <p>Na adresu <b>{potvrdit}</b> jsme poslali odkaz. Klepněte na něj a pak se přihlaste.</p>
            <Link className="hl" href={prihlaseni}>Přejít na přihlášení</Link>
          </div>
        ) : (
          <div className="ob">
            <h1>Účet zdarma, bez karty</h1>
            {kodKamarada ? <p className="pz">Kamarád vás zve. Oba dostanete 7 dní Premium zdarma.</p>
              : priklad && <p className="pz" data-testid="reg-priklad">První příklad máte hotový. Krystaly za něj budou čekat v účtu.</p>}
            {trida && (
              <div className="ti" role="group" aria-label="Třída">
                {([9, 5] as const).map((t) => <button key={t} type="button" onClick={() => setVolba(t)} aria-pressed={trida === t} data-testid={`trida-${t}`} data-track={`registrace-trida-${t}`}>{t}. třída</button>)}
              </div>
            )}
            {google && (
              <>
                <button type="button" className="go" onClick={() => pokracuj("google")} disabled={!pripraveno || !!ceka} data-track="registrace-google" data-testid="reg-google">
                  <svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true">
                    <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
                    <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
                    <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l3.66-2.84z" />
                    <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" />
                  </svg>
                  {ceka === "google" ? "Otevírám Google…" : "Pokračovat přes Google"}
                </button>
                <div className="ne">nebo e-mailem</div>
              </>
            )}
            <form method="post" noValidate onSubmit={(e) => { e.preventDefault(); if (!ptamSe) pokracuj("email"); }}>
              {pokracovat && (
                <div>
                  <label htmlFor="reg-name">Kdo bude počítat? Stačí křestní jméno</label>
                  <input id="reg-name" name="jmeno" value={jmeno} onChange={(e) => setJmeno(e.target.value)} maxLength={40} autoComplete="given-name" placeholder="nepovinné" />
                  {navrh && <button type="button" className="od" onClick={() => setJmeno(navrh)} data-testid="reg-name-navrh" data-track="registrace-oprava-jmena">Opravit na {navrh}</button>}
                </div>
              )}
              <div>
                <label htmlFor="reg-email">E-mail</label>
                <input ref={email} id="reg-email" name="email" type="email" inputMode="email" autoComplete="email" autoCapitalize="none" spellCheck={false} onChange={() => smaz("email")} aria-invalid={!!chyby.email} aria-describedby={chyby.email ? "ch-email" : undefined} />
                {chyby.email && <p className="ch" role="alert" id="ch-email" data-testid="chyba-email">{chyby.email} {uzMaUcet && <Link href={prihlaseni}>Přihlásit se</Link>}</p>}
              </div>
              <div>
                <div className="hs">
                  <label htmlFor="reg-heslo">Heslo, aspoň 8 znaků</label>
                  <input ref={heslo} id="reg-heslo" name="password" type={ukazHeslo ? "text" : "password"} autoComplete="new-password" autoCapitalize="none" spellCheck={false} onChange={() => smaz("heslo")} aria-invalid={!!chyby.heslo} aria-describedby={chyby.heslo ? "ch-heslo" : undefined} />
                  <button type="button" onClick={() => setUkazHeslo((v) => !v)} aria-label={ukazHeslo ? "Skrýt heslo" : "Zobrazit heslo"} data-track="registrace-heslo-zobrazit">{ukazHeslo ? "Skrýt" : "Zobrazit"}</button>
                </div>
                {chyby.heslo && <p className="ch" role="alert" id="ch-heslo" data-testid="chyba-heslo">{chyby.heslo}</p>}
              </div>
              {ptamSe ? (
                <div className="pt" ref={otazka} role="group" aria-labelledby="reg-otazka" data-testid="reg-otazka-trida">
                  <p id="reg-otazka">Poslední věc: do které třídy chodí ten, kdo bude počítat?</p>
                  {([9, 5] as const).map((t) => <button key={t} type="button" className="hl" onClick={() => { setVolba(t); pokracuj(ptamSe, t); }} data-testid={`posledni-trida-${t}`} data-track={`registrace-trida-${t}`}>{t}. třída</button>)}
                </div>
              ) : (
                <button type="submit" className="hl" disabled={!pripraveno || !!ceka} data-track="registrace-odeslat">{ceka === "email" ? "Zakládám účet…" : "Vytvořit účet"}</button>
              )}
              {chyby.jine && <p className="ch" role="alert">{chyby.jine}</p>}
            </form>
            <p className="so">
              Vytvořením účtu{google ? ", i přes Google," : ""} souhlasíte s{" "}
              <a href={ODKAZ_PODMINKY} target="_blank" rel="noopener noreferrer">obchodními podmínkami</a> a{" "}
              <a href={ODKAZ_ZASADY} target="_blank" rel="noopener noreferrer">zásadami ochrany osobních údajů</a>.
            </p>
            <MamKodZTestu varianta="odkaz" />
          </div>
        )}
      </main>
    </div>
  );
}
