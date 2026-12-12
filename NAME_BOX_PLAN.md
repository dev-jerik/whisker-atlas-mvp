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
5. Commit/push and let GitHub Actions deploy. Done — commit 635403a;
   workflow run 48993098585 success; live redeployed.
6. Verify live and report. Done — live: cards 110x80 with padding 10/14,
   name 30–51 px inside, cat 32x26 with 2 px inset and 1 px above the name.

## Resume rule

Read this file first; start at the first item not Done.