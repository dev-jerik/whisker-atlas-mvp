import { useEffect, useState } from "react";
import type { RaffleMode, RaffleSession } from "../types";
import { DRAW_PRESETS } from "../raffle/drawController";
import { ListEditor } from "./ListEditor";

interface ControlsProps {
  session: RaffleSession;
  draft: string;
  dirty: boolean;
  error: string | null;
  nameCount: number;
  tooMany: boolean;
  remainingMs: number | null;
  onDraftChange: (value: string) => void;
  onCommit: () => void;
  onClear: () => void;
  onLoadDemo: () => void;
  onStart: () => void;
  onReset: () => void;
  onDurationChange: (ms: number) => void;
}

function modeLabel(mode: RaffleMode): string {
  return mode === "demo" ? "Demo Mode" : "Actual Mode";
}

function formatClock(ms: number): string {
  return `${Math.max(0, Math.ceil(ms / 1000))}s`;
}

export function Controls({
  session,
  draft,
  dirty,
  error,
  nameCount,
  tooMany,
  remainingMs,
  onDraftChange,
  onCommit,
  onClear,
  onLoadDemo,
  onStart,
  onReset,
  onDurationChange,
}: ControlsProps) {
  const [open, setOpen] = useState(true);

  useEffect(() => {
    setOpen(session.state !== "EXPLORING");
  }, [session.state]);

  const canStart =
    session.state === "READY" &&
    !dirty &&
    !tooMany &&
    session.eligibleIds.length > 0;

  return (
    <div className="menu">
      {open && (
        <aside className="controls" aria-label="Raffle controls">
      {session.state === "SETUP" && (
        <div className="panel">
          <div className="panel__head">
            <span className={`pill pill--${session.mode}`}>
              {modeLabel(session.mode)}
            </span>
            <span className="muted">{session.participants.length} in list</span>
          </div>

          <ListEditor
            draft={draft}
            dirty={dirty}
            error={error}
            nameCount={nameCount}
            tooMany={tooMany}
            onDraftChange={onDraftChange}
            onCommit={onCommit}
            onClear={onClear}
            onLoadDemo={onLoadDemo}
          />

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

          <button
            type="button"
            className="btn btn--primary btn--large"
            onClick={onStart}
            disabled={!canStart}
          >
            Start draw
          </button>
          <p className="hint">
            The winner is chosen before the cat moves. The cat's route is only
            the reveal.
          </p>
        </div>
      )}

      {session.state === "READY" && (
        <div className="panel">
          <div className="panel__head">
            <span className={`pill pill--${session.mode}`}>
              {modeLabel(session.mode)}
            </span>
            <span className="muted">
              {session.eligibleIds.length} in draw · {session.winners.length} won
            </span>
          </div>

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

          <button
            type="button"
            className="btn btn--primary btn--large"
            onClick={onStart}
            disabled={!canStart}
          >
            Start draw
          </button>

          <details className="editor-details" open={dirty}>
            <summary>Edit participant list</summary>
            <ListEditor
              draft={draft}
              dirty={dirty}
              error={error}
              nameCount={nameCount}
              tooMany={tooMany}
              onDraftChange={onDraftChange}
              onCommit={onCommit}
              onClear={onClear}
              onLoadDemo={onLoadDemo}
            />
          </details>

          <p className="hint">
            Changing the list resets the current round.
          </p>
        </div>
      )}

      {session.state === "EXPLORING" && (
        <div className="panel">
          <div className="panel__head">
            <span className="pill pill--live">Drawing</span>
            <span className="muted">
              {remainingMs === null ? "…" : `${Math.ceil(remainingMs / 1000)}s left`}
            </span>
          </div>

          <div className="status">The cat is visiting coupons…</div>

          <div className="timer">
            <div className="timer__track">
              <span
                className="timer__fill"
                style={{
                  width: `${Math.max(
                    0,
                    Math.min(
                      100,
                      ((session.drawDurationMs - (remainingMs ?? 0)) /
                        session.drawDurationMs) *
                        100,
                    ),
                  )}%`,
                }}
              />
            </div>
            <div className="timer__labels">
              <span>{formatClock(session.drawDurationMs - (remainingMs ?? 0))}</span>
              <span>{formatClock(session.drawDurationMs)}</span>
            </div>
          </div>

          <p className="hint">
            The winner is already chosen. Only the arrival reveals it.
          </p>

          <button type="button" className="btn btn--ghost" onClick={onReset}>
            Reset draw
          </button>
        </div>
      )}

      {(session.state === "WINNER_FOUND" ||
        session.state === "WAITING_FOR_NEXT_DRAW") && (
        <div className="panel">
          <div className="panel__head">
            <span className="pill pill--winner">Winner found</span>
            <span className="muted">
              {Math.max(0, session.eligibleIds.length - 1)} left
            </span>
          </div>
          <p className="status">
            The cat is on the winner. Choose Next Draw when you are ready.
          </p>
          <p className="hint">
            Next Draw removes this winner and rearranges the remaining coupons.
          </p>
          <button type="button" className="btn btn--ghost" onClick={onReset}>
            Reset raffle
          </button>
        </div>
      )}

      {session.state === "COMPLETED" && (
        <div className="panel">
          <div className="panel__head">
            <span className="pill pill--done">Complete</span>
            <span className="muted">{session.winners.length} winners</span>
          </div>
          <p className="status">
            Everyone has won. Start a new raffle whenever you are ready.
          </p>
          <button type="button" className="btn btn--ghost" onClick={onReset}>
            Reset
          </button>
        </div>
      )}
    </aside>
      )}
      <button
        type="button"
        className="menu__toggle"
        onClick={() => setOpen((value) => !value)}
      >
        {open ? "Close" : "Menu"}
      </button>
    </div>
  );
}