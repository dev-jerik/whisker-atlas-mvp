# Next Draw Auto-Start and Starting Pulse — Implementation Plan

**Date:** 2026-12-13  
**Status:** Implemented and verified (local + live)

## Source

User request: update the requirements so that clicking **Next Draw** automatically starts the next draw, and the draw has a randomized pulse at the starting position.

## Decisions

1. **Next Draw auto-starts.** Selecting Next Draw applies the global winner-handling mode and transitions directly to `EXPLORING` with a newly selected winner. It must not pass through `READY` or require a second Start action.
2. **No eligible participants.** In Remove Winner mode, if the next eligible pool is empty, Next Draw moves to `COMPLETED` and shows the existing completion/New Raffle action instead of starting an empty draw.
3. **Duration.** Next Draw uses the duration currently configured for the raffle. Because it starts immediately, a new duration cannot be selected between draws. This supersedes the previous per-draw duration-selection rule between draws; the duration remains configurable before a draw from `READY` or before the first draw.
4. **Starting pulse.** When a draw starts (initial Start or automatic Next Draw), the cat pauses at its starting position and pulses with a randomized start pause (350–900 ms), pulse duration (450–750 ms), and delay (0–200 ms) before walking. The pulse is cosmetic and does not affect winner selection, eligibility, visits, or the draw deadline.
5. **Reduced motion.** Under `prefers-reduced-motion: reduce`, the start pause and pulse are skipped/minimized; the draw begins immediately.
6. **Reducer.** Add a `NEXT_DRAW_START` action that applies winner handling, selects the new winner as the current winner, resets visits, and enters `EXPLORING` with `catState: PULSING`. `START_DRAW` also enters `PULSING`. `SELECT_DESTINATION` is replaced by `PULSING`.
7. **Draw controller.** Add an optional `startPulseMs` delay before the first move. The app passes a random 350–900 ms value, or 0 under reduced motion.

## Supersessions

- ANN-012: changed from "must not automatically start" to "must automatically start after Next Draw."
- ANN-015: clarified that the explicit Next Draw click is the only trigger and the draw starts immediately afterward.
- ANN-016: changed from "configure the duration for the next draw" to "use the currently configured duration; per-draw selection between draws is no longer available."
- TIME-011, FR-086, the project brief progression/duration prose, and the acceptance criteria: updated to match.
- ANN-024/ANN-025 and NFR-065/NFR-066 are new.

## Implementation areas

- `src/types.ts`: add `PULSING` to `CatState`.
- `src/raffle/raffleReducer.ts`: `START_DRAW` sets `PULSING`; add `NEXT_DRAW_START`; increment `drawNumber`/`drawId`, reset visits/current destination, apply winner handling.
- `src/raffle/drawController.ts`: add `startPulseMs` and an initial sleep before the first move.
- `src/App.tsx`: shared draw-start helper for Start and Next Draw; random pulse values; pass `startPulseMs`; render the cat with pulse CSS variables; remove the now-unnecessary Next Draw menu suppression (the state is `EXPLORING`, so the menu closes).
- `src/styles.css`: add `is-pulsing` cat animation with CSS variables; respect reduced motion via the global query.
- Tests: update the `START_DRAW` cat-state assertion; add `NEXT_DRAW_START` tests (Remove/Keep eligibility, invalid winner, draw counters); add a draw-controller start-pulse test.
- Requirements: update ANN-012/015/016, add ANN-024/025, add NFR-065/066, update FR-077, TIME-011, FR-086, state flow, acceptance criteria, traceability, and the project brief.

## Verification

- `npm run build` and `npm test` green (32/32 tests, including the new `NEXT_DRAW_START` reducer case and draw-controller start-pulse case).
- Desktop: Start draw shows the cat `is-pulsing` at the starting position with a randomized `cat-pulse` duration/delay, then `is-walking` and moves. Winner -> Next Draw enters `EXPLORING` immediately with no menu/Start step, 11 coupons in Remove Winner mode, and the cat still at the previous winner position and pulsing; ~1.4s later it is walking/moved. The auto-started draw completes and announces a second winner.
- Mobile 390×844: same auto-start/pulse behavior, coupons 12 -> 11, no horizontal overflow, second winner announced, no console errors.
- Reduced motion: start pulse/delay are skipped (`--cat-pulse-duration: 0ms`, animation duration `1e-06s`), the cat is already walking/thinking immediately, Next Draw auto-starts, and no console errors.
- Duration limitation: Next Draw uses the current duration; per-draw selection between auto-started draws is intentionally superseded (documented in ANN-016/TIME-011/FR-086 and the brief).
- Live GitHub Pages: final build confirmed the same flow — Start draw pulses (0.568s/0.070s) then walks; Next Draw enters EXPLORING immediately with 11 coupons and the cat still at the previous winner position pulsing (0.728s/0.154s), then walks; second winner announced; no console errors.