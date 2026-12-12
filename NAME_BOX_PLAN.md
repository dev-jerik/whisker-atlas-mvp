# Whisker Atlas name-box tweak

Requested: the name box should not be square. Make it rectangular and fit the
top/bottom padding around the name.

## Items

1. Inspect coupon metrics, CSS, and live dimensions. Done — width
   34 + text, height 96, short card 84x96, padding 0 14, radius 16, text
   centered; cat 40x32.
2. Make the coupon rectangular: minimum width 110, height 80, vertical padding
   10 px with horizontal 14 px. Done — short card 110x80; vertical padding
   fits the name.
3. Adjust the cat to 32x26 so it still sits at the top above the name, and
   update constants/CSS/tests. Done — constants/CSS/tests agree; build passes.
4. Run typecheck, unit tests, and build. Done — 21 tests passing; clean build.
5. Commit/push and let GitHub Actions deploy. In progress — commit/push and
   watch the deploy run.
6. Verify live and report. Pending — live coupon/padding/cat/name clearance,
   then report.

## Resume rule

Read this file first; start at the first item not Done.