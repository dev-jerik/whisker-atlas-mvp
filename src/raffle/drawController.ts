import type { Point } from "../types";

export const MIN_VISIT_PAUSE_MS = 800;
export const MAX_VISIT_PAUSE_MS = 2000;
export const MIN_MOVE_MS = 250;
export const MAX_MOVE_MS = 5000;
export const BASE_SPEED = 260;
export const MAX_SPEED = 1800;
export const FINAL_TOLERANCE_MS = 350;
export const MIN_HESITATE_MS = 600;
export const MAX_HESITATE_MS = 1600;
export const MIN_START_PULSE_MS = 350;
export const MAX_START_PULSE_MS = 900;
export const FEINT_CHANCE_FIRST = 0.85;
export const FEINT_CHANCE_OTHER = 0.65;
export const FEINT_HESITATE_MIN_MS = 450;
export const FEINT_HESITATE_MAX_MS = 1200;
export const FEINT_OFFSET_MIN_PX = 44;
export const FEINT_OFFSET_MAX_PX = 76;
export const MIN_DRAW_MS = 15000;
export const MIN_MULTI_DRAW_MS = 30000;
export const MIN_MULTI_MANY_DRAW_MS = 45000;

export function minDrawDurationForWinnerCount(count: number): number {
  if (count <= 1) return MIN_DRAW_MS;
  if (count <= 4) return MIN_MULTI_DRAW_MS;
  return MIN_MULTI_MANY_DRAW_MS;
}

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
  /** Fires after the arrival hesitation, when the winner is actually marked. */
  onWinnerMarked?(id: string): void;
  onWinnerDeparted?(id: string): void;
  /** A false start: the cat approaches another winner, pauses, then leaves. */
  onFeint?(feintId: string, targetId: string): void;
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
 * pauses, always reserving time to visit every winner. Multiple winners use a
 * reveal sequence: an initial wander, then repeated short-wander / random-next
 * winner / arrival-hesitation / mark cycles. The draw always runs until its
 * deadline; the final announcement fires at the deadline, not before.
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

  const destinations = new Map<string, Point>();
  for (const id of uniqueWinners) {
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

  const waitUntil = async (target: number): Promise<boolean> => {
    while (true) {
      const remaining = target - now();
      if (remaining <= 0) return true;
      await sleep(Math.min(100, remaining));
      if (deps.isCancelled()) return false;
    }
  };

  const pointRouteDuration = (
    from: Point,
    points: readonly Point[],
  ): number => {
    let total = 0;
    let cursor = from;
    for (const point of points) {
      total += clampMove((distance(cursor, point) / speed) * 1000);
      cursor = point;
    }
    return total;
  };

  const planFeint = (
    from: Point,
    targetId: string,
    futureWinners: readonly string[],
    budget: number,
  ): { winnerId: string; point: Point; pauseMs: number } | null => {
    if (futureWinners.length < 1) return null;
    const target = destinations.get(targetId);
    if (!target) return null;

    const candidates = shuffled(
      futureWinners.filter((id) => id !== targetId),
      random,
    );
    for (const id of candidates) {
      const dest = destinations.get(id);
      if (!dest) continue;
      const dx = dest.x - target.x;
      const dy = dest.y - target.y;
      const len = Math.hypot(dx, dy) || 1;
      const offset =
        FEINT_OFFSET_MIN_PX +
        random() * (FEINT_OFFSET_MAX_PX - FEINT_OFFSET_MIN_PX);
      const side = random() < 0.5 ? -1 : 1;
      const point = {
        x: dest.x + (-dy / len) * offset * side,
        y: dest.y + (dx / len) * offset * side,
      };
      const pauseMs =
        FEINT_HESITATE_MIN_MS +
        random() * (FEINT_HESITATE_MAX_MS - FEINT_HESITATE_MIN_MS);
      if (pointRouteDuration(from, [point, target]) + pauseMs <= budget) {
        return { winnerId: id, point, pauseMs };
      }
    }
    return null;
  };

  const planWanderRoute = (
    from: Point,
    budget: number,
    blockedIds: readonly string[],
    maxWaypoints: number,
  ): string[] => {
    const candidates = shuffled(
      eligibleIds.filter(
        (id) => !blockedIds.includes(id) && id !== currentId,
      ),
      random,
    )
      .map((id) => ({ id, point: deps.destination(id) }))
      .filter(
        (entry): entry is { id: string; point: Point } =>
          entry.point !== null,
      );
    if (candidates.length < 1) return [];

    const limit = Math.min(maxWaypoints, candidates.length);
    for (let count = limit; count >= 1; count -= 1) {
      const route = candidates.slice(0, count);
      let cursor = from;
      let travel = 0;
      for (const entry of route) {
        travel += clampMove((distance(cursor, entry.point) / speed) * 1000);
        cursor = entry.point;
      }
      if (travel <= budget) return route.map((entry) => entry.id);
    }
    return [];
  };

  const moveRoute = async (ids: readonly string[]): Promise<boolean> => {
    for (const id of ids) {
      const dest = deps.destination(id);
      if (!dest) return false;
      if (!(await moveToPoint(dest))) return false;
    }
    return true;
  };

  const markWinnerAt = async (
    id: string,
    target: number,
  ): Promise<boolean> => {
    const dest = destinations.get(id);
    if (!dest) return false;
    if (!(await moveToPoint(dest))) return false;
    deps.onWinnerArrived?.(id);
    currentId = id;
    if (!(await waitUntil(target))) return false;
    deps.onWinnerMarked?.(id);
    deps.onWinnerDeparted?.(id);
    return true;
  };

  const moveToPoint = async (dest: Point): Promise<boolean> => {
    if (deps.isCancelled()) return false;
    const duration = clampMove((distance(current, dest) / speed) * 1000);
    deps.onWalking();
    await deps.moveTo(dest, duration);
    if (deps.isCancelled()) return false;
    current = dest;
    return true;
  };

  const finishWinner = async (
    id: string,
    hesitateMs: number,
  ): Promise<boolean> => {
    const dest = destinations.get(id);
    if (!dest) return false;
    if (!(await moveToPoint(dest))) return false;
    deps.onWinnerArrived?.(id);
    currentId = id;
    if (hesitateMs > 0) {
      await sleep(hesitateMs);
      if (deps.isCancelled()) return false;
    }
    deps.onWinnerMarked?.(id);
        deps.onWinnerDeparted?.(id);
        return true;
  };

  const holdUntilDeadline = async (): Promise<DrawResult> => {
    deps.onRevealHoldStart?.();
    while (now() < deadline) {
      await sleep(Math.min(100, deadline - now()));
      if (deps.isCancelled()) return "cancelled";
    }
    deps.onRevealHoldEnd?.();
    deps.onWinners([...winnerIds]);
    return "winner";
  };

  if (uniqueWinners.length === 1) {
    const winnerId = uniqueWinners[0];
    const budget = deadline - now();
    const hesitate =
      budget > MIN_MOVE_MS + MAX_HESITATE_MS + FINAL_TOLERANCE_MS
        ? MIN_HESITATE_MS + random() * (MAX_HESITATE_MS - MIN_HESITATE_MS)
        : MIN_HESITATE_MS;
    if (!(await finishWinner(winnerId, hesitate))) return "cancelled";
    return holdUntilDeadline();
  }

  const visitOrder = shuffled(uniqueWinners, random);
  const drawStart = deadline - durationMs;
  const targets = visitOrder.map((_, index) => {
    if (visitOrder.length === 2) {
      const share = index === 0 ? 0.25 : 0.8;
      return drawStart + durationMs * share;
    }
    const firstShare = 0.18;
    const lastShare = 0.82;
    const share =
      firstShare +
      (lastShare - firstShare) * (index / (visitOrder.length - 1));
    return drawStart + durationMs * share;
  });

  for (let index = 0; index < visitOrder.length; index += 1) {
    const next = visitOrder[index];
    const nextTarget = targets[index];
    const nextDest = destinations.get(next);
    if (!nextDest) return "cancelled";
    const travel = routeDuration(current, [next]);
    const wanderBudget = Math.max(
      0,
      nextTarget - now() - travel - FINAL_TOLERANCE_MS,
    );
    const futureWinners = visitOrder.slice(index + 1);
    const feintChance =
      index === 0 ? FEINT_CHANCE_FIRST : FEINT_CHANCE_OTHER;
    const feint =
      futureWinners.length > 0 && random() < feintChance
        ? planFeint(current, next, futureWinners, wanderBudget)
        : null;

    if (feint) {
      deps.onWandering?.();
      if (!(await moveToPoint(feint.point))) return "cancelled";
      deps.onWinnerArrived?.(feint.winnerId);
      currentId = feint.winnerId;
      await sleep(feint.pauseMs);
      if (deps.isCancelled()) return "cancelled";
      deps.onWinnerDeparted?.(feint.winnerId);
      deps.onFeint?.(feint.winnerId, next);
    } else {
      const maxWaypoints = index === 0 ? 3 : 4;
      const cap = index === 0 ? 6000 : 12000;
      const route = planWanderRoute(
        current,
        Math.min(wanderBudget, cap),
        visitOrder.slice(index),
        maxWaypoints,
      );
      if (route.length > 0) {
        deps.onWandering?.();
        if (!(await moveRoute(route))) return "cancelled";
      }
    }

    if (!(await markWinnerAt(next, nextTarget))) return "cancelled";
  }

  return holdUntilDeadline();
}
