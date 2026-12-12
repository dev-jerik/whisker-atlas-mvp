import type {
  Participant,
  RaffleState,
  WinnerHandlingMode,
  WinnerRecord,
} from "../types";

interface WinnerBannerProps {
  state: RaffleState;
  winner: Participant | null;
  remaining: number;
  participantCount: number;
  winnerHandling: WinnerHandlingMode;
  winnerHistory: WinnerRecord[];
  currentWinnerId: string | null;
  finishedByUser: boolean;
  canFinish: boolean;
  onNextDraw: () => void;
  onFinishRaffle: () => void;
  onNewRaffle: () => void;
}

export function WinnerBanner({
  state,
  winner,
  remaining,
  participantCount,
  winnerHandling,
  winnerHistory,
  currentWinnerId,
  finishedByUser,
  canFinish,
  onNextDraw,
  onFinishRaffle,
  onNewRaffle,
}: WinnerBannerProps) {
  const visible =
    state === "WINNER_FOUND" ||
    state === "WAITING_FOR_NEXT_DRAW" ||
    state === "COMPLETED";
  const completed = state === "COMPLETED";

  const hint = completed
    ? finishedByUser
      ? "Raffle finished. Winner history is below."
      : "Everyone has won. Thank you!"
    : winnerHandling === "keep"
      ? `${participantCount} participants remain eligible`
      : `${remaining} participant${remaining === 1 ? "" : "s"} still in the draw`;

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
              {completed
                ? finishedByUser
                  ? "Raffle finished"
                  : "Raffle complete"
                : "Winner"}
            </span>
            <strong className="banner__name">
              {completed && winner ? winner.name : winner?.name}
            </strong>
            <span className="banner__hint">{hint}</span>
          </div>

          <div className="banner__actions">
            {completed ? (
              <button
                type="button"
                className="btn btn--primary"
                onClick={onNewRaffle}
              >
                New Raffle
              </button>
            ) : (
              <>
                <button
                  type="button"
                  className="btn btn--primary"
                  onClick={onNextDraw}
                >
                  Next Draw
                </button>
                {canFinish && (
                  <button
                    type="button"
                    className="btn btn--ghost"
                    onClick={onFinishRaffle}
                  >
                    Finish Raffle
                  </button>
                )}
              </>
            )}
          </div>

          <details className="banner__history">
            <summary>
              Winner history ({winnerHistory.length})
            </summary>
            {winnerHistory.length === 0 ? (
              <p className="banner__history-empty">No wins yet.</p>
            ) : (
              <ol className="banner__history-list">
                {winnerHistory.map((entry, index) => {
                  const isRepeat = winnerHistory
                    .slice(0, index)
                    .some((previous) => previous.participantId === entry.participantId);
                  return (
                    <li key={`${entry.drawNumber}-${entry.participantId}`}>
                      <span className="banner__history-draw">
                        Draw {entry.drawNumber}
                      </span>
                      <span className="banner__history-name">
                        {entry.participantName}
                      </span>
                      {entry.participantId === currentWinnerId && (
                        <span className="banner__current">Current</span>
                      )}
                      {isRepeat && (
                        <span className="banner__repeat">Repeat win</span>
                      )}
                    </li>
                  );
                })}
              </ol>
            )}
          </details>
        </>
      )}
    </section>
  );
}