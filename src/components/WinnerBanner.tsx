import type { Participant, RaffleState } from "../types";

interface WinnerBannerProps {
  state: RaffleState;
  winner: Participant | null;
  remaining: number;
  onNextDraw: () => void;
  onNewRaffle: () => void;
}

export function WinnerBanner({
  state,
  winner,
  remaining,
  onNextDraw,
  onNewRaffle,
}: WinnerBannerProps) {
  const visible =
    state === "WINNER_FOUND" ||
    state === "WAITING_FOR_NEXT_DRAW" ||
    state === "COMPLETED";
  const completed = state === "COMPLETED";

  return (
    <section
      className={`banner${visible ? " is-visible" : ""}`}
      aria-live="polite"
      aria-hidden={!visible}
    >
      {visible && (
        <>
          <div className="banner__text">
            <span className="banner__label">
              {completed ? "Raffle complete" : "Winner"}
            </span>
            <strong className="banner__name">
              {completed && winner ? winner.name : winner?.name}
            </strong>
            <span className="banner__hint">
              {completed
                ? "Everyone has won. Thank you!"
                : `${remaining} participant${remaining === 1 ? "" : "s"} still in the draw`}
            </span>
          </div>
          <button
            type="button"
            className="btn btn--primary"
            onClick={completed ? onNewRaffle : onNextDraw}
          >
            {completed ? "New Raffle" : "Next Draw"}
          </button>
        </>
      )}
    </section>
  );
}