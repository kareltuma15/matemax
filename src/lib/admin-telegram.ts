/**
 * Upozornění pro Karla přes Telegram, ať každý druh zní jinak (schváleno 2. 1. 2027, docs/upozorneni-2027-01).
 * Zvuk nastavuje Karel v Telegramu u každé z pěti skupin; webové appky si vlastní zvuk zvolit nesmějí.
 * Přes cizí službu nikdy nejde jméno, e-mail ani ID žáka: text je obecný a odkaz vede jen na stránku adminu.
 * Klíč bota je jen v proměnné TELEGRAM_BOT_TOKEN ve Vercelu.
 */
import type { TypUpozorneni } from "./admin-push";

export type Zvuk = "platba" | "novy_zak" | "trenink" | "online_test" | "pozor";
export interface Skupina { chatId: number; nazev: string; od: string }
export type NastaveniTelegram = Partial<Record<Zvuk, Skupina>>;

export const ZVUKY: Record<Zvuk, { nazev: string; popis: string; znak: string }> = {
  platba: { nazev: "Platba", popis: "Pas, Premium i nedokončená platba", znak: "💛" },
  novy_zak: { nazev: "Nový žák", popis: "Právě dokončená registrace", znak: "👋" },
  trenink: { nazev: "Trénink", popis: "Někdo začal trénovat nebo se vrátil", znak: "✏️" },
  online_test: { nazev: "Online test", popis: "Přihláška nebo odevzdaný arch", znak: "📝" },
  pozor: { nazev: "Pozor", popis: "Nahlášená chyba, odpověď nebo selhání appky", znak: "⚠️" },
};

/** Který zvuk patří ke kterému druhu upozornění. Denní souhrn zůstává v adminu. */
export const ZVUK_TYPU: Record<TypUpozorneni, Zvuk | null> = {
  platba: "platba", novy_zak: "novy_zak", trenink: "trenink", navrat: "trenink", online_test: "online_test",
  odpoved: "pozor", chyby: "pozor", cron: "pozor", souhrn: null,
};

/** Co se napíše, když volající nedodá vlastní text bez jména. */
const OBECNE: Record<Zvuk, string> = {
  platba: "Novinka u plateb", novy_zak: "Nový žák", trenink: "Někdo trénuje", online_test: "Novinka u online testu", pozor: "Podívej se do adminu",
};

const ADRESA = "https://matemax.matematika-snadno.cz";
/** Odkaz do adminu bez ID žáka (i bez kotvy a parametrů s ID). */
export function bezpecnyOdkaz(url: string): string {
  const cesta = url.startsWith("/admin") ? url.split(/[?#]/)[0].split("/").filter((x) => !/^[0-9a-f-]{16,}$/i.test(x)).join("/") : "/admin/novy";
  return ADRESA + cesta;
}

interface OdpovedTg<T = unknown> { ok: boolean; result?: T; description?: string; parameters?: { migrate_to_chat_id?: number } }
export const maTelegram = () => !!process.env.TELEGRAM_BOT_TOKEN;

async function volej<T>(metoda: string, telo: Record<string, unknown>): Promise<OdpovedTg<T>> {
  const klic = process.env.TELEGRAM_BOT_TOKEN;
  if (!klic) return { ok: false, description: "chybí klíč bota" };
  try {
    const r = await fetch(`https://api.telegram.org/bot${klic}/${metoda}`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(telo), cache: "no-store", signal: AbortSignal.timeout(8000) });
    return (await r.json()) as OdpovedTg<T>;
  } catch {
    return { ok: false, description: "Telegram neodpověděl" }; // chybu nevypisujeme, v adrese je klíč
  }
}

export interface NalezenaSkupina { chatId: number; nazev: string; pridal: string }
type Chat = { id: number; type: string; title?: string };
type Uprava = { my_chat_member?: { chat: Chat; from?: { first_name?: string }; new_chat_member?: { status?: string } }; message?: { chat: Chat; from?: { first_name?: string } } };

/** Skupiny, kam byl bot přidaný (Telegram je drží 24 hodin). Čistá funkce kvůli testu. */
export function skupinyZUprav(upravy: Uprava[]): NalezenaSkupina[] {
  const m = new Map<number, NalezenaSkupina>();
  for (const u of upravy) {
    const z = u.my_chat_member ?? u.message;
    if (!z || !/^(super)?group$/.test(z.chat.type)) continue;
    if (/^(left|kicked)$/.test(u.my_chat_member?.new_chat_member?.status ?? "")) { m.delete(z.chat.id); continue; }
    m.set(z.chat.id, { chatId: z.chat.id, nazev: z.chat.title ?? "Skupina", pridal: m.get(z.chat.id)?.pridal ?? z.from?.first_name ?? "?" });
  }
  return [...m.values()];
}

export async function najdiSkupinyBota(): Promise<{ ok: boolean; skupiny: NalezenaSkupina[]; bot?: string; chyba?: string }> {
  const ja = await volej<{ username: string }>("getMe", {});
  if (!ja.ok) return { ok: false, skupiny: [], chyba: ja.description };
  const r = await volej<Uprava[]>("getUpdates", { timeout: 0, limit: 100, allowed_updates: ["message", "my_chat_member"] });
  return r.ok ? { ok: true, skupiny: skupinyZUprav(r.result ?? []), bot: ja.result?.username } : { ok: false, skupiny: [], chyba: r.description };
}

/** Pošle do skupiny zvuk, který si v ní Karel podrží a uloží pro oznámení. */
export async function posliZvukovySoubor(zvuk: Zvuk, chatId: number): Promise<boolean> {
  const r = await volej("sendAudio", {
    chat_id: chatId, audio: `${ADRESA}/zvuky/${zvuk.replace("_", "-")}.mp3`, title: ZVUKY[zvuk].nazev, performer: "MateMax", disable_notification: true,
    caption: `Tohle je zvuk pro skupinu ${ZVUKY[zvuk].nazev}. Podrž ho prstem, dej „Save for Notifications“ (Uložit pro oznámení) a vyber ho v nastavení oznámení téhle skupiny.`,
  });
  return r.ok;
}

/**
 * Pošle upozornění do skupiny daného zvuku. `presun` je nové číslo skupiny, když ji Telegram převedl na velkou skupinu
 * (jinak by od té chvíle všechno tiše mizelo).
 */
export async function posliTelegram(zvuk: Zvuk, skupina: Skupina, text: string | undefined, url: string): Promise<{ ok: boolean; presun?: number }> {
  const telo = (chat: number) => ({
    chat_id: chat, text: `${ZVUKY[zvuk].znak} ${(text ?? OBECNE[zvuk]).slice(0, 300)}`, link_preview_options: { is_disabled: true },
    reply_markup: { inline_keyboard: [[{ text: "Otevřít v adminu", url: bezpecnyOdkaz(url) }]] },
  });
  const r = await volej("sendMessage", telo(skupina.chatId));
  const novy = r.parameters?.migrate_to_chat_id;
  if (r.ok || !novy) return { ok: r.ok };
  return { ok: (await volej("sendMessage", telo(novy))).ok, presun: novy };
}
