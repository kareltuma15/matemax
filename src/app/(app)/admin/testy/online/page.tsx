"use client";

/**
 * Admin → Online test na papír (12. 12. 2026): kdo je přihlášený, kdo píše, kdo odevzdal a jestli fotky došly
 * do Vyhodnocení. Režim sdílení skryje jména a e-maily (pro screenshoty a „Kopírovat pro Clauda“).
 * Stránka se sama obnovuje každou minutu a při načtení zopakuje čekající odeslání.
 */
import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";
import type { AdminOnlineTermin } from "@/app/api/admin/online-test/route";

const NAVY = "#0D1B3E", BLUE = "#2E6DA4";
const cas = (iso: string) => new Date(iso).toLocaleString("cs-CZ", { day: "numeric", month: "numeric", hour: "2-digit", minute: "2-digit", timeZone: "Europe/Prague" });
const hod = (iso: string) => new Date(iso).toLocaleTimeString("cs-CZ", { hour: "2-digit", minute: "2-digit", timeZone: "Europe/Prague" });

const FAZE: Record<string, [string, string]> = {
  pred: ["čeká na okno", "#64748b"], otevreno: ["nezačal(a)", "#b45309"], zavreno: ["nezačal(a), pozdě", "#dc2626"],
  tisk: ["tiskne", BLUE], psani: ["píše", BLUE], nahrani: ["dopsáno, bez fotek", "#b45309"], odevzdano: ["odevzdáno", "#16a34a"],
};

export default function AdminOnlineTest() {
  const router = useRouter();
  const [token, setToken] = useState<string | null>(null);
  const [terminy, setTerminy] = useState<AdminOnlineTermin[] | null>(null);
  const [chyba, setChyba] = useState<string | null>(null);
  const [sdileni, setSdileni] = useState(false);
  const [pracuji, setPracuji] = useState<string | null>(null);
  const [zprava, setZprava] = useState<string | null>(null);

  const nacti = useCallback(async (tok: string) => {
    const res = await fetch("/api/admin/online-test", { headers: { Authorization: `Bearer ${tok}` } });
    const j = await res.json().catch(() => ({}));
    if (!res.ok) { setChyba(j.error ?? "Nepodařilo se načíst přehled."); return; }
    setChyba(null);
    setTerminy(j.terminy ?? []);
  }, []);

  useEffect(() => {
    if (!supabase) return;
    supabase.auth.getSession().then(({ data }) => {
      if (!data.session) { router.replace("/prihlaseni?next=/admin/testy/online"); return; }
      setToken(data.session.access_token);
      void nacti(data.session.access_token);
    });
  }, [nacti, router]);

  useEffect(() => {
    if (!token) return;
    const t = setInterval(() => void nacti(token), 60_000);
    return () => clearInterval(t);
  }, [token, nacti]);

  async function akce(telo: Record<string, string>, klic: string) {
    if (!token) return;
    setPracuji(klic); setZprava(null);
    const res = await fetch("/api/admin/online-test", { method: "POST", headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` }, body: JSON.stringify(telo) });
    const j = await res.json().catch(() => ({}));
    if (Array.isArray(j.kontroly)) {
      setZprava(j.kontroly.map((k: { nazev: string; ok: boolean; detail: string }) => `${k.ok ? "✅" : "❌"} ${k.nazev}: ${k.detail}`).join("\n"));
    } else {
      setZprava(j.ok || j.stav === "odeslano" ? "Hotovo." : `Nepovedlo se: ${j.chyba ?? j.error ?? res.status}`);
    }
    setPracuji(null);
    await nacti(token);
  }

  const skryj = (s: string, i: number) => (sdileni ? `Dítě ${i + 1}` : s);

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <div>
          <Link href="/admin/testy" className="text-sm font-bold" style={{ color: "#94a3b8" }}>← Testy</Link>
          <h1 className="text-2xl font-black" style={{ color: NAVY }}>Online test na papír</h1>
        </div>
        <label className="flex items-center gap-2 text-sm font-bold" style={{ color: "#475569" }}>
          <input type="checkbox" checked={sdileni} onChange={(e) => setSdileni(e.target.checked)} className="w-5 h-5" data-testid="online-sdileni" /> Režim sdílení (bez jmen)
        </label>
      </div>

      {chyba && <div className="rounded-xl p-4 text-sm font-bold" style={{ background: "#fef2f2", color: "#dc2626" }}>{chyba}</div>}
      {zprava && <div className="rounded-xl p-3 text-sm whitespace-pre-line break-words" style={{ background: "#eff6ff", color: "#1e3a8a" }} data-testid="online-zprava">{zprava}</div>}
      {!terminy && !chyba && <div className="text-sm" style={{ color: "#94a3b8" }}>Načítám…</div>}
      {terminy?.length === 0 && <div className="text-sm" style={{ color: "#64748b" }}>Žádný online test na papír. Termíny vytvoří migrace 20261201_online_test_papir.sql.</div>}

      {terminy?.map((t) => (
        <div key={t.id} className="rounded-2xl p-5 flex flex-col gap-3" style={{ background: "#fff", border: "1px solid #e2e8f0" }} data-testid="online-termin">
          <div className="flex items-start justify-between gap-3 flex-wrap">
            <div>
              <b style={{ color: NAVY }}>{t.title}</b>
              <div className="text-xs" style={{ color: "#64748b" }}>
                okno {cas(t.oknoOd)}–{hod(t.oknoDo)}, poslední start {hod(t.posledniStart)} · {t.cena} Kč
              </div>
              <div className="text-xs mt-1" style={{ color: t.pripraveno ? "#16a34a" : "#b45309" }}>
                {t.pripraveno ? `Zadání a arch stažené od Vyhodnocení ${t.definiceStazena ? cas(t.definiceStazena) : ""} · arch ${t.archStran ?? "?"} stran` : `Zadání zatím nestažené${t.definiceChyba ? ` (${t.definiceChyba.replace(/^\S+\s/, "")})` : ""}. Stahuje se samo: zkouška hned, ostrý test od pátku.`}
              </div>
            </div>
            <div className="flex gap-2 flex-wrap">
              <button type="button" onClick={() => akce({ akce: "stahnout", sessionId: t.id }, t.id)} disabled={pracuji === t.id} className="rounded-xl px-3 py-2 text-xs font-bold disabled:opacity-50" style={{ background: "#eff6ff", color: BLUE }}>
                {pracuji === t.id ? "Stahuji…" : t.pripraveno ? "Stáhnout znovu" : "Stáhnout teď"}
              </button>
              {t.zkouska && (
                <button type="button" onClick={() => akce({ akce: "kontroly", sessionId: t.id }, `k-${t.id}`)} disabled={pracuji === `k-${t.id}`} className="rounded-xl px-3 py-2 text-xs font-bold disabled:opacity-50" style={{ background: "#FDF0DA", color: "#A66300" }} data-testid="online-kontroly">
                  {pracuji === `k-${t.id}` ? "Kontroluji…" : "Kontroly s Vyhodnocením"}
                </button>
              )}
            </div>
          </div>

          <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
            {([["přihlášeno", t.pocty.prihlaseno], ["zaplaceno", t.pocty.zaplaceno], ["píše teď", t.pocty.pise], ["odevzdáno", t.pocty.odevzdano], ["ve Vyhodnocení", t.pocty.veVyhodnoceni], ["chyba", t.pocty.chyba]] as const).map(([n, v]) => (
              <div key={n} className="rounded-xl p-2 text-center" style={{ background: "#f8fafc" }}>
                <div className="text-xl font-black" style={{ color: n === "chyba" && v ? "#dc2626" : NAVY }}>{v}</div>
                <div className="text-[11px]" style={{ color: "#64748b" }}>{n}</div>
              </div>
            ))}
          </div>

          {t.radky.length > 0 && (
            <div className="overflow-x-auto">
              <table className="w-full text-sm" style={{ minWidth: 520 }}>
                <thead><tr className="text-left text-xs" style={{ color: "#64748b" }}><th className="py-1 pr-2">Dítě</th><th className="pr-2">Stav</th><th className="pr-2">Strany</th><th>Vyhodnocení</th></tr></thead>
                <tbody>
                  {t.radky.map((r, i) => {
                    const [popis, barva] = FAZE[r.faze] ?? [r.faze, "#64748b"];
                    return (
                      <tr key={i} style={{ borderTop: "1px solid #f1f5f9" }}>
                        <td className="py-2 pr-2"><b style={{ color: NAVY }}>{skryj(r.osloveni || "?", i)}</b>{!sdileni && <div className="text-xs" style={{ color: "#94a3b8" }}>{r.rodicEmail}</div>}</td>
                        <td className="pr-2" style={{ color: barva }}>{popis}{r.odevzdano ? ` ${hod(r.odevzdano)}` : r.faze === "psani" && r.psaniKonec ? `, konec ${hod(r.psaniKonec)}` : ""}</td>
                        <td className="pr-2">{r.stran ? `${r.stran}/${t.archStran ?? "?"}` : "–"}</td>
                        <td>
                          {r.vysledkyStav === "odeslano" ? <span style={{ color: "#16a34a" }}>přijato</span>
                            : r.vysledkyStav === "ceka" ? <span style={{ color: "#b45309" }}>čeká{r.dalsiPokus ? `, další pokus ${hod(r.dalsiPokus)}` : ""}</span>
                            : r.vysledkyStav === "chyba" ? <span style={{ color: "#dc2626" }} title={r.vysledkyChyba ?? ""}>chyba: {r.vysledkyChyba}</span>
                            : "–"}
                          {r.submissionId && r.odevzdano && r.vysledkyStav !== "odeslano" && (
                            <button type="button" onClick={() => akce({ akce: "poslat", submissionId: r.submissionId! }, r.submissionId!)} disabled={pracuji === r.submissionId} className="ml-2 text-xs font-bold underline" style={{ color: BLUE }}>
                              {pracuji === r.submissionId ? "Posílám…" : "Poslat hned"}
                            </button>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      ))}
    </div>
  );
}
