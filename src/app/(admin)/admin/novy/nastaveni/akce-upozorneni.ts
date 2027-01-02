"use server";

/** Akce upozornění na telefon (SY-07): odběr zařízení admina, typy, tiché hodiny, čas souhrnu, zkušební upozornění. */
import { refresh } from "next/cache";
import { zapisAudit } from "@/lib/admin-audit";
import { vyzadujAdmina, jeE2e } from "@/lib/admin2/auth";
import { najdiSkupinyBota, posliTelegram, posliZvukovySoubor, ZVUKY, type NalezenaSkupina, type Zvuk } from "@/lib/admin-telegram";
import { nactiUpozorneniNastaveni, ulozUpozorneniNastaveni, upozorniAdmina, type NastaveniUpozorneni, type TypUpozorneni } from "@/lib/admin-push";

export async function pridejOdber(sub: { endpoint: string; keys?: { p256dh?: string; auth?: string } }, zarizeni: string): Promise<void> {
  const admin = await vyzadujAdmina();
  if (await jeE2e()) return undefined as never; // testy s demo daty nic nezapisují
  if (!/^https:\/\//.test(sub.endpoint) || !sub.keys?.p256dh || !sub.keys?.auth) throw new Error("Neplatný odběr");
  const n = await nactiUpozorneniNastaveni();
  const odbery = [...n.odbery.filter((o) => o.endpoint !== sub.endpoint), { endpoint: sub.endpoint.slice(0, 1000), keys: { p256dh: sub.keys.p256dh.slice(0, 200), auth: sub.keys.auth.slice(0, 100) }, zarizeni: zarizeni.slice(0, 60), od: new Date().toISOString() }].slice(-5);
  await ulozUpozorneniNastaveni({ ...n, odbery });
  await zapisAudit({ adminId: admin.id, akce: "nastaveni_zmeneno", detail: { upozorneni: "odber_pridan", zarizeni: zarizeni.slice(0, 60) } });
  refresh();
}

export async function odeberOdber(endpoint: string): Promise<void> {
  const admin = await vyzadujAdmina();
  if (await jeE2e()) return undefined as never;
  const n = await nactiUpozorneniNastaveni();
  await ulozUpozorneniNastaveni({ ...n, odbery: n.odbery.filter((o) => o.endpoint !== endpoint) });
  await zapisAudit({ adminId: admin.id, akce: "nastaveni_zmeneno", detail: { upozorneni: "odber_odebran" } });
  refresh();
}

export async function ulozPravidla(p: { typy: Record<TypUpozorneni, boolean>; ticheOd: number; ticheDo: number; souhrnHodina: number }): Promise<void> {
  const admin = await vyzadujAdmina();
  if (await jeE2e()) return undefined as never;
  const h = (x: number) => Math.max(0, Math.min(23, Math.round(Number(x) || 0)));
  const n = await nactiUpozorneniNastaveni();
  const typy = Object.fromEntries(Object.keys(n.typy).map((k) => [k, !!p.typy[k as TypUpozorneni]])) as NastaveniUpozorneni["typy"];
  await ulozUpozorneniNastaveni({ ...n, typy, ticheOd: h(p.ticheOd), ticheDo: h(p.ticheDo), souhrnHodina: h(p.souhrnHodina) });
  await zapisAudit({ adminId: admin.id, akce: "nastaveni_zmeneno", detail: { upozorneni: "pravidla" } });
  refresh();
}

export async function posliZkusebni(): Promise<number> {
  await vyzadujAdmina();
  if (await jeE2e()) return undefined as never;
  return upozorniAdmina("test", "MateMax Admin", "Zkušební upozornění. Tohle zařízení dostává upozornění z adminu.", "/admin/novy/nastaveni/telefon");
}

// ── Zvuky přes Telegram ──

/** Skupiny, kam je bot přidaný a ještě nemají svůj zvuk. Nic neukládá, připojuje až Karel klepnutím. */
export async function najdiSkupiny(): Promise<{ ok: boolean; skupiny: NalezenaSkupina[]; bot?: string; chyba?: string }> {
  await vyzadujAdmina();
  if (await jeE2e()) return { ok: true, bot: "matemax_ukazka_bot", skupiny: [{ chatId: -1, nazev: "MateMax Trénink", pridal: "Karel" }] };
  const [r, n] = await Promise.all([najdiSkupinyBota(), nactiUpozorneniNastaveni()]);
  const uz = new Set(Object.values(n.telegram ?? {}).map((s) => s?.chatId));
  return { ...r, skupiny: r.skupiny.filter((s) => !uz.has(s.chatId)) };
}

export async function pripojSkupinu(zvuk: Zvuk, chatId: number): Promise<{ ok: boolean; chyba?: string }> {
  const admin = await vyzadujAdmina();
  if (await jeE2e()) return { ok: true };
  if (!(zvuk in ZVUKY)) return { ok: false, chyba: "Neznámý zvuk" };
  // Číslo skupiny musí být z čerstvého seznamu od Telegramu, ne jen z prohlížeče
  const s = (await najdiSkupinyBota()).skupiny.find((x) => x.chatId === chatId);
  if (!s) return { ok: false, chyba: "Skupinu už nevidím. Napiš do ní cokoli začínající lomítkem (třeba /start) a zkus to znovu." };
  const zvukDosel = await posliZvukovySoubor(zvuk, chatId);
  const n = await nactiUpozorneniNastaveni();
  await ulozUpozorneniNastaveni({ ...n, telegram: { ...n.telegram, [zvuk]: { chatId, nazev: s.nazev.slice(0, 80), od: new Date().toISOString() } } });
  await zapisAudit({ adminId: admin.id, akce: "nastaveni_zmeneno", detail: { upozorneni: "telegram_pripojen", zvuk } });
  refresh();
  return { ok: true, chyba: zvukDosel ? undefined : "Skupina je připojená, ale zvuk se do ní nepodařilo poslat." };
}

export async function odpojSkupinu(zvuk: Zvuk): Promise<void> {
  const admin = await vyzadujAdmina();
  if (await jeE2e()) return undefined as never;
  const n = await nactiUpozorneniNastaveni();
  const telegram = { ...n.telegram };
  delete telegram[zvuk];
  await ulozUpozorneniNastaveni({ ...n, telegram });
  await zapisAudit({ adminId: admin.id, akce: "nastaveni_zmeneno", detail: { upozorneni: "telegram_odpojen", zvuk } });
  refresh();
}

export async function zkusSkupinu(zvuk: Zvuk): Promise<boolean> {
  await vyzadujAdmina();
  if (await jeE2e()) return true;
  const s = (await nactiUpozorneniNastaveni()).telegram?.[zvuk];
  return s ? (await posliTelegram(zvuk, s, `Zkouška: takhle zní ${ZVUKY[zvuk].nazev}`, "/admin/novy/nastaveni/telefon")).ok : false;
}
