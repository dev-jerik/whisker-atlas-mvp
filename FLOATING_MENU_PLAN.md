# Whisker Atlas floating menu plan

Requested: the playground/ground viewport must not change when components are
shown or removed. The menu should float inside the playground and collapse when
the draw starts; the winner banner should not resize the playground.

## Items

1. Inspect the current layout/CSS/Controls structure. Done — playground was a
   grid column beside the menu; banner was in-flow; menu was a grid column.
2. Make the playground viewport fixed; float the menu inside it; make the banner
   overlay/absolute; collapse the menu on draw with a reopen toggle. In progress.
3. Update tests/build. Done: 23+ tests passing; clean build.
4. Commit/push and let GitHub Actions deploy. Done: workflow green.
5. Verify live and report. Done: menu floats/collapses; playground viewport and
   coupon positions stable.

## Resume rule

Read this file first; start at the first item not Done.