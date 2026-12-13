/**
 * Draw timing helpers.
 *
 * Deadlines are wall-clock timestamps (`Date.now()`), not `performance.now()`
 * values, so they remain comparable across a page reload. Keeping the
 * calculation here makes the resume behavior testable.
 */

export function remainingDrawTime(
  deadline: number | null,
  now: number = Date.now(),
): number {
  return deadline === null ? 0 : deadline - now;
}

export function resumeRemainingMs(
  session: { drawDeadline: number | null; drawDurationMs: number },
  now: number = Date.now(),
): number {
  if (session.drawDeadline === null) return session.drawDurationMs;
  return session.drawDeadline - now;
}