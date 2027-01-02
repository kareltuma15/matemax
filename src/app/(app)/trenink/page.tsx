"use client";

import { useState, useEffect, useCallback, useRef, Suspense } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import { maVicOdpovedi } from "@/data/druh-ulohy";
import { infoPodleId } from "@/data/ulohy-seznam";
import { stazeneUlohy, ulohaPodleId, ulohyTridy, useUlohyTrid } from "@/lib/ulohy-tridy";
import CekaniNaUlohy from "@/components/CekaniNaUlohy";
import { jeMimoTrenink } from "@/data/mimo-trenink";
import { useTrida } from "@/lib/trida";
import TreninkTemata from "@/components/TreninkTemata";
import { SM2Card } from "@/types";
import { createCard, isDue } from "@/lib/sm2";
import { loadProgress, saveProgress, recordActivity } from "@/lib/progress";
import { remoteLogSession, remoteLogProcvicovani, remoteSyncXP, remoteSyncBadges, remoteSaveSM2Card, remoteSyncGamification, localSaveSession } from "@/lib/storage";
import { trackEvent, merFunkci } from "@/lib/analytics";
import { supabase } from "@/lib/supabase";
import { reportDbError } from "@/lib/db-error";
import { localDateStr } from "@/lib/date";
import { DIAG_WEAK_BELOW } from "@/lib/levels";
import {
  loadGamification,
  saveGamification,
  calculateXP,
  getLevelFromXP,
  checkBadgesOnExampleSolved,
  checkBadgesOnSession,
  checkBadgesOnStreak,
  checkBadgesOnTopics,
  checkBadgesOnLevelUp,
  checkBadgesOnSessionStart,
  checkBadgesOnDailyGoal,
  getBadgeConfig,
  GamificationState,
} from "@/lib/gamification";
import Link from "next/link";
import dynamic from "next/dynamic";
import PracticeCard from "@/components/PracticeCard";
import ConstructionCard from "@/components/ConstructionCard";
import ConstructionMarkCard from "@/components/ConstructionMarkCard";
import ComparisonCard from "@/components/ComparisonCard";
import MoznostiCard from "@/components/MoznostiCard";
import VicOdpovediCard from "@/components/VicOdpovediCard";
import SessionSummary, { WrongAnswer } from "@/components/SessionSummary";
import { zapocitejTrenink } from "@/lib/upozorneni-zarizeni";
import XPProgressBar from "@/components/XPProgressBar";
import SerieHlava from "@/components/SerieHlava";
import UpgradeCard from "@/components/UpgradeCard";
import GuestTopicMap from "@/components/GuestTopicMap";
import TemaDovednosti from "@/components/TemaDovednosti";
import { dovednostUlohy, kdeCvicit, maDovednosti, nazevDovednosti, TESTOVE } from "@/lib/dovednosti";

// Rare modals — lazy loaded to keep initial bundle small
const BadgeToast = dynamic(() => import("@/components/BadgeToast"), { ssr: false });
const AchievementOverlay = dynamic(() => import("@/components/AchievementOverlay"), { ssr: false });
const FirstSessionModal = dynamic(() => import("@/components/FirstSessionModal"), { ssr: false });
const UrovenModal = dynamic(() => import("@/components/hexik/UrovenModal"), { ssr: false });
const StreakMilestoneModal = dynamic(() => import("@/components/StreakMilestoneModal"), { ssr: false });
const ProgressMilestoneModal = dynamic(() => import("@/components/ProgressMilestoneModal"), { ssr: false });
const FeedbackModal = dynamic(() => import("@/components/FeedbackModal"), { ssr: false });
import { isTopicLocked, GUEST_FREE_TOPICS } from "@/lib/subscription";
import { usePremium } from "@/lib/premium";
import { TEMA_LABELS, podtemaLabel, DBExample, Trida } from "@/types";
import { pickMission, snapshotReadiness, MASTERED } from "@/lib/mise";
import HexikParta from "@/components/hexik/HexikParta";
import { odmenaZaOdpoved, odmenaZaKonecTreninku, odmenaZaOdhad, zkontrolujUroven, odmenaZaCombo, MISE_EVENT } from "@/lib/sbirka-trenink";
import { VYCHOZI_COMBO, type StavComba } from "@/lib/combo";
import { UROVEN_EVENT, type OdmenaUrovne } from "@/lib/urovne";
import { nactiSbirku, stavBosse, ZA_BOSSE, XP_ZA_BOSSE, MIN_MS_VYBER } from "@/lib/sbirka";
import { odmenaZaBosse } from "@/lib/sbirka-test";
import { bossTydne } from "@/lib/boss";
import { ODPOVED_EVENT } from "@/lib/sound";
import { getReadiness } from "@/lib/readiness";
import DoporuceniPoTestu, { type DarekSezeni } from "@/components/DoporuceniPoTestu";
import { nactiPlan, type PlanPoTestu } from "@/lib/plan-po-testu";
import { darekZRychlehoTestu, nactiPouzito, zapocitejDarek, zbyva, DAREK_NA_TEMA } from "@/lib/ochutnavka";
import OchutnavkaKonec from "@/components/OchutnavkaKonec";
import { nastavRezim, ukonciRezim, posledniOdpoved } from "@/lib/odpovedi-log";
import { kartaPoNapovede, krystalyPoNapovede } from "@/lib/napovedy";
import { merUdalost } from "@/lib/mereni-hexik";
import { nactiRozpracovany, navazatelny, posliRozpracovany, ulozRozpracovany, zahodNeodeslany } from "@/lib/trenink-zapis";
import { vyberPestre, rozhazTypy } from "@/lib/pestrost";
import {
  klicUrovne, nactiUroven, ulozUroven, novyStav, vyhodnotOdpoved, chciTezsi, zeptatSe, predvybranaUroven,
  naplanuj, naplanujSadu, testovaUloha, type StavUrovne, type Uroven, type Zmena,
} from "@/lib/adaptivni";
import JakTiToJde from "@/components/trenink/JakTiToJde";
import Vysvetleni, { type ZdrojVysvetleni } from "@/components/trenink/Vysvetleni";
import { vysvetleniPro, type Vysvetleni as VysvetleniData } from "@/lib/vysvetleni";
import UrovenTreninku, { ZpravaUrovne, HodnoceniTreninku, type Hodnoceni } from "@/components/trenink/UrovenTreninku";

/** Třída z prohlížeče pro první sestavení sezení (hook se v tu chvíli ještě nemusel načíst). */
function readTridaForSession(): Trida {
  try { return Number(localStorage.getItem("matemax-trida")) === 5 ? 5 : 9; } catch { return 9; }
}

const STREAK_MILESTONES: Record<number, number> = { 7: 50, 14: 100, 30: 200, 60: 350, 100: 500 };
const PROGRESS_MILESTONES: Record<number, number> = { 10: 30, 25: 50, 50: 100, 100: 200, 250: 500, 500: 1000 };

const CARDS_KEY = "matemax-cards";
const DIAG_KEY  = "matemax-diag-results";
/** Délka tréninku (Karel 30. 12. 2026: místo 7 jen 5, na konci jde přidat dalších 5). */
const SESSION_SIZE = 5;
const SESSION_DRAFT_KEY = "matemax-session-draft";

type SessionDraft = {
  sessionIds: string[];
  currentIdx: number;
  correct: number;
  skipped: number;
  wrongAnswers: WrongAnswer[];
  temaFilter: string | null;
  podtemaFilter: string | null;
  /** Dovednost v tématu (src/lib/dovednosti.ts), "testove" = testové příklady. Starší koncepty pole nemají. */
  dovednostFilter?: string | null;
  rezimFilter: "chyby" | "sm2" | null;
  /** Dárkový trénink po testu nanečisto (lib/ochutnavka.ts): bez něj by se Premium příklady po návratu zamkly. */
  darek?: DarekSezeni | null;
};

function saveSessionDraft(draft: SessionDraft) {
  try { localStorage.setItem(SESSION_DRAFT_KEY, JSON.stringify(draft)); } catch { /* ignore */ }
}

function loadSessionDraft(): SessionDraft | null {
  try {
    const raw = localStorage.getItem(SESSION_DRAFT_KEY);
    if (raw) {
      const d = JSON.parse(raw) as SessionDraft;
      // úlohy mezitím mohly být vyřazeny z databáze — rozpracovaná session s neexistující úlohou se zahodí
      if (!d.sessionIds.every((id) => infoPodleId.has(id))) { localStorage.removeItem(SESSION_DRAFT_KEY); return null; }
      return d;
    }
  } catch { /* ignore */ }
  return null;
}

function clearSessionDraft() {
  localStorage.removeItem(SESSION_DRAFT_KEY);
}

function loadCards(): SM2Card[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(CARDS_KEY);
    if (raw) return JSON.parse(raw) as SM2Card[];
  } catch { /* ignore */ }
  return [];
}

function saveCards(cards: SM2Card[]) {
  localStorage.setItem(CARDS_KEY, JSON.stringify(cards));
}

function loadDiagScores(): Record<string, number> {
  try {
    const raw = localStorage.getItem(DIAG_KEY);
    if (!raw) return {};
    const results = JSON.parse(raw) as Record<string, { correct: number; total: number }>;
    const scores: Record<string, number> = {};
    for (const [tema, { correct, total }] of Object.entries(results)) {
      scores[tema] = total > 0 ? correct / total : 1;
    }
    return scores;
  } catch { return {}; }
}

/**
 * Posun připravenosti v hlavním tématu tréninku („25 % → 34 %").
 *
 * Bere téma, kterého bylo v session nejvíc — u mixu jinak není co porovnávat.
 * Vrací null, když snímek chybí nebo se nic nezlepšilo; souhrn pak kartu
 * neukáže (radši nic než „0 % → 0 %").
 */
function computeTopicShift(
  before: Record<string, number> | null,
  practiceTopics: string[]
): { label: string; from: number; to: number } | null {
  if (!before || practiceTopics.length === 0) return null;

  // Nejčastější téma v session
  const counts = new Map<string, number>();
  for (const t of practiceTopics) counts.set(t, (counts.get(t) ?? 0) + 1);
  const main = [...counts.entries()].sort((a, b) => b[1] - a[1])[0][0];

  const from = before[main];
  if (from === undefined) return null;
  const to = getReadiness().topics.find((t) => t.tema === main)?.score;
  if (to === undefined || to <= from) return null;

  return { label: TEMA_LABELS[main] ?? main, from, to };
}

// ── Difficulty-aware progrese (pedagogika sešitu: „začni lehkými, nepřeskakuj
// rovnou na těžké") ──────────────────────────────────────────────────────────
// Vyšší úroveň se v tématu odemkne, až žák tu nižší prokazatelně zvládá.
const UNLOCK_CORRECT = 4;   // kolik správných odpovědí na úrovni odemkne další
// Diagnostika má na téma jen 2 otázky — na odemčení těžké úrovně je to moc
// tenký vzorek (dvě uhodnuté odpovědi nejsou důkaz zvládnutí). Umí proto
// odemknout nejvýš L2, což při 2 otázkách znamená „obě správně" a jen zabrání
// tomu, aby silný žák dostával samé lehké. L3 chce prokázané procvičení.
const DIAG_UNLOCK_L2 = 0.6;

/** Nejvyšší odemčená obtížnost (1–3) pro dané téma podle SM-2 karet + diagnostiky. */
function unlockedMaxLevel(
  tema: string,
  cards: SM2Card[],
  exById: Map<string, DBExample>,
  diagScores: Record<string, number>
): 1 | 2 | 3 {
  const correctAt: Record<number, number> = { 1: 0, 2: 0, 3: 0 };
  for (const c of cards) {
    if (c.lastQuality < 3) continue; // jen prokázané správné odpovědi
    const ex = exById.get(c.exampleId);
    if (!ex || ex.tema !== tema) continue;
    correctAt[ex.obtiznost]++;
  }
  const diag = diagScores[tema] ?? 0;
  let lvl: 1 | 2 | 3 = 1;
  if (correctAt[1] >= UNLOCK_CORRECT || diag >= DIAG_UNLOCK_L2) lvl = 2;
  if (lvl === 2 && correctAt[2] >= UNLOCK_CORRECT) lvl = 3;
  return lvl;
}

const exById = stazeneUlohy;

/** Odemčená úroveň uvnitř výběru úloh (dovednosti): stejná pravidla jako u tématu, počítají se jen úlohy výběru. */
function unlockedLevelInPool(pool: DBExample[], cards: SM2Card[], diag: number): 1 | 2 | 3 {
  const obtiznost = new Map(pool.map((e) => [e.id, e.obtiznost]));
  const vzor = pool[0];
  const correctAt: Record<number, number> = { 1: 0, 2: 0, 3: 0 };
  for (const c of cards) {
    let o = obtiznost.get(c.exampleId);
    // Dřív vyřešené úlohy, které už jsou mimo trénink, se do úrovně počítají dál (ať žákovi neklesne)
    if (o === undefined && vzor && jeMimoTrenink(c.exampleId)) {
      const e = exById().get(c.exampleId);
      if (e && e.tema === vzor.tema && dovednostUlohy(e) === dovednostUlohy(vzor)) o = e.obtiznost;
    }
    if (o !== undefined && c.lastQuality >= 3) correctAt[o]++;
  }
  let lvl: 1 | 2 | 3 = 1;
  if (correctAt[1] >= UNLOCK_CORRECT || diag >= DIAG_UNLOCK_L2) lvl = 2;
  if (lvl === 2 && correctAt[2] >= UNLOCK_CORRECT) lvl = 3;
  return lvl;
}

// ── Přizpůsobivý trénink (src/lib/adaptivni.ts) ─────────────────────────────
// Běží v tréninku jednoho tématu nebo dovednosti. Mix, opakování, chyby, testové příklady, podtéma,
// boss a plán po testu zůstávají jako dřív.
function jeAdaptivni(tema?: string | null, rezim?: string | null, dovednost?: string | null, podtema?: string | null): tema is string {
  return !!tema && !rezim && !podtema && dovednost !== TESTOVE;
}

/** Téma určuje třídu samo (p5_ = 5. třída). */
const tridaTematu = (tema: string): Trida => (tema.startsWith("p5_") ? 5 : 9);

/** Úlohy, ze kterých přizpůsobivý trénink vybírá (bez testových, ty přijdou až po zvládnutí nejvyšší úrovně). */
function poolAdaptivni(tema: string, dovednost: string | null | undefined, guestOnly: boolean): DBExample[] {
  const zaklad = ulohyTridy(tridaTematu(tema));
  let pool = zaklad.filter((ex) => ex.tema === tema && dovednostUlohy(ex) !== TESTOVE);
  if (dovednost) pool = pool.filter((ex) => dovednostUlohy(ex) === dovednost);
  if (guestOnly) pool = pool.filter((ex) => GUEST_FREE_TOPICS.has(ex.tema));
  return pool;
}

function testoveTematu(tema: string): DBExample[] {
  return ulohyTridy(tridaTematu(tema)).filter((ex) => ex.tema === tema && dovednostUlohy(ex) === TESTOVE);
}

function odpovezenoVPoolu(pool: DBExample[], cards: SM2Card[]): boolean {
  const ids = new Set(pool.map((e) => e.id));
  return cards.some((c) => ids.has(c.exampleId) && c.lastQuality >= 0);
}

/** Uložená úroveň, jinak odvozená ze zvládnutých úloh a diagnostiky (stejná pravidla jako dřív). */
function vychoziStav(tema: string, dovednost: string | null | undefined, pool: DBExample[], cards: SM2Card[]): StavUrovne {
  const ulozena = nactiUroven(klicUrovne(tema, dovednost));
  if (ulozena) return ulozena;
  const diag = loadDiagScores();
  const u: Uroven = dovednost ? unlockedLevelInPool(pool, cards, diag[tema] ?? 0) : unlockedMaxLevel(tema, cards, exById(), diag);
  return novyStav(u, "karty");
}

function buildSession(
  cards: SM2Card[],
  temaFilter?: string | null,
  rezim?: "chyby" | "sm2" | null,
  guestOnly = false,
  podtemaFilter?: string | null,
  trida: Trida = 9,
  dovednostFilter?: string | null,
  startUroven?: Uroven,
  /** Rozřazení („Nevím, vyzkoušej mě“) začíná rovnou na své úrovni, jinak je první úloha lehčí. */
  rozrazeni = false
): string[] {
  if (jeAdaptivni(temaFilter, rezim, dovednostFilter, podtemaFilter)) {
    const poolA = poolAdaptivni(temaFilter, dovednostFilter, guestOnly);
    if (poolA.length > 0) {
      const u = startUroven ?? vychoziStav(temaFilter, dovednostFilter, poolA, cards).u;
      const karty = new Map(cards.map((c) => [c.exampleId, c]));
      return (rozrazeni ? naplanuj(poolA, u, [], SESSION_SIZE, karty) : naplanujSadu(poolA, u, SESSION_SIZE, karty)).map((ex) => ex.id);
    }
  }
  // Základ losování: téma určuje třídu samo (p5_ = 5. třída); bez tématu rozhoduje třída žáka.
  const zaklad = ulohyTridy(temaFilter ? tridaTematu(temaFilter) : trida);
  let pool = temaFilter ? zaklad.filter((ex) => ex.tema === temaFilter) : zaklad;
  if (podtemaFilter) pool = pool.filter((ex) => ex.podtema === podtemaFilter);
  if (dovednostFilter) pool = pool.filter((ex) => dovednostUlohy(ex) === dovednostFilter);
  if (guestOnly) pool = pool.filter((ex) => GUEST_FREE_TOPICS.has(ex.tema));

  // SM-2 review mode: only due cards, sorted most-overdue first
  if (rezim === "sm2") {
    const poolIds = new Set(pool.map((ex) => ex.id));
    const dueCards = cards
      .filter((c) => isDue(c) && poolIds.has(c.exampleId))
      .sort((a, b) => a.nextReview - b.nextReview)
      .slice(0, SESSION_SIZE);
    return dueCards.map((c) => c.exampleId);
  }

  // "Opakovat chyby" mode: only examples with poor last quality
  if (rezim === "chyby") {
    const badIds = new Set(
      cards
        .filter((c) => c.repetitions > 0 && c.lastQuality <= 2)
        .map((c) => c.exampleId)
    );
    const mistakePool = pool.filter((ex) => badIds.has(ex.id));
    if (mistakePool.length === 0) return [];
    return vyberPestre([...mistakePool].sort(() => Math.random() - 0.5), SESSION_SIZE).map((ex) => ex.id);
  }

  const cardMap = new Map(cards.map((c) => [c.exampleId, c]));
  const diagScores = loadDiagScores();
  const exById = stazeneUlohy();

  // Odemčená obtížnost per téma — počítá se jednou na téma
  const levelCache = new Map<string, 1 | 2 | 3>();
  const maxLevel = (tema: string): 1 | 2 | 3 => {
    let v = levelCache.get(tema);
    if (v === undefined) { v = unlockedMaxLevel(tema, cards, exById, diagScores); levelCache.set(tema, v); }
    return v;
  };

  // Ramp: session se řadí od nejlehčích po nejtěžší (postupné zahřátí)
  const rampSort = (ids: string[]): string[] =>
    [...ids].sort((a, b) => (exById.get(a)?.obtiznost ?? 1) - (exById.get(b)?.obtiznost ?? 1));

  const due = pool.filter((ex) => {
    const card = cardMap.get(ex.id);
    return !card || isDue(card);
  });

  if (due.length === 0) {
    const poolIdsFb = new Set(pool.map((ex) => ex.id));
    const fallback = cards.filter((c) => poolIdsFb.has(c.exampleId));
    const ids = fallback
      .sort((a, b) => a.nextReview - b.nextReview)
      .slice(0, SESSION_SIZE)
      .map((c) => c.exampleId);
    return rampSort(ids);
  }

  // Gating: neukazuj příklad nad odemčenou úrovní tématu. Pokud by tím zbylo
  // málo příkladů (nové téma bez L1 v poolu apod.), gating pro jistotu vypneme.
  let workingPool: DBExample[];
  if (dovednostFilter === TESTOVE) {
    // Testové příklady jsou všechny na úrovni přijímaček, úrovně se v nich nehlídají.
    workingPool = due;
  } else if (dovednostFilter) {
    // Dovednost: úroveň podle zvládnutých příkladů právě v ní. Když je na odemčené úrovni příkladů málo,
    // doplní se nejlehčí z vyšší úrovně (u celého tématu se gating při malém výběru vypne a začátečník by dostal i těžké).
    const lvl = unlockedLevelInPool(pool, cards, diagScores[temaFilter ?? ""] ?? 0);
    const gatedD = due.filter((ex) => ex.obtiznost <= lvl);
    const doplnek = due.filter((ex) => ex.obtiznost > lvl).sort((a, b) => a.obtiznost - b.obtiznost);
    workingPool = gatedD.length >= SESSION_SIZE ? gatedD : [...gatedD, ...doplnek.slice(0, SESSION_SIZE - gatedD.length)];
  } else {
    const gated = due.filter((ex) => ex.obtiznost <= maxLevel(ex.tema));
    workingPool = gated.length >= Math.min(SESSION_SIZE, due.length) ? gated : due;
  }

  // Výběr řídí slabina tématu (diagnostika); obtížnost řeší gating + ramp výše.
  // Odemčená úroveň má přednost: dřív se vybíralo náhodně napříč všemi odemčenými úrovněmi, takže
  // žák s odemčeným L3 dostával z většiny lehké (u zlomků 72 % L1+L2) a těžké se ještě řadily na konec.
  // Bonus je malý oproti rozdílu mezi tématy (diagScore), jen posouvá výběr uvnitř tématu k těžší úrovni:
  // vyjde zhruba polovina z nejvyšší odemčené úrovně, zbytek z té pod ní.
  const scored = workingPool.map((ex) => {
    const diagScore = diagScores[ex.tema] ?? 1;
    const top = maxLevel(ex.tema);
    const levelBonus = ex.obtiznost === top ? 0.015 : ex.obtiznost === top - 1 ? 0.007 : 0;
    const jitter = Math.random() * 0.1 - levelBonus;
    return { ex, sort: diagScore + jitter };
  });
  scored.sort((a, b) => a.sort - b.sort);
  // Pestrost: nejvýš 2 úlohy stejného typu a nikdy dvě stejné za sebou (src/lib/pestrost.ts)
  const chosen = vyberPestre(scored.map((s) => s.ex), SESSION_SIZE).map((ex) => ex.id);
  return rozhazTypy(rampSort(chosen).map((id) => exById.get(id)!)).map((ex) => ex.id);
}

function enqueueBadges(
  newBadgeIds: string[],
  setQueue: React.Dispatch<React.SetStateAction<string[]>>
) {
  if (newBadgeIds.length > 0) {
    setQueue((q) => [...q, ...newBadgeIds]);
  }
}

function TreningPageInner() {
  const searchParams = useSearchParams();
  const router       = useRouter();
  // Starší odkazy (e-maily, Vyhodnocení testů) vedou i na dovednosti, které dnes jsou jinde, např. vyrazy + mocniny
  const kdeUrl      = searchParams.get("tema") && searchParams.get("dovednost") ? kdeCvicit(searchParams.get("tema")!, searchParams.get("dovednost")!) : null;
  const urlTema     = kdeUrl?.tema ?? searchParams.get("tema");
  const urlPodtema  = searchParams.get("podtema");
  const urlDovednost = kdeUrl ? (kdeUrl.dovednosti.length === 1 ? kdeUrl.dovednosti[0] : null) : searchParams.get("dovednost");
  // ?vyber=zlomky otevře výběr dovedností v tématu (odkazy z domovské stránky)
  const urlVyber    = searchParams.get("vyber");
  const urlRezim    = searchParams.get("rezim") as "chyby" | "sm2" | null;
  // ?doporuceni=<data>.<podpis> = doporučení po testu nanečisto z appky Vyhodnocení testů, ?plan=1 = uložený plán
  const urlDoporuceni = searchParams.get("doporuceni");
  const urlPlan       = searchParams.get("plan") === "1";
  // ?plan=1&start=geometrie = rovnou příklady z tématu plánu, které je na řadě (Domov)
  const urlStart      = searchParams.get("start");
  // ?tema=uhly&darek=test10 = 10 příkladů zdarma z Premium tématu, kde chyběly body v testu na 10 minut
  const urlDarek      = searchParams.get("darek") === "test10" && !!urlTema;
  const [darekVyrizen, setDarekVyrizen] = useState(!urlDarek);
  // ?boss=1 = Boss týdne ze Sbírky: jedna těžká úloha, jeden pokus za týden
  const urlBoss       = searchParams.get("boss") === "1";
  useEffect(() => { if (urlBoss) merFunkci("boss"); }, [urlBoss]);
  const bossIdRef     = useRef<string | null>(null);
  const [bossVysledek, setBossVysledek] = useState<{ vyhra: boolean; krystaly: number } | "uz" | null>(null);
  const bossHotovoRef = useRef(false);
  // Úvodní obrazovka bosse (dřív ji měl starý boss na konci tréninku tématu, teď patří Bossovi týdne)
  const [bossZacal, setBossZacal] = useState(false);

  const [cards, setCards]           = useState<SM2Card[]>([]);
  const [sessionIds, setSessionIds] = useState<string[]>([]);
  const [currentIdx, setCurrentIdx] = useState(0);
  const [correct, setCorrect]       = useState(0);
  const [skipped, setSkipped]       = useState(0);
  const [done, setDone]             = useState(false);
  const [hydrated, setHydrated]     = useState(false);
  const [diagScores, setDiagScores] = useState<Record<string, number>>({});
  const [temaFilter, setTemaFilter]     = useState<string | null>(urlTema);
  const [podtemaFilter, setPodtemaFilter] = useState<string | null>(urlPodtema);
  const [dovednostFilter, setDovednostFilter] = useState<string | null>(urlDovednost);
  const [vybraneTema, setVybraneTema] = useState<string | null>(urlVyber);
  const [rezimFilter, setRezimFilter]   = useState<"chyby" | "sm2" | null>(urlRezim);
  // Log odpovědí: každá nová sada úloh = nová sada v logu, režim podle toho, co žák trénuje
  // Klíč = první úloha: přizpůsobivý trénink při změně úrovně vymění zbývající úlohy, ale sada je pořád stejná
  // (do 13. 12. 2026 se tím jedna sada v logu rozpadla na několik krátkých a admin ukazoval samé nedokončené).
  const sadaKlic = sessionIds[0] ?? "";
  useEffect(() => {
    if (!sadaKlic || done) return;
    nastavRezim(urlBoss ? "boss" : rezimFilter === "chyby" ? "chyby" : rezimFilter === "sm2" ? "opakovani" : "trenink");
  }, [sadaKlic, rezimFilter, urlBoss, done]);
  useEffect(() => () => ukonciRezim(), []);
  const [wrongAnswers, setWrongAnswers] = useState<WrongAnswer[]>([]);
  const [streakMilestone, setStreakMilestone] = useState<{ streak: number; xpBonus: number } | null>(null);
  const [progressMilestone, setProgressMilestone] = useState<{ count: number; xpBonus: number } | null>(null);
  const [isGuest, setIsGuest]       = useState<boolean | null>(null);
  const [freezeUsedToday, setFreezeUsedToday] = useState(false);
  const [doporuceniNeplatne, setDoporuceniNeplatne] = useState(false);
  const [planPoTestu, setPlanPoTestu] = useState<PlanPoTestu | null>(null);
  // Dárek po testu: Premium témata, která smí tento trénink ukázat, a kolik z 10 je vyčerpáno
  const [darek, setDarek] = useState<DarekSezeni | null>(null);
  const oznacNeplatne = useCallback(() => setDoporuceniNeplatne(true), []);

  useEffect(() => {
    if (!urlPlan) return;
    let zruseno = false;
    (async () => {
      const uid = supabase ? (await supabase.auth.getSession()).data.session?.user.id ?? null : null;
      const p = await nactiPlan(uid);
      if (!zruseno) { if (p) setPlanPoTestu(p); else setDoporuceniNeplatne(true); }
    })();
    return () => { zruseno = true; };
  }, [urlPlan]);

  const { isPremium, loading: premiumNacita } = usePremium();
  const { trida } = useTrida();

  // Boss týdne žáka s Premium je ze všech témat: po načtení Premium (ještě před soubojem) ho vyměnit
  useEffect(() => {
    if (!urlBoss || bossZacal || premiumNacita || !isPremium || !bossIdRef.current) return;
    const boss = bossTydne(readTridaForSession(), localDateStr(), true);
    if (boss && boss.id !== bossIdRef.current) { bossIdRef.current = boss.id; setSessionIds([boss.id]); }
  }, [urlBoss, bossZacal, premiumNacita, isPremium, sessionIds]);

  // Gamification
  const [xp, setXp]                     = useState(0);
  const [gamState, setGamState]         = useState<GamificationState | null>(null);
  const [badgeQueue, setBadgeQueue]     = useState<string[]>([]);
  const [showFirstSession, setShowFirstSession] = useState(false);
  // Nové XP úrovně v tomto tréninku: oslava až na konci, během příkladů nic nevyskakuje
  const [noveUrovne, setNoveUrovne]     = useState<OdmenaUrovne[]>([]);
  const [urovneVidel, setUrovneVidel]   = useState(false);
  const [showFeedback, setShowFeedback] = useState(false);
  const sessionStartRef                 = useRef(new Date());
  // Odpovědi tohoto tréninku po tématech (souhrn do tabulky procvicovani, viz lib/vysledky.ts)
  const odpovediRef                     = useRef<{ tema: string; dovednost?: string; ok: boolean }[]>([]);
  // Průběžný zápis (lib/trenink-zapis.ts): účet a začátek sady, pod kterým se zapisuje i nedokončený trénink
  const uidRef                          = useRef<string | null>(null);
  const kdyRef                          = useRef<string>("");
  // Admin „Jak se učí“: odchod z tréninku před koncem sady (po kolika úlohách a s jakou úspěšností)
  const odchodRef                       = useRef({ hotovo: false, celkem: 0, tema: null as string | null, dovednost: null as string | null });
  useEffect(() => { odchodRef.current = { hotovo: done, celkem: sessionIds.length, tema: temaFilter ?? null, dovednost: dovednostFilter ?? null }; });
  useEffect(() => {
    let zapsano = false;
    const odejdi = () => {
      const o = odchodRef.current, odp = odpovediRef.current;
      if (zapsano || o.hotovo || !odp.length) return;
      zapsano = true;
      merUdalost("trenink_odchod", { odpovedi: odp.length, celkem: o.celkem, spravne: odp.filter((x) => x.ok).length, tema: o.tema, dovednost: o.dovednost });
    };
    // Zhasnutý telefon nebo přepnutí appky: na mobilu často poslední šance, kdy se dá něco odeslat
    const zapis = () => { if (document.hidden) void posliRozpracovany(); };
    window.addEventListener("pagehide", odejdi);
    document.addEventListener("visibilitychange", zapis);
    return () => { window.removeEventListener("pagehide", odejdi); document.removeEventListener("visibilitychange", zapis); odejdi(); void posliRozpracovany(); };
  }, []);
  // Analytika obsahu (admin → Obsah: které úlohy dělají problém): [id úlohy, 1 správně / 0 špatně / 2 přeskočeno]
  const ulohyRef                        = useRef<[string, 0 | 1 | 2][]>([]);
  // Snímek připravenosti před tréninkem — pro posun „před → po" v souhrnu
  const readinessBeforeRef              = useRef<Record<string, number> | null>(null);
  const misePocetRef                    = useRef(0);
  // Mise splněné během tréninku (ohlašuje je Sbírka událostí) pro souhrn na konci
  useEffect(() => {
    const naMise = (e: Event) => { misePocetRef.current += (e as CustomEvent<{ ids: string[] }>).detail?.ids?.length ?? 0; };
    window.addEventListener(MISE_EVENT, naMise);
    const naUroven = (e: Event) => {
      const u = (e as CustomEvent<{ urovne: OdmenaUrovne[] }>).detail?.urovne ?? [];
      if (u.length) setNoveUrovne((prev) => [...prev, ...u]);
    };
    window.addEventListener(UROVEN_EVENT, naUroven);
    return () => { window.removeEventListener(MISE_EVENT, naMise); window.removeEventListener(UROVEN_EVENT, naUroven); };
  }, []);
  const consecutiveCorrectRef           = useRef(0);
  // Sbírka: kdy se karta ukázala a za jak dlouho žák odpověděl (tip naslepo nedá krystal), krystaly za trénink
  const kartaStartRef                   = useRef(0);
  const vyhodnocenoMsRef                = useRef<number | null>(null);
  const krystalySezeniRef               = useRef(0);
  const odhadZakladRef                  = useRef(false);
  /** Combo: správně za sebou v tomto tréninku (lib/combo.ts). */
  const comboRef                        = useRef<StavComba>(VYCHOZI_COMBO);
  const [odmenaKonec, setOdmenaKonec]   = useState<{ krystaly: number; denni: boolean; zlata: boolean; doporuceni: boolean; mise: number } | null>(null);

  // Přizpůsobivý trénink: úroveň dovednosti, zpráva o změně, otázka „Jak ti to jde?“ (src/lib/adaptivni.ts)
  const adaptivni = jeAdaptivni(temaFilter, rezimFilter, dovednostFilter, podtemaFilter) && !urlBoss && !darek;
  const klicU = adaptivni && temaFilter ? klicUrovne(temaFilter, dovednostFilter) : null;
  const [uroven, setUroven]             = useState<StavUrovne | null>(null);
  /** Úroveň na začátku tréninku (na konci se ukáže posun „Lehká → Střední“). */
  const [urovenOd, setUrovenOd]         = useState<Uroven | null>(null);
  /** Pro jakou dovednost je úroveň načtená (při změně se načte znovu, už při vykreslení, ne v efektu). */
  const [urovenPro, setUrovenPro]       = useState<string | null>(null);
  const [zpravaU, setZpravaU]           = useState<{ zmena: Exclude<Zmena, null>; u: Uroven; rucne?: boolean } | null>(null);
  const [volbaU, setVolbaU]             = useState<"ptat" | "zmenit" | null>(null);
  /** Otevřené vysvětlení od Hexíka (src/lib/vysvetleni.ts) a odkud se otevřelo. */
  const [vysvetleni, setVysvetleni]     = useState<{ data: VysvetleniData; zdroj: ZdrojVysvetleni } | null>(null);
  const maSadu = sessionIds.length > 0;
  const nacistPro = klicU && temaFilter && maSadu && isGuest !== null ? klicU : null;
  if (nacistPro !== urovenPro) {
    setUrovenPro(nacistPro);
    if (!nacistPro || !temaFilter) { setUroven(null); setUrovenOd(null); }
    else {
      const pool = poolAdaptivni(temaFilter, dovednostFilter, !!isGuest);
      const stav = vychoziStav(temaFilter, dovednostFilter, pool, cards);
      setUroven(stav);
      setUrovenOd(stav.u);
      setZpravaU(null);
      if (currentIdx === 0 && zeptatSe(nactiUroven(nacistPro), odpovezenoVPoolu(pool, cards))) setVolbaU("ptat");
    }
  }

  /** Zbytek sady (za aktuální úlohou) znovu na úrovni u; testová = první z nich je úloha z přijímaček. */
  function preplanuj(u: Uroven, testova: boolean): string[] {
    if (!temaFilter) return sessionIds;
    const hotove = sessionIds.slice(0, currentIdx + 1).map((id) => exById().get(id)).filter((e): e is DBExample => !!e);
    const zbyva = sessionIds.length - hotove.length;
    if (zbyva <= 0) return sessionIds;
    const pool = poolAdaptivni(temaFilter, dovednostFilter, !!isGuest);
    const dalsi: DBExample[] = [];
    if (testova && !isGuest) { const t = testovaUloha(testoveTematu(temaFilter), hotove); if (t) dalsi.push(t); }
    dalsi.push(...naplanuj(pool, u, [...hotove, ...dalsi], zbyva - dalsi.length, new Map(cards.map((c) => [c.exampleId, c]))));
    if (dalsi.length < zbyva) return sessionIds;
    const ids = [...hotove.map((e) => e.id), ...dalsi.map((e) => e.id)];
    setSessionIds(ids);
    return ids;
  }

  /** Po odpovědi: nová úroveň podle rychlosti a správnosti; při změně se přeplánuje zbytek sady. Vrací sadu, se kterou se pokračuje. */
  function prizpusob(exId: string, wasCorrect: boolean, preskoceno: boolean): string[] {
    if (!klicU || !uroven) return sessionIds;
    const ex = exById().get(exId);
    if (!ex) return sessionIds;
    const po = posledniOdpoved(exId);
    const { stav, zmena } = vyhodnotOdpoved(uroven, {
      napoprve: preskoceno ? null : po ? po.napoprve : wasCorrect,
      preskoceno: preskoceno || !!po?.preskoceno,
      napoveda: po?.napoveda,
      napovedaUroven: po?.napovedaUroven,
      ms: vyhodnocenoMsRef.current,
      ocekavanoMs: ex.cas_sekund ? ex.cas_sekund * 1000 : null,
    });
    ulozUroven(klicU, stav);
    if (zmena) merUdalost("uroven_zmena", { tema: temaFilter ?? null, dovednost: dovednostFilter ?? null, od: uroven.u, do: stav.u, zmena, zdroj: "algoritmus" });
    setUroven(stav);
    setZpravaU(zmena ? { zmena, u: stav.u } : null);
    return zmena ? preplanuj(stav.u, zmena === "testova") : sessionIds;
  }

  function zvolUroven(v: Uroven | "zkouska") {
    if (!klicU || !temaFilter) return;
    const stav = v === "zkouska" ? novyStav(2, "zkouska") : novyStav(v, "volba");
    ulozUroven(klicU, stav);
    setUroven(stav);
    const naZacatku = volbaU === "ptat" || (currentIdx === 0 && odpovediRef.current.length === 0);
    if (naZacatku) {
      setUrovenOd(stav.u);
      clearSessionDraft();
      const ids = buildSession(cards, temaFilter, null, !!isGuest, null, trida, dovednostFilter, stav.u, v === "zkouska");
      setSessionIds(ids);
      // Začínám: Hexík nejdřív vysvětlí, o co jde (když k dovednosti vysvětlení máme)
      if (stav.u === 0) {
        const prvni = exById().get(ids[0]);
        const v = vysvetleniPro(temaFilter, dovednostFilter ?? (prvni ? dovednostUlohy(prvni) : null));
        if (v) setVysvetleni({ data: v, zdroj: "zacinam" });
      }
    } else {
      setZpravaU(null);
      preplanuj(stav.u, false);
    }
    setVolbaU(null);
  }

  const nazevU = temaFilter ? (dovednostFilter ? nazevDovednosti(temaFilter, dovednostFilter) : undefined) ?? TEMA_LABELS[temaFilter] ?? temaFilter : "";

  function hodnotTrenink(h: Hodnoceni) {
    const vlastnosti = { hodnoceni: h, tema: temaFilter, dovednost: dovednostFilter ?? null, uroven_od: urovenOd, uroven_do: uroven?.u ?? null, trida, spravne: correct, celkem: sessionIds.length - skipped };
    if (supabase) void supabase.auth.getSession().then(({ data }) => { if (data.session) void trackEvent(data.session.user.id, "training_rated", vlastnosti); });
    // „Lehké“ = příště o úroveň výš
    if (h === "lehke" && klicU && uroven && uroven.u < 3) {
      const s = chciTezsi(uroven); ulozUroven(klicU, s); setUroven(s);
      merUdalost("uroven_zmena", { tema: temaFilter ?? null, dovednost: dovednostFilter ?? null, od: uroven.u, do: s.u, zmena: "nahoru", zdroj: "hodnoceni" });
    }
  }

  function chciTezsiUlohy() {
    if (!klicU || !uroven) return;
    const stav = chciTezsi(uroven);
    ulozUroven(klicU, stav);
    merUdalost("uroven_zmena", { tema: temaFilter ?? null, dovednost: dovednostFilter ?? null, od: uroven.u, do: stav.u, zmena: "nahoru", zdroj: "chci_tezsi" });
    setUroven(stav);
    setZpravaU({ zmena: "nahoru", u: stav.u, rucne: true });
    preplanuj(stav.u, false);
  }

  useEffect(() => {
    kartaStartRef.current = Date.now();
    vyhodnocenoMsRef.current = null;
  }, [currentIdx, sessionIds]);

  // Nový trénink = combo od nuly
  useEffect(() => { comboRef.current = VYCHOZI_COMBO; }, [sessionIds]);

  useEffect(() => {
    const naOdpoved = () => {
      if (vyhodnocenoMsRef.current === null) vyhodnocenoMsRef.current = Date.now() - kartaStartRef.current;
    };
    window.addEventListener(ODPOVED_EVENT, naOdpoved);
    return () => window.removeEventListener(ODPOVED_EVENT, naOdpoved);
  }, []);

  useEffect(() => {
    setTemaFilter(urlTema);
    setRezimFilter(urlRezim);
    const loaded = loadCards();
    setCards(loaded);
    setDiagScores(loadDiagScores());

    const todayStr = localDateStr();
    setFreezeUsedToday(localStorage.getItem("matemax-freeze-used") === todayStr);

    const p = loadProgress();
    setXp(p.xp);

    const g = loadGamification();
    setGamState(g);

    // Session-start badge checks
    const startBadges = checkBadgesOnSessionStart(g, sessionStartRef.current);
    if (startBadges.length > 0) {
      const updated: GamificationState = {
        ...g,
        earnedBadges: [...g.earnedBadges, ...startBadges],
        weekendDaysSeen: [
          ...new Set([...g.weekendDaysSeen, sessionStartRef.current.getDay()]),
        ],
        lastSessionDate: localDateStr(),
      };
      let extraXP = 0;
      for (const id of startBadges) extraXP += getBadgeConfig(id)?.xp_reward ?? 0;
      saveGamification(updated);
      setGamState(updated);
      if (extraXP > 0) {
        const progress = loadProgress();
        const newP = recordActivity(progress, false, extraXP);
        saveProgress(newP);
        setXp(newP.xp);
      }
      enqueueBadges(startBadges, setBadgeQueue);
    }

    // Auth check gates session building (guest vs. logged-in pool)
    const finish = (guest: boolean) => {
      setIsGuest(guest);

      // Try to restore a previously saved session draft
      const draft = loadSessionDraft();
      const rozprac = navazatelny(nactiRozpracovany(), uidRef.current);
      if (
        draft &&
        !urlDoporuceni && !urlPlan && !urlBoss && (!urlDarek || !!draft.darek) &&
        draft.temaFilter === urlTema &&
        (draft.podtemaFilter ?? null) === urlPodtema &&
        (draft.dovednostFilter ?? null) === urlDovednost &&
        draft.rezimFilter === urlRezim &&
        draft.sessionIds.length > 0
      ) {
        setSessionIds(draft.sessionIds);
        setCurrentIdx(draft.currentIdx);
        setCorrect(draft.correct);
        setSkipped(draft.skipped);
        setWrongAnswers(draft.wrongAnswers);
        if (draft.darek) setDarek(draft.darek);
        // Pokračuje dnešní sada: odpovědi z první části se zapíšou do stejného řádku, čas běží bez pauzy
        if (rozprac) {
          odpovediRef.current = [...rozprac.odpovedi];
          kdyRef.current = rozprac.kdy;
          sessionStartRef.current = new Date(Date.now() - rozprac.sekund * 1000);
        }
      } else if (urlBoss) {
        // Premium se načítá zvlášť: tady bezpečně ze zdarma témat, po načtení Premium se boss případně vymění (efekt níže)
        const boss = bossTydne(readTridaForSession(), localDateStr(), false);
        if (boss) { bossIdRef.current = boss.id; setSessionIds([boss.id]); }
      } else if (urlDarek) {
        // sadu sestaví efekt níže, až bude vědět, jestli má žák Premium a kolik z dárku zbývá
      } else if (guest ? !!urlTema : !!(urlTema || urlRezim || urlPodtema)) {
        setSessionIds(buildSession(loaded, urlTema, urlRezim, guest, urlPodtema, readTridaForSession(), urlDovednost));
      }
      setHydrated(true);
    };

    if (supabase) {
      supabase.auth.getSession().then(({ data }) => { uidRef.current = data.session?.user.id ?? null; finish(!data.session); });
    } else {
      finish(true);
    }
  }, []);

  // Dárek po testu na 10 minut: žák bez Premium dostane z tématu jednou 10 příkladů, ostatní běžný trénink tématu
  useEffect(() => {
    if (darekVyrizen || !hydrated || premiumNacita || isGuest === null || !urlTema) return;
    let zruseno = false;
    const d = darekZRychlehoTestu(trida, urlTema);
    const patri = !isGuest && isTopicLocked(urlTema, isPremium);
    void (patri ? nactiPouzito(d) : Promise.resolve(null)).then((pouzito) => {
      if (zruseno) return;
      if (sessionIds.length === 0) {
        const ids = buildSession(cards, urlTema, null, isGuest, null, trida);
        const zb = pouzito ? zbyva(pouzito, urlTema) : 0;
        if (pouzito && zb > 0) setDarek({ ...d, pouzito, navrat: `/trenink?tema=${urlTema}&darek=test10` });
        setSessionIds(zb > 0 ? ids.slice(0, zb) : ids);
      }
      setDarekVyrizen(true);
    });
    return () => { zruseno = true; };
  }, [darekVyrizen, hydrated, premiumNacita, isGuest, isPremium, urlTema, trida, sessionIds.length, cards]);

  useEffect(() => {
    if (sessionIds.length > 0 && !odhadZakladRef.current) {
      odhadZakladRef.current = true;
      odmenaZaOdhad(trida);
    }
  }, [sessionIds, trida]);

  // Supabase sync when session ends + first session detection
  useEffect(() => {
    if (!done || !gamState) return;
    // Skipped examples get no XP, only answered (wrong) examples get 1 XP
    const answered = sessionIds.length - skipped;
    const xpEarned = correct * 10 + (answered - correct) * 1;

    // Save session to localStorage history
    const practiceTopics = [...new Set(
      sessionIds.map((id) => infoPodleId.get(id)?.tema ?? "").filter(Boolean)
    )];
    localSaveSession({
      date: localDateStr(),
      temas: practiceTopics,
      correct,
      total: answered,
      xp: xpEarned,
    });

    // Session complete — clear draft
    clearSessionDraft();

    // Sbírka: dokončený trénink (krystaly jednou denně, denní a zlatá truhla, rekord odhadu)
    const odm = odmenaZaKonecTreninku(trida, answered, { pred: readinessBeforeRef.current, po: snapshotReadiness(), prah: MASTERED });
    setOdmenaKonec({ krystaly: krystalySezeniRef.current + odm.krystaly + odm.odhad, denni: odm.denniNove, zlata: odm.zlataNove, doporuceni: odm.doporuceni, mise: misePocetRef.current });
    if (misePocetRef.current > 0) merFunkci("mise");

    // Feedback after 5th session (once per account)
    try {
      if (!localStorage.getItem("matemax-feedback-given")) {
        const prev = parseInt(localStorage.getItem("matemax-session-count") ?? "0", 10);
        const next = prev + 1;
        localStorage.setItem("matemax-session-count", String(next));
        if (next >= 5) setShowFeedback(true);
      }
    } catch { /* ignore */ }

    if (!supabase) return;

    // Analytika (fire-and-forget). Loops se nepoužívá (Karel 4. 12. 2026), nic se mu neposílá.
    supabase.auth.getSession().then(({ data }) => {
      if (data.session) {
        const accuracy = answered > 0 ? Math.round((correct / answered) * 100) : 0;
        const u = ulohyRef.current.slice(0, 80);
        ulohyRef.current = [];
        trackEvent(data.session.user.id, "training_completed", {
          correct, total: answered, accuracy, topics: practiceTopics, u,
          // Přizpůsobivý trénink: z jaké úrovně na jakou se žák posunul
          ...(adaptivni && urovenOd !== null && uroven ? { uroven_od: urovenOd, uroven_do: uroven.u, dovednost: dovednostFilter ?? null } : {}),
        }).catch(() => {});
      }
    });

    // First session check (localStorage flag)
    const isFirstSession = !localStorage.getItem("matemax-first-session-done");
    zapocitejTrenink(!isFirstSession); // nabídka připomínek po druhém tréninku
    if (isFirstSession) {
      localStorage.setItem("matemax-first-session-done", "1");
      setShowFirstSession(true);
    }

    supabase.auth.getSession().then(async ({ data }) => {
      if (!data.session) return;
      const uid = data.session.user.id;
      const p = loadProgress();
      try {
        const odpovedi = odpovediRef.current;
        odpovediRef.current = [];
        kdyRef.current = "";
        // Když průběžný zápis selže a nic z této sady na serveru není, zapíše se postaru; částečně zapsaná se doplní příště
        if (!(await posliRozpracovany(true)) && zahodNeodeslany()) {
          await remoteLogSession({ user_id: uid, date: localDateStr(), xp_earned: xpEarned, correct, total: answered });
          await remoteLogProcvicovani(uid, odpovedi, sessionStartRef.current);
        }
        const level = getLevelFromXP(p.xp);
        await remoteSyncXP(uid, p.xp, level.key, p.freezeCount ?? 0, p.streak ?? 0);
        await remoteSyncBadges(uid, gamState.earnedBadges);
        // Záloha gamifikace — hlavně topicStats, bez nich je po odhlášení
        // připravenost i mapa učení na nule (nález #17)
        await remoteSyncGamification(uid, gamState);

        // Sync SM2 cards pro tuto session (rodičovský dashboard z nich čte téma breakdown)
        const sessionSet = new Set(sessionIds);
        for (const card of cards) {
          if (sessionSet.has(card.exampleId)) {
            remoteSaveSM2Card({
              user_id: uid,
              example_id: card.exampleId,
              interval: card.interval,
              ease: card.easeFactor,
              next_review: card.nextReview,
              repetitions: card.repetitions,
              last_quality: card.lastQuality,
            });
          }
        }

        // Onboarding: první session dokončena
        if (isFirstSession && supabase) {
          const { error: onbErr } = await supabase
            .from("user_onboarding")
            .upsert(
              {
                user_id: uid,
                current_state: "first_session_completed",
                first_session_completed_at: new Date().toISOString(),
              },
              { onConflict: "user_id" }
            );
          reportDbError("user_onboarding.first_session", onbErr);
        }
      } catch {
        // Sync failure is non-critical — data is already saved locally
      }
    });
  }, [done]); // eslint-disable-line react-hooks/exhaustive-deps

  const handleResult = useCallback(
    (wasCorrect: boolean, userAnswer = "") => {
      if (!gamState) return;

      // Připravenost PŘED první odpovědí — jinak už bude přepsaná uložením
      // a nešlo by ukázat posun „25 % → 34 %" na konci tréninku.
      if (!readinessBeforeRef.current) readinessBeforeRef.current = snapshotReadiness();

      const exId = sessionIds[currentIdx];
      const example = ulohaPodleId(exId);
      if (example) odpovediRef.current.push({ tema: example.tema, ...(example.dovednost ? { dovednost: example.dovednost } : {}), ok: wasCorrect });
      if (example && uidRef.current) {
        if (!kdyRef.current) kdyRef.current = new Date().toISOString();
        ulozRozpracovany({ uid: uidRef.current, kdy: kdyRef.current, sekund: Math.round((Date.now() - sessionStartRef.current.getTime()) / 1000), odpovedi: odpovediRef.current });
      }
      if (exId) ulohyRef.current.push([exId, wasCorrect ? 1 : 0]);
      // Dárek po testu: každá odeslaná odpověď na dárkový příklad se počítá (přeskočení ne)
      let darekPo = darek;
      if (example && darek?.temata.includes(example.tema) && isTopicLocked(example.tema, isPremium)) {
        const lokal = zapocitejDarek(darek.klic, example.tema);
        darekPo = { ...darek, pouzito: { ...darek.pouzito, [example.tema]: Math.max((darek.pouzito[example.tema] ?? 0) + 1, lokal[example.tema] ?? 0) } };
        setDarek(darekPo);
      }
      // Nápověda po krocích: stupeň 2 = úloha se vrátí dřív, 3 = za 2 dny, 4 (řešení) = zítra; krystaly plné do 2, za 3 polovina, za 4 nic
      const stupenNapovedy = (exId && posledniOdpoved(exId)?.napovedaUroven) || 0;
      const existing = cards.find((c) => c.exampleId === exId) ?? createCard(exId);
      const updated = kartaPoNapovede(existing, wasCorrect, stupenNapovedy);
      const newCards = [...cards.filter((c) => c.exampleId !== exId), updated];
      setCards(newCards);
      saveCards(newCards);

      if (!wasCorrect) {
        setWrongAnswers((prev) => [...prev, { exampleId: exId, userAnswer }]);
      }

      // Boss týdne: první odpověď rozhodne (jeden pokus za týden). Výhra = krystaly, trofej a XP.
      let bossXp = 0;
      if (urlBoss && exId === bossIdRef.current && !bossHotovoRef.current) {
        bossHotovoRef.current = true;
        const vysl = odmenaZaBosse(wasCorrect);
        setBossVysledek(vysl ?? "uz");
        if (vysl?.vyhra) bossXp = XP_ZA_BOSSE;
      }

      // Sbírka: krystaly za odpověď (podle úrovně žáka v tématu, ne za tip naslepo)
      const vyber = !!(example?.moznosti?.length || example?.porovnani);
      const predtim = cards.find((c) => c.exampleId === exId);
      krystalySezeniRef.current += krystalyPoNapovede(odmenaZaOdpoved({
        napraveno: !!predtim && predtim.lastQuality < 3,
        spravne: wasCorrect,
        obtiznost: example?.obtiznost ?? 1,
        uroven: example ? unlockedMaxLevel(example.tema, cards, exById(), diagScores) : 1,
        ms: vyhodnocenoMsRef.current,
        vyber,
      }), stupenNapovedy);
      // Combo: správně za sebou (rychlý tip u výběru combo nezvedne), krystaly za milník
      const rychlyTip = vyber && vyhodnocenoMsRef.current !== null && vyhodnocenoMsRef.current < MIN_MS_VYBER;
      const combo = odmenaZaCombo(comboRef.current, wasCorrect, rychlyTip || stupenNapovedy >= 4);
      comboRef.current = combo.stav;
      krystalySezeniRef.current += combo.krystaly;

      // XP
      const p = loadProgress();
      const xpAction = wasCorrect ? "example_correct_first_try" : "example_incorrect";
      const xpDelta = calculateXP(xpAction, p.streak) + bossXp;
      const newP = recordActivity(p, wasCorrect, xpDelta);
      saveProgress(newP);
      setXp(newP.xp);
      window.dispatchEvent(new Event("matemax-progress-update"));

      // Streak milestone check
      if (newP.streak > p.streak && STREAK_MILESTONES[newP.streak] !== undefined) {
        try {
          const celebrated = JSON.parse(localStorage.getItem("matemax-streak-milestones") ?? "[]") as number[];
          if (!celebrated.includes(newP.streak)) {
            celebrated.push(newP.streak);
            localStorage.setItem("matemax-streak-milestones", JSON.stringify(celebrated));
            const bonusXp = STREAK_MILESTONES[newP.streak];
            const withBonus = recordActivity(newP, false, bonusXp);
            saveProgress(withBonus);
            setXp(withBonus.xp);
            setStreakMilestone({ streak: newP.streak, xpBonus: bonusXp });
          }
        } catch { /* ignore */ }
      }

      // Daily count tracking
      const todayStr = localDateStr();
      try {
        const rawD = localStorage.getItem("matemax-today");
        const daily = rawD ? JSON.parse(rawD) as { date: string; count: number } : { date: "", count: 0 };
        const newCount = daily.date === todayStr ? daily.count + 1 : 1;
        localStorage.setItem("matemax-today", JSON.stringify({ date: todayStr, count: newCount }));
      } catch { /* ignore */ }

      // Gamification state update
      const newConsec = wasCorrect ? consecutiveCorrectRef.current + 1 : 0;
      consecutiveCorrectRef.current = newConsec;

      const topic = example?.tema;
      const prevTopicStats = gamState.topicStats ?? {};
      const prevTopic = prevTopicStats[topic ?? ""] ?? { correct: 0, total: 0 };
      const newTopicStats = topic
        ? {
            ...prevTopicStats,
            [topic]: {
              correct: prevTopic.correct + (wasCorrect ? 1 : 0),
              total: prevTopic.total + 1,
            },
          }
        : prevTopicStats;

      const newGam: GamificationState = {
        ...gamState,
        totalSolved: gamState.totalSolved + 1,
        consecutiveCorrect: newConsec,
        topicStats: newTopicStats,
        lastSessionDate: localDateStr(),
      };

      // Progress milestone check (10, 25, 50, 100, 250, 500 příkladů)
      const newTotal = newGam.totalSolved;
      if (PROGRESS_MILESTONES[newTotal] !== undefined) {
        try {
          const celebrated = JSON.parse(localStorage.getItem("matemax-progress-milestones") ?? "[]") as number[];
          if (!celebrated.includes(newTotal)) {
            celebrated.push(newTotal);
            localStorage.setItem("matemax-progress-milestones", JSON.stringify(celebrated));
            const bonusXp = PROGRESS_MILESTONES[newTotal];
            const withBonus = recordActivity(newP, false, bonusXp);
            saveProgress(withBonus);
            setXp(withBonus.xp);
            setProgressMilestone({ count: newTotal, xpBonus: bonusXp });
          }
        } catch { /* ignore */ }
      }

      // Badge checks per answer
      const newBadges: string[] = [
        ...checkBadgesOnExampleSolved(newGam),
        ...checkBadgesOnTopics(newGam),
      ];

      // Level-up check
      const oldLevel = getLevelFromXP(p.xp);
      const newLevel = getLevelFromXP(newP.xp);
      if (oldLevel.key !== newLevel.key) {
        newBadges.push(...checkBadgesOnLevelUp(newGam, newLevel.key));
      }

      const uniqueNew = [...new Set(newBadges.filter((id) => !newGam.earnedBadges.includes(id)))];
      let bonusXP = 0;
      for (const id of uniqueNew) bonusXP += getBadgeConfig(id)?.xp_reward ?? 0;

      const finalGam: GamificationState = {
        ...newGam,
        earnedBadges: [...newGam.earnedBadges, ...uniqueNew],
      };

      if (bonusXP > 0) {
        const afterBonus = recordActivity(newP, false, bonusXP);
        saveProgress(afterBonus);
        setXp(afterBonus.xp);
      }

      saveGamification(finalGam);
      setGamState(finalGam);
      // Odměny za nové XP úrovně (připíšou se hned, oslava na konci tréninku)
      zkontrolujUroven(trida);
      enqueueBadges(uniqueNew, setBadgeQueue);

      if (wasCorrect) setCorrect((n) => n + 1);

      // Přizpůsobivý trénink: úroveň po odpovědi, případně nový zbytek sady (délka sady se nemění)
      const idsDal = prizpusob(exId, wasCorrect, false);
      const isLastAnswer = currentIdx + 1 >= sessionIds.length;
      if (!isLastAnswer) {
        saveSessionDraft({
          sessionIds: idsDal,
          currentIdx: currentIdx + 1,
          correct: wasCorrect ? correct + 1 : correct,
          skipped,
          wrongAnswers: wasCorrect ? wrongAnswers : [...wrongAnswers, { exampleId: exId, userAnswer }],
          temaFilter,
          podtemaFilter: podtemaFilter ?? null,
          dovednostFilter: dovednostFilter ?? null,
          rezimFilter: rezimFilter ?? null,
          darek: darekPo,
        });
      }
      if (isLastAnswer) {
        // Session-end badge checks
        const sessionCorrect = wasCorrect ? correct + 1 : correct;
        const sessionTotal = sessionIds.length;
        const durationMin = Math.round(
          (Date.now() - sessionStartRef.current.getTime()) / 60000
        );

        const newPerfect = sessionCorrect === sessionTotal ? finalGam.perfectSessions + 1 : finalGam.perfectSessions;
        const todayStr = localDateStr();
        const newDailyGoals =
          finalGam.lastDailyGoalDate !== todayStr
            ? finalGam.dailyGoalsCompleted + 1
            : finalGam.dailyGoalsCompleted;

        const endGam: GamificationState = {
          ...finalGam,
          perfectSessions: newPerfect,
          dailyGoalsCompleted: newDailyGoals,
          lastDailyGoalDate: todayStr,
        };

        const endBadges = [
          ...checkBadgesOnSession(endGam, { correct: sessionCorrect, total: sessionTotal, sessionDurationMinutes: durationMin }),
          ...checkBadgesOnStreak(endGam, newP.streak),
          ...checkBadgesOnDailyGoal(endGam),
        ].filter((id) => !endGam.earnedBadges.includes(id));

        const uniqueEnd = [...new Set(endBadges)];
        let endBonusXP = 0;
        for (const id of uniqueEnd) endBonusXP += getBadgeConfig(id)?.xp_reward ?? 0;

        const finalEndGam: GamificationState = {
          ...endGam,
          earnedBadges: [...endGam.earnedBadges, ...uniqueEnd],
        };

        if (endBonusXP > 0) {
          const latest = loadProgress();
          saveProgress(recordActivity(latest, false, endBonusXP));
        }

        saveGamification(finalEndGam);
        setGamState(finalEndGam);
        enqueueBadges(uniqueEnd, setBadgeQueue);
        setDone(true);
      } else {
        setCurrentIdx((i) => i + 1);
      }
    },
    [cards, sessionIds, currentIdx, correct, gamState, wrongAnswers, darek, isPremium, uroven, klicU, isGuest, temaFilter, dovednostFilter]
  );

  function restart(rezim?: "chyby" | "sm2" | null) {
    clearSessionDraft();
    setDarek(null);
    setRezimFilter(rezim ?? null);
    setSessionIds(buildSession(cards, temaFilter, rezim ?? null, isGuest ?? false, podtemaFilter, trida, dovednostFilter));
    setCurrentIdx(0);
    setCorrect(0);
    setSkipped(0);
    setDone(false);
    setWrongAnswers([]);
    consecutiveCorrectRef.current = 0;
    krystalySezeniRef.current = 0;
    misePocetRef.current = 0;
    setOdmenaKonec(null);
    setZpravaU(null);
    setUrovenOd(uroven?.u ?? null);
    void posliRozpracovany();
    sessionStartRef.current = new Date();
    odpovediRef.current = [];
    kdyRef.current = "";
    ulohyRef.current = [];
  }

  // Badge toast queue: show one at a time
  const currentToast = badgeQueue[0] ?? null;
  const dismissToast = useCallback(() => {
    setBadgeQueue((q) => q.slice(1));
  }, []);
  // epic/legendary get full-screen overlay, rest get toast
  const currentToastCfg = currentToast ? getBadgeConfig(currentToast) : null;
  const useOverlay = currentToastCfg?.rarity === "epic" || currentToastCfg?.rarity === "legendary";

  if (!hydrated || !darekVyrizen) {
    return (
      <div className="flex flex-col gap-4 fade-in-up">
        <div className="bg-white rounded-2xl border border-slate-100 p-6 flex flex-col gap-4">
          <div className="flex justify-between">
            <div className="skeleton rounded-full" style={{ width: 60, height: 20 }} />
            <div className="skeleton rounded-full" style={{ width: 80, height: 20 }} />
          </div>
          <div className="skeleton rounded-full" style={{ width: "100%", height: 12 }} />
          <div className="skeleton rounded-xl" style={{ width: "100%", height: 80 }} />
        </div>
        <div className="bg-white rounded-2xl border border-slate-100 p-5 flex flex-col gap-3">
          <div className="skeleton rounded-full" style={{ width: 120, height: 14 }} />
          <div className="skeleton rounded-xl" style={{ width: "100%", height: 56 }} />
        </div>
      </div>
    );
  }

  // Doporučení po testu nanečisto (odkaz z appky Vyhodnocení testů) nebo uložený plán
  if ((urlDoporuceni || (urlPlan && planPoTestu)) && !doporuceniNeplatne && isGuest !== null && sessionIds.length === 0 && !done && !temaFilter && !rezimFilter) {
    return (
      <DoporuceniPoTestu
        token={urlDoporuceni ?? undefined}
        plan={urlDoporuceni ? undefined : planPoTestu ?? undefined}
        isGuest={!!isGuest}
        isPremium={isPremium}
        tridaZaka={trida}
        start={urlPlan ? urlStart : null}
        cekat={premiumNacita}
        onStart={(ids, d) => { setDarek(d ?? null); setSessionIds(ids); window.scrollTo({ top: 0 }); }}
        onNeplatne={oznacNeplatne}
      />
    );
  }

  // Host s vybranou 5. třídou: ukázkové úlohy jsou jen z 9. třídy, takže mu je nenabízíme — pošleme ho na registraci zdarma.
  if (isGuest && trida === 5 && !temaFilter && !done && !urlBoss) {
    return (
      <div className="flex flex-col gap-4" data-testid="trenink-host-5">
        <div className="bg-white rounded-2xl border border-slate-200 p-7 text-center flex flex-col items-center gap-3">
          <span className="text-4xl">🎒</span>
          <h1 className="text-lg font-black" style={{ color: "var(--text-primary)" }}>Procvičování pro 5. třídu</h1>
          <p className="text-sm text-slate-500 max-w-sm">
            Zaregistruj se zdarma (trvá 2 minuty). Hned dostaneš krátkou diagnostiku a první tři okruhy jsou celé zdarma.
          </p>
          <Link href="/registrace" className="mt-1 px-5 py-3 rounded-xl text-white font-bold text-sm" style={{ background: "#0D1B3E" }}>
            Zaregistrovat se zdarma →
          </Link>
        </div>
      </div>
    );
  }

  // Guest: show topic map if no topic selected yet
  if (isGuest && !temaFilter && !done && !urlBoss) {
    return (
      <>
      {doporuceniNeplatne && (
        <p className="mb-4 rounded-2xl px-4 py-3 text-sm font-semibold" style={{ background: "#FFF6E5", border: "1px solid #F8D9A0", color: "#5C4A1F" }} data-testid="doporuceni-neplatne">
          Odkaz na doporučení už neplatí, vyber si téma.
        </p>
      )}
      <GuestTopicMap
        onSelectTopic={(tema) => {
          setTemaFilter(tema);
          setSessionIds(buildSession(cards, tema, null, true));
        }}
      />
      </>
    );
  }

  // Logged-in: vybrané téma s dovednostmi → žák si vybere, co procvičí (nebo testové příklady)
  if (!isGuest && vybraneTema && maDovednosti(vybraneTema) && !isTopicLocked(vybraneTema, isPremium) && !temaFilter && !rezimFilter && sessionIds.length === 0 && !done) {
    return (
      <TemaDovednosti
        tema={vybraneTema}
        onBack={() => setVybraneTema(null)}
        onStart={(dovednost) => {
          setTemaFilter(vybraneTema);
          setPodtemaFilter(null);
          setDovednostFilter(dovednost);
          setSessionIds(buildSession(cards, vybraneTema, null, false, null, trida, dovednost));
        }}
      />
    );
  }

  // Logged-in: výběr tématu (stejná obrazovka pro obě třídy)
  if (!isGuest && !temaFilter && !rezimFilter && sessionIds.length === 0 && !done) {
    return (
      <>
      {doporuceniNeplatne && (
        <p className="max-w-xl mx-auto w-full mb-4 rounded-2xl px-4 py-3 text-sm font-semibold" style={{ background: "#FFF6E5", border: "1px solid #F8D9A0", color: "#5C4A1F" }} data-testid="doporuceni-neplatne">
          Odkaz na doporučení už neplatí, vyber si téma.
        </p>
      )}
      <TreninkTemata
        trida={trida}
        isPremium={isPremium}
        onOpenTopic={(tema) => {
          if (maDovednosti(tema)) { setVybraneTema(tema); window.scrollTo({ top: 0 }); return; }
          setTemaFilter(tema);
          setPodtemaFilter(null);
          setDovednostFilter(null);
          setSessionIds(buildSession(cards, tema, null, false, null, trida));
        }}
        onStartMix={() => {
          setSessionIds(buildSession(cards, null, null, false, null, trida));
        }}
        onStartMistakes={() => {
          setRezimFilter("chyby");
          setSessionIds(buildSession(cards, null, "chyby", false, null, trida));
        }}
      />
      </>
    );
  }

  // Guest: locked topic via URL param
  if (isGuest && temaFilter && !GUEST_FREE_TOPICS.has(temaFilter)) {
    return (
      <div className="flex flex-col gap-4">
        <div className="bg-white rounded-2xl border border-slate-200 p-7 flex flex-col items-center gap-4 text-center">
          <div
            className="w-16 h-16 rounded-full flex items-center justify-center text-3xl"
            style={{ background: "#f1f5f9" }}
          >
            🔒
          </div>
          <div>
            <h2 className="text-xl font-black" style={{ color: "var(--text-primary)" }}>Téma zamčeno</h2>
            <p className="text-sm text-slate-500 mt-2 leading-relaxed">
              <strong>{TEMA_LABELS[temaFilter] ?? temaFilter}</strong> je dostupné jen po registraci.
              Registrace je zdarma a trvá 2 minuty.
            </p>
          </div>
          <Link
            href="/registrace"
            className="w-full py-3.5 text-white font-black rounded-xl text-center text-base"
            style={{ background: "linear-gradient(135deg, #0D1B3E 0%, #2E6DA4 100%)" }}
          >
            Registrovat se zdarma →
          </Link>
          <Link href="/trenink" className="text-sm text-slate-400 hover:text-slate-600 transition-colors">
            ← Zpět na výběr témat
          </Link>
        </div>
      </div>
    );
  }

  if (sessionIds.length === 0) {
    if (rezimFilter === "sm2") {
      return (
        <div className="bg-white rounded-2xl p-10 text-center border border-slate-200 flex flex-col items-center gap-3">
          <span className="text-5xl">✅</span>
          <p className="text-base font-bold text-slate-700">Všechno zopakováno!</p>
          <p className="text-sm text-slate-400 max-w-xs">
            Na dnes nemáš žádné karty ke zkoušení. SM-2 pošle příklady zpět ve správný moment.
          </p>
          <button
            onClick={() => restart()}
            className="mt-1 px-5 py-2.5 rounded-xl font-bold text-sm text-white"
            style={{ background: "#0D1B3E" }}
          >
            💪 Procvičovat nové příklady →
          </button>
        </div>
      );
    }
    return (
      <div className="bg-white rounded-2xl p-8 text-center border border-slate-200">
        <p className="text-slate-500">
          {temaFilter
            ? `Žádné příklady pro téma "${temaFilter}". Zkus znovu zítra!`
            : "Žádné příklady k procvičení. Zkus znovu zítra!"}
        </p>
      </div>
    );
  }

  if (done) {
    const progress = loadProgress();
    const practiceTopics = [...new Set(
      sessionIds.map((id) => infoPodleId.get(id)?.tema ?? "").filter(Boolean)
    )];
    return (
      <>
        {currentToast && (useOverlay
  ? <AchievementOverlay key={currentToast} badgeId={currentToast} onDismiss={dismissToast} />
  : <BadgeToast key={currentToast} badgeId={currentToast} onDismiss={dismissToast} />
)}
        
        {streakMilestone && (
          <StreakMilestoneModal
            streak={streakMilestone.streak}
            xpBonus={streakMilestone.xpBonus}
            onClose={() => setStreakMilestone(null)}
          />
        )}
        {progressMilestone && (
          <ProgressMilestoneModal
            count={progressMilestone.count}
            xpBonus={progressMilestone.xpBonus}
            onClose={() => setProgressMilestone(null)}
          />
        )}
        {showFirstSession && (
          <FirstSessionModal
            correct={correct}
            total={sessionIds.length}
            onClose={() => setShowFirstSession(false)}
          />
        )}
        {showFeedback && (
          <FeedbackModal
            onClose={() => { setShowFeedback(false); localStorage.setItem("matemax-feedback-given", "1"); }}
            onSubmit={async (rating, liked, suggestion) => {
              try {
                const sessionCount = parseInt(localStorage.getItem("matemax-session-count") ?? "0", 10);
                await fetch("/api/feedback", {
                  method: "POST",
                  headers: { "Content-Type": "application/json" },
                  body: JSON.stringify({ rating, liked, suggestion, sessionCount }),
                });
              } catch { /* non-critical */ }
              localStorage.setItem("matemax-feedback-given", "1");
            }}
          />
        )}
        {noveUrovne.length > 0 && !urovneVidel && (
          <UrovenModal urovne={noveUrovne} trida={trida} onClose={() => setUrovneVidel(true)} />
        )}
        {darek && !isPremium && <OchutnavkaKonec darek={darek} trida={trida} />}
        {adaptivni && uroven && urovenOd !== null && (
          <HodnoceniTreninku nazev={nazevU} od={urovenOd} doU={uroven.u} onHodnot={hodnotTrenink} />
        )}
        <SessionSummary
          correct={correct}
          total={sessionIds.length - skipped}
          skipped={skipped}
          xpEarned={correct * 10 + (sessionIds.length - skipped - correct) * 1}
          streak={progress.streak}
          topics={practiceTopics}
          rezim={rezimFilter ?? undefined}
          wrongAnswers={wrongAnswers}
          topicShift={computeTopicShift(readinessBeforeRef.current, practiceTopics)}
          nextTopic={pickMission(isPremium)}
          odmena={odmenaKonec}
          boss={urlBoss ? bossVysledek : undefined}
          combo={{ max: comboRef.current.max, rekord: nactiSbirku().comboRekord ?? 0 }}
          onRestart={() => restart()}
          onRestartChyby={
            cards.some((c) => c.repetitions > 0 && c.lastQuality <= 2 && !jeMimoTrenink(c.exampleId))
              ? () => restart("chyby")
              : undefined
          }
        />
      </>
    );
  }

  const currentExample = ulohaPodleId(sessionIds[currentIdx]);
  if (!currentExample) return null;

  // „Jak ti to jde?“ při prvním vstupu do dovednosti, nebo „změnit“ z čipu úrovně
  if (adaptivni && volbaU && temaFilter) {
    return (
      <JakTiToJde
        tema={temaFilter}
        nazev={nazevU}
        predvybrano={volbaU === "zmenit" ? uroven?.u ?? null : predvybranaUroven(nactiUroven(klicU ?? ""), diagScores[temaFilter], nactiUroven(klicUrovne(temaFilter)))}
        zmena={volbaU === "zmenit"}
        onVyber={zvolUroven}
        onZavrit={() => setVolbaU(null)}
      />
    );
  }

  // Boss týdne: úvodní obrazovka před soubojem (jeden pokus za týden, bez časového limitu)
  if (urlBoss && !bossZacal && currentIdx === 0) {
    const uz = stavBosse(nactiSbirku(), localDateStr()) !== "ceka";
    return (
      <div className="max-w-lg mx-auto">
        <div className="rounded-3xl flex flex-col items-center text-center gap-5 p-8 text-white" style={{ background: "radial-gradient(circle at 50% 15%, #5B3FD6, #1F1A4A 70%)" }} data-testid="boss-uvod">
          <div className="text-6xl animate-bounce" aria-hidden="true">👾</div>
          <div>
            <p className="text-xs font-black uppercase tracking-widest mb-2" style={{ color: "#C9C7F5" }}>Boss týdne · {TEMA_LABELS[currentExample.tema] ?? currentExample.tema}</p>
            <h2 className="text-2xl font-black leading-tight">{uz ? "Bosse tohoto týdne už máš za sebou." : "Zvládneš těžkou úlohu ve stylu přijímaček?"}</h2>
          </div>
          {!uz && (
            <div className="rounded-2xl px-5 py-3 text-sm font-semibold" style={{ background: "rgba(255,255,255,.1)", color: "#E6E4FF" }}>
              Jeden pokus za týden · bez časového limitu · výhra: trofej, +{ZA_BOSSE} krystalů a +{XP_ZA_BOSSE} XP
            </div>
          )}
          {uz ? (
            <Link href="/sbirka" className="w-full py-4 font-black text-lg rounded-2xl mm-tlacitko" style={{ background: "#F5A623", color: "#0D1B3E" }}>Zpět do Sbírky</Link>
          ) : (
            <button type="button" onClick={() => setBossZacal(true)} className="w-full py-4 font-black text-lg rounded-2xl mm-tlacitko" style={{ background: "#F5A623", color: "#0D1B3E" }} data-testid="boss-bojovat">
              ⚔️ Bojovat
            </button>
          )}
          <p className="text-xs" style={{ color: "#C9C7F5" }}>Tip: Klidně si vezmi papír a tužku. Počítá se první odpověď.</p>
        </div>
      </div>
    );
  }
  const isWeakTopic = (diagScores[currentExample.tema] ?? 1) < DIAG_WEAK_BELOW;
  // Vysvětlení k dovednosti aktuální úlohy (tlačítko „Vysvětli mi to“, po poklesu úrovně)
  const vysvetleniUlohy = adaptivni ? vysvetleniPro(currentExample.tema, dovednostUlohy(currentExample) ?? null) : null;

  function handleSkip() {
    const isLast = currentIdx + 1 >= sessionIds.length;
    if (sessionIds[currentIdx]) ulohyRef.current.push([sessionIds[currentIdx], 2]);
    const idsDal = sessionIds[currentIdx] ? prizpusob(sessionIds[currentIdx], false, true) : sessionIds;
    if (!isLast) {
      saveSessionDraft({
        sessionIds: idsDal,
        currentIdx: currentIdx + 1,
        correct,
        skipped: skipped + 1,
        wrongAnswers,
        temaFilter,
        podtemaFilter: podtemaFilter ?? null,
        dovednostFilter: dovednostFilter ?? null,
        rezimFilter: rezimFilter ?? null,
        darek,
      });
    }
    setSkipped((n) => n + 1);
    if (isLast) setDone(true);
    else setCurrentIdx((i) => i + 1);
  }

  // Dárkový příklad (Premium téma z doporučení po testu): ukáže se, i když téma jinak patří do Premium
  const darekTema = !!darek?.temata.includes(currentExample.tema) && isTopicLocked(currentExample.tema, isPremium);
  if (isTopicLocked(currentExample.tema, isPremium) && !darekTema) {
    return (
      <>
        {currentToast && (useOverlay
  ? <AchievementOverlay key={currentToast} badgeId={currentToast} onDismiss={dismissToast} />
  : <BadgeToast key={currentToast} badgeId={currentToast} onDismiss={dismissToast} />
)}
        
        <XPProgressBar xp={xp} className="mb-3" />
        <UpgradeCard
          tema={currentExample.tema}
          cardNumber={currentIdx + 1}
          total={sessionIds.length}
          onSkip={handleSkip}
        />
      </>
    );
  }

  return (
    <>
      {currentToast && (useOverlay
  ? <AchievementOverlay key={currentToast} badgeId={currentToast} onDismiss={dismissToast} />
  : <BadgeToast key={currentToast} badgeId={currentToast} onDismiss={dismissToast} />
)}
      
      {streakMilestone && (
        <StreakMilestoneModal
          streak={streakMilestone.streak}
          xpBonus={streakMilestone.xpBonus}
          onClose={() => setStreakMilestone(null)}
        />
      )}

      <SerieHlava
        tema={currentExample.tema}
        aktualni={currentIdx}
        celkem={sessionIds.length}
        xp={correct * 10 + Math.max(0, currentIdx - correct - skipped)}
        onZavrit={() => {
          void posliRozpracovany();
          // Zpět na výběr dovednosti tématu (stejná stránka, proto plné načtení: stav série se jinak drží), jinak domů.
          if (temaFilter && maDovednosti(temaFilter)) window.location.assign(`/trenink?vyber=${temaFilter}`);
          else router.push("/");
        }}
      />

      {/* Režim série jen jedním malým řádkem, a jen když není běžný trénink tématu */}
      {(freezeUsedToday || rezimFilter === "chyby" || rezimFilter === "sm2" || (isWeakTopic && !temaFilter)) && (
        <p className="mb-3 text-xs font-semibold text-slate-500">
          {freezeUsedToday ? "🧊 Štít ti zachránil sérii. " : ""}
          {rezimFilter === "chyby" ? "🔄 Opakuješ chyby" : rezimFilter === "sm2" ? "📅 Opakování na dnešek" : isWeakTopic && !temaFilter ? "🎯 Procvičuješ slabé téma z diagnostiky" : ""}
        </p>
      )}

      {darek && darekTema && (() => {
        const zb = zbyva(darek.pouzito, currentExample.tema);
        return (
          <p className="mb-3 inline-flex items-center gap-1.5 text-xs font-extrabold px-3 py-1 rounded-full" style={{ background: "#FFF1DC", color: "#9A5B00" }} data-testid="darek-v-treninku">
            🎁 Dárek po testu · {zb <= 2 ? (zb <= 1 ? "poslední příklad zdarma" : `ještě ${zb} příklady zdarma`) : `zbývá ${zb} z ${DAREK_NA_TEMA}`}
          </p>
        );
      })()}

      {/* Pro e2e testy: název vybrané dovednosti (žák ho vidí na kartě úlohy). */}
      {temaFilter && dovednostFilter && nazevDovednosti(temaFilter, dovednostFilter) && (
        <span hidden data-testid="nazev-dovednosti">· {nazevDovednosti(temaFilter, dovednostFilter)}</span>
      )}

      {/* Pro e2e testy: která úloha je na řadě a z čeho se sezení skládá. */}
      <span hidden data-testid="sezeni" data-aktualni={currentExample.id} data-ulohy={sessionIds.join(",")} data-darek={darek?.temata.join(",") ?? ""} />

      {adaptivni && uroven && (
        <UrovenTreninku u={uroven.u} onZmenit={() => setVolbaU("zmenit")} onTezsi={uroven.u < 3 ? chciTezsiUlohy : undefined}
          onVysvetli={vysvetleniUlohy ? () => setVysvetleni({ data: vysvetleniUlohy, zdroj: "tlacitko" }) : undefined} />
      )}
      {adaptivni && zpravaU && <ZpravaUrovne zmena={zpravaU.zmena} u={zpravaU.u} rucne={zpravaU.rucne}
        onVysvetli={zpravaU.zmena === "dolu" && vysvetleniUlohy ? () => setVysvetleni({ data: vysvetleniUlohy, zdroj: "chyby" }) : undefined} />}
      {vysvetleni && (
        <Vysvetleni data={vysvetleni.data} zdroj={vysvetleni.zdroj} onZavrit={() => { setVysvetleni(null); kartaStartRef.current = Date.now(); }} />
      )}

      {/* Hexík stojí na horní hraně karty, proto těsně nad ní */}
      <HexikParta trida={trida} />

      {currentExample.konstrukce_scena ? (
        <ConstructionMarkCard
          example={currentExample}
          cardNumber={currentIdx + 1}
          total={sessionIds.length}
          onResult={handleResult}
          onSkip={handleSkip}
        />
      ) : maVicOdpovedi(currentExample) ? (
        <VicOdpovediCard
          key={currentExample.id}
          example={currentExample}
          cardNumber={currentIdx + 1}
          total={sessionIds.length}
          onResult={handleResult}
          onSkip={handleSkip}
          videoHint
          napovedaPoKrocich={!urlBoss}
        />
      ) : currentExample.moznosti && currentExample.moznosti.length > 0 ? (
        <MoznostiCard
          example={currentExample}
          cardNumber={currentIdx + 1}
          total={sessionIds.length}
          onResult={handleResult}
          onSkip={handleSkip}
          videoHint
          napovedaPoKrocich={!urlBoss}
        />
      ) : currentExample.porovnani ? (
        <ComparisonCard
          example={currentExample}
          cardNumber={currentIdx + 1}
          total={sessionIds.length}
          onResult={handleResult}
          onSkip={handleSkip}
        />
      ) : currentExample.kroky_volby && currentExample.kroky_volby.length > 0 ? (
        <ConstructionCard
          example={currentExample}
          cardNumber={currentIdx + 1}
          total={sessionIds.length}
          onResult={handleResult}
          onSkip={handleSkip}
        />
      ) : (
        <PracticeCard
          example={currentExample}
          cardNumber={currentIdx + 1}
          total={sessionIds.length}
          consecutiveCorrect={consecutiveCorrectRef.current}
          onResult={handleResult}
          onSkip={handleSkip}
          napovedaPoKrocich={!urlBoss}
        />
      )}
    </>
  );
}

/**
 * Trénink se otevře, až jsou stažené úlohy: třída žáka, třída tématu z adresy a rozdělané sady.
 * Běžně je to jedna třída, takže si páťák nestahuje úlohy 9. třídy a naopak.
 */
function TreninkSUlohami() {
  const searchParams = useSearchParams();
  const { trida, ready } = useTrida();
  const zAdresy = [searchParams.get("tema"), searchParams.get("start"), searchParams.get("vyber")];
  const { hotovo, chyba } = useUlohyTrid(ready ? [trida, ...zAdresy.filter((t) => !!t).map((t) => tridaTematu(t!)), ...tridyRozdelane()] : []);
  if (!hotovo) return <CekaniNaUlohy chyba={chyba} />;
  return <TreningPageInner />;
}

function tridyRozdelane(): Trida[] {
  const d = loadSessionDraft();
  return d ? [...new Set(d.sessionIds.map((id) => infoPodleId.get(id)!.trida))] : [];
}

export default function TreningPage() {
  return (
    <Suspense fallback={<CekaniNaUlohy />}>
      <TreninkSUlohami />
    </Suspense>
  );
}
