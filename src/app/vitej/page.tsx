"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";
import Link from "next/link";
import { CoBudeDal } from "@/app/registrace/CoBudeDal";
import { reportDbError } from "@/lib/db-error";
import { PENDING_REF_KEY } from "@/lib/referral";
import { SBIRKA_EVENT } from "@/lib/sbirka";
import { ODKUD_MOZNOSTI, ODKUD_NAZVY } from "@/lib/souhlasy";
import { supabase } from "@/lib/supabase";
import { isTrida, readLocalTrida, useTrida } from "@/lib/trida";
import { pripsanUvodniPriklad } from "@/lib/uvod-priklad";
import { navrhJmena } from "@/lib/vokativ";
import "../registrace/registrace.css";

const odberSbirky = (cb: () => void) => { window.addEventListener(SBIRKA_EVENT, cb); return () => window.removeEventListener(SBIRKA_EVENT, cb); };

/**
 * Obrazovka hned po založení účtu (Karel schválil 28. 12. 2026, návrh docs/registrace-2026-12). Jméno i „odkud nás znáte“
 * jsou nepovinné a ukládají se průběžně, tlačítka fungují i bez nich. Zpracuje pozvánku od kamaráda.
 */
export default function VitejPage() {
  const router = useRouter();
  const { setTrida } = useTrida();
  const priklad = useSyncExternalStore(odberSbirky, pripsanUvodniPriklad, () => false);
  const [jmeno, setJmeno] = useState("");
  const [odkud, setOdkud] = useState<string | null>(null);
  const [stav, setStav] = useState<"ulozeno" | "chyba" | null>(null);
  const [premium, setPremium] = useState(false);
  const [vybratTridu, setVybratTridu] = useState(false); // účet přes Google ze stránky přihlášení ještě nemá zvolenou třídu
  const ulozene = useRef(""), upraveno = useRef(false);

  useEffect(() => {
    if (!supabase) return;
    supabase.auth.getSession().then(async ({ data }) => {
      if (!data.session) { router.replace("/prihlaseni"); return; }
      const uid = data.session.user.id, meta = data.session.user.user_metadata ?? {};
      const znam = (meta.first_name as string) || ((meta.full_name as string) ?? "").split(" ")[0] || "";
      ulozene.current = znam;
      if (!upraveno.current) setJmeno(znam);
      if (typeof meta.odkud === "string") setOdkud((o) => o ?? (meta.odkud as string));
      if (!isTrida(Number(meta.trida)) && readLocalTrida() === null) setVybratTridu(true);

      // Pojistka: kdo má diagnostiku za sebou, nemá tady co dělat (třeba když se obnova dat po přihlášení opozdí)
      const { data: diag } = await supabase!.from("diagnostic_results").select("tema").eq("user_id", uid).limit(1);
      if (diag && diag.length > 0) {
        localStorage.setItem("matemax-diag-done", "1");
        router.replace("/trenink");
        return;
      }
      supabase!.from("user_onboarding").upsert({ user_id: uid, current_state: "welcome_shown" }, { onConflict: "user_id" })
        .then(({ error }) => reportDbError("user_onboarding.welcome_shown", error));

      const pozvanka = localStorage.getItem(PENDING_REF_KEY);
      if (!pozvanka) return;
      localStorage.removeItem(PENDING_REF_KEY);
      try {
        const r = await fetch("/api/referral", { method: "POST", headers: { "Content-Type": "application/json", Authorization: `Bearer ${data.session.access_token}` }, body: JSON.stringify({ referralCode: pozvanka }) });
        if ((await r.json()).ok) setPremium(true);
      } catch { /* pozvánka se nepovedla, účet funguje dál */ }
    });
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  async function ulozJmeno(hodnota: string) {
    const j = hodnota.trim().replace(/\s+/g, " ");
    if (!supabase || !j || j === ulozene.current) return;
    const drive = ulozene.current;
    ulozene.current = j;
    const { error } = await supabase.auth.updateUser({ data: { first_name: j, full_name: j } });
    if (error) ulozene.current = drive;
    setStav(error ? "chyba" : "ulozeno");
  }

  async function vyberOdkud(k: string) {
    if (!supabase || odkud === k) return;
    const drive = odkud;
    setOdkud(k);
    const { error } = await supabase.auth.updateUser({ data: { odkud: k } });
    if (error) { setOdkud(drive); setStav("chyba"); }
  }

  const navrh = navrhJmena(jmeno);
  return (
    <div className="rg">
      <header><Link href="/">MateMax</Link></header>
      <CoBudeDal />
      <main>
        <div className="ob">
          <Image className="he" src="/uvod/hexik-vita.webp" alt="" width={400} height={470} priority unoptimized />
          <h1 className="st">Účet je hotový</h1>
          {premium && <p className="pz">Máte 7 dní Premium zdarma. Kamarád je dostane taky.</p>}
          {priklad && <p className="pz" data-testid="vitej-priklad">Krystaly za první příklad jsou připsané.</p>}
          {vybratTridu && (
            <div className="pt" role="group" aria-labelledby="vitej-trida" data-testid="vitej-vyber-tridy">
              <p id="vitej-trida">Do které třídy chodí ten, kdo bude počítat?</p>
              {([9, 5] as const).map((t) => <button key={t} type="button" className="hl" onClick={() => { void setTrida(t); setVybratTridu(false); }} data-track={`registrace-trida-${t}`}>{t}. třída</button>)}
            </div>
          )}
          <form method="post" onSubmit={(e) => { e.preventDefault(); void ulozJmeno(jmeno); }}>
            <div>
              <label htmlFor="vitej-jmeno">Kdo bude počítat? Stačí křestní jméno</label>
              <input id="vitej-jmeno" name="jmeno" value={jmeno} maxLength={30} autoComplete="given-name" enterKeyHint="done" onChange={(e) => { upraveno.current = true; setJmeno(e.target.value); setStav(null); }} onBlur={() => void ulozJmeno(jmeno)} />
              {navrh && <button type="button" className="od" onClick={() => { setJmeno(navrh); void ulozJmeno(navrh); }} data-testid="vitej-jmeno-navrh" data-track="registrace-oprava-jmena">Opravit na {navrh}</button>}
              {stav === "ulozeno" && <p className="ul" role="status">Jméno je uložené.</p>}
              {stav === "chyba" && <p className="ch" role="alert">Teď se to nepodařilo uložit. Jméno jde kdykoli doplnit v profilu.</p>}
            </div>
          </form>
          <div role="group" aria-labelledby="vitej-odkud">
            <p id="vitej-odkud" className="la">Odkud nás znáte?</p>
            <div className="ci">{ODKUD_MOZNOSTI.map((k) => <button key={k} type="button" aria-pressed={odkud === k} onClick={() => void vyberOdkud(k)} data-testid={`odkud-${k}`} data-track="vitej-odkud">{ODKUD_NAZVY[k]}</button>)}</div>
          </div>
          <Link href="/diagnostika" className="hl" data-track="vitej-diagnostika">Spustit diagnostiku</Link>
          <Link href="/trenink" className="od" data-track="vitej-trenink">Přeskočit a rovnou trénovat</Link>
        </div>
      </main>
    </div>
  );
}
