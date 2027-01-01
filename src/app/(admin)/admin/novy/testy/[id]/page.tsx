import { notFound } from "next/navigation";
import Stranka from "@/components/admin2/Stranka";
import { AkceTerminu, Obnovuj, PoslatArch } from "@/components/admin2/TestyPrvky";
import { nactiKontext } from "@/lib/admin2/stranka";
import { denTestu, hodina, nactiTerminy, vetaZadani, type PrihlaskaTestu } from "@/lib/admin2/testy";

/** Detail termínu: kdo je přihlášený, kdo píše, kdo odevzdal a jestli arch došel do Vyhodnocení. */
export const metadata = { title: "Online test · MateMax Admin" };

const FAZE: Record<string, [string, string]> = {
  pred: ["čeká na den testu", "seda"], otevreno: ["ještě nezačato", "pozor"], zavreno: ["nezačato, už je pozdě", "spatne"],
  tisk: ["tiskne", ""], psani: ["píše", ""], nahrani: ["dopsáno, chybí fotky", "pozor"], odevzdano: ["odevzdáno", "ok"],
};

function stavArchu(p: PrihlaskaTestu): string {
  if (p.vysledkyStav === "odeslano") return "Vyhodnocení arch přijalo.";
  if (p.vysledkyStav === "ceka") return `Čeká na odeslání do Vyhodnocení${p.dalsiPokus ? `, další pokus ${hodina(p.dalsiPokus)}` : ""}.`;
  if (p.vysledkyStav === "chyba") return `Do Vyhodnocení to nedošlo: ${p.vysledkyChyba ?? "neznámá chyba"}.`;
  return "";
}

export default async function DetailTestu({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const k = await nactiKontext();
  const [t] = await nactiTerminy(k, id);
  if (!t) notFound();
  return (
    <Stranka sekce="testy" titulek={t.zkouska ? `Zkouška, ${t.trida}. třída` : denTestu(t.od)} drobky={[{ nazev: "Testy", href: "/admin/novy/testy" }]}>
      {t.bezi && <Obnovuj />}
      <section className="a2-karta" style={{ gap: 10 }} data-testid="a2-test-detail">
        <span className="a2-radek a2-mezi" style={{ flexWrap: "nowrap", alignItems: "flex-start" }}><b className="a2-t" style={{ fontSize: 18 }}>{t.nazev}</b><span className={`a2-stitek ${t.naWebu ? "ok" : t.probehl ? "seda" : "pozor"}`}>{t.naWebu ? "na webu" : "skrytý"}</span></span>
        <span className="a2-s" style={{ fontSize: 14 }}>{t.zkouska && t.posledniStart ? `Začít jde do: ${denTestu(t.posledniStart)} ${hodina(t.posledniStart)}. ` : t.posledniStart && t.do ? `Začít jde ${hodina(t.od)} až ${hodina(t.posledniStart)}, psaní končí nejpozději v ${hodina(t.do)}. ` : ""}{t.cena}{"\u00a0"}Kč.{t.probehl ? "" : ` ${t.zkouska && !t.zadani ? "Zadání a arch zatím chybí." : vetaZadani(t)}`}</span>
        <AkceTerminu id={t.id} naWebu={t.naWebu} probehl={t.probehl} papir={t.papir} zkouska={t.zkouska} zadani={t.zadani} lzeSmazat={!t.naWebu && !t.pocty.zaplaceno && !t.pocty.nezaplaceno} veta={vetaZadani({ ...t, naWebu: true })} />
      </section>
      <div className="a2-kpi">
        {([["zaplaceno", t.pocty.zaplaceno], ["píše teď", t.pocty.pise], ["odevzdáno", t.pocty.odevzdano], ["ve Vyhodnocení", t.pocty.veVyhodnoceni], ["chyba", t.pocty.chyba], ["bez platby", t.pocty.nezaplaceno]] as const).map(([n, v]) => (
          <div key={n}><b style={{ color: n === "chyba" && v ? "var(--a-spatne)" : undefined }}>{v}</b><span>{n}</span></div>
        ))}
      </div>
      <section className="a2-sekce">
        <h2 className="a2-h3">Přihlášky</h2>
        {!t.prihlasky.length ? <div className="a2-prazdne"><b>Zatím nikdo.</b><span>Přihláška se tu objeví po zaplacení.</span></div> : (
          <div className="a2-seznam">
            {t.prihlasky.map((p, i) => {
              const [stav, ton] = FAZE[p.faze] ?? [p.faze, "seda"], arch = stavArchu(p);
              return (
                <div key={i} style={{ padding: "11px 14px", display: "flex", flexDirection: "column", gap: 4 }} data-testid="a2-test-prihlaska">
                  <span className="a2-radek a2-mezi"><b style={{ fontSize: 15 }}>{k.sdileni ? `Dítě ${i + 1}` : p.osloveni || "Bez jména"}</b><span className={`a2-stitek ${ton}`}>{stav}{p.odevzdano ? ` ${hodina(p.odevzdano)}` : p.faze === "psani" && p.psaniKonec ? ` do ${hodina(p.psaniKonec)}` : ""}</span></span>
                  {!k.sdileni && p.rodicEmail && <span className="a2-s" style={{ overflowWrap: "anywhere" }}>{p.rodicEmail}</span>}
                  {(p.stran > 0 || arch) && <span className="a2-s">{p.stran > 0 && `Strany archu ${p.stran} z ${t.archStran ?? "?"}. `}{arch}</span>}
                  {p.submissionId && p.odevzdano && p.vysledkyStav !== "odeslano" && <span><PoslatArch id={p.submissionId} /></span>}
                </div>
              );
            })}
          </div>
        )}
      </section>
    </Stranka>
  );
}
