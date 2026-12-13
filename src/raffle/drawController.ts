import type { Point } from "../types";

export const MIN_VISIT_PAUSE_MS = 800;
export const MAX_VISIT_PAUSE_MS = 2000;
export const MIN_MOVE_MS = 250;
export const MAX_MOVE_MS = 5000;
export const BASE_SPEED = 260;
export const MAX_SPEED = 1800;
export const FINAL_TOLERANCE_MS = 350;
export const ANNOUNCE_DELAY_MIN_MS = 1000;
export const ANNOUNCE_DELAY_MAX_MS = 2000;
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
  /** Winner arrivals do not pulse the coupon, so the winner stays hidden. */
  onWinnerArrived?(id: string): void;
  onWinnerDeparted?(id: string): void;
  onWandering?(): void;
  onRevealHoldStart?(): void;
  onRevealHoldEnd?(): void;
  onWinners(ids: string[]): void;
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
 * All winners are chosen by the caller before the cat moves. The cat visits a
 * random subset of eligible coupons (revisits allowed) with 0.8-2.0s thinking
 * pauses, always reserving time to visit every winner in a shuffled order.
 * As the deadline approaches it stops starting optional visits and goes
 * straight to the winners. The single onWinners callback fires once, after
 * the last winner has been visited and the budget is respected.
 */
export async function runDraw(
  eligibleIds: readonly string[],
  winnerIds: readonly string[],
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

  const uniqueWinners = [...new Set(winnerIds)];
  if (uniqueWinners.length === 0) return "cancelled";

  const winnerOrder = shuffled(uniqueWinners, random);
  const destinations = new Map<string, Point>();
  for (const id of winnerOrder) {
    const dest = deps.destination(id);
    if (!dest) return "cancelled";
    destinations.set(id, dest);
  }

  const deadline = now() + Math.max(0, durationMs);

  let current = deps.start;
  let currentId: string | null = null;
  let speed = BASE_SPEED;

  if (deps.startPulseMs && deps.startPulseMs > 0) {
    await sleep(deps.startPulseMs);
    if (deps.isCancelled()) return "cancelled";
  }

  const routeDuration = (from: Point, ids: readonly string[]): number => {
    let total = 0;
    let cursor = from;
    for (const id of ids) {
      const dest = destinations.get(id);
      if (!dest) return Number.POSITIVE_INFINITY;
      total += clampMove((distance(cursor, dest) / speed) * 1000);
      cursor = dest;
    }
    return total;
  };

  const planWander = (from: Point, remaining: number): string[] => {
    if (uniqueWinners.length < 2) return [];
    const candidates = shuffled(
      eligibleIds.filter(
        (id) => !winnerOrder.includes(id) && id !== currentId,
      ),
      random,
    )
      .map((id) => ({ id, point: deps.destination(id) }))
      .filter(
        (entry): entry is { id: string; point: Point } =>
          entry.point !== null,
      );
    if (candidates.length < 2) return [];

    for (const count of [5, 4, 3, 2]) {
      if (candidates.length < count) continue;
      const route = candidates.slice(0, count);
      let cursor = from;
      let travel = 0;
      for (const entry of route) {
        travel += clampMove((distance(cursor, entry.point) / speed) * 1000);
        cursor = entry.point;
      }
      const cost =
        travel + routeDuration(cursor, winnerOrder) + FINAL_TOLERANCE_MS;
      if (cost <= remaining) return route.map((entry) => entry.id);
    }
    return [];
  };

  const goWinners = async (): Promise<DrawResult> => {
    let cursor = current;
    for (let index = 0; index < winnerOrder.length; index += 1) {
      if (deps.isCancelled()) return "cancelled";
      const id = winnerOrder[index];
      const dest = destinations.get(id);
      if (!dest) return "cancelled";
      const isLastWinner = index === winnerOrder.length - 1;

      const remaining = deadline - now();
      let duration = clampMove((distance(cursor, dest) / speed) * 1000);
      if (duration > remaining + FINAL_TOLERANCE_MS) {
        const available = Math.max(0, remaining - FINAL_TOLERANCE_MS);
        const neededSpeed = distance(cursor, dest) / Math.max(0.05, available / 1000);
        speed = Math.max(speed, Math.min(MAX_SPEED, neededSpeed));
        duration = clampMove((distance(cursor, dest) / speed) * 1000);
        if (duration > remaining + FINAL_TOLERANCE_MS) {
          duration = Math.max(
            MIN_MOVE_MS,
            Math.min(MAX_MOVE_MS, remaining + FINAL_TOLERANCE_MS),
          );
        }
      }

      deps.onWalking();
      await deps.moveTo(dest, duration);
      if (deps.isCancelled()) return "cancelled";

      deps.onWinnerArrived?.(id);
      current = dest;
      currentId = id;
      cursor = dest;

      const remainingAfter = deadline - now();
      const restRoute = routeDuration(dest, winnerOrder.slice(index + 1));
      const maxPause = Math.max(0, remainingAfter - restRoute - FINAL_TOLERANCE_MS);
      const pauseMs = Math.min(
        MAX_VISIT_PAUSE_MS,
        Math.max(MIN_VISIT_PAUSE_MS, randomPause()),
        maxPause,
      );
      if (pauseMs > 0) {
        await sleep(pauseMs);
        if (deps.isCancelled()) return "cancelled";
      }
      if (!isLastWinner) deps.onWinnerDeparted?.(id);
    }

    const announceDelay =
      ANNOUNCE_DELAY_MIN_MS +
      random() * (ANNOUNCE_DELAY_MAX_MS - ANNOUNCE_DELAY_MIN_MS);
    const holdEnd = Math.min(deadline, now() + announceDelay);
    const wait = holdEnd - now();
    if (wait > 0) {
      deps.onRevealHoldStart?.();
      await sleep(wait);
      if (deps.isCancelled()) return "cancelled";
      deps.onRevealHoldEnd?.();
    }
    deps.onWinners([...winnerIds]);
    return "winner";
  };

  if (uniqueWinners.length > 1) {
    const wanderIds = planWander(current, deadline - now());
    if (wanderIds.length > 0) {
      deps.onWandering?.();
      for (const id of wanderIds) {
        if (deps.isCancelled()) return "cancelled";
        const dest = deps.destination(id);
        if (!dest) return "cancelled";
        const duration = clampMove((distance(current, dest) / speed) * 1000);
        await deps.moveTo(dest, duration);
        if (deps.isCancelled()) return "cancelled";
        current = dest;
      }
    }
    return goWinners();
  }

  const winnerRouteFrom = (from: Point): number =>
    routeDuration(from, winnerOrder) + FINAL_TOLERANCE_MS;

  let reserve = winnerRouteFrom(current);
  const maxIterations = Math.max(40, eligibleIds.length * 3 + 40);

  for (let iteration = 0; iteration < maxIterations; iteration += 1) {
    if (deps.isCancelled()) return "cancelled";
    const remaining = deadline - now();
    if (remaining <= reserve) return goWinners();

    const candidates = shuffled(
      eligibleIds.filter(
        (id) => !winnerOrder.includes(id) && id !== currentId,
      ),
      random,
    );

    let chosen: {
      id: string;
      dest: Point;
      pauseMs: number;
      durationMs: number;
    } | null = null;

    for (const id of candidates) {
      const dest = destinations.get(id) ?? deps.destination(id);
      if (!dest) continue;
      const pauseMs = Math.min(
        MAX_VISIT_PAUSE_MS,
        Math.max(MIN_VISIT_PAUSE_MS, randomPause()),
      );
      const travelMs = clampMove((distance(current, dest) / speed) * 1000);
      const cost = travelMs + pauseMs + winnerRouteFrom(dest);
      if (cost <= remaining) {
        chosen = { id, dest, pauseMs, durationMs: travelMs };
        break;
      }
    }

    if (!chosen) return goWinners();

    deps.onWalking();
    await deps.moveTo(chosen.dest, chosen.durationMs);
    if (deps.isCancelled()) return "cancelled";
    deps.onVisitArrived(chosen.id);
    current = chosen.dest;
    currentId = chosen.id;

    await sleep(chosen.pauseMs);
    if (deps.isCancelled()) return "cancelled";
    deps.onVisitDeparted(chosen.id);

    reserve = winnerRouteFrom(current);
  }

  return goWinners();
}