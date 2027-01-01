"use client";

import { useEffect, useState, Suspense } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { supabase } from "@/lib/supabase";
import { useTrida } from "@/lib/trida";
import type { PublicTestSession } from "@/app/api/testy/route";
import { POMUCKY, platnyEmail } from "@/lib/online-test-papir";

function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString("cs-CZ", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "Europe/Prague",
  });
}

function formatTime(iso: string): string {
  return new Date(iso).toLocaleTimeString("cs-CZ", {
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "Europe/Prague",
  });
}

function PaymentBanner() {
  const searchParams = useSearchParams();
  const platba = searchParams.get("platba");
  if (platba === "ok") {
    return (
      <div className="rounded-2xl p-4 text-sm font-bold" style={{ background: "#dcfce7", color: "#16a34a" }}>
        ✅ Platba proběhla! Jsi přihlášen/a na test. Instrukce ti přijdou emailem.
      </div>
    );
  }
  if (platba === "zrusena") {
    return (
      <div className="rounded-2xl p-4 text-sm font-bold" style={{ background: "#fef3c7", color: "#b45309" }}>
        Platba byla zrušena. Přihlásit se můžeš kdykoli, dokud je volná kapacita.
      </div>
    );
  }
  return null;
}

/** Online testy nanečisto z domova. Termíny jsou zvlášť pro 5. a 9. třídu, žák vidí jen ty své. */
/** Odkaz na generálku (?zkouska=1) musí vydržet i přihlášení a registraci. */
const jeZkouska = () => new URLSearchParams(window.location.search).get("zkouska") === "1";

export default function TestyNanecistoPage() {
  const router = useRouter();
  const { trida, ready } = useTrida();
  const g5 = trida === 5;
  const [sessions, setSessions] = useState<PublicTestSession[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [loggedIn, setLoggedIn] = useState(false);
  const [checkingOut, setCheckingOut] = useState<string | null>(null);
  // Přihláška na online test na papír (jméno dítěte, e-mail rodiče, souhlas)
  const [formular, setFormular] = useState<PublicTestSession | null>(null);
  const [jmeno, setJmeno] = useState("");
  const [rodicEmail, setRodicEmail] = useState("");
  const [souhlas, setSouhlas] = useState(false);
  const [chybaFormulare, setChybaFormulare] = useState<string | null>(null);

  useEffect(() => {
    if (!ready) return;
    async function load() {
      try {
        let headers: Record<string, string> = {};
        if (supabase) {
          const { data } = await supabase.auth.getSession();
          if (data.session) {
            setLoggedIn(true);
            const meta = (data.session.user.user_metadata ?? {}) as Record<string, unknown>;
            if (typeof meta.first_name === "string") setJmeno((j) => j || String(meta.first_name));
            headers = { Authorization: `Bearer ${data.session.access_token}` };
          }
        }
        const zkouska = jeZkouska() ? "&zkouska=1" : "";
        const res = await fetch(`/api/testy?trida=${g5 ? 5 : 9}${zkouska}`, { headers });
        if (!res.ok) { setError("Nepodařilo se načíst termíny."); return; }
        const j = await res.json();
        setSessions(j.sessions ?? []);
      } catch {
        setError("Nepodařilo se načíst termíny.");
      } finally {
        setLoading(false);
      }
    }
    load();
  }, [ready, g5]);

  async function handleEnroll(sessionId: string, papir?: { osloveni: string; rodicEmail: string; souhlas: boolean }) {
    if (!loggedIn) {
      router.push(`/prihlaseni?next=${encodeURIComponent(`/testy-nanecisto${jeZkouska() ? "?zkouska=1" : ""}`)}`);
      return;
    }
    const s = sessions.find((x) => x.id === sessionId);
    if (s?.papir && !papir) { setChybaFormulare(null); setFormular(s); return; }
    if (!supabase || checkingOut) return;
    setCheckingOut(sessionId);
    try {
      const { data } = await supabase.auth.getSession();
      if (!data.session) { router.push(`/prihlaseni?next=${encodeURIComponent(`/testy-nanecisto${jeZkouska() ? "?zkouska=1" : ""}`)}`); return; }
      const res = await fetch("/api/stripe/test-checkout", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${data.session.access_token}`,
        },
        body: JSON.stringify({ sessionId, ...(papir ?? {}) }),
      });
      const j = await res.json();
      if (!res.ok) {
        if (papir) setChybaFormulare(j.error ?? "Něco se pokazilo, zkus to znovu.");
        else alert(j.error ?? "Něco se pokazilo, zkus to znovu.");
        return;
      }
      if (typeof j.url === "string" && j.url.startsWith("/")) router.push(j.url);
      else if (j.url) window.location.href = j.url;
    } finally {
      setCheckingOut(null);
    }
  }

  // Proběhlé termíny vrací API jen ty, na které je žák přihlášen
  const mine = sessions.filter((s) => s.past);
  const upcoming = sessions.filter((s) => !s.past);

  return (
    <div className="flex flex-col gap-6">
      {/* Hero */}
      <div className="rounded-2xl p-6" style={{ background: "linear-gradient(135deg,#0D1B3E 0%,#2E6DA4 100%)" }}>
        <div className="text-xs font-bold uppercase tracking-widest mb-1" style={{ color: "#93c5fd" }}>
          Online z domova · {g5 ? "5. třída" : "9. třída"}
        </div>
        <h1 className="text-2xl font-black text-white mb-2">Online testy nanečisto</h1>
        <p className="text-sm" style={{ color: "#cbd5e1" }}>
          Vyzkoušej si {g5 ? "přijímačky na víceleté gymnázium" : "přijímačky"} jako v ostrém termínu — stáhneš zadání, vyplníš
          záznamový arch a do 48 hodin dostaneš osobní zpětnou vazbu od Karla,
          téma po tématu.
        </p>
      </div>

      {/* Sobotní testy v učebně jsou jiná věc s přihláškou na webu (Karel 17. 11.) */}
      <a
        href="https://www.matematika-snadno.cz/prijimacky-nanecisto"
        target="_blank"
        rel="noopener"
        className="mm-karta rounded-2xl p-4 flex items-center gap-3 text-sm"
        style={{ background: "#FDF0DA", color: "#0D1B3E" }}
        data-testid="nanecisto-odkaz-gymnazium"
      >
        <span className="text-2xl" aria-hidden>🏫</span>
        <span className="flex-1">
          <b>Chceš psát v učebně?</b> Testy nanečisto v sobotu v Gymnáziu Týn nad Vltavou mají přihlášku na webu.
        </span>
        <span className="font-extrabold" style={{ color: "#A66300" }}>→</span>
      </a>

      <Suspense fallback={null}>
        <PaymentBanner />
      </Suspense>

      {/* Jak to funguje */}
      <div className="rounded-2xl p-5 flex flex-col gap-2" style={{ background: "#fff", border: "1px solid #e2e8f0" }}>
        <div className="font-bold text-sm" style={{ color: "var(--text-primary)" }}>Jak to probíhá</div>
        <ol className="text-sm flex flex-col gap-1" style={{ color: "#64748b" }}>
          <li>1️⃣ Přihlásíš se na termín (tvoje jméno a e-mail rodiče)</li>
          <li>2️⃣ V den testu klikneš na Začít a vytiskneš zadání a záznamový arch</li>
          <li>3️⃣ Píšeš na papír, přesně jako u přijímaček</li>
          <li>4️⃣ Vyfotíš arch a nahraješ ho sem</li>
          <li>5️⃣ Karel test opraví a hodnocení přijde rodiči e-mailem</li>
        </ol>
      </div>

      {/* Termíny */}
      {loading && (
        <div className="flex items-center justify-center min-h-32">
          <div className="text-slate-400 text-sm">Načítám termíny…</div>
        </div>
      )}

      {error && (
        <div className="rounded-2xl p-6 text-center text-sm font-bold text-red-600" style={{ background: "#fff", border: "1px solid #fca5a5" }}>
          {error}
        </div>
      )}

      {/* Tvoje proběhlé testy — sem se chodí nahrát arch a pro výsledky */}
      {mine.length > 0 && (
        <div className="flex flex-col gap-3">
          <div className="text-xs font-bold uppercase tracking-widest" style={{ color: "#94a3b8" }}>
            Tvoje testy
          </div>
          {mine.map((s) => (
            <div
              key={s.id}
              className="rounded-2xl p-5 flex flex-col gap-3"
              style={{ background: "#fff", border: "2px solid #16a34a" }}
            >
              <div>
                <div className="font-bold" style={{ color: "var(--text-primary)" }}>{s.title}</div>
                <div className="text-sm capitalize" style={{ color: "#64748b" }}>
                  Proběhl {formatDate(s.scheduled_at)}
                </div>
              </div>
              <Link
                href={`/test/${s.id}`}
                className="rounded-xl px-4 py-2.5 text-center text-sm font-bold block"
                style={{ background: "#16a34a", color: "#fff" }}
              >
                Otevřít testovou místnost →
              </Link>
            </div>
          ))}
        </div>
      )}

      {!loading && !error && upcoming.length === 0 && (
        <div className="rounded-2xl p-8 text-center" style={{ background: "#fff", border: "1px solid #e2e8f0" }}>
          <div className="text-3xl mb-2">📅</div>
          <div className="font-bold mb-1" style={{ color: "var(--text-primary)" }}>Žádné vypsané termíny</div>
          <div className="text-sm" style={{ color: "#94a3b8" }}>
            Nové termíny vypisujeme průběžně — mrkni sem zase brzy.
          </div>
        </div>
      )}

      {upcoming.length > 0 && (
        <div className="flex flex-col gap-3">
          {mine.length > 0 && (
            <div className="text-xs font-bold uppercase tracking-widest" style={{ color: "#94a3b8" }}>
              Vypsané termíny
            </div>
          )}
          {upcoming.map((s) => {
            const full = s.remaining === 0;
            return (
              <div
                key={s.id}
                className="rounded-2xl p-5 flex flex-col gap-3"
                style={{ background: "#fff", border: s.enrolled ? "2px solid #16a34a" : "1px solid #e2e8f0" }}
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="font-bold" style={{ color: "var(--text-primary)" }}>{s.title}</div>
                    <div className="text-sm first-letter:uppercase" style={{ color: "#64748b" }}>
                      {formatDate(s.scheduled_at)}
                    </div>
                    {s.papir ? (
                      <>
                        <div className="text-sm" style={{ color: "#64748b" }}>
                          začít {formatTime(s.scheduled_at)}–{formatTime(s.papir.posledniStart)} · {s.duration_minutes} minut psaní na papír
                        </div>
                        <div className="text-xs font-bold mt-1" style={{ color: "#A66300" }}>
                          {s.papir.zkouska ? "Zkouška na 1. testu ze 14. 11." : "Stejný test jako na gymnáziu v Týně"}
                        </div>
                      </>
                    ) : (
                      <div className="text-sm" style={{ color: "#64748b" }}>
                        start v {formatTime(s.scheduled_at)} · {s.duration_minutes} minut
                      </div>
                    )}
                  </div>
                  <div className="text-right">
                    <div className="text-xl font-black" style={{ color: "var(--text-primary)" }}>{s.price_czk} Kč</div>
                    {(!s.papir || full) && (
                      <div className="text-xs font-bold" style={{ color: full ? "#dc2626" : "#16a34a" }}>
                        {full ? "Obsazeno" : `Zbývá ${s.remaining} míst`}
                      </div>
                    )}
                  </div>
                </div>

                {s.enrolled ? (
                  <Link
                    href={`/test/${s.id}`}
                    className="rounded-xl px-4 py-2.5 text-center text-sm font-bold block"
                    style={{ background: "#16a34a", color: "#fff" }}
                  >
                    Přihlášen ✅ · Otevřít testovou místnost →
                  </Link>
                ) : (
                  <button
                    onClick={() => handleEnroll(s.id)}
                    disabled={full || checkingOut === s.id}
                    className="rounded-xl px-4 py-2.5 text-sm font-bold text-white disabled:opacity-40"
                    style={{ background: "#2E6DA4" }}
                  >
                    {checkingOut === s.id ? "Přesměrovávám na platbu…" : full ? "Termín je plný" : "Přihlásit se"}
                  </button>
                )}
              </div>
            );
          })}
        </div>
      )}

      {formular && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-4" style={{ background: "rgba(13,27,62,.55)" }} role="dialog" aria-modal="true" aria-label="Přihláška na online test">
          <form
            className="rounded-2xl p-5 w-full max-w-md flex flex-col gap-3 max-h-[90vh] overflow-y-auto"
            style={{ background: "#fff" }}
            data-testid="papir-prihlaska"
            onSubmit={(e) => {
              e.preventDefault();
              if (!jmeno.trim()) return setChybaFormulare("Vyplň křestní jméno dítěte.");
              if (!platnyEmail(rodicEmail)) return setChybaFormulare("Vyplň platný e-mail rodiče.");
              if (!souhlas) return setChybaFormulare("Bez souhlasu rodiče nejde test poslat k opravě.");
              void handleEnroll(formular.id, { osloveni: jmeno.trim(), rodicEmail: rodicEmail.trim(), souhlas });
            }}
          >
            <b className="text-lg" style={{ color: "#0D1B3E" }}>Přihláška · {formular.title}</b>
            <label className="text-sm font-bold flex flex-col gap-1" style={{ color: "#334155" }}>
              Křestní jméno dítěte
              <input value={jmeno} onChange={(e) => setJmeno(e.target.value)} maxLength={40} autoComplete="given-name" className="rounded-xl px-3 py-2.5 text-base font-normal" style={{ border: "1.5px solid #cbd5e1" }} data-testid="papir-jmeno" />
            </label>
            <label className="text-sm font-bold flex flex-col gap-1" style={{ color: "#334155" }}>
              E-mail rodiče (sem přijde hodnocení)
              <input type="email" value={rodicEmail} onChange={(e) => setRodicEmail(e.target.value)} autoComplete="email" inputMode="email" className="rounded-xl px-3 py-2.5 text-base font-normal" style={{ border: "1.5px solid #cbd5e1" }} data-testid="papir-email" />
            </label>
            <div className="rounded-xl p-3 text-sm" style={{ background: "#f8fafc", color: "#334155" }}>
              <b style={{ color: "#0D1B3E" }}>Co budeš potřebovat</b>
              <ul className="list-disc pl-5 mt-1 flex flex-col gap-0.5">
                {POMUCKY.map((p) => <li key={p}>{p}</li>)}
                <li>asi 1 hodinu 40 minut klidu, test píšeš sám</li>
              </ul>
            </div>
            <label className="flex gap-2 items-start text-sm" style={{ color: "#334155" }}>
              <input type="checkbox" checked={souhlas} onChange={(e) => setSouhlas(e.target.checked)} className="mt-1 w-5 h-5 shrink-0" data-testid="papir-souhlas" />
              <span>Jsem rodič a souhlasím, aby MateMax poslal fotky archu, křestní jméno a e-mail Karlovi k opravě a hodnocení.</span>
            </label>
            {chybaFormulare && <div className="text-sm font-bold" style={{ color: "#dc2626" }}>{chybaFormulare}</div>}
            <button type="submit" disabled={checkingOut === formular.id} className="rounded-xl px-4 py-3 text-base font-extrabold text-white disabled:opacity-50" style={{ background: "#2E6DA4" }} data-testid="papir-zaplatit">
              {checkingOut === formular.id ? "Chvilku…" : formular.price_czk > 0 ? `Zaplatit ${formular.price_czk} Kč` : "Přihlásit (zdarma)"}
            </button>
            <button type="button" onClick={() => setFormular(null)} className="text-sm font-bold py-1" style={{ color: "#64748b" }}>Zrušit</button>
          </form>
        </div>
      )}
    </div>
  );
}


