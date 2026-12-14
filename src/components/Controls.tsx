import type { RaffleSession, WinnerHandlingMode } from "../types";
import {
  DRAW_PRESETS,
  minDrawDurationForWinnerCount,
} from "../raffle/drawController";
import { ListEditor } from "./ListEditor";
import { ParticipantManager } from "./ParticipantManager";

interface ControlsProps {
  session: RaffleSession;
  canManage: boolean;
  canChangeMode: boolean;
  canChangeCount: boolean;
  bulkDraft: string;
  bulkDirty: boolean;
  error: string | null;
  nameCount: number;
  tooMany: boolean;
  everyoneHasWon: boolean;
  onBulkChange: (value: string) => void;
  onCommitBulk: () => void;
  onAdd: (name: string) => string | null;
  onEdit: (id: string, name: string) => string | null;
  onRemove: (id: string) => void;
  onClear: () => void;
  onStart: () => void;
  onNewRaffle: () => void;
  onDurationChange: (ms: number) => void;
  onWinnerHandlingChange: (mode: WinnerHandlingMode) => void;
  onWinnerCountChange: (count: number) => void;
  menuOpen: boolean;
}

export function Controls({
  session,
  canManage,
  canChangeMode,
  canChangeCount,
  bulkDraft,
  bulkDirty,
  error,
  nameCount,
  tooMany,
  everyoneHasWon,
  onBulkChange,
  onCommitBulk,
  onAdd,
  onEdit,
  onRemove,
  onClear,
  onStart,
  onNewRaffle,
  onDurationChange,
  onWinnerHandlingChange,
  onWinnerCountChange,
  menuOpen,
}: ControlsProps) {
  const maxWinners = Math.max(1, session.eligibleIds.length);
  const canStart =
    session.state === "READY" &&
    !bulkDirty &&
    !tooMany &&
    session.eligibleIds.length > 0 &&
    session.winnerCount >= 1 &&
    session.winnerCount <= maxWinners;

  const modeHint =
    session.winnerHandling === "keep"
      ? "Second chance: picked entries stay in the pool and can be picked again. Use Finish Draw to end the session."
      : "One pick per entry: picked entries are removed after Next Draw.";

  const historyLabel = `${session.winnerHistory.length} ${
    session.winnerHistory.length === 1 ? "pick" : "picks"
  }`;

  return (
    <div className="menu">
      {menuOpen && (
        <aside className="controls" aria-label="Draw controls">
          <div className="panel">
            <div className="panel__head">
              <span className="pill pill--count">Default entries</span>
              <span className="muted">
                {session.state === "SETUP"
                  ? `${session.participants.length} in list`
                  : `${session.eligibleIds.length} in draw · ${historyLabel}`}
              </span>
            </div>

            {canManage ? (
              <ParticipantManager
                participants={session.participants}
                max={200}
                onAdd={onAdd}
                onEdit={onEdit}
                onRemove={onRemove}
              />
            ) : (
              <p className="hint">
                {session.state === "EXPLORING"
                  ? "Draw in progress. Edits and settings are locked. Use Reset Draw to discard this draw."
                  : "Entry editing is available before the first draw. Reset Draw to change the list."}
              </p>
            )}

            {canManage && (
              <details className="editor-details">
                <summary>Bulk replace list</summary>
                <ListEditor
                  draft={bulkDraft}
                  dirty={bulkDirty}
                  error={error}
                  nameCount={nameCount}
                  tooMany={tooMany}
                  onDraftChange={onBulkChange}
                  onCommit={onCommitBulk}
                />
              </details>
            )}

            <label className="field">
              <span className="field__label">Number of Picks</span>
              <div className="winner-count">
                <button
                  type="button"
                  className="btn btn--ghost"
                  aria-label="Fewer picks"
                  onClick={() => onWinnerCountChange(session.winnerCount - 1)}
                  disabled={!canChangeCount || session.winnerCount <= 1}
                >
                  −
                </button>
                <input
                  className="winner-count__input"
                  type="number"
                  min={1}
                  max={maxWinners}
                  value={session.winnerCount}
                  disabled={!canChangeCount}
                  aria-label="Number of Picks"
                  onChange={(event) =>
                    onWinnerCountChange(Number(event.target.value))
                  }
                />
                <button
                  type="button"
                  className="btn btn--ghost"
                  aria-label="More picks"
                  onClick={() => onWinnerCountChange(session.winnerCount + 1)}
                  disabled={
                    !canChangeCount || session.winnerCount >= maxWinners
                  }
                >
                  +
                </button>
              </div>
              <span className="hint">
                {maxWinners} eligible · maximum {maxWinners}. Locked once a
                draw starts.
              </span>
            </label>

            <fieldset className="mode-field">
              <legend>Draw handling mode</legend>
              <div className="segmented" role="group" aria-label="Draw handling mode">
                <button
                  type="button"
                  aria-pressed={session.winnerHandling === "remove"}
                  disabled={!canChangeMode}
                  onClick={() => onWinnerHandlingChange("remove")}
                >
                  Remove after draw
                </button>
                <button
                  type="button"
                  aria-pressed={session.winnerHandling === "keep"}
                  disabled={!canChangeMode}
                  onClick={() => onWinnerHandlingChange("keep")}
                >
                  Keep after draw
                </button>
              </div>
              <p className="hint">{modeHint}</p>
            </fieldset>

            <label className="field">
              <span className="field__label">Draw length</span>
              <select
                className="select"
                value={String(session.drawDurationMs)}
                onChange={(event) => onDurationChange(Number(event.target.value))}
              >
                {DRAW_PRESETS.map((preset) => (
                  <option key={preset.ms} value={String(preset.ms)}>
                    {preset.label}
                  </option>
                ))}
              </select>
            </label>
            {session.winnerCount >= 2 && (
              <p className="hint">
                Multiple winners use a slower{" "}
                {Math.round(
                  minDrawDurationForWinnerCount(session.winnerCount) / 1000,
                )}
                s+ draw.
              </p>
            )}

            <button
              type="button"
              className="btn btn--primary btn--large"
              onClick={onStart}
              disabled={!canStart}
            >
              Start draw
            </button>

            <div className="panel__actions">
              <button
                type="button"
                className="btn btn--ghost"
                onClick={onNewRaffle}
              >
                Reset Draw
              </button>
              {canManage && (
                <button type="button" className="btn btn--ghost" onClick={onClear}>
                  Clear entries
                </button>
              )}
            </div>

            {session.winnerHandling === "keep" &&
              everyoneHasWon &&
              session.state === "READY" && (
                <p className="hint">
                  Every entry has been picked at least once. You can keep
                  drawing, or finish/Reset Draw when ready.
                </p>
              )}

            <p className="hint">
              The picked entries are chosen before the cat moves. The
              cat&apos;s route is only the reveal.
            </p>
          </div>
        </aside>
      )}
    </div>
  );
}