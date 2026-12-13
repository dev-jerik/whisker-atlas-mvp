import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useReducer,
  useRef,
  useState,
} from "react";
import type { CSSProperties } from "react";
import { CatArt } from "./components/CatArt";
import { ConfirmDialog } from "./components/ConfirmDialog";
import { Overlay } from "./components/Overlay";
import { Controls } from "./components/Controls";
import { Coupon } from "./components/Coupon";
import { WinnerBanner } from "./components/WinnerBanner";
import { DEMO_TEXT, createDemoParticipants } from "./names";
import { CAT_WIDTH, CAT_HEIGHT, scatterCoupons } from "./layout/couponLayout";
import { filterTiles, scaleTiles } from "./layout/stableLayout";
import {
  MAX_START_PULSE_MS,
  MAX_VISIT_PAUSE_MS,
  MIN_START_PULSE_MS,
  MIN_VISIT_PAUSE_MS,
  runDraw,
} from "./raffle/drawController";
import {
  canChangeWinnerHandling,
  canManageParticipants,
  createSession,
  raffleReducer,
  MIN_DRAW_MS,
} from "./raffle/raffleReducer";
import { MAX_PARTICIPANTS, inspectNames, parseParticipants } from "./raffle/participants";
import { isCouponWinner } from "./raffle/reveal";
import { selectWinner } from "./raffle/winnerSelection";
import { lastWinner, visiblePreviousWinnerIds as getVisiblePreviousWinnerIds } from "./raffle/winnerHistory";
import type { LayoutTile, Point, RaffleSession } from "./types";

const INITIAL_DURATION_MS = 30000;
const START_PULSE_DURATION_MIN = 450;
const START_PULSE_DURATION_MAX = 750;
const START_PULSE_DELAY_MAX = 200;
const CAT_TOP_INSET = 2;
const LOCKED_STATES = new Set([
  "EXPLORING",
  "WINNER_FOUND",
  "WAITING_FOR_NEXT_DRAW",
  "COMPLETED",
]);

function initSession(): RaffleSession {
  return createSession("demo", createDemoParticipants(), INITIAL_DURATION_MS);
}

export default function App() {
  const [session, dispatch] = useReducer(raffleReducer, null, initSession);
  const [bulkDraft, setBulkDraft] = useState(DEMO_TEXT);
  const [bulkDirty, setBulkDirty] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [size, setSize] = useState({ w: 0, h: 0 });
  const [menuOpen, setMenuOpen] = useState(true);
  const [catPulse, setCatPulse] = useState({ duration: 0, delay: 0 });
  const [confirm, setConfirm] = useState<
    | {
        kind: "clear" | "new-raffle" | "finish" | "load-demo";
        title: string;
        message: string;
        confirmLabel: string;
      }
    | null
  >(null);

  const playgroundRef = useRef<HTMLElement>(null);
  const catRef = useRef<HTMLDivElement>(null);
  const catPosRef = useRef<Point>({ x: 0, y: 0 });
  const drawToken = useRef(0);
  const catAnimRef = useRef<{ cancel: () => void } | null>(null);
  const lastLayoutKey = useRef("");
  const layoutKeyRef = useRef("");

  const preview = useMemo(() => inspectNames(bulkDraft), [bulkDraft]);

  const participantById = useMemo(
    () => new Map(session.participants.map((participant) => [participant.id, participant])),
    [session.participants],
  );

  const [layout, setLayout] = useState<{
    tiles: LayoutTile[];
    w: number;
    h: number;
  } | null>(null);

  const canManage = canManageParticipants(session);
  const canChangeMode = canChangeWinnerHandling(session);
  const showSetupPanel =
    session.state === "SETUP" || session.state === "READY";
  const visualState =
    session.state === "SETUP" || session.state === "READY"
      ? "setup"
      : session.state === "EXPLORING"
        ? "playing"
        : session.state === "WINNER_FOUND" ||
            session.state === "WAITING_FOR_NEXT_DRAW"
          ? "announcing"
          : "complete";
  const everyoneHasWon =
    session.winnerHandling === "keep" &&
    session.participants.length > 0 &&
    session.winnerHistory.length > 0 &&
    session.participants.every((participant) =>
      session.winnerHistory.some(
        (entry) => entry.participantId === participant.id,
      ),
    );
  const historyNoun = session.winnerHandling === "keep" ? "win" : "winner";
  const historyLabel = `${session.winnerHistory.length} ${
    session.winnerHistory.length === 1 ? historyNoun : `${historyNoun}s`
  }`;
  const showModeInTopbar =
    session.state === "SETUP" || session.state === "READY";
  const showHistoryInTopbar =
    session.state === "WINNER_FOUND" ||
    session.state === "WAITING_FOR_NEXT_DRAW" ||
    session.state === "COMPLETED";

  const previousWinnerIds = useMemo(
    () => getVisiblePreviousWinnerIds(session),
    [session],
  );

  const displayedIds = useMemo(() => {
    if (session.state === "COMPLETED") {
      if (session.finishedByUser) return session.eligibleIds;
      return session.currentWinnerId ? [session.currentWinnerId] : [];
    }
    if (
      session.state === "WINNER_FOUND" ||
      session.state === "WAITING_FOR_NEXT_DRAW"
    ) {
      const ids = new Set(session.eligibleIds);
      if (session.currentWinnerId) ids.add(session.currentWinnerId);
      return [...ids];
    }
    return session.eligibleIds;
  }, [
    session.state,
    session.eligibleIds,
    session.currentWinnerId,
    session.finishedByUser,
  ]);

  useEffect(() => {
    setMenuOpen(session.state === "SETUP" || session.state === "READY");
  }, [session.state]);

  useEffect(() => {
    if (bulkDirty) return;
    setBulkDraft(session.participants.map((participant) => participant.name).join("\n"));
  }, [session.participants, bulkDirty]);

  useEffect(() => {
    const key = session.participants.map((participant) => participant.id).join("|");
    if (key === layoutKeyRef.current) return;
    if (size.w <= 0 || size.h <= 0) return;
    layoutKeyRef.current = key;
    const area = {
      minX: CAT_WIDTH / 2 + 8,
      minY: CAT_HEIGHT / 2 + 8,
      maxX: size.w - CAT_WIDTH / 2 - 8,
      maxY: size.h - CAT_HEIGHT / 2 - 8,
    };
    setLayout({ tiles: scatterCoupons(session.participants, area), w: size.w, h: size.h });
  }, [session.participants, size.w, size.h]);

  const tiles = useMemo(() => {
    if (!layout) return [];
    return scaleTiles(
      filterTiles(layout.tiles, displayedIds),
      layout.w,
      layout.h,
      size.w,
      size.h,
    );
  }, [layout, displayedIds, size.w, size.h]);

  const tilesRef = useRef(tiles);
  useLayoutEffect(() => {
    tilesRef.current = tiles;
  }, [tiles]);

  const destinationFor = useCallback((id: string): Point | null => {
    const tile = tilesRef.current.find((entry) => entry.id === id);
    if (!tile) return null;
    return {
      x: tile.x + tile.w / 2 - CAT_WIDTH / 2,
      y: tile.y + CAT_TOP_INSET,
    };
  }, []);

  useLayoutEffect(() => {
    const element = playgroundRef.current;
    if (!element) return;
    const update = () => {
      setSize((previous) =>
        previous.w === element.clientWidth && previous.h === element.clientHeight
          ? previous
          : { w: element.clientWidth, h: element.clientHeight },
      );
    };
    update();
    const observer = new ResizeObserver(update);
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  const positionCat = useCallback((x: number, y: number) => {
    const cat = catRef.current;
    if (!cat) return;
    catPosRef.current = { x, y };
    cat.style.transform = `translate3d(${x}px, ${y}px, 0)`;
  }, []);

  useEffect(() => {
    if (tiles.length === 0) return;
    if (session.state === "WINNER_FOUND" || session.state === "WAITING_FOR_NEXT_DRAW") {
      const winnerTile = tiles.find(
        (entry) => entry.id === session.currentWinnerId,
      );
      if (winnerTile) {
        positionCat(
          winnerTile.x + winnerTile.w / 2 - CAT_WIDTH / 2,
          winnerTile.y + CAT_TOP_INSET,
        );
      }
      return;
    }

    if (session.state === "COMPLETED") return;
    if (LOCKED_STATES.has(session.state)) return;

    const tile = tiles[0];
    const key = `${session.state}:${session.eligibleIds.join("|")}:${tile.x},${tile.y},${tile.w}`;
    if (lastLayoutKey.current === key) return;
    lastLayoutKey.current = key;
    positionCat(
      tile.x + tile.w / 2 - CAT_WIDTH / 2,
      tile.y + CAT_TOP_INSET,
    );
  }, [
    session.state,
    session.eligibleIds,
    session.currentWinnerId,
    tiles,
    positionCat,
  ]);

  const cancelCatMotion = useCallback(() => {
    catAnimRef.current?.cancel();
    catAnimRef.current = null;
    catRef.current?.classList.remove("is-walking");
  }, []);

  const moveCat = useCallback((destination: Point, durationMs: number) => {
    return new Promise<void>((resolve) => {
      const cat = catRef.current;
      if (!cat) {
        resolve();
        return;
      }

      catAnimRef.current?.cancel();
      const start = { ...catPosRef.current };
      const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      const apply = (x: number, y: number) => {
        catPosRef.current = { x, y };
        cat.style.transform = `translate3d(${x}px, ${y}px, 0)`;
      };

      if (
        reduce ||
        durationMs < 80 ||
        (start.x === destination.x && start.y === destination.y)
      ) {
        apply(destination.x, destination.y);
        resolve();
        return;
      }

      cat.classList.add("is-walking");
      const started = performance.now();
      let raf = 0;
      let timer = 0;
      let done = false;

      const finish = () => {
        if (done) return;
        done = true;
        cancelAnimationFrame(raf);
        window.clearTimeout(timer);
        cat.classList.remove("is-walking");
        apply(destination.x, destination.y);
        catAnimRef.current = null;
        resolve();
      };

      const step = (time: number) => {
        if (done) return;
        const progress = Math.min(1, (time - started) / durationMs);
        const eased =
          progress < 0.5
            ? 4 * progress * progress * progress
            : 1 - Math.pow(-2 * progress + 2, 3) / 2;
        apply(
          start.x + (destination.x - start.x) * eased,
          start.y + (destination.y - start.y) * eased,
        );
        if (progress < 1) raf = requestAnimationFrame(step);
        else finish();
      };

      catAnimRef.current = {
        cancel: () => {
          if (done) return;
          done = true;
          cancelAnimationFrame(raf);
          window.clearTimeout(timer);
          cat.classList.remove("is-walking");
          resolve();
        },
      };

      raf = requestAnimationFrame(step);
      timer = window.setTimeout(finish, durationMs + 250);
    });
  }, []);

  const handleBulkChange = useCallback((value: string) => {
    setBulkDraft(value);
    setBulkDirty(true);
    setError(null);
  }, []);

  const handleCommitBulk = useCallback(() => {
    if (!canManageParticipants(session)) return;
    const parsed = parseParticipants(bulkDraft);
    if (parsed.error) {
      setError(parsed.error);
      return;
    }
    dispatch({
      type: "SET_LIST",
      participants: parsed.participants,
      mode: session.mode,
      winnerHandling: session.winnerHandling,
    });
    setBulkDirty(false);
    setError(null);
  }, [bulkDraft, session]);

  const handleAdd = useCallback(
    (name: string) => {
      const trimmed = name.trim();
      if (!trimmed) return "Enter a name.";
      if (session.participants.length >= MAX_PARTICIPANTS) {
        return `Too many names — maximum is ${MAX_PARTICIPANTS}.`;
      }
      dispatch({ type: "ADD_PARTICIPANT", name: trimmed });
      return null;
    },
    [session.participants.length],
  );

  const handleEdit = useCallback(
    (id: string, name: string) => {
      const trimmed = name.trim();
      if (!trimmed) return "Enter a name.";
      if (!session.participants.some((participant) => participant.id === id)) {
        return "Participant not found.";
      }
      dispatch({ type: "EDIT_PARTICIPANT", id, name: trimmed });
      return null;
    },
    [session.participants],
  );

  const handleRemove = useCallback((id: string) => {
    dispatch({ type: "REMOVE_PARTICIPANT", id });
  }, []);

  const handleLoadDemo = useCallback(() => {
    if (session.participants.length > 0 || session.winnerHistory.length > 0) {
      setConfirm({
        kind: "load-demo",
        title: "Load demo participants?",
        message:
          "This replaces the current list and resets the raffle. Continue?",
        confirmLabel: "Load demo",
      });
      return;
    }
    dispatch({ type: "LOAD_DEMO", participants: createDemoParticipants() });
    setBulkDirty(false);
    setError(null);
  }, [session.participants.length, session.winnerHistory.length]);

  const handleClear = useCallback(() => {
    if (session.participants.length === 0 && session.winnerHistory.length === 0) {
      dispatch({ type: "CLEAR_ENTRIES" });
      setBulkDirty(false);
      setError(null);
      return;
    }
    setConfirm({
      kind: "clear",
      title: "Clear all participants?",
      message: `This removes ${session.participants.length} participant${
        session.participants.length === 1 ? "" : "s"
      } and resets the current raffle. This cannot be undone.`,
      confirmLabel: "Clear entries",
    });
  }, [session.participants.length, session.winnerHistory.length]);

  const requestNewRaffle = useCallback(() => {
    if (session.winnerHistory.length === 0 && session.state !== "COMPLETED") {
      dispatch({ type: "NEW_RAFFLE" });
      setBulkDirty(false);
      return;
    }
    setConfirm({
      kind: "new-raffle",
      title: "Start a new raffle?",
      message:
        "This clears the winner history and resets progress. Participants stay in the list.",
      confirmLabel: "New Raffle",
    });
  }, [session.winnerHistory.length, session.state]);

  const requestFinish = useCallback(() => {
    if (session.winnerHandling !== "keep" || !session.currentWinnerId) return;
    setConfirm({
      kind: "finish",
      title: "Finish this raffle?",
      message:
        "This ends the session and keeps the winner history. You can start a new raffle afterward.",
      confirmLabel: "Finish Raffle",
    });
  }, [session.winnerHandling, session.currentWinnerId]);

  const beginDraw = useCallback(
    (
      eligibleIds: readonly string[],
      winnerId: string,
      durationMs: number,
      action: "START_DRAW" | "NEXT_DRAW_START",
    ) => {
      const token = ++drawToken.current;
      cancelCatMotion();
      const startedAt = performance.now();
      const reduceMotion = window.matchMedia(
        "(prefers-reduced-motion: reduce)",
      ).matches;
      const startPulseMs = reduceMotion
        ? 0
        : MIN_START_PULSE_MS +
          Math.random() * (MAX_START_PULSE_MS - MIN_START_PULSE_MS);

      setCatPulse(
        reduceMotion
          ? { duration: 0, delay: 0 }
          : {
              duration:
                START_PULSE_DURATION_MIN +
                Math.random() *
                  (START_PULSE_DURATION_MAX - START_PULSE_DURATION_MIN),
              delay: Math.random() * START_PULSE_DELAY_MAX,
            },
      );

      dispatch({ type: action, winnerId, durationMs, startedAt });

      void runDraw(eligibleIds, winnerId, durationMs, {
        start: { ...catPosRef.current },
        destination: destinationFor,
        moveTo: moveCat,
        startPulseMs,
        onWalking: () =>
          dispatch({ type: "CAT_STATE", catState: "WALKING" }),
        onVisitArrived: (id) => {
          if (token === drawToken.current) {
            dispatch({ type: "VISIT_ARRIVED", id });
          }
        },
        onVisitDeparted: (id) => {
          if (token === drawToken.current) {
            dispatch({ type: "VISIT_DEPARTED", id });
          }
        },
        onWinner: (id) => {
          if (token === drawToken.current) {
            dispatch({ type: "WINNER_FOUND", id });
          }
        },
        isCancelled: () => token !== drawToken.current,
        randomPause: () =>
          MIN_VISIT_PAUSE_MS +
          Math.random() * (MAX_VISIT_PAUSE_MS - MIN_VISIT_PAUSE_MS),
      }).then((result) => {
        if (result === "cancelled") return;
        if (token === drawToken.current) {
          dispatch({ type: "WAITING_FOR_NEXT" });
        }
      });
    },
    [cancelCatMotion, destinationFor, moveCat],
  );

  const handleStart = useCallback(() => {
    if (session.state !== "READY") return;
    if (bulkDirty) {
      setError("Update or clear the bulk list before starting.");
      return;
    }
    if (session.eligibleIds.length === 0) return;
    if (session.drawDurationMs < MIN_DRAW_MS) return;

    const winner = selectWinner(session.participants, session.eligibleIds);
    if (!winner) return;

    beginDraw(
      session.eligibleIds,
      winner.id,
      session.drawDurationMs,
      "START_DRAW",
    );
  }, [
    beginDraw,
    bulkDirty,
    session.drawDurationMs,
    session.eligibleIds,
    session.participants,
    session.state,
  ]);

  const handleNextDraw = useCallback(() => {
    const nextEligible =
      session.winnerHandling === "remove"
        ? session.eligibleIds.filter(
            (id) => id !== session.currentWinnerId,
          )
        : session.eligibleIds;

    if (nextEligible.length === 0) {
      drawToken.current += 1;
      cancelCatMotion();
      dispatch({ type: "NEXT_DRAW" });
      return;
    }

    const winner = selectWinner(session.participants, nextEligible);
    if (!winner) {
      drawToken.current += 1;
      cancelCatMotion();
      dispatch({ type: "NEXT_DRAW" });
      return;
    }

    beginDraw(
      nextEligible,
      winner.id,
      session.drawDurationMs,
      "NEXT_DRAW_START",
    );
  }, [
    beginDraw,
    cancelCatMotion,
    session.currentWinnerId,
    session.drawDurationMs,
    session.eligibleIds,
    session.participants,
    session.winnerHandling,
  ]);

  const cancelConfirm = useCallback(() => setConfirm(null), []);

  const handleConfirm = useCallback(() => {
    if (!confirm) return;
    switch (confirm.kind) {
      case "clear":
        dispatch({ type: "CLEAR_ENTRIES" });
        setBulkDirty(false);
        break;
      case "new-raffle":
        dispatch({ type: "NEW_RAFFLE" });
        setBulkDirty(false);
        break;
      case "finish":
        dispatch({ type: "FINISH_RAFFLE" });
        break;
      case "load-demo":
        dispatch({ type: "LOAD_DEMO", participants: createDemoParticipants() });
        setBulkDirty(false);
        break;
    }
    setError(null);
    setConfirm(null);
  }, [confirm]);

  const currentWinnerParticipant = session.currentWinnerId
    ? participantById.get(session.currentWinnerId) ?? null
    : null;
  const previousRecord = lastWinner(session);
  const fallbackWinner = previousRecord
    ? participantById.get(previousRecord.participantId) ?? null
    : null;
  const bannerWinner = currentWinnerParticipant ?? fallbackWinner;
  const announcing =
    session.state === "WINNER_FOUND" ||
    session.state === "WAITING_FOR_NEXT_DRAW" ||
    session.state === "COMPLETED";
  const canFinish =
    session.winnerHandling === "keep" &&
    (session.state === "WINNER_FOUND" ||
      session.state === "WAITING_FOR_NEXT_DRAW") &&
    Boolean(session.currentWinnerId);
  const bannerRemaining =
    session.winnerHandling === "keep"
      ? session.participants.length
      : Math.max(0, session.eligibleIds.length);

  const catClassName = [
    "cat",
    session.catState === "WALKING" ? "is-walking" : "",
    session.catState === "THINKING" ? "is-thinking" : "",
    session.catState === "WINNER_IDLE" ? "is-winner-idle" : "",
    session.catState === "PULSING" ? "is-pulsing" : "",
  ]
    .filter(Boolean)
    .join(" ");

  return (
    <div className="app" data-state={visualState}>
      <header className="topbar">
        <div className="topbar__left">
          {showSetupPanel && (
            <button
              type="button"
              className={`menu-toggle${menuOpen ? " is-open" : ""}`}
              onClick={() => setMenuOpen((value) => !value)}
              aria-label={menuOpen ? "Close menu" : "Open menu"}
              aria-expanded={menuOpen}
            >
              {menuOpen ? (
                <svg viewBox="0 0 24 24" aria-hidden="true">
                  <path d="M6 6l12 12M18 6L6 18" />
                </svg>
              ) : (
                <svg viewBox="0 0 24 24" aria-hidden="true">
                  <path d="M4 7h16M4 12h16M4 17h16" />
                </svg>
              )}
            </button>
          )}
          <div className="brand">
            <span className="brand__mark" aria-hidden="true">
              🐱
            </span>
            <div className="brand__text">
              <h1>Whisker Atlas</h1>
              <span className={`pill pill--${session.mode}`}>
                {session.mode === "demo" ? "Demo Mode" : "Actual Mode"}
              </span>
            </div>
          </div>
        </div>
        <div className="stats">
          {showModeInTopbar && (
            <span className={`pill pill--${session.winnerHandling}`}>
              {session.winnerHandling === "keep" ? "Keep Winner" : "Remove Winner"}
            </span>
          )}
          <span>
            {session.winnerHandling === "keep"
              ? session.participants.length
              : session.eligibleIds.length}
            {" "}
            in draw
          </span>
          {showHistoryInTopbar && (
            <>
              <span className="stats__sep" aria-hidden="true">
                ·
              </span>
              <span>{historyLabel}</span>
            </>
          )}
        </div>
      </header>

      <div className="stage">
        <div className="workspace">
          <main className="playground" ref={playgroundRef} aria-label="Raffle playground">
            {tiles.map((tile) => {
              const participant = participantById.get(tile.id);
              if (!participant) return null;
              return (
                <Coupon
                  key={tile.id}
                  id={tile.id}
                  name={participant.name}
                  layout={tile}
                  active={
                    session.currentDestinationId === tile.id &&
                    (session.catState === "THINKING" ||
                      session.catState === "WINNER_IDLE")
                  }
                  winner={isCouponWinner(
                    session.state,
                    session.currentWinnerId,
                    tile.id,
                  )}
                  previousWinner={
                    session.winnerHandling === "keep" &&
                    previousWinnerIds.has(tile.id)
                  }
                />
              );
            })}

            {tiles.length > 0 && (
              <div
                ref={catRef}
                className={catClassName}
                style={
                  {
                    "--cat-pulse-duration": `${catPulse.duration}ms`,
                    "--cat-pulse-delay": `${catPulse.delay}ms`,
                  } as CSSProperties
                }
                aria-hidden="true"
              >
                <CatArt />
              </div>
            )}

            {tiles.length === 0 && (
              <div className="empty">
                <span className="empty__emoji" aria-hidden="true">
                  🐱
                </span>
                <h2>No participants yet</h2>
                <p>Add names in the panel to start your raffle.</p>
              </div>
            )}
          </main>

          <Overlay
            active={showSetupPanel && menuOpen}
            onEscape={() => setMenuOpen(false)}
            label="Raffle controls"
          >
            {showSetupPanel && menuOpen ? (
              <Controls
                session={session}
                canManage={canManage}
                canChangeMode={canChangeMode}
                bulkDraft={bulkDraft}
                bulkDirty={bulkDirty}
                error={error}
                nameCount={preview.count}
                tooMany={preview.tooMany}
                everyoneHasWon={everyoneHasWon}
                onBulkChange={handleBulkChange}
                onCommitBulk={handleCommitBulk}
                onAdd={handleAdd}
                onEdit={handleEdit}
                onRemove={handleRemove}
                onLoadDemo={handleLoadDemo}
                onClear={handleClear}
                onStart={handleStart}
                onNewRaffle={requestNewRaffle}
                onDurationChange={(ms) =>
                  dispatch({ type: "SET_DURATION", durationMs: ms })
                }
                onWinnerHandlingChange={(mode) =>
                  dispatch({ type: "SET_WINNER_HANDLING", winnerHandling: mode })
                }
                menuOpen={menuOpen}
              />
            ) : null}
          </Overlay>
        </div>

        <Overlay active={announcing} label="Winner announcement">
          <WinnerBanner
            state={session.state}
            winner={bannerWinner}
            remaining={bannerRemaining}
            participantCount={session.participants.length}
            winnerHandling={session.winnerHandling}
            winnerHistory={session.winnerHistory}
            currentWinnerId={session.currentWinnerId}
            finishedByUser={session.finishedByUser}
            canFinish={canFinish}
            onNextDraw={handleNextDraw}
            onFinishRaffle={requestFinish}
            onNewRaffle={requestNewRaffle}
          />
        </Overlay>

        <Overlay
          active={Boolean(confirm)}
          onEscape={cancelConfirm}
          label="Confirmation"
        >
          <ConfirmDialog
            request={confirm}
            onConfirm={handleConfirm}
            onCancel={cancelConfirm}
          />
        </Overlay>
      </div>
    </div>
  );
}