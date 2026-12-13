import type { RaffleState } from "../types";

/**
 * Winners are chosen before the cat moves so the route can be planned. The
 * coupons must not reveal them until the cat arrives; only the completed draw
 * states should show the winner highlight.
 */
export function isWinnerRevealed(state: RaffleState): boolean {
  return (
    state === "WINNER_FOUND" ||
    state === "WAITING_FOR_NEXT_DRAW" ||
    state === "COMPLETED"
  );
}

export function isCouponWinner(
  state: RaffleState,
  currentWinnerIds: readonly string[],
  tileId: string,
): boolean {
  return isWinnerRevealed(state) && currentWinnerIds.includes(tileId);
}

/**
 * Progressive reveal for the current draw: a selected winner is marked once
 * the cat has arrived at it, before the final announcement. Post-arrival
 * states show all current winners through the existing gate.
 */
export function isCouponMarked(
  state: RaffleState,
  currentWinnerIds: readonly string[],
  visitedIds: readonly string[],
  tileId: string,
): boolean {
  if (!currentWinnerIds.includes(tileId)) return false;
  if (isWinnerRevealed(state)) return true;
  return state === "EXPLORING" && visitedIds.includes(tileId);
}