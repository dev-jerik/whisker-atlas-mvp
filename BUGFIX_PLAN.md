# Whisker Atlas bugfix — winner reveal timing

Bug: the winning coupon is highlighted as soon as the draw starts, while the cat
is still wandering. The winner is chosen up front only to build the cat route;
the coupon reveal should happen when the cat arrives (WINNER_FOUND), not at
START_DRAW.

## Items

1. Reproduce in browser with a 15s draw: record the first coupon with
   `.is-winner`, the first visible winner banner, and the cat position at the
   first highlight. Done — baseline: highlight at 133 ms (Evan) with the cat
   333 px away; banner at 15,063 ms with the cat 0 px away.
2. Fix the reveal condition: coupon winner only when the session state is
   WINNER_FOUND, WAITING_FOR_NEXT_DRAW, or COMPLETED; add a helper and unit
   tests. Done — coupon highlight now gated on the revealed states; helper +
   regression test added.
3. Run typecheck, unit tests, and build. Done — 21 tests passing; clean build.
4. Commit/push and let GitHub Actions deploy. Done — commit 358bcdf;
   workflow run 48990799116 success; live redeployed.
5. Verify live: first highlight ≈ first banner and cat is on the winner; Next
   Draw/completion still work. Done — live: highlight and banner both 15,167 ms,
   cat 0 px (before: 133 ms vs 15,063 ms, cat 333 px). Next Draw clears the
   highlight, 11 coupons, 1 won.
6. Report root cause, fix, tests, and live verification to Boss Jerik. Done —
   final report.

## Resume rule

Read this file first; start at the first item not Done. Do not redo completed
items.