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