import type {
  Participant,
  RaffleState,
  WinnerRecord,
} from "../types";

interface WinnerBannerProps {
  state: RaffleState;
  winners: Participant[];
  winnerHistory: WinnerRecord[];
  currentWinnerIds: string[];
  finishedByUser: boolean;
  canFinish: boolean;
  onNextDraw: () => void;
  onFinishRaffle: () => void;
  onNewRaffle: () => void;
}

export function WinnerBanner({
  state,
  winners,
  winnerHistory,
  currentWinnerIds,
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
      ? "Draw finished. History is below."
      : "Draw complete."
    : "";

  const label = "Congratulations";

  return (
    <section
      className={`banner${visible ? " is-visible" : ""}`}
      aria-live="polite"
      aria-hidden={!visible}
    >
      {visible && (
        <>
          <div className="banner__text">
            <span className="banner__label">{label}</span>
            <strong className="banner__name">
              {winners.map((winner) => (
                <span key={winner.id}>{winner.name}</span>
              ))}
            </strong>
            {hint && <span className="banner__hint">{hint}</span>}
          </div>

          <div className="banner__actions">
            {completed ? (
              <button
                type="button"
                className="btn btn--primary"
                onClick={onNewRaffle}
              >
                Reset Draw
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
                    Finish Draw
                  </button>
                )}
              </>
            )}
          </div>

          <details className="banner__history">
            <summary>
              History ({winnerHistory.length})
            </summary>
            {winnerHistory.length === 0 ? (
              <p className="banner__history-empty">No picks yet.</p>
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
                      {currentWinnerIds.includes(entry.participantId) && (
                        <span className="banner__current">This draw</span>
                      )}
                      {isRepeat && (
                        <span className="banner__repeat">Repeat pick</span>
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