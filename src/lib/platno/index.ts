import type { DBExample } from "@/types";
import type { Scenar } from "./typy";
import { scenarPoradiOperaci } from "./poradi-operaci";
import { scenarSlovniDilky } from "./slovni-dilky";
import { scenarSlovni5 } from "./slovni-5";
import { scenarRovnice } from "./rovnice";
import { scenarVypoctu } from "./vypocty";
import { scenarZlomku } from "./zlomky9";
import { scenarSlovnichZlomku } from "./slovni-zlomky";
import { scenarUprav } from "./upravy";
import { scenarProcent } from "./procenta";
import { scenarPohybuAPrace } from "./pohyb-prace";
import { scenarPomeruAVeku } from "./pomer-vek";
import { scenarSlovnichRovnic } from "./slovni-rovnice";

export type { Scenar, KrokPlatna, Merit, RadekPlatna } from "./typy";
export { poradiMoznosti } from "./typy";

/** Scénář nápovědy s plátnem pro úlohu, nebo null (pak platí textová nápověda po krocích). Další typy úloh přidat sem. */
/** Mocniny a odmocniny patří od 22. 12. 2026 ke zlomkům, plátno mají z výpočtů výrazů. */
const JE_MOCNINA = /\^|\\sqrt|√|[²³⁴⁵]/;

export function scenarUlohy(ex: Pick<DBExample, "id" | "tema" | "zadani" | "moznosti" | "image" | "odpoved">): Scenar | null {
  if (ex.tema === "p5_slovni") return scenarSlovniDilky(ex.id) ?? scenarSlovni5(ex.id);
  if (ex.tema === "vyrazy" && ex.moznosti?.length && !ex.image) return scenarUprav(ex.zadani, ex.odpoved, true);
  // rovnice ze slovního zadání a peníze; u nabídky odpovědí žák místo psaní vybírá
  if ((ex.tema === "slovni_ulohy" || ex.tema === "rovnice") && !ex.image) {
    const s = scenarSlovnichRovnic(ex.id, ex.odpoved);
    if (s) return ex.moznosti?.length ? { ...s, kroky: s.kroky.map((k) => ({ ...k, text: k.text.replace("výsledek napiš do políčka", "vyber správnou odpověď") })) } : s;
  }
  // slovní úlohy mají i plátno pro víc výsledků: dovede k prvnímu a ostatní neprozradí
  if (ex.tema === "slovni_ulohy" && !ex.moznosti?.length && !ex.image) return (ex.odpoved.includes(";") ? null : scenarProcent(ex.id, ex.odpoved)) ?? scenarPohybuAPrace(ex.id, ex.odpoved) ?? scenarPomeruAVeku(ex.id, ex.odpoved);
  // víc výsledků („40 ; 15 ; 10“): automatické plátno počítá s jedním číslem a vypsalo by i odpovědi na další otázky
  if (ex.moznosti?.length || ex.image || ex.odpoved.includes(";")) return null;
  if (ex.tema === "p5_pocitani") return scenarPoradiOperaci(ex.zadani);
  if (ex.tema === "rovnice") return scenarRovnice(ex.zadani, ex.odpoved);
  if (ex.tema === "vyrazy") return scenarVypoctu(ex.zadani, ex.odpoved) ?? scenarUprav(ex.zadani, ex.odpoved);
  if (ex.tema === "zlomky") return scenarZlomku(ex.zadani, ex.odpoved) ?? scenarSlovnichZlomku(ex.zadani, ex.odpoved)
    ?? (JE_MOCNINA.test(ex.zadani) ? scenarVypoctu(ex.zadani, ex.odpoved) : null);
  if (ex.tema === "p5_zlomky") return scenarSlovnichZlomku(ex.zadani, ex.odpoved, true);
  return null;
}
