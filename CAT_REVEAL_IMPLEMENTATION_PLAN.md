# Whisker Atlas — Implementation Plan: Cat Animation Timing & Multiple-Selection Reveal

**Status:** Implemented and verified locally (54 unit tests, production build, and browser smoke tests). Requirements: `docs/WHISKER_ATLAS_REQUIREMENTS.md` remains v1.6 and is intentionally not updated; this plan records the implementation only.

**Goal:** Add the two behavior corrections without changing selection, eligibility, winner handling, layout, cat art, leg animations, or confetti logic.

---

## 1. Current behavior (verified)

- `src/raffle/drawController.ts` — `runDraw`:
  - Plays the optional start pulse, then alternates optional non-winner visits with a shuffled route to all winners.
  - Reserves time for the remaining winner route (`winnerRouteFrom`) and stops optional visits when the budget gets tight.
  - Waits until the draw deadline, then calls `onWinners` once.
  - Winner arrivals use `onWinnerArrived` / `onWinnerDeparted`; the app currently maps these to cat states only.
- `src/raffle/reveal.ts` — `isWinnerRevealed` / `isCouponWinner`:
  - Winner coupons are hidden in `EXPLORING` and shown only in `WINNER_FOUND`, `WAITING_FOR_NEXT_DRAW`, or `COMPLETED`.
- `src/App.tsx` — `runDrawSequence`:
  - Dispatches `CAT_STATE` for walking/thinking/winner idle.
  - `onWinnerArrived` sets `THINKING`; `onWinnerDeparted` sets `WALKING`.
  - `onWinners` dispatches `WINNER_FOUND`, which records history, applies winner handling, and clears the deadline.
  - `catPulse` state drives the starting-pulse CSS variables; `catState === "PULSING"` drives `.cat.is-pulsing`.
- `src/raffle/raffleReducer.ts`:
  - `START_DRAW` / `NEXT_DRAW_START` set `currentWinnerIds`, reset `visitedIds`, and start in `EXPLORING`.
  - `WINNER_FOUND` requires all winner ids, appends history, applies Remove/Keep handling, and sets `WINNER_IDLE`.
  - `VISIT_ARRIVED` / `VISIT_DEPARTED` maintain `visitedIds` and the current destination.
  - Reset/New Raffle clear `visitedIds` and `currentWinnerIds`.
- `src/components/Coupon.tsx` — the `winner` prop adds `is-winner`; `previousWinner` adds `is-previous-winner` and a star badge.
- `test/unit.test.mjs` — draw-engine tests use injected `now`, `sleep`, `moveTo`, and `random`; the reveal test asserts winners stay hidden in `EXPLORING`.

---

## 2. Design decisions to implement

These come from requirements v1.7 §16.1 and the alignment with Boss Jerik:

1. **Single winner:** after the cat reaches the winner, wait until its target (about 45% of the draw), then pulse to the deadline and announce once with confetti. The deadline is never extended and the draw fills the full duration.
2. **Multiple winners:** precompute a shuffled winner order and schedule each mark across the draw (18%–82% for three or more, 25%/80% for two). Before each mark, run a reveal-free wander (up to 3 waypoints, 6s cap, before the first; up to 4 waypoints, 12s cap, between winners) so the cat moves and the marks are separated. At each winner, the cat waits for its target before marking; after the last target it holds to the deadline, then announces all winners once. Duration minimums: 30s for 2–4 winners, 45s for 5+; the reducer and controls auto-bump a shorter request.
3. **Feint:** before most marks (85% for the first, 65% after), the cat heads toward a different, still-unmarked winner, stops beside it, pauses/thinks, then turns to the winner it actually marks. The feint winner is not marked and is marked later, so the marks are not a clean sequence. The feint path + pause must fit the mark budget; otherwise the normal wander is used. Recorded through `onFeint` for tests.
4. **Marking source:** reuse `visitedIds` + `currentWinnerIds` via a `WINNER_MARKED` action that appends the winner to `visitedIds` and sets `THINKING` without changing `currentDestinationId`, so the coupon does not pulse. A current winner is marked when it is in both. This avoids a new tracking field or separate tracking system. Reset/New Raffle already clear `visitedIds`.
5. **Wander exception:** if there are fewer than two non-winner destinations, skip the wander and go straight to the winner route. With two participants and two winners, there is no non-winner coupon to wander to.
6. **Timing:** mark targets and the final hold must not change the selected winners, eligibility, or the draw deadline. The deadline is authoritative; the draw fills it and announces once at the end. The last winner is targeted at 82% of the draw (80% for two), leaving a final hold for the announcement.

---

## 3. Proposed changes

### 3.1 `src/types.ts`
- Add `"WANDERING"` to `CatState`.
- No session schema change if marking reuses `visitedIds`.

### 3.2 `src/raffle/drawController.ts`
- Add constants:
  - `ANNOUNCE_DELAY_MIN_MS = 1000`, `ANNOUNCE_DELAY_MAX_MS = 2000`
  - `WANDER_MIN_WAYPOINTS = 3`, `WANDER_MAX_WAYPOINTS = 5`
  - `WANDER_TIGHT_MIN_WAYPOINTS = 2`, `WANDER_TIGHT_MAX_WAYPOINTS = 3`
- Add helpers:
  - `routeCost(from, ids)` using the existing `routeDuration` logic (travel only; no pauses).
  - `planWander(current, eligibleNonWinnerIds, destinations, winnerOrder, remainingMs, random)`:
    - Exclude winners and the current id.
    - Choose 3–5 waypoints; if the route plus the reserved winner route would exceed the budget, retry with 2–3; if still too much, return an empty route (skip wander).
    - Shuffle destinations and pick the count; avoid repeating the immediate previous waypoint if possible.
- In `runDraw`, after the start pulse:
  - If `winnerIds.length > 1`, precompute a shuffled visit order and per-winner targets (18%–82% of the draw, or 25%/80% for two). Before each winner, plan a non-winner wander within the budget to that target (up to 3 waypoints / 6s before the first; up to 4 / 12s between), walk it with `onWalking` / `moveTo` and no visit events, then move to the winner and wait for its target before marking it (`WINNER_MARKED`). After the last target, hold to the deadline and call `onWinners` once.
- In `goWinners`, after the last winner arrival:
  - For both single and multiple winners, enter a pulse hold: dispatch/notify a new `onRevealHoldStart` callback, sleep the randomized announce delay (or until the deadline if longer), then notify `onRevealHoldEnd` and call `onWinners` once.
  - Keep the existing final tolerance and budget logic; the hold is outside the movement budget but must not delay the next draw beyond the announced beat.
- Preserve the existing behavior for cancellation and for the single-participant full-duration case. If the hold would run past the deadline, allow the short announcement beat to finish; do not extend movement.

### 3.3 `src/App.tsx` — `runDrawSequence`
- Add deps:
  - `onRevealHoldStart`: set `catState` to `PULSING` (via dispatch) and set `catPulse` to a short randomized duration/delay so the cat animation is active.
  - `onRevealHoldEnd`: dispatch `CAT_STATE` `WINNER_IDLE` (or the appropriate final state) and clear `catPulse` to `{ duration: 0, delay: 0 }`.
- Change `onWinnerArrived` to dispatch `WINNER_MARKED` (appends the winner to `visitedIds` and sets `THINKING`, but leaves `currentDestinationId` null so the coupon does not pulse) instead of only `CAT_STATE THINKING`.
- Keep `onWinnerDeparted` dispatching `CAT_STATE WALKING`; non-winner visits still use `VISIT_ARRIVED` / `VISIT_DEPARTED`.
- Keep the `drawToken` guard on every callback. The hold callbacks must be token-guarded so a reset/new draw cannot inherit the hold.
- Ensure `onWinners` fires once after the hold; the reducer already guards `WINNER_FOUND` on `EXPLORING`.

### 3.4 `src/raffle/reveal.ts`
- Extend `isCouponWinner(state, currentWinnerIds, tileId, visitedIds = [])`:
  - Return true if the state is post-arrival (`WINNER_FOUND`, `WAITING_FOR_NEXT_DRAW`, `COMPLETED`) and the id is a current winner.
  - In `EXPLORING`, return true only if the id is a current winner **and** is in `visitedIds`.
  - Otherwise false.
- Export a small `isCouponMarked` helper if App needs it directly; otherwise pass `session.visitedIds` into `isCouponWinner`.
- Keep `isWinnerRevealed` for state-level logic; do not use it to decide progressive marks.

### 3.5 `src/App.tsx` — Coupon render
- Pass `session.visitedIds` into the reveal helper when computing the `winner` prop.
- No Coupon prop changes are required if the helper handles the progressive case.
- Confirm `.is-winner` is the existing selected-entry visual treatment; do not introduce a new class or badge for current-draw marks.

### 3.6 `src/raffle/raffleReducer.ts`
- Add a `WINNER_MARKED` action that appends a current winner to `visitedIds` and sets `THINKING` without changing `currentDestinationId`.
- `WINNER_FOUND`: as a safety net, ensure every id in `currentWinnerIds` is present in `visitedIds` before transitioning. This protects against a missed arrival callback without changing normal behavior.
- Reset/New Raffle already clear `visitedIds`; no new persistence field is required.

### 3.7 `src/styles.css`
- Add a `WANDERING` cat class that reuses the walking animation (or map `WANDERING` to `is-walking` in `catClassName`). Do not change body position or leg artwork.
- Add a smooth pulse exit: when leaving `.is-pulsing`, use a short opacity/transform transition or a final pulse keyframe so the cat does not snap abruptly. Target roughly 200–300ms.
- Respect reduced motion: no pulse animation, no wander animation; keep the announcement and state changes clear.

---

## 4. Implementation sequence

1. **State and styling seam**
   - Add `WANDERING` to `CatState`; map it to the walking animation in `App.tsx`.
   - Add the smooth pulse exit in CSS.
   - Unit test: the cat renders the expected classes for each state (if a component test exists; otherwise manual check).

2. **Reveal helper**
   - Extend `isCouponWinner` with `visitedIds`.
   - Update the existing reveal test: hidden in `EXPLORING` before the winner is visited, visible after `VISIT_ARRIVED`, still hidden for non-winners, true in all post-arrival states.
   - Add a reducer test: a winner arrival records `visitedIds`; a non-winner visit does not mark a winner.

3. **Draw-engine wander**
   - Add `planWander` and the wander branch in `runDraw`.
   - Unit tests with injected clock/random:
     - Multi-winner draw includes wander waypoints before the first winner.
     - Wander destinations never include winners.
     - Waypoint count is 3–5, or 2–3 when the budget is tight.
     - Single-winner draw has no wander.
     - Draw still reaches all winners and announces once within budget + tolerance.
     - Tight-budget case reduces waypoints or skips wander without breaking the winner route.
   - Fixture: at least 6 participants, 3 winners, a 15s duration, and a second fixture with many coupons to force the tight budget.

4. **Draw-engine pulse hold**
   - Add `onRevealHoldStart` / `onRevealHoldEnd` deps (or reuse a generic `onHoldPhase`).
   - In `goWinners`, after the last winner arrival, sleep the randomized 1.0–2.0s hold (or until the deadline if longer), then call `onWinners`.
   - Unit tests:
     - `onWinners` is not called before the hold expires.
     - Hold duration is within 1.0–2.0s when the deadline is far; the hold reaches the deadline when it is closer.
     - Single and multi winner both use the hold.
     - Cancellation during the hold returns `"cancelled"` and never calls `onWinners`.

5. **App wiring**
   - Wire the hold callbacks to `catState`/pulse state and the winner-arrival callbacks to `WINNER_MARKED` (non-winner visits keep `VISIT_ARRIVED` / `VISIT_DEPARTED`).
   - Verify token guards on every callback, including hold start/end.
   - Manual browser check: single pick and multi-pick draws, 15s and 60s durations; observe the pulse hold, progressive marks, one combined announcement, and one confetti playback.

6. **Reducer safety and reset**
   - Add the `WINNER_FOUND` safety net for `visitedIds`.
   - Add/adjust a test: New Raffle/Reset clears marks and restores normal coupons; entry data, configuration, and history behavior remain intact.
   - Add a test: stale callbacks after reset do not mark winners or advance state.

7. **Verification**
   - `npm test` (all existing plus new tests).
   - `npm run build` (typecheck + production build).
   - Manual pass against AC-30–36 and Scenario O, including:
     - Single pick: pulse hold, no early announcement, smooth transition, confetti.
     - Multi pick: reveal-free wander, progressive marks in random order, no individual announcements, one combined announcement + confetti, marks remain.
     - Tight budget: wander reduced/skipped, all winners still reached.
     - New draw/reset: marks cleared, data/history intact.
     - Refresh mid-draw: same winners/time, marks restored, draw completes correctly.
     - Reduced motion: no pulse/wander animation, announcement still works.

---

## 5. Risks and edge cases

- **Budget:** the wander must consume only slack after reserving the winner route. If the math is tight, reduce to 2–3 waypoints or skip. Never shorten the winner route below its existing reservation.
- **Fewer than two non-winner destinations:** skip wander and go straight to winners; document this exception in the code and test.
- **Refresh during wander:** the wander route is transient. On resume, continue with the winner route and restore marks from `visitedIds`; do not replay the wander. If the deadline has passed, announce the same winners immediately per FR-116.
- **Pulse exit:** the CSS animation is infinite alternate; removing the class can snap. Use a short exit transition/keyframe and verify in-browser at mobile size.
- **Announcement overlay:** the hold must finish before the overlay/dim appears, so the cat is visible while pulsing. Trigger `WINNER_FOUND` only after the hold.
- **Confetti once:** keep the existing single trigger; do not add confetti to per-winner marks.
- **Reduced motion:** minimize the hold/pulse and use short transitions; the announcement and marking must remain understandable.

---

## 6. Out of scope

- Changing selection algorithms, eligibility, winner-handling modes, winner count rules, or persistence semantics.
- Redesigning the cat artwork, body orientation, leg animations, or coupon layout.
- Adding a separate marking/tracking store or a new announcement component.
- Changing the confetti implementation beyond ensuring it plays once with the final announcement.

---

## 7. Acceptance mapping

- AC-30 / Scenario O steps 1–3 → single-pulse hold and announcement tests.
- AC-31 / Scenario O steps 4–6 → wander planner and no-reveal tests.
- AC-32 / Scenario O steps 6–8 → progressive marking, once-only, retention, no individual announcements.
- AC-33 / Scenario O step 7 → final announcement gate, all winners together, one confetti.
- AC-34–35 → reset/new-draw and stale-callback tests.
- AC-36 → regression suite for movement, selection, tracking, announcement, and confetti.

---

## 8. Verification (implemented)

- `npm run build` passes (tsc + Vite).
- `npm test`: 54 tests passing, including scheduler tests for 4 winners / 30s and 5 winners / 45s, the reducer duration bump (2–4 winners → 30s, 5+ → 45s), and the existing winner-marking/progressive-reveal tests.
- Browser smoke test, 4 picks / 15s requested: the controls auto-bumped the draw to 30s and showed the 30s hint. Marks appeared at ~6.5s, ~15.6s, ~18.6s, and ~27.7s; the single combined announcement appeared at ~30.7s; the cat ended `is-winner-idle` with no coupon stuck pulsing.
- Browser smoke test, 5 picks / 30s requested: the controls auto-bumped the draw to 45s and showed the 45s hint. Marks appeared at ~9s, ~16s, and ~24s, continuing evenly toward the later targets.
- Feint check (4 winners / 30s): the cat paused and thought near one unmarked winner, then marked a different winner; the first winner was marked much later. A separate 4/30 run marked at ~7.6s, ~12.6s, ~18.6s, and ~25.7s, with the announcement at ~30.7s and the cat ending winner-idle.
- Reset Draw after a completed draw clears marks/picks and restores the normal coupons.
- The pulse exit is covered by the announcement overlay and the cat returning to `is-winner-idle`; a dedicated reduced-motion/mobile visual pass is still recommended.
