# Whisker Atlas cat position tweak

Requested: the cat should be small and positioned at the top of the rectangle,
not over the text name of the coupon being visited.

## Items

1. Inspect the cat destination/size and coupon text layout. Done —
   route/winner/start positions were all coupon-center; the coupon is a
   flex-centered box with the name centered vertically; cat was 76x62.
2. Shrink the cat and route it to the top of every visited coupon. Done —
   cat 40x32 with a 2 px top inset in route, winner, and start positions.
3. Update the size constants, CSS, and tests. Done — constants/CSS/tests
   agree; build passes.
4. Run typecheck, unit tests, and build. Done — 21 tests passing; clean build.
5. Commit/push and let GitHub Actions deploy. Done — commit 56b74eb;
   workflow run 48992392112 success; live redeployed.
6. Verify live and report. Done — live: cat 40x32, top offset 2 px, bottom
   3 px above the active coupon's name; no layout regressions.

## Resume rule

Read this file first; start at the first item not Done.