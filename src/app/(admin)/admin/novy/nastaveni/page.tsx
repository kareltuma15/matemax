import Stranka from "@/components/admin2/Stranka";
import { DemoPrepinac } from "@/components/admin2/NastaveniForm";
import { Rada } from "@/components/admin2/Rada";
import { nactiUpozorneniNastaveni } from "@/lib/admin-push";
import { nactiKontext, nactiZaklad } from "@/lib/admin2/stranka";
import { nactiNastaveni } from "@/lib/admin2/nastaveni";
import { stavAdmina } from "@/lib/admin2/auth";
import { bezMigrace } from "@/lib/admin2/data";
import { nactiLimity, nactiZdravi } from "@/lib/admin2/zdravi";

/** Systém: rozcestník, kde je u každé části rovnou vidět její stav (návrh schválený 30. 12. 2026). */
export const metadata = { title: "Systém · MateMax Admin" };
const V = "/admin/novy/nastaveni";

export default async function Nastaveni() {
  const [k, n, s, up, zaklad] = await Promise.all([nactiKontext(), nactiNastaveni(), stavAdmina(true), nactiUpozorneniNastaveni(), bezMigrace(() => nactiZaklad(false))]);
  const [zdravi, limity] = await Promise.all([nactiZdravi(k.demo), nactiLimity(k.demo, zaklad?.zaci ?? [])]);
  const chyb = zdravi.chyby.reduce((a, c) => a + c.pocet, 0), selhalo = zdravi.behy.filter((b) => b.ok === false).length;
  const plno = limity.limity.filter((l) => l.hodnota !== null && l.hodnota / l.limit >= 0.8);
  const zalohaOk = limity.dniOdZalohy !== null && limity.dniOdZalohy <= 7, faktor = s.ok && s.maFaktor, kampani = Object.keys(n.kampane).length;
  const zaloha = limity.dniOdZalohy === null ? "Datum zálohy zatím není zapsané" : limity.dniOdZalohy === 0 ? "Poslední záloha dnes" : `Poslední záloha před ${limity.dniOdZalohy} ${limity.dniOdZalohy === 1 ? "dnem" : "dny"}`;
  return (
    <Stranka sekce="system" titulek="Systém" bezFaktoru>
      <div className="a2-dva">
        <section className="a2-sekce">
          <h2 className="a2-h3">Nastavení</h2>
          <div className="a2-seznam">
            <Rada ikona="telefon" nazev="Upozornění na telefon" popis={up.odbery.length ? `Zapnutá na ${up.odbery.length} ${up.odbery.length === 1 ? "zařízení" : "zařízeních"}, ticho ${up.ticheOd} až ${up.ticheDo}` : "Zatím na žádném zařízení"} ton={up.odbery.length ? "" : "pozor"} href={`${V}/telefon`} testid="a2-sys-telefon" />
            <Rada ikona="zpravy" nazev="E-maily z adminu" popis={n.emailyNaostro ? "Ostrý režim: chodí žákům" : "Testovací režim: chodí jen tobě"} href={`${V}/emaily`} testid="a2-sys-emaily" />
            <Rada ikona="cil" nazev="Cíle a hranice upozornění" popis="Kolik a do kdy, kdy na co upozornit" href={`${V}/cile`} testid="a2-sys-cile" />
            <Rada ikona="cisla" nazev="Názvy kampaní" popis={kampani ? `${kampani} pojmenovaných zdrojů` : "Lidské názvy zdrojů"} href={`${V}/kampane`} testid="a2-sys-kampane" />
          </div>
        </section>
        <section className="a2-sekce">
          <h2 className="a2-h3">Provoz</h2>
          <div className="a2-seznam">
            <Rada ikona="zdravi" nazev="Zdraví appky" popis={zdravi.chybi ? "Chybí migrace databáze" : `${chyb ? `Chyb za 24 hodin: ${chyb}` : "Bez chyb za 24 hodin"}${selhalo ? `, selhala automatická úloha (${selhalo})` : ""}`} ton={zdravi.chybi || selhalo ? "spatne" : chyb ? "pozor" : "ok"} href={`${V}/zdravi`} testid="a2-sys-zdravi" />
            <Rada ikona="obsah" nazev="Záloha a limity" popis={`${zaloha}${plno.length ? `, blízko limitu: ${plno.map((l) => l.nazev).join(", ")}` : ""}`} ton={plno.length ? "spatne" : zalohaOk ? "ok" : "pozor"} href={`${V}/zaloha`} testid="a2-sys-zaloha" />
            <Rada ikona="zamek" nazev="Zabezpečení a historie" popis={faktor ? "Druhý faktor zapnutý" : "Druhý faktor vypnutý"} ton={faktor ? "ok" : "pozor"} href={`${V}/zabezpeceni`} testid="a2-sys-zabezpeceni" />
          </div>
        </section>
      </div>
      <div className="a2-radek"><DemoPrepinac demo={k.demo} /><span className="a2-s">Vymyšlení žáci pro ukázky, nic se nečte z databáze ani nezapisuje.</span></div>
    </Stranka>
  );
}
