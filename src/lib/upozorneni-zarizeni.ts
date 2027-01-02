"use client";
/** Upozornění na tomhle zařízení: přihlášení odběru a stav prohlížeče. Používá profil i nabídka po tréninku. */
import { rozdilDni } from "./emaily/rozhodnuti";

export const naIphonu = () => typeof navigator !== "undefined" && (/iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1));
/** MateMax otevřený z plochy (ne v prohlížeči). */
export const zPlochy = () => typeof window !== "undefined" && (window.matchMedia("(display-mode: standalone)").matches || (navigator as { standalone?: boolean }).standalone === true);
export const umiUpozorneni = () => typeof window !== "undefined" && "Notification" in window && "serviceWorker" in navigator && "PushManager" in window;

/** Registrace service workeru bez čekání (ready by bez service workeru visel). */
export async function registrace() { try { return (await navigator.serviceWorker?.getRegistration()) ?? null; } catch { return null; } }

/** Zeptá se na povolení a uloží odběr na server. */
export async function zapniUpozorneni(): Promise<"zapnuto" | "vypnuto" | "zakazano"> {
  const perm = await Notification.requestPermission();
  if (perm !== "granted") return perm === "denied" ? "zakazano" : "vypnuto";
  const klic = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;
  if (!klic) return "vypnuto";
  const reg = (await registrace()) ?? (await navigator.serviceWorker.ready);
  const sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: klic });
  const r = await fetch("/api/push-subscribe", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ subscription: sub.toJSON() }) });
  return r.ok ? "zapnuto" : "vypnuto";
}

// ── Nabídka po tréninku (schváleno 2. 1. 2027): od druhého tréninku, po „Teď ne“ nejdřív za 14 dní a nejvýš dvakrát ──

const TRENINKU_KEY = "matemax-dokonceno-treninku", ODMITNUTO_KEY = "matemax-upozorneni-odmitnuto";
export const NABIDKA_OD_TRENINKU = 2, NABIDKA_PAUZA_DNI = 14, NABIDKA_MAX = 2;

/** Dokončený trénink. `driv` = na zařízení už nějaký trénink proběhl, než se začalo počítat. */
export function zapocitejTrenink(driv: boolean): void {
  try { localStorage.setItem(TRENINKU_KEY, String(Math.min(99, Number(localStorage.getItem(TRENINKU_KEY) ?? (driv ? 1 : 0)) + 1))); } catch { /* soukromé okno */ }
}
export const pocetTreninku = () => { try { return Number(localStorage.getItem(TRENINKU_KEY) ?? 0) || 0; } catch { return 0; } };
export const odmitnuto = (): string[] => { try { const x = JSON.parse(localStorage.getItem(ODMITNUTO_KEY) ?? "[]"); return Array.isArray(x) ? x.filter((d) => typeof d === "string") : []; } catch { return []; } };
export const odmitni = (den: string) => { try { localStorage.setItem(ODMITNUTO_KEY, JSON.stringify([...odmitnuto(), den].slice(-5))); } catch { /* soukromé okno */ } };

/**
 * Co ukázat: nabídku, návod pro iPhone (mimo plochu upozornění neumí), nebo nic.
 * Na Domově jen v appce na ploše iPhonu: ta začíná s prázdnou pamětí, takže by se po tréninku zeptala až za dva další.
 */
export function coNabidnout(v: { kde: "trenink" | "domov"; treninku: number; iphone: boolean; plocha: boolean; umi: boolean; povoleni: NotificationPermission | null; odmitnuto: string[]; dnes: string }): "nabidka" | "navod" | null {
  if (v.odmitnuto.length >= NABIDKA_MAX) return null;
  const naposled = v.odmitnuto.at(-1);
  if (naposled && rozdilDni(naposled, v.dnes) < NABIDKA_PAUZA_DNI) return null;
  if (v.kde === "domov" ? !(v.iphone && v.plocha) : v.treninku < NABIDKA_OD_TRENINKU) return null;
  if (v.iphone && !v.plocha) return "navod";
  return v.umi && v.povoleni === "default" ? "nabidka" : null;
}
