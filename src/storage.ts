import type { Participant, WinnerHandlingMode } from "./types.ts";
import { MAX_PARTICIPANTS } from "./raffle/participants.ts";
import { DRAW_PRESETS } from "./raffle/drawController.ts";
import { MIN_DRAW_MS } from "./raffle/raffleReducer.ts";

export const STORAGE_KEY = "whisker-atlas:setup:v1";

const DEFAULT_DURATION_MS = 30000;

export interface PersistedSetup {
  participants: Participant[];
  winnerCount: number;
  winnerHandling: WinnerHandlingMode;
  drawDurationMs: number;
}

function getStorage(): Storage | null {
  try {
    return typeof localStorage !== "undefined" ? localStorage : null;
  } catch {
    return null;
  }
}

/**
 * Validate and normalize a saved setup. Returns null when the payload is
 * missing, corrupt, or structurally wrong so the caller can fall back to the
 * default entries instead of restoring broken data.
 */
export function normalizeSetup(raw: unknown): PersistedSetup | null {
  if (typeof raw !== "object" || raw === null) return null;
  const record = raw as Record<string, unknown>;
  if (!Array.isArray(record.participants)) return null;
  if (record.participants.length > MAX_PARTICIPANTS) return null;

  const participants: Participant[] = [];
  const seenIds = new Set<string>();
  for (const entry of record.participants) {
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