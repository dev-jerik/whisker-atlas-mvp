import type { Point } from "../types";

export const MIN_VISIT_PAUSE_MS = 800;
export const MAX_VISIT_PAUSE_MS = 2000;
export const MIN_MOVE_MS = 250;
export const MAX_MOVE_MS = 5000;
export const BASE_SPEED = 260;
export const MAX_SPEED = 1800;
export const FINAL_TOLERANCE_MS = 350;
export const MIN_START_PULSE_MS = 350;
export const MAX_START_PULSE_MS = 900;

export const DRAW_PRESETS: readonly { ms: number; label: string }[] = [
  { ms: 15000, label: "Quick · 15s" },
  { ms: 30000, label: "Balanced · 30s" },
  { ms: 45000, label: "Relaxed · 45s" },
  { ms: 60000, label: "Suspense · 60s" },
  { ms: 90000, label: "Extended · 90s" },
  { ms: 120000, label: "Long · 120s" },
];

export type DrawDestination = Point;

export interface DrawDeps {
  start: Point;
  destination(id: string): DrawDestination | null;
  moveTo(destination: DrawDestination, durationMs: number): Promise<void>;
  onWalking(): void;
  onVisitArrived(id: string): void;
  onVisitDeparted(id: string): void;
  onWinner(id: string): void;
  isCancelled(): boolean;
  startPulseMs?: number;
  now?: () => number;
  sleep?: (ms: number) => Promise<void>;
  random?: () => number;
  randomPause?: () => number;
}

export type DrawResult = "winner" | "cancelled";

const defaultSleep = (ms: number): Promise<void> =>
  new Promise((resolve) => window.setTimeout(resolve, ms));

function distance(a: Point, b: Point): number {
  return Math.hypot(b.x - a.x, b.y - a.y);
}

function clampMove(ms: number): number {
  return Math.min(MAX_MOVE_MS, Math.max(MIN_MOVE_MS, ms));
}

function shuffled<T>(items: readonly T[], random: () => number): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

/**
 * Run one draw inside a strict time budget.
 *
 * The winner is already chosen by the caller. The cat visits a random subset
 * of eligible coupons (revisits allowed) with 0.8-2.0s thinking pauses, always
 * reserving time to reach the winner. As the deadline approaches it stops
 * starting optional visits and goes straight to the winner.
 */
export async function runDraw(
  eligibleIds: readonly string[],
  winnerId: string,
  durationMs: number,
  deps: DrawDeps,
): Promise<DrawResult> {
  const now = deps.now ?? (() =>
    typeof performance !== "undefined" ? performance.now() : Date.now());
  const sleep = deps.sleep ?? defaultSleep;
  const random = deps.random ?? Math.random;
  const randomPause =
    deps.randomPause ??
    (() =>
      MIN_VISIT_PAUSE_MS + random() * (MAX_VISIT_PAUSE_MS - MIN_VISIT_PAUSE_MS));

  const deadline = now() + Math.max(0, durationMs);

  let current = deps.start;
  let currentId: string | null = null;
  let speed = BASE_SPEED;

  if (deps.startPulseMs && deps.startPulseMs > 0) {
    await sleep(deps.startPulseMs);
    if (deps.isCancelled()) return "cancelled";
  }

  const goWinner = async (): Promise<DrawResult> => {
    if (deps.isCancelled()) return "cancelled";
    const winnerDestination = deps.destination(winnerId);
    if (!winnerDestination) return "cancelled";
    const remaining = deadline - now();
    const dist = distance(current, winnerDestination);
    let moveSpeed = speed;
    let duration = clampMove((dist / moveSpeed) * 1000);

    if (duration > remaining + FINAL_TOLERANCE_MS) {
      const available = Math.max(0, remaining - FINAL_TOLERANCE_MS);
      const neededSpeed = dist / Math.max(0.05, available / 1000);
      moveSpeed = Math.max(moveSpeed, Math.min(MAX_SPEED, neededSpeed));
      duration = clampMove((dist / moveSpeed) * 1000);
      if (duration > remaining + FINAL_TOLERANCE_MS) {
        duration = Math.max(
          MIN_MOVE_MS,
          Math.min(MAX_MOVE_MS, remaining + FINAL_TOLERANCE_MS),
        );
      }
    }

    deps.onWalking();
    await deps.moveTo(winnerDestination, duration);
    if (deps.isCancelled()) return "cancelled";
    const wait = deadline - now();
    if (wait > 0) {
      await sleep(wait);
      if (deps.isCancelled()) return "cancelled";
    }
    deps.onWinner(winnerId);
    return "winner";
  };

  const maxIterations = Math.max(40, eligibleIds.length * 3 + 40);

  for (let iteration = 0; iteration < maxIterations; iteration += 1) {
    if (deps.isCancelled()) return "cancelled";
    const remaining = deadline - now();
    if (remaining <= 0) return goWinner();

    const winnerDestination = deps.destination(winnerId);
    if (!winnerDestination) return goWinner();
    const winnerDuration = clampMove(
      (distance(current, winnerDestination) / speed) * 1000,
    );
    if (remaining <= winnerDuration + FINAL_TOLERANCE_MS) {
      return goWinner();
    }

    const candidates = shuffled(
      eligibleIds.filter((id) => id !== winnerId && id !== currentId),
      random,
    );

    let chosen: {
      id: string;
      dest: Point;
      pauseMs: number;
      durationMs: number;
    } | null = null;

    for (const id of candidates) {
      const dest = deps.destination(id);
      if (!dest) continue;
      const pauseMs = Math.min(
        MAX_VISIT_PAUSE_MS,
        Math.max(MIN_VISIT_PAUSE_MS, randomPause()),
      );
      const travelMs = clampMove((distance(current, dest) / speed) * 1000);
      const winnerReserve = clampMove(
        (distance(dest, winnerDestination) / speed) * 1000,
      );
      const cost = travelMs + pauseMs + winnerReserve + FINAL_TOLERANCE_MS;
      if (cost <= remaining) {
        chosen = { id, dest, pauseMs, durationMs: travelMs };
        break;
      }
    }

    if (!chosen) return goWinner();

    deps.onWalking();
    await deps.moveTo(chosen.dest, chosen.durationMs);
    if (deps.isCancelled()) return "cancelled";
    deps.onVisitArrived(chosen.id);
    current = chosen.dest;
    currentId = chosen.id;

    await sleep(chosen.pauseMs);
    if (deps.isCancelled()) return "cancelled";
    deps.onVisitDeparted(chosen.id);
  }

  return goWinner();
}