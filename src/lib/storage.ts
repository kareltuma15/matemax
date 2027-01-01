// Storage facade — localStorage now, Supabase once a user is logged in
import { nactiVysledky } from "./diag-rozdelana";
import { supabase } from "./supabase";
import { reportDbError } from "./db-error";
import { localDateStr, localDateDaysAgo } from "./date";
import { temataTreninku } from "./vysledky";
import { SM2Card, UserProgress } from "@/types";
import { loadGamification, saveGamification, GamificationState } from "./gamification";

export interface SessionHistoryEntry {
  date: string;       // "YYYY-MM-DD"
  temas: string[];    // topics practiced
  correct: number;
  total: number;
  xp: number;
}

type SessionRow = {
  user_id: string;
  date: string;
  xp_earned: number;
  correct: number;
  total: number;
};

type SM2Row = {
  user_id: string;
  example_id: string;
  interval: number;
  ease: number;
  next_review: number;
  repetitions?: number;
  last_quality?: number;
};

// ── Local storage helpers (current default) ──────────────────────────────────

const CARDS_KEY    = "matemax-cards";
const PROGRESS_KEY = "matemax-progress";

export function localSaveCards(cards: SM2Card[]) {
  if (typeof window !== "undefined")
    localStorage.setItem(CARDS_KEY, JSON.stringify(cards));
}

export function localLoadCards(): SM2Card[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(CARDS_KEY);
    return raw ? (JSON.parse(raw) as SM2Card[]) : [];
  } catch { return []; }
}

export function localSaveProgress(p: UserProgress) {
  if (typeof window !== "undefined")
    localStorage.setItem(PROGRESS_KEY, JSON.stringify(p));
}

export function localLoadProgress(): UserProgress {
  if (typeof window === "undefined")
    return { xp: 0, streak: 0, lastActiveDate: null, consecutiveCorrect: 0 };
  try {
    const raw = localStorage.getItem(PROGRESS_KEY);
    return raw ? (JSON.parse(raw) as UserProgress) : { xp: 0, streak: 0, lastActiveDate: null, consecutiveCorrect: 0 };
  } catch {
    return { xp: 0, streak: 0, lastActiveDate: null, consecutiveCorrect: 0 };
  }
}

// ── Supabase helpers (used once auth is wired up) ─────────────────────────────

export async function remoteLogSession(data: SessionRow): Promise<void> {
  if (!supabase) return;
  const { error } = await supabase.from("sessions").insert(data);
  reportDbError("sessions.insert", error);
}

/** Souhrn dokončeného tréninku po tématech a dovednostech (tabulka procvicovani). Jen počty a čas. */
export async function remoteLogProcvicovani(
  userId: string,
  odpovedi: { tema: string; dovednost?: string; ok: boolean }[],
  zacatek: Date,
): Promise<void> {
  if (!supabase || odpovedi.length === 0) return;
  const sekund = Math.min(86400, Math.max(0, Math.round((Date.now() - zacatek.getTime()) / 1000)));
  const { error } = await supabase.from("procvicovani").insert({
    user_id: userId, datum: localDateStr(), sekund, temata: temataTreninku(odpovedi),
  });
  reportDbError("procvicovani.insert", error);
}

export async function remoteSaveSM2Card(data: SM2Row): Promise<void> {
  if (!supabase) return;
  const { error } = await supabase
    .from("sm2_cards")
    .upsert(data, { onConflict: "user_id,example_id" });
  reportDbError("sm2_cards.upsert", error);
}

export async function remoteSyncXP(userId: string, totalXp: number, levelKey: string, freezeCount = 0, streak = 0): Promise<void> {
  if (!supabase) return;
  const { error } = await supabase
    .from("user_xp")
    .upsert(
      { user_id: userId, total_xp: totalXp, current_level: levelKey, freeze_count: freezeCount, streak, updated_at: new Date().toISOString() },
      { onConflict: "user_id" }
    );
  reportDbError("user_xp.upsert", error);
}

export async function remoteSyncDiagResults(
  userId: string,
  results: Record<string, { correct: number; total: number }>
): Promise<void> {
  if (!supabase) return;
  const rows = Object.entries(results).map(([tema, v]) => ({
    user_id: userId,
    tema,
    correct: v.correct,
    total: v.total,
    updated_at: new Date().toISOString(),
  }));
  if (rows.length === 0) return;
  const { error } = await supabase.from("diagnostic_results").upsert(rows, { onConflict: "user_id,tema" });
  reportDbError("diagnostic_results.upsert", error);
}

// ── Session history (local) ───────────────────────────────────────────────────

const SESSION_HISTORY_KEY = "matemax-session-history";

export function localSaveSession(entry: SessionHistoryEntry): void {
  if (typeof window === "undefined") return;
  try {
    const existing = localLoadSessions();
    const updated = [entry, ...existing].slice(0, 50);
    localStorage.setItem(SESSION_HISTORY_KEY, JSON.stringify(updated));
  } catch { /* ignore */ }
}

export function localLoadSessions(): SessionHistoryEntry[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(SESSION_HISTORY_KEY);
    return raw ? (JSON.parse(raw) as SessionHistoryEntry[]) : [];
  } catch { return []; }
}

// ── Dny s tréninkem (z prohlížeče + ze serveru) ─────────────────────────────
// Historie tréninků výše žije jen v prohlížeči. Kdo trénoval na telefonu a otevře appku na počítači,
// viděl prázdný týden i kalendář, přestože mu běžela série dní (ta se obnovuje ze serveru).
// hydrateFromRemote proto uloží počty příkladů po dnech z tabulky sessions a tady se sloučí s místními.

const DNY_SERVER_KEY = "matemax-dny-server";

/** Počet příkladů po dnech (YYYY-MM-DD): za každý den vyšší z čísel prohlížeč / server. */
export function dnyTreninku(): Map<string, number> {
  const dny = new Map<string, number>();
  for (const s of localLoadSessions()) dny.set(s.date, (dny.get(s.date) ?? 0) + (s.total ?? 0));
  if (typeof window !== "undefined") {
    try {
      const server = JSON.parse(localStorage.getItem(DNY_SERVER_KEY) ?? "{}") as Record<string, number>;
      for (const [d, n] of Object.entries(server)) if (n > (dny.get(d) ?? 0)) dny.set(d, n);
    } catch { /* nic */ }
  }
  return dny;
}

export async function remoteSyncBadges(userId: string, badgeIds: string[]): Promise<void> {
  if (!supabase || badgeIds.length === 0) return;
  const rows = badgeIds.map((badge_id) => ({
    user_id: userId,
    badge_id,
    earned_at: new Date().toISOString(),
    seen: false,
  }));
  const { error } = await supabase.from("user_badges").upsert(rows, { onConflict: "user_id,badge_id" });
  reportDbError("user_badges.upsert", error);
}

// ── Záloha gamifikace ────────────────────────────────────────────────────────
// `topicStats` (úspěšnost po tématech) se dřív neposílala nikam a odhlášení ji
// smazalo nenávratně — a s ní připravenost, slabá místa i mapa učení.

export async function remoteSyncGamification(
  userId: string,
  state: GamificationState
): Promise<void> {
  if (!supabase) return;
  const { error } = await supabase.from("user_gamification").upsert(
    { user_id: userId, state, updated_at: new Date().toISOString() },
    { onConflict: "user_id" }
  );
  reportDbError("user_gamification.upsert", error);
}

// ── Obnovení postupu po přihlášení ───────────────────────────────────────────
//
// Odhlášení lokální data maže (správně — sdílené zařízení). Bez tohoto kroku by
// se ale žák po přihlášení choval jako nový: bez opakování, odznaků i statistik.
//
// Slučujeme po polích, ne „server přepíše lokál". Kdyby se přepisovalo naslepo,
// přihlášení na starším zařízení by zahodilo novější postup. Takhle se postup
// nemůže ztratit ani z jedné strany.

/** U každého tématu vyhrává záznam s více odpověďmi. */
function mergeTopicStats(
  a: Record<string, { correct: number; total: number }>,
  b: Record<string, { correct: number; total: number }>
): Record<string, { correct: number; total: number }> {
  const out: Record<string, { correct: number; total: number }> = { ...a };
  for (const [tema, rb] of Object.entries(b)) {
    const ra = out[tema];
    if (!ra || rb.total > ra.total || (rb.total === ra.total && rb.correct > ra.correct)) {
      out[tema] = rb;
    }
  }
  return out;
}

function laterDate(a: string | null, b: string | null): string | null {
  if (!a) return b;
  if (!b) return a;
  return a > b ? a : b;
}

export function mergeGamification(
  local: GamificationState,
  remote: GamificationState
): GamificationState {
  const dominant = remote.totalSolved > local.totalSolved ? remote : local;
  return {
    totalSolved:         Math.max(local.totalSolved, remote.totalSolved),
    perfectSessions:     Math.max(local.perfectSessions, remote.perfectSessions),
    dailyGoalsCompleted: Math.max(local.dailyGoalsCompleted, remote.dailyGoalsCompleted),
    earnedBadges:        [...new Set([...local.earnedBadges, ...remote.earnedBadges])],
    weekendDaysSeen:     [...new Set([...local.weekendDaysSeen, ...remote.weekendDaysSeen])],
    topicStats:          mergeTopicStats(local.topicStats, remote.topicStats),
    lastSessionDate:     laterDate(local.lastSessionDate, remote.lastSessionDate),
    lastDailyGoalDate:   laterDate(local.lastDailyGoalDate, remote.lastDailyGoalDate),
    lastLevelKey:        dominant.lastLevelKey,
    // Série správných odpovědí platí jen pro rozdělaný trénink — nepřenáší se.
    consecutiveCorrect:  local.consecutiveCorrect,
  };
}

/** U každého příkladu vyhrává karta s víc opakováními, při shodě pozdější termín. */
export function mergeCards(local: SM2Card[], remote: SM2Card[]): SM2Card[] {
  const byId = new Map<string, SM2Card>();
  for (const c of remote) byId.set(c.exampleId, c);
  for (const c of local) {
    const r = byId.get(c.exampleId);
    if (!r || c.repetitions > r.repetitions ||
        (c.repetitions === r.repetitions && c.nextReview > r.nextReview)) {
      byId.set(c.exampleId, c);
    }
  }
  return [...byId.values()];
}

export interface HydrateResult {
  cards: number;
  topics: number;
  badges: number;
  diagRestored: boolean;
  todayCount: number;
}

/**
 * Natáhne postup ze Supabase a sloučí ho s tím, co je v prohlížeči.
 * Volat po přihlášení. Bezpečné volat opakovaně.
 */
export async function hydrateFromRemote(userId: string): Promise<HydrateResult | null> {
  if (!supabase || typeof window === "undefined") return null;
  const result: HydrateResult = { cards: 0, topics: 0, badges: 0, diagRestored: false, todayCount: 0 };

  try {
    const [gamRes, cardsRes, badgesRes, diagRes] = await Promise.all([
      supabase.from("user_gamification").select("state").eq("user_id", userId).maybeSingle(),
      supabase.from("sm2_cards").select("example_id, interval, ease, next_review, repetitions, last_quality").eq("user_id", userId),
      supabase.from("user_badges").select("badge_id").eq("user_id", userId),
      supabase.from("diagnostic_results").select("tema, correct, total").eq("user_id", userId),
    ]);

    // ── Gamifikace (topicStats, odznaky, počty) ──────────────────────────────
    const local = loadGamification();
    let merged = local;
    const remoteState = gamRes.data?.state as GamificationState | undefined;
    if (remoteState) merged = mergeGamification(local, remoteState);

    // Odznaky z vlastní tabulky doplníme taky — je to zdroj pravdy o odznacích
    const remoteBadges = (badgesRes.data ?? []).map((b) => b.badge_id as string);
    if (remoteBadges.length > 0) {
      merged = { ...merged, earnedBadges: [...new Set([...merged.earnedBadges, ...remoteBadges])] };
    }
    result.badges = merged.earnedBadges.length;
    result.topics = Object.keys(merged.topicStats).length;
    saveGamification(merged);

    // ── SM-2 karty (stav opakování) ──────────────────────────────────────────
    const remoteCards: SM2Card[] = (cardsRes.data ?? []).map((r) => ({
      exampleId:   r.example_id as string,
      interval:    (r.interval as number) ?? 0,
      easeFactor:  (r.ease as number) ?? 2.5,
      nextReview:  (r.next_review as number) ?? 0,
      repetitions: (r.repetitions as number) ?? 0,
      lastQuality: (r.last_quality as number) ?? 0,
    }));
    if (remoteCards.length > 0) {
      const mergedCards = mergeCards(localLoadCards(), remoteCards);
      localSaveCards(mergedCards);
      result.cards = mergedCards.length;
    }

    // ── Dnešní počet příkladů ────────────────────────────────────────────────
    // Žije jen v localStorage, který odhlášení maže. Bez obnovy ukazoval domov
    // „Dnešní cíl 0/10" a mise „Začít trénink", i když žák ten den už trénoval.
    try {
      // Datum = kalendářní den uživatele (viz lib/date.ts), stejně jako u zapisovatelů.
      const todayStr = localDateStr();
      // Rovnou počty za posledních 10 týdnů: týden na Domově a kalendář aktivity v profilu (dnyTreninku)
      const { data: dnyRows } = await supabase
        .from("sessions")
        .select("date, total")
        .eq("user_id", userId)
        .gte("date", localDateStr(localDateDaysAgo(70)));
      const poDnech: Record<string, number> = {};
      for (const r of dnyRows ?? []) poDnech[r.date as string] = (poDnech[r.date as string] ?? 0) + ((r.total as number) ?? 0);
      localStorage.setItem(DNY_SERVER_KEY, JSON.stringify(poDnech));
      const serverToday = poDnech[todayStr] ?? 0;
      if (serverToday > 0) {
        let local = 0;
        try {
          const raw = localStorage.getItem("matemax-today");
          if (raw) {
            const parsed = JSON.parse(raw) as { date?: string; count?: number };
            if (parsed.date === todayStr) local = parsed.count ?? 0;
          }
        } catch { /* ignore */ }
        // Vyšší vyhrává — stejně jako u zbytku slučování
        localStorage.setItem(
          "matemax-today",
          JSON.stringify({ date: todayStr, count: Math.max(local, serverToday) })
        );
        result.todayCount = Math.max(local, serverToday);
      }
    } catch { /* ignore */ }

    // ── Diagnostika (aby appka nenabízela test, který už žák udělal) ─────────
    const diagRows = diagRes.data ?? [];
    const mistni = nactiVysledky();
    // Diagnostika je po částech: druhá mohla vzniknout na jiném zařízení, proto se doplní i jednotlivá témata
    const chybi = diagRows.filter((r) => !mistni[r.tema as string]);
    if (chybi.length > 0) {
      const results = { ...mistni, ...Object.fromEntries(chybi.map((r) => [r.tema as string, { correct: r.correct as number, total: r.total as number }])) };
      localStorage.setItem("matemax-diag-results", JSON.stringify(results));
      localStorage.setItem("matemax-diag-done", "1");
      result.diagRestored = true;
    }

    return result;
  } catch (err) {
    console.error("[hydrateFromRemote] selhalo:", err);
    return null;
  }
}
