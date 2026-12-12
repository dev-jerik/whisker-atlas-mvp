# Whisker Atlas floating menu plan

Requested: the playground/ground viewport must not change when components are
shown or removed. The menu should float inside the playground and collapse when
the draw starts; the winner banner should not resize the playground.

## Items

1. Inspect the current layout/CSS/Controls structure. Done — playground was a
   grid column beside the menu; banner was in-flow; menu was a grid column.
2. Make the playground viewport fixed; float the menu inside it; make the banner
   overlay/absolute; collapse the menu on draw with a reopen toggle. Done —
   live: playground 1512×659 constant through draw/winner/Next Draw; 12 → 11
   coupons with positions/order stable; menu panel floats and collapses on draw.
3. Update tests/build. Done — 23 tests pass; clean build.
4. Commit/push and let GitHub Actions deploy. Done — commit 74101a9; workflow
   run 49022479962 success; live redeployed.
5. Verify live and report. Done — live: menu floats/collapses; playground
   viewport and coupon positions stable; next draw 11 coupons/positions stable.
6. Center the floating menu; frosted/translucent panel; keep the playground
   fixed. In progress — done when: live menu centered/translucent; playground
   and coupon positions stable.
7. Center the announcement banner; Next Draw on the next line. Pending — done
   when: live banner/button centered and stacked; playground stable.
8. Update tests/build. Done — 23 tests pass; clean build.
9. Commit/push and deploy. In progress — commit/push and watch the deploy run.
10. Verify live and report. Pending — done: live check.

## Resume rule

Read this file first; start at the first item not Done.