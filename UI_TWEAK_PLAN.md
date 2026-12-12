# Whisker Atlas UI tweak

Requested: the entry box should be a rectangle with less spacing; the cat is a
bit big.

## Items

1. Inspect the entry box (list editor textarea) and cat sizing/styles. Done —
   `.textarea` is rounded with min-height 140/padding 10x12/rows 8; `.cat` is
   92x76 (`CAT_WIDTH`/`CAT_HEIGHT` 92/76).
2. Make the entry box a rectangle with reduced spacing. Done — rows 5,
   min-height 112, padding 8x10, border-radius 0.
3. Reduce the cat size. Done — 76x62 in CSS and CAT_WIDTH/HEIGHT; test
   assertions updated.
4. Run typecheck, unit tests, and build. Done — 21 tests passing; clean build.
5. Commit/push and let GitHub Actions deploy. Done — commit 4445e59;
   workflow run 48991464972 success; live redeployed.
6. Verify live and report. Done — live: textarea rows 5, 123 px tall, padding
   8x10, radius 0; cat 76x62; 12 coupons, 0 overlaps.

## Resume rule

Read this file first; start at the first item not Done.