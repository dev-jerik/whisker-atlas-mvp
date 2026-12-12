import type { RaffleState } from "../types";

/**
 * The winner is chosen before the cat moves so the route can be planned. The
 * coupon must not reveal it until the cat arrives; only the completed draw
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
  currentWinnerId: string | null,
  tileId: string,
): boolean {
  return isWinnerRevealed(state) && currentWinnerId === tileId;
}