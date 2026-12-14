import test from "node:test";
import assert from "node:assert/strict";

import {
  MAX_PARTICIPANTS,
  inspectNames,
  parseParticipants,
} from "../src/raffle/participants.ts";
import {
  randomIndex,
  secureRandomIndex,
  selectWinner,
  selectWinnerIndex,
  selectWinners,
} from "../src/raffle/winnerSelection.ts";
import {
  canChangeWinnerCount,
  canChangeWinnerHandling,
  canManageParticipants,
  createSession,
  raffleReducer,
  MIN_DRAW_MS,
} from "../src/raffle/raffleReducer.ts";
import {
  appendWinnerRecord,
  createWinnerRecord,
  hasEveryoneWon,
  visiblePreviousWinnerIds,
} from "../src/raffle/winnerHistory.ts";
import {
  DRAW_PRESETS,
  FINAL_TOLERANCE_MS,
  MAX_VISIT_PAUSE_MS,
  MIN_HESITATE_MS,
  MIN_VISIT_PAUSE_MS,
  minDrawDurationForWinnerCount,
  runDraw,
} from "../src/raffle/drawController.ts";
import { remainingDrawTime, resumeRemainingMs } from "../src/raffle/timing.ts";
import {
  CAT_HEIGHT,
  CAT_WIDTH,
  couponMetrics,
  fontFor,
  scatterCoupons,
} from "../src/layout/couponLayout.ts";
import { isCouponMarked, isCouponWinner, isWinnerRevealed } from "../src/raffle/reveal.ts";
import { filterTiles, scaleTiles } from "../src/layout/stableLayout.ts";
import { STORAGE_KEY, loadSession, loadSetup, normalizeSession, normalizeSetup, saveSession, saveSetup } from "../src/storage.ts";

const people = (names) =>
  names.map((name, index) => ({ id: `p${index}`, name }));

const three = people(["Alice", "Bob", "Carol"]);
const five = people(["A", "B", "C", "D", "E"]);

function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function assertTilesFit(tiles, area) {
  assert.ok(tiles.length > 0, "expected tiles");
  for (const tile of tiles) {
    assert.ok(
      tile.x >= area.minX - 0.01 &&
        tile.y >= area.minY - 0.01 &&
        tile.x + tile.w <= area.maxX + 0.01 &&
        tile.y + tile.h <= area.maxY + 0.01,
      `tile outside area: ${tile.id} ${tile.x},${tile.y} ${tile.w}x${tile.h}`,
    );
  }
  for (let i = 0; i < tiles.length; i += 1) {
    for (let j = i + 1; j < tiles.length; j += 1) {
      const a = tiles[i];
      const b = tiles[j];
      const overlap =
        a.x < b.x + b.w &&
        b.x < a.x + a.w &&
        a.y < b.y + b.h &&
        b.y < a.y + a.h;
      assert.ok(!overlap, `tiles overlap: ${a.id} / ${b.id}`);
    }
  }
}

test("parsing: trims, skips blanks, keeps duplicates as separate entries", () => {
  const result = parseParticipants("  Alice \n\nBob\r\n  Carol  ");
  assert.equal(result.error, null);
  assert.deepEqual(
    result.participants.map((entry) => entry.name),
    ["Alice", "Bob", "Carol"],
  );
  assert.equal(new Set(result.participants.map((entry) => entry.id)).size, 3);

  const duplicates = parseParticipants("Same\nSame\nSame");
  assert.equal(duplicates.error, null);
  assert.equal(duplicates.participants.length, 3);
  assert.equal(
    new Set(duplicates.participants.map((entry) => entry.id)).size,
    3,
  );
});

test("parsing: empty input and the 200-participant cap", () => {
  const empty = parseParticipants("\n \n");
  assert.equal(empty.participants.length, 0);
  assert.match(empty.error, /Add at least one name/);

  const tooMany = parseParticipants(
    Array.from({ length: MAX_PARTICIPANTS + 1 }, (_, index) => `P${index}`).join(
      "\n",
    ),
  );
  assert.equal(tooMany.participants.length, 0);
  assert.match(tooMany.error, /200 or fewer/);

  const exact = parseParticipants(
    Array.from({ length: MAX_PARTICIPANTS }, (_, index) => `P${index}`).join(
      "\n",
    ),
  );
  assert.equal(exact.error, null);
  assert.equal(exact.participants.length, MAX_PARTICIPANTS);
});

test("inspectNames: counts non-blank lines and reports the cap", () => {
  assert.deepEqual(inspectNames("a\n\nb"), { count: 2, tooMany: false });
  assert.deepEqual(inspectNames(""), { count: 0, tooMany: false });
  const many = inspectNames(
    Array.from({ length: MAX_PARTICIPANTS + 5 }, (_, index) => `P${index}`).join(
      "\n",
    ),
  );
  assert.equal(many.count, MAX_PARTICIPANTS + 5);
  assert.equal(many.tooMany, true);
});

test("winner selection: deterministic indices and eligible-only lookup", () => {
  assert.equal(selectWinnerIndex(three.map((entry) => entry.id), () => 0), 0);
  assert.equal(
    selectWinnerIndex(three.map((entry) => entry.id), (count) => count - 1),
    2,
  );
  assert.equal(selectWinnerIndex([], () => 0), -1);

  const eligible = ["p1", "p2"];
  assert.equal(selectWinner(three, eligible, () => 0).id, "p1");
  assert.equal(selectWinner(three, eligible, (count) => count - 1).id, "p2");
  assert.equal(selectWinner(three, [], () => 0), null);
});

test("selectWinners: unique picks without replacement and respects eligibility", () => {
  const picked = selectWinners(
    five,
    ["p0", "p1", "p2", "p3", "p4"],
    3,
    () => 0,
  );
  assert.equal(picked.length, 3);
  assert.deepEqual(
    picked.map((winner) => winner.id),
    ["p0", "p1", "p2"],
  );

  const shuffledOrder = selectWinners(
    five,
    ["p0", "p1", "p2", "p3", "p4"],
    3,
    (count) => count - 1,
  );
  assert.equal(shuffledOrder.length, 3);
  assert.equal(new Set(shuffledOrder.map((winner) => winner.id)).size, 3);

  const limited = selectWinners(three, ["p0", "p1"], 5, (count) => count - 1);
  assert.equal(limited.length, 2);
  assert.equal(new Set(limited.map((winner) => winner.id)).size, 2);

  for (let seed = 1; seed <= 25; seed += 1) {
    const random = mulberry32(seed);
    const draw = selectWinners(
      five,
      ["p0", "p1", "p2", "p3", "p4"],
      3,
      (count) => Math.floor(random() * count),
    );
    assert.equal(draw.length, 3);
    assert.equal(new Set(draw.map((winner) => winner.id)).size, 3);
    for (const winner of draw) {
      assert.ok(["p0", "p1", "p2", "p3", "p4"].includes(winner.id));
    }
  }
});

test("randomIndex: clamps and handles empty pools", () => {
  assert.equal(randomIndex(0, () => 0.5), -1);
  assert.equal(randomIndex(5, () => 0), 0);
  assert.equal(randomIndex(5, () => 1), 4);
  assert.equal(randomIndex(5, () => 0.999999999999), 4);
});

test("secureRandomIndex: total for edge counts and in range otherwise", () => {
  assert.equal(secureRandomIndex(0), -1);
  assert.equal(secureRandomIndex(1), 0);
  for (let index = 0; index < 300; index += 1) {
    const value = secureRandomIndex(7);
    assert.ok(value >= 0 && value < 7);
  }
});

test("reducer: createSession and SET_LIST reset the round", () => {
  const session = createSession(three, 30000);
  assert.equal(session.state, "READY");
  assert.equal(session.winnerCount, 1);
  assert.deepEqual(session.eligibleIds, ["p0", "p1", "p2"]);
  assert.deepEqual(session.winnerHistory, []);
  assert.equal(session.winnerHandling, "remove");
  assert.equal(session.drawNumber, 0);
  assert.equal(session.drawDurationMs, 30000);
  assert.deepEqual(session.currentWinnerIds, []);

  const replaced = raffleReducer(session, {
    type: "SET_LIST",
    participants: people(["Dana", "Eli"]),
    winnerHandling: "keep",
  });
  assert.equal(replaced.state, "READY");
  assert.equal(replaced.winnerHandling, "keep");
  assert.deepEqual(replaced.eligibleIds, ["p0", "p1"]);
  assert.equal(replaced.drawId, session.drawId + 1);
});

test("reducer: SET_DURATION enforces the 15s minimum and locks mid-draw", () => {
  const session = createSession(three, 30000);
  assert.equal(raffleReducer(session, { type: "SET_DURATION", durationMs: 10000 }), session);
  assert.equal(
    raffleReducer(session, { type: "SET_DURATION", durationMs: MIN_DRAW_MS }).drawDurationMs,
    15000,
  );

  const started = raffleReducer(session, {
    type: "START_DRAW",
    winnerIds: ["p0"],
    durationMs: 15000,
    startedAt: 1000,
  });
  assert.equal(
    raffleReducer(started, { type: "SET_DURATION", durationMs: 45000 }),
    started,
  );
});

test("reducer: START_DRAW requires the configured winner count and locks the list", () => {
  const session = createSession(three, 30000);
  const invalid = raffleReducer(session, {
    type: "START_DRAW",
    winnerIds: ["missing"],
    durationMs: 15000,
    startedAt: 0,
  });
  assert.equal(invalid, session);

  const wrongCount = raffleReducer(session, {
    type: "START_DRAW",
    winnerIds: ["p0", "p1"],
    durationMs: 15000,
    startedAt: 0,
  });
  assert.equal(wrongCount, session);

  const started = raffleReducer(session, {
    type: "START_DRAW",
    winnerIds: ["p1"],
    durationMs: 15000,
    startedAt: 5000,
  });
  assert.equal(started.state, "EXPLORING");
  assert.deepEqual(started.currentWinnerIds, ["p1"]);
  assert.equal(started.drawDeadline, 20000);
  assert.deepEqual(started.visitedIds, []);
  assert.equal(started.catState, "PULSING");

  const listEdit = raffleReducer(started, {
    type: "SET_LIST",
    participants: people(["Zoe"]),
    winnerHandling: "keep",
  });
  assert.equal(listEdit, started);
});

test("reducer: visits record arrivals/departures and ignore out-of-turn events", () => {
  const session = createSession(three, 30000);
  const started = raffleReducer(session, {
    type: "START_DRAW",
    winnerIds: ["p0"],
    durationMs: 15000,
    startedAt: 0,
  });

  const arrived = raffleReducer(started, { type: "VISIT_ARRIVED", id: "p1" });
  assert.deepEqual(arrived.visitedIds, ["p1"]);
  assert.equal(arrived.currentDestinationId, "p1");
  assert.equal(arrived.catState, "THINKING");

  const again = raffleReducer(arrived, { type: "VISIT_ARRIVED", id: "p1" });
  assert.deepEqual(again.visitedIds, ["p1"]);

  const departed = raffleReducer(again, { type: "VISIT_DEPARTED", id: "p1" });
  assert.equal(departed.currentDestinationId, null);
  assert.equal(departed.catState, "WALKING");

  const spoof = { ...started, state: "WINNER_FOUND" };
  const late = raffleReducer(spoof, { type: "VISIT_ARRIVED", id: "p2" });
  assert.equal(late, spoof);
  assert.equal(late.state, "WINNER_FOUND");
  assert.deepEqual(late.visitedIds, []);
  assert.notEqual(late, started);
});

test("reducer: one winner is recorded, final winner completes, and Next Draw advances", () => {
  const session = createSession(three, 30000);
  const started = raffleReducer(session, {
    type: "START_DRAW",
    winnerIds: ["p0"],
    durationMs: 15000,
    startedAt: 0,
  });
  const found = raffleReducer(started, { type: "WINNER_FOUND", winnerIds: ["p0"] });
  assert.equal(found.state, "WINNER_FOUND");
  assert.equal(found.catState, "WINNER_IDLE");
  assert.equal(found.currentDestinationId, null, "no coupon should stay active in the final state");
  assert.equal(found.drawDeadline, null);
  assert.deepEqual(
    found.winnerHistory.map((entry) => entry.participantId),
    ["p0"],
  );
  assert.equal(found.winnerHistory[0].drawNumber, 1);
  assert.equal(found.winnerHistory[0].mode, "remove");
  assert.deepEqual(found.eligibleIds, ["p1", "p2"]);

  const waiting = raffleReducer(found, { type: "WAITING_FOR_NEXT" });
  assert.equal(waiting.state, "WAITING_FOR_NEXT_DRAW");

  const next = raffleReducer(waiting, { type: "NEXT_DRAW" });
  assert.equal(next.state, "READY");
  assert.deepEqual(next.eligibleIds, ["p1", "p2"]);
  assert.deepEqual(
    next.winnerHistory.map((entry) => entry.participantId),
    ["p0"],
  );
  assert.deepEqual(next.currentWinnerIds, []);
  assert.deepEqual(next.visitedIds, []);

  const started2 = raffleReducer(next, {
    type: "START_DRAW",
    winnerIds: ["p1"],
    durationMs: 15000,
    startedAt: 10000,
  });
  const found2 = raffleReducer(started2, { type: "WINNER_FOUND", winnerIds: ["p1"] });
  const next2 = raffleReducer(found2, { type: "NEXT_DRAW" });
  assert.equal(next2.state, "READY");
  assert.deepEqual(next2.eligibleIds, ["p2"]);
  assert.equal(next2.winnerHistory.length, 2);

  const started3 = raffleReducer(next2, {
    type: "START_DRAW",
    winnerIds: ["p2"],
    durationMs: 15000,
    startedAt: 20000,
  });
  const found3 = raffleReducer(started3, { type: "WINNER_FOUND", winnerIds: ["p2"] });
  assert.equal(found3.state, "COMPLETED");
  assert.deepEqual(
    found3.winnerHistory.map((entry) => entry.participantId),
    ["p0", "p1", "p2"],
  );
  assert.deepEqual(
    found3.winnerHistory.map((entry) => entry.drawNumber),
    [1, 2, 3],
  );
  assert.deepEqual(found3.eligibleIds, []);

  const newRaffle = raffleReducer(found3, { type: "NEW_RAFFLE" });
  assert.equal(newRaffle.state, "READY");
  assert.deepEqual(newRaffle.eligibleIds, ["p0", "p1", "p2"]);
  assert.deepEqual(newRaffle.winnerHistory, []);
  assert.equal(newRaffle.winnerHandling, "remove");
  assert.equal(newRaffle.winnerCount, 1);
  assert.deepEqual(
    newRaffle.participants.map((entry) => entry.name),
    ["Alice", "Bob", "Carol"],
  );
});

test("reducer: multi-winner draw records each winner and completes when too few remain", () => {
  const session = createSession(five, 30000, "remove", 3);
  assert.equal(session.winnerCount, 3);

  const started = raffleReducer(session, {
    type: "START_DRAW",
    winnerIds: ["p0", "p1", "p2"],
    durationMs: 15000,
    startedAt: 0,
  });
  assert.equal(started.state, "EXPLORING");
  assert.deepEqual(started.currentWinnerIds, ["p0", "p1", "p2"]);
  assert.equal(started.drawNumber, 1);

  const found = raffleReducer(started, {
    type: "WINNER_FOUND",
    winnerIds: ["p0", "p1", "p2"],
  });
  assert.equal(found.state, "COMPLETED");
  assert.deepEqual(found.eligibleIds, ["p3", "p4"]);
  assert.equal(found.winnerHistory.length, 3);
  assert.deepEqual(
    found.winnerHistory.map((entry) => entry.drawNumber),
    [1, 1, 1],
  );
  assert.deepEqual(
    found.winnerHistory.map((entry) => entry.participantId),
    ["p0", "p1", "p2"],
  );

  assert.equal(raffleReducer(found, { type: "NEXT_DRAW" }), found);
});

test("reducer: multi-winner remove keeps drawing while enough remain", () => {
  const six = people(["F0", "F1", "F2", "F3", "F4", "F5"]);
  const session = createSession(six, 30000, "remove", 3);

  const firstStart = raffleReducer(session, {
    type: "START_DRAW",
    winnerIds: ["p0", "p1", "p2"],
    durationMs: 15000,
    startedAt: 0,
  });
  const firstFound = raffleReducer(firstStart, {
    type: "WINNER_FOUND",
    winnerIds: ["p0", "p1", "p2"],
  });
  assert.equal(firstFound.state, "WINNER_FOUND");
  assert.deepEqual(firstFound.eligibleIds, ["p3", "p4", "p5"]);

  const waiting = raffleReducer(firstFound, { type: "WAITING_FOR_NEXT" });
  assert.equal(waiting.state, "WAITING_FOR_NEXT_DRAW");
  const next = raffleReducer(waiting, { type: "NEXT_DRAW" });
  assert.equal(next.state, "READY");
  assert.deepEqual(next.eligibleIds, ["p3", "p4", "p5"]);

  const secondStart = raffleReducer(next, {
    type: "START_DRAW",
    winnerIds: ["p3", "p4", "p5"],
    durationMs: 15000,
    startedAt: 20000,
  });
  const secondFound = raffleReducer(secondStart, {
    type: "WINNER_FOUND",
    winnerIds: ["p3", "p4", "p5"],
  });
  assert.equal(secondFound.state, "COMPLETED");
  assert.equal(secondFound.winnerHistory.length, 6);
  assert.deepEqual(
    secondFound.winnerHistory.map((entry) => entry.drawNumber),
    [1, 1, 1, 2, 2, 2],
  );
});

test("reducer: multi-winner Keep Winner keeps the full pool and records repeats", () => {
  const session = createSession(five, 30000, "keep", 3);
  const started = raffleReducer(session, {
    type: "START_DRAW",
    winnerIds: ["p0", "p1", "p2"],
    durationMs: 15000,
    startedAt: 0,
  });
  const found = raffleReducer(started, {
    type: "WINNER_FOUND",
    winnerIds: ["p0", "p1", "p2"],
  });
  assert.equal(found.state, "WINNER_FOUND");
  assert.deepEqual(found.eligibleIds, ["p0", "p1", "p2", "p3", "p4"]);
  assert.equal(found.winnerHistory.length, 3);

  const waiting = raffleReducer(found, { type: "WAITING_FOR_NEXT" });
  const next = raffleReducer(waiting, {
    type: "NEXT_DRAW_START",
    winnerIds: ["p3", "p4", "p0"],
    durationMs: 15000,
    startedAt: 20000,
  });
  assert.equal(next.state, "EXPLORING");
  assert.deepEqual(next.currentWinnerIds, ["p3", "p4", "p0"]);
  assert.deepEqual(next.eligibleIds, ["p0", "p1", "p2", "p3", "p4"]);
  assert.equal(next.drawNumber, 2);
  assert.equal(next.winnerHistory.length, 3);

  const found2 = raffleReducer(next, {
    type: "WINNER_FOUND",
    winnerIds: ["p3", "p4", "p0"],
  });
  assert.equal(found2.winnerHistory.length, 6);
  assert.deepEqual(
    found2.winnerHistory.map((entry) => entry.drawNumber),
    [1, 1, 1, 2, 2, 2],
  );
  assert.deepEqual(found2.eligibleIds, ["p0", "p1", "p2", "p3", "p4"]);
});

test("reducer: multiple winners require a longer draw duration", () => {
  const many = people(["M1", "M2", "M3", "M4", "M5"]);
  const session = createSession(many, 15000, "remove", 1);
  const two = raffleReducer(session, { type: "SET_WINNER_COUNT", winnerCount: 2 });
  assert.equal(two.winnerCount, 2);
  assert.equal(two.drawDurationMs, 30000);

  const four = raffleReducer(two, { type: "SET_WINNER_COUNT", winnerCount: 4 });
  assert.equal(four.winnerCount, 4);
  assert.equal(four.drawDurationMs, 30000);

  const five = raffleReducer(four, { type: "SET_WINNER_COUNT", winnerCount: 5 });
  assert.equal(five.winnerCount, 5);
  assert.equal(five.drawDurationMs, 45000);

  const clamped = raffleReducer(four, { type: "SET_DURATION", durationMs: 15000 });
  assert.equal(clamped.drawDurationMs, 30000);
});

test("reducer: winner count is clamped and locked once a draw starts", () => {
  const session = createSession(three, 30000, "remove", 2);
  assert.equal(session.winnerCount, 2);
  assert.equal(raffleReducer(session, { type: "SET_WINNER_COUNT", winnerCount: 0 }), session);
  assert.equal(
    raffleReducer(session, { type: "SET_WINNER_COUNT", winnerCount: 99 }).winnerCount,
    3,
  );

  const badStart = raffleReducer(session, {
    type: "START_DRAW",
    winnerIds: ["p0"],
    durationMs: 15000,
    startedAt: 0,
  });
  assert.equal(badStart, session);

  const started = raffleReducer(session, {
    type: "START_DRAW",
    winnerIds: ["p0", "p1"],
    durationMs: 15000,
    startedAt: 0,
  });
  assert.equal(started.winnerCount, 2);
  assert.equal(started.drawDurationMs, 30000);
  assert.equal(
    raffleReducer(started, { type: "SET_WINNER_COUNT", winnerCount: 3 }),
    started,
  );
  assert.equal(canChangeWinnerCount(started), false);
});

test("reducer: NEXT_DRAW_START applies mode and enters exploring with a pulse", () => {
  const base = createSession(three, 30000);
  const started = raffleReducer(base, {
    type: "START_DRAW",
    winnerIds: ["p0"],
    durationMs: 15000,
    startedAt: 0,
  });
  const found = raffleReducer(started, { type: "WINNER_FOUND", winnerIds: ["p0"] });
  const waiting = raffleReducer(found, { type: "WAITING_FOR_NEXT" });

  const next = raffleReducer(waiting, {
    type: "NEXT_DRAW_START",
    winnerIds: ["p1"],
    durationMs: 15000,
    startedAt: 20000,
  });
  assert.equal(next.state, "EXPLORING");
  assert.deepEqual(next.currentWinnerIds, ["p1"]);
  assert.equal(next.catState, "PULSING");
  assert.deepEqual(next.visitedIds, []);
  assert.equal(next.currentDestinationId, null);
  assert.deepEqual(next.eligibleIds, ["p1", "p2"]);
  assert.equal(next.drawNumber, 2);
  assert.equal(next.drawId, 2);
  assert.equal(next.drawDurationMs, 15000);
  assert.equal(next.drawStartedAt, 20000);
  assert.equal(next.drawDeadline, 35000);
  assert.equal(next.finishedByUser, false);
  assert.equal(next.winnerHistory.length, 1);

  const keepBase = createSession(three, 30000, "keep");
  const keepStarted = raffleReducer(keepBase, {
    type: "START_DRAW",
    winnerIds: ["p0"],
    durationMs: 15000,
    startedAt: 0,
  });
  const keepFound = raffleReducer(keepStarted, {
    type: "WINNER_FOUND",
    winnerIds: ["p0"],
  });
  const keepWaiting = raffleReducer(keepFound, { type: "WAITING_FOR_NEXT" });
  const keepNext = raffleReducer(keepWaiting, {
    type: "NEXT_DRAW_START",
    winnerIds: ["p0"],
    durationMs: 15000,
    startedAt: 20000,
  });
  assert.equal(keepNext.state, "EXPLORING");
  assert.deepEqual(keepNext.currentWinnerIds, ["p0"]);
  assert.deepEqual(keepNext.eligibleIds, ["p0", "p1", "p2"]);
  assert.equal(keepNext.drawNumber, 2);

  const invalid = raffleReducer(waiting, {
    type: "NEXT_DRAW_START",
    winnerIds: ["missing"],
    durationMs: 15000,
    startedAt: 30000,
  });
  assert.equal(invalid, waiting);

  const tooShort = raffleReducer(waiting, {
    type: "NEXT_DRAW_START",
    winnerIds: ["p1"],
    durationMs: MIN_DRAW_MS - 1,
    startedAt: 30000,
  });
  assert.equal(tooShort, waiting);

  const wrongState = raffleReducer(base, {
    type: "NEXT_DRAW_START",
    winnerIds: ["p1"],
    durationMs: 15000,
    startedAt: 30000,
  });
  assert.equal(wrongState, base);
});

test("reducer: wrong winner ids and premature next draw are ignored", () => {
  const session = createSession(three, 30000);
  const started = raffleReducer(session, {
    type: "START_DRAW",
    winnerIds: ["p0"],
    durationMs: 15000,
    startedAt: 0,
  });
  assert.equal(
    raffleReducer(started, { type: "WINNER_FOUND", winnerIds: ["p1"] }),
    started,
  );
  assert.equal(raffleReducer(session, { type: "NEXT_DRAW" }), session);
});

test("reducer: clear/reset/set-list-empty transitions", () => {
  const session = createSession(three, 30000);
  const cleared = raffleReducer(session, { type: "CLEAR_ENTRIES" });
  assert.equal(cleared.state, "SETUP");
  assert.equal(cleared.winnerHandling, "remove");
  assert.equal(cleared.winnerCount, 1);
  assert.equal(cleared.drawNumber, 0);
  assert.equal(cleared.participants.length, 0);
  assert.deepEqual(cleared.eligibleIds, []);
  assert.deepEqual(cleared.winnerHistory, []);
  assert.equal(cleared.finishedByUser, false);

  const reset = raffleReducer(cleared, { type: "RESET" });
  assert.equal(reset.state, "SETUP");
  assert.equal(reset.winnerCount, 1);

  const emptyList = raffleReducer(cleared, {
    type: "SET_LIST",
    participants: [],
  });
  assert.equal(emptyList.state, "SETUP");

  const replaced = raffleReducer(cleared, {
    type: "SET_LIST",
    participants: people(["One", "Two"]),
    winnerHandling: "keep",
  });
  assert.equal(replaced.state, "READY");
  assert.equal(replaced.winnerHandling, "keep");
  assert.deepEqual(replaced.eligibleIds, ["p0", "p1"]);
});

test("reducer: Keep Winner keeps eligibility and records repeat wins separately", () => {
  const session = createSession(three, 30000, "keep");
  const started = raffleReducer(session, {
    type: "START_DRAW",
    winnerIds: ["p0"],
    durationMs: 15000,
    startedAt: 0,
  });
  const found = raffleReducer(started, { type: "WINNER_FOUND", winnerIds: ["p0"] });
  assert.equal(found.state, "WINNER_FOUND");
  assert.deepEqual(found.eligibleIds, ["p0", "p1", "p2"]);
  assert.equal(found.winnerHistory.length, 1);
  assert.equal(found.winnerHistory[0].drawNumber, 1);

  const waiting = raffleReducer(found, { type: "WAITING_FOR_NEXT" });
  const next = raffleReducer(waiting, { type: "NEXT_DRAW" });
  assert.equal(next.state, "READY");
  assert.deepEqual(next.eligibleIds, ["p0", "p1", "p2"]);
  assert.equal(next.winnerHistory.length, 1);

  const started2 = raffleReducer(next, {
    type: "START_DRAW",
    winnerIds: ["p0"],
    durationMs: 15000,
    startedAt: 10000,
  });
  const found2 = raffleReducer(started2, { type: "WINNER_FOUND", winnerIds: ["p0"] });
  assert.equal(found2.winnerHistory.length, 2);
  assert.deepEqual(
    found2.winnerHistory.map((entry) => entry.drawNumber),
    [1, 2],
  );
  assert.equal(found2.winnerHistory[1].participantId, "p0");
  assert.deepEqual(found2.eligibleIds, ["p0", "p1", "p2"]);

  const waiting2 = raffleReducer(found2, { type: "WAITING_FOR_NEXT" });
  const finished = raffleReducer(waiting2, { type: "FINISH_RAFFLE" });
  assert.equal(finished.state, "COMPLETED");
  assert.equal(finished.finishedByUser, true);
  assert.equal(finished.winnerHistory.length, 2);
  assert.deepEqual(finished.eligibleIds, ["p0", "p1", "p2"]);

  const fresh = raffleReducer(finished, { type: "NEW_RAFFLE" });
  assert.equal(fresh.state, "READY");
  assert.deepEqual(fresh.winnerHistory, []);
  assert.equal(fresh.winnerHandling, "remove");
  assert.deepEqual(fresh.eligibleIds, ["p0", "p1", "p2"]);
});

test("reducer: Keep Winner does not auto-complete when everyone has won", () => {
  let session = createSession(three, 30000, "keep");
  for (let index = 0; index < three.length; index += 1) {
    const started = raffleReducer(session, {
      type: "START_DRAW",
      winnerIds: [`p${index}`],
      durationMs: 15000,
      startedAt: index * 10000,
    });
    const found = raffleReducer(started, {
      type: "WINNER_FOUND",
      winnerIds: [`p${index}`],
    });
    assert.equal(found.state, "WINNER_FOUND");
    session = raffleReducer(found, { type: "WAITING_FOR_NEXT" });
    assert.equal(session.state, "WAITING_FOR_NEXT_DRAW");
    if (index < three.length - 1) {
      session = raffleReducer(session, { type: "NEXT_DRAW" });
      assert.equal(session.state, "READY");
      assert.deepEqual(session.eligibleIds, ["p0", "p1", "p2"]);
    }
  }
  assert.equal(hasEveryoneWon(session), true);
  assert.equal(session.winnerHistory.length, 3);

  const finished = raffleReducer(session, { type: "FINISH_RAFFLE" });
  assert.equal(finished.state, "COMPLETED");
  assert.equal(finished.finishedByUser, true);
  assert.equal(finished.winnerHistory.length, 3);
});

test("reducer: duplicate winner and next-draw events are ignored", () => {
  const session = createSession(three, 30000, "keep");
  const started = raffleReducer(session, {
    type: "START_DRAW",
    winnerIds: ["p0"],
    durationMs: 15000,
    startedAt: 0,
  });
  const found = raffleReducer(started, { type: "WINNER_FOUND", winnerIds: ["p0"] });
  assert.equal(
    raffleReducer(found, { type: "WINNER_FOUND", winnerIds: ["p0"] }),
    found,
  );

  const waiting = raffleReducer(found, { type: "WAITING_FOR_NEXT" });
  const next = raffleReducer(waiting, { type: "NEXT_DRAW" });
  assert.equal(raffleReducer(next, { type: "NEXT_DRAW" }), next);
  assert.equal(next.state, "READY");
  assert.equal(next.winnerHistory.length, 1);
});

test("reducer: winner-handling mode changes before the first draw and locks after", () => {
  const session = createSession(three, 30000, "remove");
  assert.equal(canChangeWinnerHandling(session), true);
  const kept = raffleReducer(session, {
    type: "SET_WINNER_HANDLING",
    winnerHandling: "keep",
  });
  assert.equal(kept.winnerHandling, "keep");

  const started = raffleReducer(kept, {
    type: "START_DRAW",
    winnerIds: ["p0"],
    durationMs: 15000,
    startedAt: 0,
  });
  assert.equal(canChangeWinnerHandling(started), false);
  assert.equal(
    raffleReducer(started, {
      type: "SET_WINNER_HANDLING",
      winnerHandling: "remove",
    }),
    started,
  );

  const found = raffleReducer(started, { type: "WINNER_FOUND", winnerIds: ["p0"] });
  assert.equal(canChangeWinnerHandling(found), false);
  assert.equal(
    raffleReducer(found, {
      type: "SET_WINNER_HANDLING",
      winnerHandling: "remove",
    }),
    found,
  );
});

test("reducer: participant management works before the first draw and locks after", () => {
  const session = createSession(people(["Alice", "Bob"]), 30000, "keep");
  assert.equal(canManageParticipants(session), true);

  const added = raffleReducer(session, {
    type: "ADD_PARTICIPANT",
    name: "  Carol  ",
  });
  assert.equal(added.participants.length, 3);
  assert.equal(added.participants[2].name, "Carol");
  assert.deepEqual(added.eligibleIds, added.participants.map((p) => p.id));

  const edited = raffleReducer(added, {
    type: "EDIT_PARTICIPANT",
    id: "p1",
    name: "  Bob  ",
  });
  assert.equal(edited.participants[1].name, "Bob");
  assert.equal(edited.participants[1].id, "p1");

  const removed = raffleReducer(edited, {
    type: "REMOVE_PARTICIPANT",
    id: "p0",
  });
  assert.equal(removed.participants.length, 2);
  assert.deepEqual(removed.eligibleIds, removed.participants.map((p) => p.id));

  let emptied = removed;
  for (const participant of [...removed.participants]) {
    emptied = raffleReducer(emptied, {
      type: "REMOVE_PARTICIPANT",
      id: participant.id,
    });
  }
  assert.equal(emptied.state, "SETUP");
  assert.equal(emptied.participants.length, 0);

  assert.equal(
    raffleReducer(session, { type: "ADD_PARTICIPANT", name: "   " }),
    session,
  );
  assert.equal(
    raffleReducer(session, { type: "EDIT_PARTICIPANT", id: "missing", name: "X" }),
    session,
  );

  const started = raffleReducer(session, {
    type: "START_DRAW",
    winnerIds: ["p0"],
    durationMs: 15000,
    startedAt: 0,
  });
  const found = raffleReducer(started, { type: "WINNER_FOUND", winnerIds: ["p0"] });
  const waiting = raffleReducer(found, { type: "WAITING_FOR_NEXT" });
  assert.equal(canManageParticipants(waiting), false);
  assert.equal(
    raffleReducer(waiting, { type: "ADD_PARTICIPANT", name: "New" }),
    waiting,
  );
  assert.equal(
    raffleReducer(waiting, {
      type: "SET_LIST",
      participants: people(["X"]),
    }),
    waiting,
  );
});

test("reducer: Finish Raffle is only available in Keep Winner mode", () => {
  const session = createSession(three, 30000, "remove");
  const started = raffleReducer(session, {
    type: "START_DRAW",
    winnerIds: ["p0"],
    durationMs: 15000,
    startedAt: 0,
  });
  assert.equal(raffleReducer(started, { type: "FINISH_RAFFLE" }), started);
  const found = raffleReducer(started, { type: "WINNER_FOUND", winnerIds: ["p0"] });
  assert.equal(raffleReducer(found, { type: "FINISH_RAFFLE" }), found);
});

test("reducer: New Raffle is allowed mid-draw and clears history/progress", () => {
  const session = createSession(five, 30000, "keep", 2);
  const started = raffleReducer(session, {
    type: "START_DRAW",
    winnerIds: ["p0", "p1"],
    durationMs: 15000,
    startedAt: 0,
  });
  assert.equal(started.state, "EXPLORING");

  const fresh = raffleReducer(started, { type: "NEW_RAFFLE" });
  assert.equal(fresh.state, "READY");
  assert.deepEqual(fresh.eligibleIds, ["p0", "p1", "p2", "p3", "p4"]);
  assert.deepEqual(fresh.winnerHistory, []);
  assert.deepEqual(fresh.currentWinnerIds, []);
  assert.equal(fresh.winnerCount, 2);
  assert.equal(fresh.winnerHandling, "remove");
  assert.equal(fresh.drawNumber, 0);
});

test("winner history helpers: dedupe by draw + participant and track previous winners", () => {
  const participants = people(["Alice", "Bob"]);
  const alice = participants[0];
  const bob = participants[1];

  const one = appendWinnerRecord([], createWinnerRecord(1, alice, "keep"));
  const duplicated = appendWinnerRecord(
    one,
    createWinnerRecord(1, alice, "keep"),
  );
  assert.equal(duplicated.length, 1);

  const two = appendWinnerRecord(one, createWinnerRecord(2, alice, "keep"));
  assert.equal(two.length, 2);
  const three = appendWinnerRecord(two, createWinnerRecord(3, bob, "keep"));
  assert.equal(three.length, 3);

  const session = {
    ...createSession(people(["Alice", "Bob"]), 30000, "keep"),
    winnerHistory: three,
    currentWinnerIds: [],
  };
  assert.equal(visiblePreviousWinnerIds(session).size, 2);
  assert.equal(hasEveryoneWon(session), true);
  assert.equal(
    visiblePreviousWinnerIds({ ...session, currentWinnerIds: ["p0"] }).has("p0"),
    false,
  );
});

function makeDeps(ids, destinations, { clock = 0, onWinners } = {}) {
  let current = clock;
  const visits = [];
  const winnerArrivals = [];
  const winnerMarks = [];
  const feints = [];
  const moves = [];
  let winner = null;
  const deps = {
    start: { x: 0, y: 0 },
    destination: (id) => destinations[id] ?? null,
    moveTo: async (destination, durationMs) => {
      moves.push({ destination, durationMs, at: current });
      current += durationMs;
    },
    onWalking: () => {},
    onVisitArrived: (id) => visits.push(id),
    onVisitDeparted: () => {},
    onWinnerArrived: (id) => {
      winnerArrivals.push({ id, at: current });
    },
    onWinnerMarked: (id) => {
      winnerMarks.push({ id, at: current });
    },
    onWinnerDeparted: () => {},
    onFeint: (feintId, targetId) => {
      feints.push({ feintId, targetId, at: current });
    },
    onWinners: (ids) => {
      winner = ids;
      onWinners?.(ids);
    },
    isCancelled: () => false,
    now: () => current,
    sleep: async (ms) => {
      current += ms;
    },
    randomPause: () => 1000,
    random: () => 0.5,
  };
  return {
    deps,
    visits,
    winnerArrivals,
    winnerMarks,
    feints,
    moves,
    getWinner: () => winner,
    getClock: () => current,
  };
}

test("draw engine: single winner is fixed and the draw fills the full duration", async () => {
  const ids = ["p0", "p1", "p2", "p3", "p4"];
  const destinations = Object.fromEntries(
    ids.map((id, index) => [id, { x: 300 + index * 200, y: 200 }]),
  );
  const winnerId = "p4";

  const { deps, winnerMarks, moves, getWinner, getClock } = makeDeps(ids, destinations);
  const result = await runDraw(ids, [winnerId], 15000, deps);
  assert.equal(result, "winner");
  assert.deepEqual(getWinner(), [winnerId]);
  assert.deepEqual(winnerMarks.map((mark) => mark.id), [winnerId]);
  assert.equal(moves.at(-1).destination.x, destinations[winnerId].x);
  assert.equal(moves.at(-1).destination.y, destinations[winnerId].y);
  assert.ok(
    getClock() >= 15000 - 1,
    `draw should run to the full deadline: ${getClock()}ms`,
  );
  assert.ok(
    getClock() <= 15000 + FINAL_TOLERANCE_MS + 1,
    `draw exceeded budget: ${getClock()}ms`,
  );
});

test("draw engine: multiple winners are all visited and announced once", async () => {
  const ids = ["p0", "p1", "p2", "p3", "p4", "p5"];
  const destinations = Object.fromEntries(
    ids.map((id, index) => [id, { x: 200 + index * 180, y: 200 }]),
  );
  const winnerIds = ["p0", "p2", "p4"];

  const { deps, winnerArrivals, moves, getWinner, getClock } = makeDeps(ids, destinations);
  const result = await runDraw(ids, winnerIds, 15000, deps);
  assert.equal(result, "winner");
  assert.deepEqual([...getWinner()].sort(), [...winnerIds].sort());
  assert.deepEqual(
    winnerArrivals.map((entry) => entry.id).sort(),
    [...winnerIds].sort(),
    "every winner should be approached",
  );
  const winnerDestinations = winnerIds.map((id) => destinations[id]);
  assert.ok(
    moves.some((move) =>
      winnerDestinations.some(
        (dest) =>
          move.destination.x === dest.x && move.destination.y === dest.y,
      ),
    ),
  );
  assert.ok(
    getClock() <= 15000 + FINAL_TOLERANCE_MS + 1,
    `draw exceeded budget: ${getClock()}ms`,
  );
});

test("draw engine: start pulse delays the first move", async () => {
  const ids = ["p0", "p1"];
  const destinations = { p0: { x: 0, y: 0 }, p1: { x: 500, y: 0 } };
  let clock = 0;
  const moves = [];
  const sleeps = [];
  let winners = null;
  const deps = {
    start: { x: 0, y: 0 },
    destination: (id) => destinations[id] ?? null,
    moveTo: async (destination, durationMs) => {
      moves.push({ destination, durationMs, at: clock });
      clock += durationMs;
    },
    onWalking: () => {},
    onVisitArrived: () => {},
    onVisitDeparted: () => {},
    onWinners: (ids) => {
      winners = ids;
    },
    isCancelled: () => false,
    startPulseMs: 250,
    now: () => clock,
    sleep: async (ms) => {
      sleeps.push(ms);
      clock += ms;
    },
    randomPause: () => 1000,
    random: () => 0.5,
  };

  const result = await runDraw(ids, ["p1"], 15000, deps);
  assert.equal(result, "winner");
  assert.deepEqual(winners, ["p1"]);
  assert.equal(sleeps[0], 250);
  assert.equal(moves[0].at, 250);
});

test("draw engine: a single participant announces after the reveal hold", async () => {
  const ids = ["p0"];
  const destinations = { p0: { x: 900, y: 400 } };
  let clock = 0;
  const moves = [];
  let winners = null;
  let winnerAt = 0;
  let markedAt = 0;
  const deps = {
    start: { x: 0, y: 0 },
    destination: (id) => destinations[id] ?? null,
    moveTo: async (destination, durationMs) => {
      moves.push({ destination, durationMs, at: clock });
      clock += durationMs;
    },
    onWalking: () => {},
    onVisitArrived: () => {},
    onVisitDeparted: () => {},
    onWinnerMarked: () => {
      markedAt = clock;
    },
    onWinners: (ids) => {
      winners = ids;
      winnerAt = clock;
    },
    isCancelled: () => false,
    now: () => clock,
    sleep: async (ms) => {
      clock += ms;
    },
    randomPause: () => 1000,
    random: () => 0.5,
  };

  const result = await runDraw(ids, ["p0"], 15000, deps);
  assert.equal(result, "winner");
  assert.deepEqual(winners, ["p0"]);
  assert.equal(moves.at(-1).destination.x, 900);
  const arrival = moves.at(-1).at + moves.at(-1).durationMs;
  assert.ok(
    markedAt >= arrival + MIN_HESITATE_MS - 1,
    `mark should follow the arrival hesitation: ${markedAt}ms`,
  );
  assert.ok(
    winnerAt >= 15000 - 1,
    `draw should run to the full deadline: ${winnerAt}ms`,
  );
  assert.ok(
    winnerAt <= 15000 + FINAL_TOLERANCE_MS + 1,
    `draw exceeded budget: ${winnerAt}ms`,
  );
});

test("draw engine: multiple winners interleave feints, wanders and marks", async () => {
  const ids = ["p0", "p1", "p2", "p3", "p4", "p5"];
  const destinations = Object.fromEntries(
    ids.map((id, index) => [id, { x: 200 + index * 180, y: 200 }]),
  );
  const winnerIds = ["p0", "p2", "p4"];

  const {
    deps,
    winnerArrivals,
    winnerMarks,
    feints,
    moves,
    getWinner,
    getClock,
  } = makeDeps(ids, destinations);
  const result = await runDraw(ids, winnerIds, 30000, deps);
  assert.equal(result, "winner");
  assert.deepEqual([...getWinner()].sort(), [...winnerIds].sort());
  assert.deepEqual(
    winnerMarks.map((mark) => mark.id).sort(),
    [...winnerIds].sort(),
    "every winner should be marked once",
  );

  assert.ok(feints.length >= 1, "expected at least one feint");
  for (const feint of feints) {
    assert.notEqual(feint.feintId, feint.targetId);
    const mark = winnerMarks.find((entry) => entry.id === feint.feintId);
    assert.ok(mark, "feint winner should be marked later");
    assert.ok(
      mark.at > feint.at,
      "feint winner should not be marked during the feint",
    );
  }

  const arrivalTime = new Map();
  for (const mark of winnerMarks) {
    const candidates = winnerArrivals.filter(
      (entry) => entry.id === mark.id && entry.at <= mark.at + 1,
    );
    const last = candidates[candidates.length - 1];
    assert.ok(last, `${mark.id} should be approached before marking`);
    arrivalTime.set(mark.id, last.at);
    assert.ok(
      mark.at >= last.at + MIN_HESITATE_MS - 1,
      `mark should follow the arrival hesitation: ${mark.id}`,
    );
  }

  const isWinnerMove = (move) =>
    winnerIds.some(
      (id) =>
        destinations[id].x === move.destination.x &&
        destinations[id].y === move.destination.y,
    );
  const firstWinnerMove = moves.findIndex(isWinnerMove);
  if (firstWinnerMove > 0) {
    for (const move of moves.slice(0, firstWinnerMove)) {
      assert.ok(
        !isWinnerMove(move),
        `wander targeted a winner: ${move.destination.x},${move.destination.y}`,
      );
    }
  }
  assert.ok(
    arrivalTime.get(winnerMarks[0].id) > 2000,
    `first winner should not be immediate: ${arrivalTime.get(winnerMarks[0].id)}ms`,
  );

  const markMoveIndexes = winnerMarks.map((mark) => {
    const index = moves.findLastIndex(
      (move) =>
        move.destination.x === destinations[mark.id].x &&
        move.destination.y === destinations[mark.id].y &&
        move.at + move.durationMs <= mark.at + 1,
    );
    assert.ok(index >= 0, `mark move should exist for ${mark.id}`);
    return index;
  });

  const gapsWithWander = [];
  for (let i = 1; i < markMoveIndexes.length; i += 1) {
    const between = moves.slice(markMoveIndexes[i - 1] + 1, markMoveIndexes[i]);
    if (between.some((move) => !isWinnerMove(move))) gapsWithWander.push(i);
  }
  assert.ok(
    gapsWithWander.length >= 1,
    "expected a feint or non-winner wander between winners",
  );

  assert.ok(
    winnerMarks.at(-1).at < 30000 - FINAL_TOLERANCE_MS,
    `last winner should be marked before the deadline: ${winnerMarks.at(-1).at}ms`,
  );
  assert.ok(
    getClock() >= 30000 - 1,
    `draw should run to the full deadline: ${getClock()}ms`,
  );
  assert.ok(
    getClock() <= 30000 + FINAL_TOLERANCE_MS + 1,
    `draw exceeded budget: ${getClock()}ms`,
  );
});

test("draw engine: multiple winners schedule marks across the full draw", async () => {
  const ids = ["p0", "p1", "p2", "p3", "p4", "p5", "p6", "p7", "p8", "p9"];
  const destinations = Object.fromEntries(
    ids.map((id, index) => [id, { x: 200 + index * 150, y: 200 }]),
  );
  const winnerIds = ["p0", "p3", "p6", "p9"];

  const { deps, winnerMarks, getClock } = makeDeps(ids, destinations);
  const result = await runDraw(ids, winnerIds, 30000, deps);
  assert.equal(result, "winner");
  assert.equal(winnerMarks.length, 4);

  const times = winnerMarks.map((mark) => mark.at).sort((a, b) => a - b);
  assert.ok(
    times[0] >= 4000,
    `first mark should be delayed for suspense: ${times[0]}ms`,
  );
  assert.ok(
    times[3] <= 26000,
    `last mark should leave time for the final hold: ${times[3]}ms`,
  );
  for (let i = 1; i < times.length; i += 1) {
    assert.ok(
      times[i] - times[i - 1] >= 2500,
      `marks should be spread out, gap was ${times[i] - times[i - 1]}ms`,
    );
  }
  assert.ok(
    getClock() >= 30000 - 1,
    `draw should run to the full deadline: ${getClock()}ms`,
  );
  assert.ok(
    getClock() <= 30000 + FINAL_TOLERANCE_MS + 1,
    `draw exceeded budget: ${getClock()}ms`,
  );
});

test("draw engine: five winners spread marks over the longer draw", async () => {
  const ids = Array.from({ length: 12 }, (_, index) => `q${index}`);
  const destinations = Object.fromEntries(
    ids.map((id, index) => [id, { x: 150 + index * 120, y: 220 }]),
  );
  const winnerIds = ["q0", "q2", "q4", "q7", "q11"];

  const { deps, winnerMarks, getClock } = makeDeps(ids, destinations);
  const result = await runDraw(ids, winnerIds, 45000, deps);
  assert.equal(result, "winner");
  assert.equal(winnerMarks.length, 5);

  const times = winnerMarks.map((mark) => mark.at).sort((a, b) => a - b);
  assert.ok(
    times[0] >= 5000,
    `first mark should be delayed for suspense: ${times[0]}ms`,
  );
  assert.ok(
    times[4] <= 39000,
    `last mark should leave time for the final hold: ${times[4]}ms`,
  );
  for (let i = 1; i < times.length; i += 1) {
    assert.ok(
      times[i] - times[i - 1] >= 4000,
      `marks should be spread out, gap was ${times[i] - times[i - 1]}ms`,
    );
  }
  assert.ok(
    getClock() >= 45000 - 1,
    `draw should run to the full deadline: ${getClock()}ms`,
  );
  assert.ok(
    getClock() <= 45000 + FINAL_TOLERANCE_MS + 1,
    `draw exceeded budget: ${getClock()}ms`,
  );
});

test("draw engine: cancellation stops the run", async () => {
  const ids = ["p0", "p1", "p2", "p3", "p4"];
  const destinations = Object.fromEntries(
    ids.map((id, index) => [id, { x: 300 + index * 200, y: 200 }]),
  );
  let clock = 0;
  const deps = {
    start: { x: 0, y: 0 },
    destination: (id) => destinations[id] ?? null,
    moveTo: async (_destination, durationMs) => {
      clock += durationMs;
    },
    onWalking: () => {},
    onVisitArrived: () => {},
    onVisitDeparted: () => {},
    onWinners: () => {},
    isCancelled: () => clock >= 1500,
    now: () => clock,
    sleep: async (ms) => {
      clock += ms;
    },
    randomPause: () => 1000,
    random: () => 0.5,
  };
  assert.equal(await runDraw(ids, ["p4"], 15000, deps), "cancelled");
});

test("layout: 12 default coupons fit at full scale without overlap", () => {
  const items = people(["Alex", "Bianca", "Carlo", "Diana", "Evan", "Fiona", "Gio", "Hana", "Ivan", "Jessa", "Kyle", "Lina"]).map((entry) => ({
    id: entry.id,
    name: entry.name,
  }));
  const area = { minX: 54, minY: 46, maxX: 886, maxY: 674 };
  const tiles = scatterCoupons(items, area, 14, mulberry32(7));
  assert.equal(tiles.length, 12);
  assert.ok(tiles.every((tile) => tile.scale === 1));
  assertTilesFit(tiles, area);
});

test("layout: 200 coupons scale down and still fit without overlap", () => {
  const items = Array.from({ length: 200 }, (_, index) => ({
    id: `p${index}`,
    name: `P${index}`,
  }));
  const area = { minX: 54, minY: 46, maxX: 886, maxY: 674 };
  const tiles = scatterCoupons(items, area, 14, mulberry32(99));
  assert.equal(tiles.length, 200);
  assert.ok(tiles.every((tile) => tile.scale < 1));
  assertTilesFit(tiles, area);
});

test("layout: empty input and long-name metrics", () => {
  assert.deepEqual(
    scatterCoupons([], { minX: 0, minY: 0, maxX: 100, maxY: 100 }),
    [],
  );
  const short = couponMetrics("Alex");
  assert.equal(short.fontSize, 20);
  assert.equal(short.height, 80);
  assert.equal(short.width, 110);

  const long = couponMetrics("A".repeat(40));
  assert.equal(fontFor("A".repeat(40)), 12);
  assert.equal(long.fontSize, 12);
  assert.equal(long.width, 332);
  assert.equal(long.height, 80);
  assert.equal(CAT_WIDTH, 40);
  assert.equal(CAT_HEIGHT, 34);
});

test("draw presets include the 15s minimum and the supported ladder", () => {
  assert.equal(DRAW_PRESETS[0].ms, 15000);
  assert.deepEqual(
    DRAW_PRESETS.map((preset) => preset.ms),
    [15000, 30000, 45000, 60000, 90000, 120000],
  );
  assert.ok(MIN_VISIT_PAUSE_MS < MAX_VISIT_PAUSE_MS);
  assert.ok(FINAL_TOLERANCE_MS > 0);
});

test("reducer: winner marking records the visit without activating the coupon", () => {
  let session = createSession(five, 30000, "remove", 2);
  session = raffleReducer(session, {
    type: "START_DRAW",
    winnerIds: ["p0", "p1"],
    durationMs: 30000,
    startedAt: 0,
  });
  assert.equal(session.state, "EXPLORING");

  session = raffleReducer(session, { type: "WINNER_MARKED", id: "p0" });
  assert.deepEqual(session.visitedIds, ["p0"]);
  assert.equal(session.currentDestinationId, null);
  assert.equal(session.catState, "THINKING");

  session = raffleReducer(session, { type: "WINNER_MARKED", id: "p0" });
  assert.deepEqual(session.visitedIds, ["p0"], "duplicate mark ignored");

  session = raffleReducer(session, { type: "WINNER_MARKED", id: "p2" });
  assert.deepEqual(session.visitedIds, ["p0"], "non-winner mark ignored");

  session = raffleReducer(session, { type: "WINNER_MARKED", id: "p1" });
  assert.deepEqual(session.visitedIds, ["p0", "p1"]);
});

test("reveal: winners mark progressively after the cat arrives", () => {
  assert.equal(isCouponMarked("EXPLORING", ["p1"], [], "p1"), false);
  assert.equal(isCouponMarked("EXPLORING", ["p1"], ["p1"], "p1"), true);
  assert.equal(isCouponMarked("EXPLORING", ["p1"], ["p0"], "p1"), false);
  assert.equal(isCouponMarked("EXPLORING", ["p1"], ["p1"], "p0"), false);
  assert.equal(isCouponMarked("WINNER_FOUND", ["p1"], [], "p1"), true);
  assert.equal(isCouponMarked("COMPLETED", ["p1"], [], "p1"), true);
});

test("reveal: winning coupons stay hidden until the cat arrives", () => {
  const winnerId = "p1";
  assert.equal(isWinnerRevealed("READY"), false);
  assert.equal(isWinnerRevealed("EXPLORING"), false);
  assert.equal(isCouponWinner("EXPLORING", [winnerId], winnerId), false);
  assert.equal(isCouponWinner("EXPLORING", [winnerId], "p0"), false);

  assert.equal(isWinnerRevealed("WINNER_FOUND"), true);
  assert.equal(isCouponWinner("WINNER_FOUND", [winnerId], winnerId), true);
  assert.equal(isCouponWinner("WINNER_FOUND", [winnerId], "p0"), false);

  assert.equal(isWinnerRevealed("WAITING_FOR_NEXT_DRAW"), true);
  assert.equal(isCouponWinner("WAITING_FOR_NEXT_DRAW", [winnerId], winnerId), true);

  assert.equal(isWinnerRevealed("COMPLETED"), true);
  assert.equal(isCouponWinner("COMPLETED", [winnerId], winnerId), true);
  assert.equal(isCouponWinner("COMPLETED", [], winnerId), false);
});

test("stable layout: filtering a winner keeps the remaining positions", () => {
  const tiles = [
    { id: "a", x: 10, y: 20, w: 80, h: 60, scale: 1 },
    { id: "b", x: 120, y: 30, w: 90, h: 70, scale: 1 },
    { id: "c", x: 230, y: 15, w: 70, h: 50, scale: 1 },
  ];
  const filtered = filterTiles(tiles, ["a", "c"]);
  assert.deepEqual(filtered.map((tile) => tile.id), ["a", "c"]);
  assert.equal(filtered[0].x, 10);
  assert.equal(filtered[1].x, 230);
});

test("stable layout: scaling preserves order and relative geometry", () => {
  const tiles = [
    { id: "a", x: 10, y: 20, w: 80, h: 60, scale: 1 },
    { id: "b", x: 120, y: 30, w: 90, h: 70, scale: 1 },
  ];
  const scaled = scaleTiles(tiles, 1000, 700, 800, 560);
  assert.deepEqual(scaled.map((tile) => tile.id), tiles.map((tile) => tile.id));
  const scale = 0.8;
  const offsetX = (800 - 1000 * scale) / 2;
  const offsetY = (560 - 700 * scale) / 2;
  assert.equal(scaled[0].x, tiles[0].x * scale + offsetX);
  assert.equal(scaled[0].y, tiles[0].y * scale + offsetY);
  assert.equal(scaled[0].w, tiles[0].w * scale);
  assert.equal(scaled[0].scale, tiles[0].scale * scale);
});

function memoryStorage(initial = {}) {
  const data = new Map(Object.entries(initial));
  return {
    getItem: (key) => data.get(key) ?? null,
    setItem: (key, value) => {
      data.set(key, String(value));
    },
    removeItem: (key) => {
      data.delete(key);
    },
    clear: () => data.clear(),
    key: (index) => [...data.keys()][index] ?? null,
    get length() {
      return data.size;
    },
  };
}

test("storage: round-trips setup and clamps the winner count", () => {
  const storage = memoryStorage();
  const setup = {
    participants: [
      { id: "a", name: "Alice" },
      { id: "b", name: "Bob" },
      { id: "c", name: "Carol" },
    ],
    winnerCount: 99,
    winnerHandling: "keep",
    drawDurationMs: 45000,
  };
  saveSetup(setup, storage);
  const loaded = loadSetup(storage);
  assert.ok(loaded);
  assert.deepEqual(loaded.participants, setup.participants);
  assert.equal(loaded.winnerCount, 3);
  assert.equal(loaded.winnerHandling, "keep");
  assert.equal(loaded.drawDurationMs, 45000);
});

test("storage: an empty list persists as empty instead of restoring defaults", () => {
  const storage = memoryStorage();
  saveSetup(
    {
      participants: [],
      winnerCount: 1,
      winnerHandling: "remove",
      drawDurationMs: 30000,
    },
    storage,
  );
  const loaded = loadSetup(storage);
  assert.ok(loaded);
  assert.equal(loaded.participants.length, 0);
  assert.equal(loaded.winnerCount, 1);
});

test("storage: corrupt or incompatible data falls back to null", () => {
  assert.equal(normalizeSetup(null), null);
  assert.equal(normalizeSetup({ participants: "nope" }), null);
  assert.equal(normalizeSetup({ participants: [{ id: "a", name: "   " }] }), null);
  assert.equal(normalizeSetup({ participants: [{ name: "No id" }] }), null);

  const broken = memoryStorage({ [STORAGE_KEY]: "{not json" });
  assert.equal(loadSetup(broken), null);
});

test("storage: repairs duplicate ids and rejects oversized lists", () => {
  const normalized = normalizeSetup({
    participants: [
      { id: "same", name: "A" },
      { id: "same", name: "B" },
      { id: "c", name: "C" },
    ],
    winnerCount: 2,
    winnerHandling: "remove",
    drawDurationMs: 30000,
  });
  assert.ok(normalized);
  assert.equal(normalized.participants.length, 3);
  assert.equal(new Set(normalized.participants.map((p) => p.id)).size, 3);

  const tooLarge = normalizeSetup({
    participants: Array.from({ length: 201 }, (_, index) => ({
      id: `p${index}`,
      name: `P${index}`,
    })),
    winnerCount: 1,
    winnerHandling: "remove",
    drawDurationMs: 30000,
  });
  assert.equal(tooLarge, null);
});

test("storage: invalid settings fall back to safe defaults", () => {
  const normalized = normalizeSetup({
    participants: [
      { id: "a", name: "Alice" },
      { id: "b", name: "Bob" },
    ],
    winnerCount: 0,
    winnerHandling: "sideways",
    drawDurationMs: 5000,
  });
  assert.ok(normalized);
  assert.equal(normalized.winnerCount, 1);
  assert.equal(normalized.winnerHandling, "remove");
  assert.equal(normalized.drawDurationMs, 30000);
});

test("storage: round-trips a full session including an active draw", () => {
  const storage = memoryStorage();
  const session = {
    state: "EXPLORING",
    catState: "WALKING",
    winnerCount: 2,
    winnerHandling: "remove",
    participants: [
      { id: "a", name: "Alice" },
      { id: "b", name: "Bob" },
      { id: "c", name: "Carol" },
    ],
    eligibleIds: ["a", "b", "c"],
    winnerHistory: [
      {
        drawNumber: 1,
        participantId: "a",
        participantName: "Alice",
        mode: "remove",
      },
    ],
    visitedIds: ["b"],
    currentWinnerIds: ["b", "c"],
    currentDestinationId: "c",
    drawDurationMs: 30000,
    drawNumber: 2,
    drawId: 2,
    drawStartedAt: 1000,
    drawDeadline: 31000,
    finishedByUser: false,
  };

  saveSession(session, storage);
  const loaded = loadSession(storage);
  assert.ok(loaded);
  assert.equal(loaded.state, "EXPLORING");
  assert.deepEqual(loaded.currentWinnerIds, ["b", "c"]);
  assert.deepEqual(loaded.winnerHistory, session.winnerHistory);
  assert.equal(loaded.drawDeadline, 31000);
  assert.deepEqual(loaded.visitedIds, ["b"]);
});

test("storage: READY restores history but clears transient draw fields", () => {
  const storage = memoryStorage();
  const session = {
    state: "READY",
    catState: "IDLE",
    winnerCount: 2,
    winnerHandling: "remove",
    participants: [
      { id: "a", name: "Alice" },
      { id: "b", name: "Bob" },
      { id: "c", name: "Carol" },
    ],
    eligibleIds: ["b", "c"],
    winnerHistory: [
      {
        drawNumber: 1,
        participantId: "a",
        participantName: "Alice",
        mode: "remove",
      },
    ],
    visitedIds: ["b"],
    currentWinnerIds: ["b", "c"],
    currentDestinationId: "c",
    drawDurationMs: 30000,
    drawNumber: 1,
    drawId: 2,
    drawStartedAt: 1000,
    drawDeadline: 31000,
    finishedByUser: false,
  };

  saveSession(session, storage);
  const loaded = loadSession(storage);
  assert.ok(loaded);
  assert.equal(loaded.state, "READY");
  assert.deepEqual(loaded.currentWinnerIds, []);
  assert.equal(loaded.drawDeadline, null);
  assert.deepEqual(loaded.visitedIds, []);
  assert.equal(loaded.winnerHistory.length, 1);
  assert.deepEqual(loaded.eligibleIds, ["b", "c"]);
});

test("storage: corrupt session history falls back to null", () => {
  const storage = memoryStorage();
  const session = {
    state: "EXPLORING",
    catState: "IDLE",
    winnerCount: 1,
    winnerHandling: "remove",
    participants: [{ id: "a", name: "Alice" }],
    eligibleIds: ["a"],
    winnerHistory: [
      {
        drawNumber: 0,
        participantId: "a",
        participantName: "Alice",
        mode: "remove",
      },
    ],
    visitedIds: [],
    currentWinnerIds: ["a"],
    currentDestinationId: "a",
    drawDurationMs: 30000,
    drawNumber: 1,
    drawId: 1,
    drawStartedAt: 0,
    drawDeadline: 30000,
    finishedByUser: false,
  };

  assert.equal(normalizeSession(session), null);
  saveSession(session, storage);
  assert.equal(loadSession(storage), null);
});

test("timing: draw deadlines are wall-clock and resume correctly", () => {
  assert.equal(remainingDrawTime(1000, 400), 600);
  assert.equal(remainingDrawTime(1000, 1000), 0);
  assert.equal(remainingDrawTime(1000, 1200), -200);
  assert.equal(remainingDrawTime(null, 0), 0);
  assert.equal(
    resumeRemainingMs({ drawDeadline: null, drawDurationMs: 15000 }, 0),
    15000,
  );
  assert.equal(
    resumeRemainingMs({ drawDeadline: 2000, drawDurationMs: 15000 }, 1200),
    800,
  );
  assert.equal(
    resumeRemainingMs({ drawDeadline: 1000, drawDurationMs: 15000 }, 1200),
    -200,
  );
});