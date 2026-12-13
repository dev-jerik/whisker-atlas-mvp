import type {
  CatState,
  Participant,
  RaffleSession,
  RaffleState,
  WinnerHandlingMode,
  WinnerRecord,
} from "./types.ts";
import { MAX_PARTICIPANTS } from "./raffle/participants.ts";
import { DRAW_PRESETS } from "./raffle/drawController.ts";
import { MIN_DRAW_MS } from "./raffle/raffleReducer.ts";

export const STORAGE_KEY = "whisker-atlas:setup:v1";
export const SESSION_KEY = "whisker-atlas:session:v1";

const DEFAULT_DURATION_MS = 30000;

export interface PersistedSetup {
  participants: Participant[];
  winnerCount: number;
  winnerHandling: WinnerHandlingMode;
  drawDurationMs: number;
}

const RAFFLE_STATES = new Set<RaffleState>([
  "SETUP",
  "READY",
  "EXPLORING",
  "WINNER_FOUND",
  "WAITING_FOR_NEXT_DRAW",
  "COMPLETED",
]);

const CAT_STATES = new Set<CatState>([
  "IDLE",
  "PULSING",
  "WALKING",
  "THINKING",
  "WINNER_IDLE",
]);

function getStorage(): Storage | null {
  try {
    return typeof localStorage !== "undefined" ? localStorage : null;
  } catch {
    return null;
  }
}

function parseParticipants(value: unknown): Participant[] | null {
  if (!Array.isArray(value) || value.length > MAX_PARTICIPANTS) return null;

  const participants: Participant[] = [];
  const seenIds = new Set<string>();
  for (const entry of value) {
    if (typeof entry !== "object" || entry === null) return null;
    const candidate = entry as Record<string, unknown>;
    if (
      typeof candidate.id !== "string" ||
      candidate.id.length === 0 ||
      typeof candidate.name !== "string" ||
      candidate.name.trim().length === 0
    ) {
      return null;
    }
    let id = candidate.id;
    if (seenIds.has(id)) {
      id = `restored-${participants.length}`;
      while (seenIds.has(id)) id = `restored-${participants.length}-${seenIds.size}`;
    }
    seenIds.add(id);
    participants.push({ id, name: candidate.name.trim() });
  }
  return participants;
}

function toStringIds(value: unknown): string[] | null {
  if (!Array.isArray(value)) return null;
  const ids: string[] = [];
  for (const item of value) {
    if (typeof item !== "string") return null;
    ids.push(item);
  }
  return ids;
}

function parseWinnerHistory(
  value: unknown,
  participants: Participant[],
): WinnerRecord[] | null {
  if (!Array.isArray(value)) return null;
  const ids = new Set(participants.map((participant) => participant.id));
  const history: WinnerRecord[] = [];
  for (const entry of value) {
    if (typeof entry !== "object" || entry === null) return null;
    const record = entry as Record<string, unknown>;
    if (
      typeof record.drawNumber !== "number" ||
      !Number.isInteger(record.drawNumber) ||
      record.drawNumber < 1
    ) {
      return null;
    }
    if (
      typeof record.participantId !== "string" ||
      !ids.has(record.participantId)
    ) {
      return null;
    }
    if (
      typeof record.participantName !== "string" ||
      record.participantName.length === 0
    ) {
      return null;
    }
    if (record.mode !== "remove" && record.mode !== "keep") return null;
    history.push({
      drawNumber: record.drawNumber,
      participantId: record.participantId,
      participantName: record.participantName,
      mode: record.mode,
    });
  }
  return history;
}

/**
 * Validate and normalize a saved setup. Returns null when the payload is
 * missing, corrupt, or structurally wrong so the caller can fall back to the
 * default entries instead of restoring broken data.
 */
export function normalizeSetup(raw: unknown): PersistedSetup | null {
  if (typeof raw !== "object" || raw === null) return null;
  const record = raw as Record<string, unknown>;
  const participants = parseParticipants(record.participants);
  if (!participants) return null;

  const rawCount = record.winnerCount;
  const winnerCount =
    Number.isInteger(rawCount) && (rawCount as number) >= 1
      ? Math.min(rawCount as number, Math.max(1, participants.length))
      : 1;

  const winnerHandling: WinnerHandlingMode =
    record.winnerHandling === "keep" ? "keep" : "remove";

  const rawDuration = record.drawDurationMs;
  const duration =
    Number.isInteger(rawDuration) && (rawDuration as number) >= MIN_DRAW_MS
      ? (rawDuration as number)
      : DEFAULT_DURATION_MS;
  const drawDurationMs = DRAW_PRESETS.some((preset) => preset.ms === duration)
    ? duration
    : DEFAULT_DURATION_MS;

  return { participants, winnerCount, winnerHandling, drawDurationMs };
}

export function loadSetup(
  storage: Storage | null = getStorage(),
): PersistedSetup | null {
  if (!storage) return null;
  try {
    const raw = storage.getItem(STORAGE_KEY);
    if (!raw) return null;
    return normalizeSetup(JSON.parse(raw));
  } catch {
    return null;
  }
}

export function saveSetup(
  setup: PersistedSetup,
  storage: Storage | null = getStorage(),
): void {
  if (!storage) return;
  try {
    storage.setItem(STORAGE_KEY, JSON.stringify(setup));
  } catch {
    // Private mode or a full quota must not break the raffle.
  }
}

/**
 * Validate and normalize a full raffle session. Setup data is restored as-is
 * when valid; transient animation fields are reset so a restored draw starts
 * from a consistent visual state.
 */
export function normalizeSession(raw: unknown): RaffleSession | null {
  if (typeof raw !== "object" || raw === null) return null;
  const record = raw as Record<string, unknown>;
  const participants = parseParticipants(record.participants);
  if (!participants) return null;
  if (
    typeof record.state !== "string" ||
    !RAFFLE_STATES.has(record.state as RaffleState)
  ) {
    return null;
  }
  const state = record.state as RaffleState;
  if (record.winnerHandling !== "remove" && record.winnerHandling !== "keep") {
    return null;
  }
  const winnerHandling = record.winnerHandling;

  const winnerCount =
    Number.isInteger(record.winnerCount) && (record.winnerCount as number) >= 1
      ? Math.min(record.winnerCount as number, Math.max(1, participants.length))
      : 1;

  const drawNumber =
    Number.isInteger(record.drawNumber) && (record.drawNumber as number) >= 0
      ? (record.drawNumber as number)
      : 0;
  const drawId =
    Number.isInteger(record.drawId) && (record.drawId as number) >= 0
      ? (record.drawId as number)
      : 0;
  const drawDurationMs =
    Number.isInteger(record.drawDurationMs) &&
    (record.drawDurationMs as number) >= MIN_DRAW_MS
      ? (record.drawDurationMs as number)
      : DEFAULT_DURATION_MS;
  const drawStartedAt =
    typeof record.drawStartedAt === "number" ? record.drawStartedAt : null;
  const drawDeadline =
    typeof record.drawDeadline === "number" ? record.drawDeadline : null;
  const finishedByUser = record.finishedByUser === true;

  const winnerHistory = parseWinnerHistory(record.winnerHistory, participants);
  if (!winnerHistory) return null;

  const eligibleIds =
    toStringIds(record.eligibleIds)?.filter((id) =>
      participants.some((participant) => participant.id === id),
    ) ?? participants.map((participant) => participant.id);
  let currentWinnerIds =
    toStringIds(record.currentWinnerIds)?.filter((id) =>
      participants.some((participant) => participant.id === id),
    ) ?? [];
  currentWinnerIds = [...new Set(currentWinnerIds)];

  const visitedIds = toStringIds(record.visitedIds) ?? [];
  const currentDestinationId =
    typeof record.currentDestinationId === "string" &&
    participants.some(
      (participant) => participant.id === record.currentDestinationId,
    )
      ? record.currentDestinationId
      : null;
  const catState =
    typeof record.catState === "string" && CAT_STATES.has(record.catState as CatState)
      ? (record.catState as CatState)
      : "IDLE";

  if (state === "READY" || state === "SETUP") {
    return {
      state,
      catState: "IDLE",
      winnerCount,
      winnerHandling,
      participants,
      eligibleIds,
      winnerHistory,
      visitedIds: [],
      currentWinnerIds: [],
      currentDestinationId: null,
      drawDurationMs,
      drawNumber,
      drawId,
      drawStartedAt: null,
      drawDeadline: null,
      finishedByUser: false,
    };
  }

  if (
    (state === "EXPLORING" || state === "WINNER_FOUND" || state === "WAITING_FOR_NEXT_DRAW") &&
    currentWinnerIds.length === 0
  ) {
    const lastDrawWinners = winnerHistory
      .filter((entry) => entry.drawNumber === drawNumber)
      .map((entry) => entry.participantId);
    currentWinnerIds = [...new Set(lastDrawWinners)];
  }

  // An exploring draw with no resolvable winners would leave the user stuck;
  // fall back to a ready session with the full list.
  if (state === "EXPLORING" && currentWinnerIds.length === 0) {
    return {
      state: "READY",
      catState: "IDLE",
      winnerCount,
      winnerHandling,
      participants,
      eligibleIds: participants.map((participant) => participant.id),
      winnerHistory,
      visitedIds: [],
      currentWinnerIds: [],
      currentDestinationId: null,
      drawDurationMs,
      drawNumber,
      drawId,
      drawStartedAt: null,
      drawDeadline: null,
      finishedByUser: false,
    };
  }

  if (state === "EXPLORING" && currentWinnerIds.length !== winnerCount) {
    return {
      state: "READY",
      catState: "IDLE",
      winnerCount,
      winnerHandling,
      participants,
      eligibleIds: participants.map((participant) => participant.id),
      winnerHistory,
      visitedIds: [],
      currentWinnerIds: [],
      currentDestinationId: null,
      drawDurationMs,
      drawNumber,
      drawId,
      drawStartedAt: null,
      drawDeadline: null,
      finishedByUser: false,
    };
  }

  return {
    state,
    catState,
    winnerCount,
    winnerHandling,
    participants,
    eligibleIds,
    winnerHistory,
    visitedIds,
    currentWinnerIds,
    currentDestinationId,
    drawDurationMs,
    drawNumber,
    drawId,
    drawStartedAt,
    drawDeadline,
    finishedByUser,
  };
}

export function loadSession(
  storage: Storage | null = getStorage(),
): RaffleSession | null {
  if (!storage) return null;
  try {
    const raw = storage.getItem(SESSION_KEY);
    if (!raw) return null;
    return normalizeSession(JSON.parse(raw));
  } catch {
    return null;
  }
}

export function saveSession(
  session: RaffleSession,
  storage: Storage | null = getStorage(),
): void {
  if (!storage) return;
  try {
    storage.setItem(SESSION_KEY, JSON.stringify(session));
  } catch {
    // Private mode or a full quota must not break the raffle.
  }
}