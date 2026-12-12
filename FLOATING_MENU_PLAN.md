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
   fixed. Done — live: menu group centered at 960/451, panel translucent
   rgba(255,249,236,0.78), playground 1920×747 constant; menu collapses on
   draw (Menu button), reopens; 12 → 11 coupons/positions stable.
7. Center the announcement banner; Next Draw on the next line. Done — live:
   banner card centered at 960 (680 wide), Next Draw below the announcement
   and centered; playground stable; next draw 11 coupons/positions stable.
8. Update tests/build. Done — 23 tests pass; clean build.
9. Commit/push and deploy. Done — commit 6573b9c; workflow run 49023692294
   success; live redeployed.
10. Verify live and report. Done — live: menu centered/translucent; banner/
    Next Draw centered/stacked; playground/positions stable.
11. Move the menu toggle to a topbar-left button outside the playground; show
    an X icon while open. In progress — done when: live button is top-left
    outside the playground, shows Menu/X, toggles the panel, playground stable.
12. Dim the playground overlay while the menu is open. Pending — done when:
    live dim overlay is visible, menu panel sits above, playground stable.
13. Update tests/build. Pending — done: 23+ tests pass; clean build.
14. Commit/push and deploy. Pending — done: workflow green.
15. Verify live and report. Pending — done: live check.

## Resume rule

Read this file first; start at the first item not Done.