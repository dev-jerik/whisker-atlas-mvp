# Whisker Atlas stable layout tweak

Requested: loading a list must not reshuffle when the draw button is clicked.
After a winner is determined, the remaining layout must not reshuffle either.

## Items

1. Inspect when the coupon layout recomputes/reshuffles on draw click and after
   a winner. Done — tiles recompute from eligible participants and playground
   size with Math.random; the winner banner changes the size, and Next Draw
   changes the eligible list, so both rescat.
2. Make the layout stable: draw/winner keep positions; winner removal keeps
   the remaining coupons in place. Done — full-list layout; display filters and
   scales; draw/winner stable; winner removal keeps positions.
3. Update tests/build. Done — 23 tests passing; clean build.
4. Commit/push and let GitHub Actions deploy. Done — commit f8eed7c;
   workflow run 48993865376 success; live redeployed.
5. Verify live and report. Done — draw: 0 position changes; winner: order
   same; Next Draw: winner removed, remaining order stable.

## Resume rule

Read this file first; start at the first item not Done.