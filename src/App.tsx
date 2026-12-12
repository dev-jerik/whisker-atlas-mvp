import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useReducer,
  useRef,
  useState,
} from "react";
import { CatArt } from "./components/CatArt";
import { Controls } from "./components/Controls";
import { Coupon } from "./components/Coupon";
import { WinnerBanner } from "./components/WinnerBanner";
import { DEMO_TEXT, createDemoParticipants } from "./names";
import { CAT_WIDTH, CAT_HEIGHT, scatterCoupons } from "./layout/couponLayout";
import { filterTiles, scaleTiles } from "./layout/stableLayout";
import {
  MAX_VISIT_PAUSE_MS,
  MIN_VISIT_PAUSE_MS,
  runDraw,
} from "./raffle/drawController";
import {
  createSession,
  raffleReducer,
  MIN_DRAW_MS,
} from "./raffle/raffleReducer";
import { inspectNames, parseParticipants } from "./raffle/participants";
import { isCouponWinner } from "./raffle/reveal";
import { selectWinner } from "./raffle/winnerSelection";
import type { LayoutTile, Point, RaffleSession } from "./types";

const INITIAL_DURATION_MS = 30000;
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
  const [draft, setDraft] = useState(DEMO_TEXT);
  const [committedDraft, setCommittedDraft] = useState(DEMO_TEXT);
  const [edited, setEdited] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [now, setNow] = useState(() =>
    typeof performance !== "undefined" ? performance.now() : Date.now(),
  );
  const [size, setSize] = useState({ w: 0, h: 0 });
  const [flipped, setFlipped] = useState(false);
  const [menuOpen, setMenuOpen] = useState(true);

  const playgroundRef = useRef<HTMLElement>(null);
  const catRef = useRef<HTMLDivElement>(null);
  const catPosRef = useRef<Point>({ x: 0, y: 0 });
  const drawToken = useRef(0);
  const catAnimRef = useRef<{ cancel: () => void } | null>(null);
  const lastLayoutKey = useRef("");

  const dirty = draft !== committedDraft;
  const preview = useMemo(() => inspectNames(draft), [draft]);

  const participantById = useMemo(
    () => new Map(session.participants.map((participant) => [participant.id, participant])),
    [session.participants],
  );

  const [layout, setLayout] = useState<{
    tiles: LayoutTile[];
    w: number;
    h: number;
  } | null>(null);
  const layoutKeyRef = useRef("");

    const announcementVisible =
        session.state === "WINNER_FOUND" ||
        session.state === "WAITING_FOR_NEXT_DRAW" ||
        session.state === "COMPLETED";

      useEffect(() => {
        const playground = playgroundRef.current;
        if (!playground) return;
        playground.classList.toggle("is-menu-open", menuOpen);
        playground.classList.toggle("is-announcement-open", announcementVisible);
      }, [menuOpen, announcementVisible, session.state]);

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
      filterTiles(layout.tiles, session.eligibleIds),
      layout.w,
      layout.h,
      size.w,
      size.h,
    );
  }, [layout, session.eligibleIds, size.w, size.h]);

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

  useEffect(() => {
    if (session.state !== "EXPLORING" || session.drawDeadline === null) return;
    setNow(performance.now());
    const timer = window.setInterval(() => setNow(performance.now()), 200);
    return () => window.clearInterval(timer);
  }, [session.state, session.drawDeadline]);

  const remainingMs =
    session.drawDeadline === null ? null : Math.max(0, session.drawDeadline - now);

  const positionCat = useCallback((x: number, y: number) => {
    const cat = catRef.current;
    if (!cat) return;
    catPosRef.current = { x, y };
    cat.style.transform = `translate3d(${x}px, ${y}px, 0)`;
  }, []);

  useEffect(() => {
    if (tiles.length === 0) return;

    if (
      session.state === "WINNER_FOUND" ||
      session.state === "WAITING_FOR_NEXT_DRAW"
    ) {
      const winnerTile = tiles.find(
        (entry) => entry.id === session.currentWinnerId,
      );
      if (winnerTile) {
        positionCat(
          winnerTile.x + winnerTile.w / 2 - CAT_WIDTH / 2,
          winnerTile.y + CAT_TOP_INSET,
        );
        setFlipped(false);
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
    setFlipped(false);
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
      setFlipped(destination.x > start.x + 1);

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

  const handleDraftChange = useCallback((value: string) => {
    setDraft(value);
    setEdited(true);
    setError(null);
  }, []);

  const handleCommit = useCallback(() => {
    const parsed = parseParticipants(draft);
    if (parsed.error) {
      setError(parsed.error);
      return;
    }
    dispatch({
      type: "SET_LIST",
      participants: parsed.participants,
      mode: edited ? "actual" : session.mode,
    });
    setCommittedDraft(draft);
    setError(null);
  }, [draft, edited, session.mode]);

  const handleClear = useCallback(() => {
    drawToken.current += 1;
    cancelCatMotion();
    dispatch({ type: "CLEAR_ENTRIES" });
    setDraft("");
    setCommittedDraft("");
    setEdited(false);
    setError(null);
  }, [cancelCatMotion]);

  const handleLoadDemo = useCallback(() => {
    drawToken.current += 1;
    cancelCatMotion();
    dispatch({ type: "LOAD_DEMO", participants: createDemoParticipants() });
    setDraft(DEMO_TEXT);
    setCommittedDraft(DEMO_TEXT);
    setEdited(false);
    setError(null);
  }, [cancelCatMotion]);

  const handleReset = useCallback(() => {
    drawToken.current += 1;
    cancelCatMotion();
    dispatch({ type: "RESET" });
    setDraft("");
    setCommittedDraft("");
    setEdited(false);
    setError(null);
  }, [cancelCatMotion]);

  const handleNewRaffle = useCallback(() => {
    drawToken.current += 1;
    cancelCatMotion();
    dispatch({ type: "NEW_RAFFLE" });
  }, [cancelCatMotion]);

  const handleNextDraw = useCallback(() => {
    drawToken.current += 1;
    cancelCatMotion();
    dispatch({ type: "NEXT_DRAW" });
  }, [cancelCatMotion]);

  const handleStart = useCallback(() => {
    if (session.state !== "READY") return;
    if (dirty) {
      setError("Update the list before starting.");
      return;
    }
    if (session.eligibleIds.length === 0) return;
    if (session.drawDurationMs < MIN_DRAW_MS) return;

    const winner = selectWinner(session.participants, session.eligibleIds);
    if (!winner) return;

    const token = ++drawToken.current;
    const startedAt = performance.now();
    dispatch({
      type: "START_DRAW",
      winnerId: winner.id,
      durationMs: session.drawDurationMs,
      startedAt,
    });

    void runDraw(
      session.eligibleIds,
      winner.id,
      session.drawDurationMs,
      {
        start: { ...catPosRef.current },
        destination: destinationFor,
        moveTo: moveCat,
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
      },
    ).then((result) => {
      if (result === "cancelled") return;
      if (token === drawToken.current) {
        dispatch({ type: "WAITING_FOR_NEXT" });
      }
    });
  }, [
    dirty,
    session.drawDurationMs,
    session.eligibleIds,
    session.participants,
    session.state,
    destinationFor,
    moveCat,
  ]);

  const catClassName = [
    "cat",
    session.catState === "WALKING" ? "is-walking" : "",
    session.catState === "THINKING" ? "is-thinking" : "",
    session.catState === "WINNER_IDLE" ? "is-winner-idle" : "",
    session.catState === "SELECT_DESTINATION" ? "is-selecting" : "",
    flipped ? "is-flipped" : "",
  ]
    .filter(Boolean)
    .join(" ");

  return (
    <div className="app">
      <header className="topbar">
        <div className="topbar__left">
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
          <span>{session.eligibleIds.length} in draw</span>
          <span className="stats__sep" aria-hidden="true">
            ·
          </span>
          <span>{session.winners.length} won</span>
        </div>
      </header>

      <div className="stage">
        <WinnerBanner
          state={session.state}
        winner={
          session.currentWinnerId
            ? participantById.get(session.currentWinnerId) ?? null
            : null
        }
        remaining={Math.max(0, session.eligibleIds.length - 1)}
        onNextDraw={handleNextDraw}
        onNewRaffle={handleNewRaffle}
      />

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
                winner={isCouponWinner(session.state, session.currentWinnerId, tile.id)}
              />
            );
          })}

          {tiles.length > 0 && (
            <div ref={catRef} className={catClassName} aria-hidden="true">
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

        <Controls
          session={session}
          draft={draft}
          dirty={dirty}
          error={error}
          nameCount={preview.count}
          tooMany={preview.tooMany}
          remainingMs={remainingMs}
          onDraftChange={handleDraftChange}
          onCommit={handleCommit}
          onClear={handleClear}
          onLoadDemo={handleLoadDemo}
          onStart={handleStart}
          onReset={handleReset}
          onDurationChange={(ms) => dispatch({ type: "SET_DURATION", durationMs: ms })}
          menuOpen={menuOpen}
        />
      </div>
      </div>
    </div>
  );
}