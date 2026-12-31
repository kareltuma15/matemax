"use client";

import { useState, useEffect, Suspense } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { supabase } from "@/lib/supabase";
import { usePremium } from "@/lib/premium";
import { useTrida } from "@/lib/trida";
import { planJesteBezi } from "@/lib/plan-prijimacky";
import { localDateStr } from "@/lib/date";
import { mer } from "@/components/Mereni";
import { MESICNE_KC, PAS_DO_TEXT, cenaPasu, pasVPopredi, prodejPasu, usporaPasu } from "@/lib/pas";

/**
 * Ceník: od 1. 1. do 15. 4. 2027 je první Pas do přijímaček, pak měsíční platba a zdarma (Karel 29. 12. 2026).
 * Před 1. 1. je první měsíční platba, po konci prodeje Pas zmizí. Ceny z lib/pas.
 */
type Plan = "pas" | "mesicne";

function CenikContent() {
  const router = useRouter();
  const params = useSearchParams();
  const [platba, setPlatba] = useState<{ plan: Plan; stav: "loading" | "error"; text?: string } | null>(null);
  const [portalState, setPortalState] = useState<"idle" | "loading" | "error">("idle");
  const { isPremium, pasDo, mesicne, loading: premiumLoading } = usePremium();
  const { trida } = useTrida();
  const [ted] = useState(() => new Date());
  const pasCena = cenaPasu(ted);
  const pasNaProdej = prodejPasu(ted);
  const uspora = usporaPasu(ted);

  const success = params.get("success") === "1";
  const canceled = params.get("canceled") === "1";

  // Clear query params after showing the banner
  useEffect(() => {
    if (success || canceled) {
      const url = new URL(window.location.href);
      url.searchParams.delete("success");
      url.searchParams.delete("canceled");
      window.history.replaceState({}, "", url.toString());
    }
  }, [success, canceled]);

  async function zaplatit(plan: Plan) {
    if (!supabase) { router.push("/registrace?next=/cenik"); return; }
    const { data } = await supabase.auth.getSession();
    if (!data.session) { router.push("/prihlaseni?next=/cenik"); return; }
    setPlatba({ plan, stav: "loading" });
    mer("checkout_started", { plan });
    let text: string | undefined;
    try {
      const res = await fetch(plan === "pas" ? "/api/stripe/pas-checkout" : "/api/stripe/create-checkout", {
        method: "POST",
        headers: { Authorization: `Bearer ${data.session.access_token}` },
      });
      const j = await res.json().catch(() => ({}));
      if (!res.ok || !j.url) { text = j.error; throw new Error("checkout"); }
      window.location.href = j.url;
    } catch {
      setPlatba({ plan, stav: "error", text });
    }
  }

  async function handlePortal() {
    if (!supabase) return;
    const { data } = await supabase.auth.getSession();
    if (!data.session) return;

    setPortalState("loading");
    try {
      const res = await fetch("/api/stripe/portal", {
        method: "POST",
        headers: { Authorization: `Bearer ${data.session.access_token}` },
      });
      if (!res.ok) throw new Error("portal failed");
      const { url } = await res.json();
      window.location.href = url;
    } catch {
      setPortalState("error");
    }
  }

  const g5 = trida === 5;
  const sPlanem = planJesteBezi(trida, localDateStr(ted)); // plán do přijímaček má jen Pas
  const vse = g5 ? "Všech 8 okruhů" : "Všech 9 témat";
  const karta = "rounded-[20px] bg-white p-5 flex flex-col gap-3.5";
  const nazev = "text-[19px] font-extrabold leading-tight text-[#0D1B3E]";
  const tlacitko = "block w-full py-3.5 px-3 rounded-2xl text-center text-base font-extrabold mm-tlacitko disabled:opacity-60";
  const aktivni = "rounded-2xl py-3 px-3 text-center text-sm font-extrabold";
  const chybaPlatby = (plan: Plan) => platba?.plan === plan && platba.stav === "error"
    ? <p className="text-sm text-red-700" role="alert">{platba.text ?? "Platbu se nepodařilo otevřít. Zkus to prosím za chvíli."}</p>
    : null;

  return (
    <div className="bg-white min-h-screen">
      {/* Nav */}
      <nav className="sticky top-0 z-50 border-b border-gray-100 shadow-sm" style={{ backgroundColor: "rgba(255,255,255,0.95)", WebkitBackdropFilter: "blur(8px)", backdropFilter: "blur(8px)" }}>
        <div className="max-w-5xl mx-auto px-6 h-14 flex items-center justify-between">
          <Link href="/" className="flex items-center gap-2">
            <div
              className="w-8 h-8 rounded-lg flex items-center justify-center text-white font-black text-sm"
              style={{ background: "#0D1B3E" }}
            >
              M²
            </div>
            <span className="font-bold text-base" style={{ color: "var(--text-primary)" }}>MateMax</span>
          </Link>
          <Link
            href="/registrace"
            className="text-sm font-semibold text-white px-4 py-2 rounded-lg"
            style={{ background: "#2E6DA4" }}
          >
            Začít zdarma
          </Link>
        </div>
      </nav>

      {/* Success / canceled banners */}
      {success && (
        <div className="max-w-2xl mx-auto px-6 pt-6">
          <div className="rounded-2xl p-4 flex items-center gap-3" style={{ background: "#f0fdf4", border: "2px solid #bbf7d0" }}>
            <span className="text-2xl">🎉</span>
            <div>
              <p className="font-black text-sm" style={{ color: "#166534" }}>Premium aktivován! Vítej v týmu.</p>
              <p className="text-xs mt-0.5" style={{ color: "#15803d" }}>Máš nyní přístup ke všem 9 tématům CERMAT.</p>
            </div>
            <Link href="/trenink" className="ml-auto text-sm font-bold px-4 py-2 rounded-xl text-white shrink-0" style={{ background: "#166534" }}>
              Trénovat →
            </Link>
          </div>
        </div>
      )}
      {canceled && (
        <div className="max-w-2xl mx-auto px-6 pt-6">
          <div className="rounded-2xl p-4" style={{ background: "#fff7ed", border: "2px solid #fed7aa" }}>
            <p className="font-bold text-sm" style={{ color: "#9a3412" }}>Platba byla zrušena — kdykoliv to můžeš zkusit znovu.</p>
          </div>
        </div>
      )}

      {/* Hero */}
      <section className="max-w-2xl mx-auto px-6 pt-14 pb-8 text-center">
        <span className="inline-block bg-blue-100 text-blue-700 text-xs font-semibold px-3 py-1 rounded-full uppercase tracking-wide mb-4">
          Ceník
        </span>
        <h1 className="text-3xl md:text-4xl font-extrabold leading-tight" style={{ color: "var(--text-primary)" }}>
          Začni zdarma.
          <br />
          Upgraduj kdykoliv.
        </h1>
        <p className="mt-3 text-gray-600 text-base text-balance">
          {pasVPopredi(ted) ? `Zkusit jde bez karty. Pas do přijímaček stojí ${pasCena} Kč jednou, měsíční platba ${MESICNE_KC} Kč.` : `Zkusit jde bez karty. Premium stojí ${MESICNE_KC} Kč měsíčně.`}
        </p>
      </section>

      <section className="max-w-5xl mx-auto px-4 sm:px-6 pb-16">
        <div className={`grid gap-4 ${pasNaProdej ? (pasVPopredi(ted) ? "md:grid-cols-[1.25fr_1fr_1fr]" : "md:grid-cols-3") : "md:grid-cols-2 max-w-3xl mx-auto"}`} data-testid="cenik-plany">
          {pasNaProdej && (
            <div className={karta} style={{ border: "2.5px solid #F5A623", background: "#FFFBF3", order: pasVPopredi(ted) ? undefined : 1 }} data-testid="cenik-pas">
              <h2 className={nazev}>Pas do přijímaček</h2>
              <Cena kc={pasCena} text="jednou platbou" />
              <Body body={[...(sPlanem ? ["Plán do přijímaček: každý týden jasné téma"] : []), `${vse} a všechny úlohy`, "Odhad bodů a co trénovat", "Každé pondělí přehled pro rodiče", `Platí do ${PAS_DO_TEXT}, samo se neprodlouží`]} />
              {uspora && <p className="text-sm text-slate-600">Měsíčně by to do konce dubna bylo {`${uspora.mesicu}\u00a0×\u00a0${MESICNE_KC}\u00a0Kč =\u00a0${uspora.mesicne}\u00a0Kč`}.</p>}
              {pasDo ? (
                <p className={aktivni} style={{ background: "#E2F4E9", color: "#14753A" }}>✓ Pas platí do {PAS_DO_TEXT}</p>
              ) : (
                <>
                  <button type="button" onClick={() => zaplatit("pas")} disabled={platba?.stav === "loading" || premiumLoading} className={tlacitko} style={{ background: "#F5A623", color: "#0D1B3E" }}>
                    {platba?.plan === "pas" && platba.stav === "loading" ? "Otevírám platbu…" : `Koupit Pas za ${pasCena} Kč`}
                  </button>
                  {isPremium && <p className="text-sm text-slate-600">Kdo platí měsíčně, tomu se předplatné samo zruší ke konci zaplaceného měsíce.</p>}
                </>
              )}
              {chybaPlatby("pas")}
            </div>
          )}

          <div className={karta} style={{ border: "1.5px solid #D5DAE8" }} data-testid="cenik-mesicne">
            <h2 className={nazev}>Měsíčně</h2>
            <Cena kc={MESICNE_KC} text="za měsíc" />
            <Body body={pasNaProdej
              ? [sPlanem ? "Stejné jako Pas, jen bez plánu do přijímaček" : "Stejné jako Pas", "Platí se každý měsíc, zrušit jde kdykoli"]
              : [`${vse} a všechny úlohy`, "Odhad bodů a co trénovat", "Každé pondělí přehled pro rodiče", "Platí se každý měsíc, zrušit jde kdykoli"]} />
            {!premiumLoading && isPremium ? (
              <>
                {!pasDo && <p className={aktivni} style={{ background: "#E2F4E9", color: "#14753A" }}>✓ Premium aktivní</p>}
                {(mesicne || !pasDo) && (
                  <button type="button" onClick={handlePortal} disabled={portalState === "loading"} className={tlacitko} style={{ background: "#fff", border: "1.5px solid #C9CFDF", color: "#0D1B3E" }}>
                    {portalState === "loading" ? "Přesměrovávám…" : "Spravovat předplatné"}
                  </button>
                )}
                {portalState === "error" && <p className="text-sm text-red-700">Nepodařilo se otevřít portál, zkus znovu.</p>}
              </>
            ) : (
              <button type="button" onClick={() => zaplatit("mesicne")} disabled={platba?.stav === "loading" || premiumLoading} className={tlacitko} style={{ background: "#0D1B3E", color: "#fff" }}>
                {platba?.plan === "mesicne" && platba.stav === "loading" ? "Otevírám platbu…" : "Platit měsíčně"}
              </button>
            )}
            {chybaPlatby("mesicne")}
          </div>

          <div className={karta} style={{ border: "1.5px solid #D5DAE8", order: 2 }} data-testid="cenik-zdarma">
            <h2 className={nazev}>Zdarma</h2>
            <Cena kc={0} />
            <Body body={[g5 ? "Diagnostika a 3 okruhy" : "Diagnostika a 3 témata", "Testy na 10 a 25 minut"]} />
            {!isPremium && <Link href="/registrace" className={tlacitko} style={{ background: "#fff", border: "1.5px solid #C9CFDF", color: "#0D1B3E" }}>Začít zdarma</Link>}
          </div>
        </div>

        {/* Note */}
        <p className="text-center text-sm text-slate-400 mt-6">
          Platba kartou přes Stripe · Měsíční platbu zrušíte kdykoli · Faktura na firmu k dispozici
        </p>

        {/* FAQ mini */}
        <div className="mt-10 flex flex-col gap-4">
          {[
            ["Mohu zrušit kdykoliv?", "Ano. Předplatné lze zrušit kdykoliv přímo z aplikace nebo ze Stripe portálu, bez poplatků."],
            ["Co se stane s mým pokrokem po zrušení?", "Veškerý lokální pokrok (XP, odznaky, karty) zůstane uložen. Přístup k premium tématům se omezí na free plán."],
            ["Je premium pro rodiče nebo žáky?", "Pro obojí — žák trénuje v aplikaci, rodiče dostávají týdenní email s přehledem."],
            ["Jak probíhá platba?", "Platba probíhá bezpečně přes Stripe — světový lídr v online platbách. Podporujeme všechny běžné karty (Visa, Mastercard)."],
          ].map(([q, a]) => (
            <div key={q} className="bg-slate-50 rounded-xl p-5">
              <p className="text-sm font-bold" style={{ color: "var(--text-primary)" }}>{q}</p>
              <p className="text-sm text-slate-500 mt-1 leading-relaxed">{a}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Footer */}
      <div className="border-t border-gray-100 text-center py-5 text-xs text-gray-400">
        MateMax © 2026 · by Karel Tůma ·{" "}
        <Link href="/" className="hover:underline">Zpět na úvod</Link>
      </div>
    </div>
  );
}

function Cena({ kc, text }: { kc: number; text?: string }) {
  return (
    <p className="flex items-baseline gap-2 flex-wrap text-[#0D1B3E]">
      <b className="text-[34px] leading-none font-extrabold">{kc} Kč</b>
      {text && <span>{text}</span>}
    </p>
  );
}

function Body({ body }: { body: string[] }) {
  return (
    <ul className="flex flex-col gap-1.5 text-[15px] flex-1 text-[#33405F]">
      {body.map((b) => <li key={b} className="grid grid-cols-[20px_minmax(0,1fr)]"><span style={{ color: "#5B55D6" }} aria-hidden>✓</span>{b}</li>)}
    </ul>
  );
}

export default function CenikPage() {
  return (
    <Suspense fallback={null}>
      <CenikContent />
    </Suspense>
  );
}
