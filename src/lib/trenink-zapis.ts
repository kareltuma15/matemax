/**
 * Zápis tréninku i tehdy, když žák sadu nedokončí (nález 30. 12. 2026: třetina tréninkových dnů se nikam nezapsala,
 * rodič viděl nulu a žákovi přišel e-mail „ještě jsi nezačal“). Rozpracovaná sada se drží v prohlížeči, posílá se při
 * odchodu ze stránky nebo zhasnutí telefonu a po návratu se doplní. Sada = jeden řádek v procvicovani (klíč je začátek
 * sady), server k němu dopočítá jen přírůstek, takže se nic nezapočítá dvakrát.
 */
import { supabase } from "./supabase";
import { temataTreninku } from "./vysledky";
import { pragueDateStr } from "./date";

export interface OdpovedTreninku { tema: string; dovednost?: string; ok: boolean }
export interface RozpracovanyTrenink {
  uid: string;
  /** První odpověď v sadě (ISO), zároveň její klíč. */
  kdy: string;
  sekund: number;
  odpovedi: OdpovedTreninku[];
  /** Kolik odpovědí už server potvrdil. */
  odeslano: number;
}
const KLIC = "matemax-trenink-zapis";

export function nactiRozpracovany(): RozpracovanyTrenink | null {
  try {
    const z = JSON.parse(localStorage.getItem(KLIC) ?? "null") as RozpracovanyTrenink | null;
    return z && typeof z.uid === "string" && typeof z.kdy === "string" && Array.isArray(z.odpovedi) && z.odpovedi.length ? z : null;
  } catch { return null; }
}
const uloz = (z: RozpracovanyTrenink) => { try { localStorage.setItem(KLIC, JSON.stringify(z)); } catch { /* soukromé okno */ } };
const zahod = (kdy: string) => { try { if (nactiRozpracovany()?.kdy === kdy) localStorage.removeItem(KLIC); } catch { /* nic */ } };

/** Rozpracovaná sada, na kterou jde navázat: jen dnešní a stejného účtu (včerejší zůstane včerejší). */
export function navazatelny(z: RozpracovanyTrenink | null, uid: string | null, ted: Date = new Date()): RozpracovanyTrenink | null {
  return z && uid && z.uid === uid && pragueDateStr(new Date(z.kdy)) === pragueDateStr(ted) ? z : null;
}

/** Po každé odpovědi: uložit do prohlížeče (kdyby se appka zavřela dřív, než se stihne odeslat). */
export function ulozRozpracovany(z: Omit<RozpracovanyTrenink, "odeslano">): void {
  const puvodni = nactiRozpracovany();
  uloz({ ...z, odeslano: puvodni?.kdy === z.kdy && puvodni.uid === z.uid ? puvodni.odeslano : 0 });
}

// Zápisy jdou po jednom za sebou: odchod ze stránky a zhasnutí displeje přijdou skoro najednou
let fronta: Promise<unknown> = Promise.resolve();

/** Pošle rozpracovanou sadu, když v ní přibyly odpovědi. Vrací true, když je na serveru všechno. */
export function posliRozpracovany(hotovo = false): Promise<boolean> {
  const beh = fronta.then(async () => {
    const z = nactiRozpracovany();
    if (!z || !supabase) return !z;
    if (z.odpovedi.length > z.odeslano) {
      const { data } = await supabase.auth.getSession();
      if (!data.session || data.session.user.id !== z.uid) return false;
      const r = await fetch("/api/trenink-zapis", {
        method: "POST", keepalive: true,
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${data.session.access_token}` },
        body: JSON.stringify({ kdy: z.kdy, sekund: z.sekund, temata: temataTreninku(z.odpovedi) }),
      }).catch(() => null);
      if (!r?.ok) return false;
      const ted = nactiRozpracovany();
      if (ted?.kdy === z.kdy) uloz({ ...ted, odeslano: z.odpovedi.length });
    }
    if (hotovo) zahod(z.kdy);
    return true;
  }).catch(() => false);
  fronta = beh;
  return beh;
}

/** Nikdy neodeslaná hotová sada, kterou server nevzal: volající ji zapíše postaru a tady se zahodí. */
export function zahodNeodeslany(): boolean {
  const z = nactiRozpracovany();
  if (!z || z.odeslano > 0) return false;
  zahod(z.kdy);
  return true;
}
