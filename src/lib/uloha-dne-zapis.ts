/**
 * Zápis dokončené Úlohy dne: krystaly a týden do Sbírky, opakování, XP, statistika tématu a řádek tréninku na server
 * (stejně jako u běžné úlohy v tréninku), aby se den počítal do série, do odhadu bodů i do přehledu pro rodiče.
 */
import type { DBExample, SM2Card } from "@/types";
import { createCard } from "./sm2";
import { kartaPoNapovede, krystalyPoNapovede } from "./napovedy";
import { posledniOdpoved } from "./odpovedi-log";
import { calculateXP, getLevelFromXP, loadGamification, saveGamification } from "./gamification";
import { loadProgress, recordActivity, saveProgress } from "./progress";
import { remoteSaveSM2Card, remoteSyncGamification, remoteSyncXP } from "./storage";
import { localDateStr } from "./date";
import { supabase } from "./supabase";
import { temataTreninku } from "./vysledky";
import { trackEvent } from "./analytics";
import { upravSbirku } from "./sbirka";
import { KRYSTALY_EVENT } from "./sbirka-trenink";
import { jeHotovaUloha, KRYSTALY_ULOHA_DNE, zapisUlohuDne } from "./uloha-dne";

const KARTY = "matemax-cards";

export function dokonciUlohuDne(ex: DBExample, den: string, spravne: boolean, sekund: number): number {
  const napoveda = posledniOdpoved(ex.id)?.napovedaUroven ?? 0;
  const { n, poprve } = upravSbirku((s) => {
    const r = zapisUlohuDne(s, den, spravne ? krystalyPoNapovede(KRYSTALY_ULOHA_DNE, napoveda) : 0);
    return { s: r.s, vysledek: { n: r.vysledek, poprve: !jeHotovaUloha(s, den) } };
  });
  if (!poprve) return 0; // druhá karta prohlížeče
  if (n > 0) window.dispatchEvent(new CustomEvent(KRYSTALY_EVENT, { detail: { n } }));

  let karty: SM2Card[] = [];
  try { karty = JSON.parse(localStorage.getItem(KARTY) ?? "[]") as SM2Card[]; } catch { /* poškozený zápis */ }
  const karta = kartaPoNapovede(karty.find((c) => c.exampleId === ex.id) ?? createCard(ex.id), spravne, napoveda);
  try { localStorage.setItem(KARTY, JSON.stringify([...karty.filter((c) => c.exampleId !== ex.id), karta])); } catch { /* plné úložiště */ }

  const p = loadProgress();
  const novy = recordActivity(p, spravne, calculateXP(spravne ? "example_correct_first_try" : "example_incorrect", p.streak));
  saveProgress(novy);
  const g = loadGamification();
  const t = g.topicStats?.[ex.tema] ?? { correct: 0, total: 0 };
  const gam = { ...g, totalSolved: g.totalSolved + 1, lastSessionDate: localDateStr(), topicStats: { ...(g.topicStats ?? {}), [ex.tema]: { correct: t.correct + (spravne ? 1 : 0), total: t.total + 1 } } };
  saveGamification(gam);
  window.dispatchEvent(new Event("matemax-progress-update"));

  void supabase?.auth.getSession().then(async ({ data }) => {
    const ses = data.session;
    if (!ses) return;
    const uid = ses.user.id;
    void trackEvent(uid, "daily_task_completed", { den, uloha: ex.id, tema: ex.tema, trida: ex.tema.startsWith("p5_") ? 5 : 9, spravne, napoveda, sekund }).catch(() => {});
    await fetch("/api/trenink-zapis", {
      method: "POST", keepalive: true,
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${ses.access_token}` },
      body: JSON.stringify({ kdy: new Date().toISOString(), sekund, temata: temataTreninku([{ tema: ex.tema, ...(ex.dovednost ? { dovednost: ex.dovednost } : {}), ok: spravne }]) }),
    }).catch(() => null);
    await remoteSyncXP(uid, novy.xp, getLevelFromXP(novy.xp).key, novy.freezeCount ?? 0, novy.streak ?? 0);
    await remoteSyncGamification(uid, gam);
    await remoteSaveSM2Card({ user_id: uid, example_id: karta.exampleId, interval: karta.interval, ease: karta.easeFactor, next_review: karta.nextReview, repetitions: karta.repetitions, last_quality: karta.lastQuality });
  }).catch(() => {});
  return n;
}
