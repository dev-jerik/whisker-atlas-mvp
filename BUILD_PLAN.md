# Whisker Atlas — build plan

Project: standalone browser raffle app (React + TypeScript + Vite), new GitHub repo
`dev-jerik/whisker-atlas-mvp`, GitHub Pages. Independent of the old raffle MVP.

Source of truth: `docs/WHISKER_ATLAS_REQUIREMENTS.md` and
`docs/WHISKER_ATLAS_PROJECT_BRIEF.md` (both uploaded by Boss Jerik).

## Status

| Phase | Item | Status | Resume point |
|---|---|---|---|
| 1 | Scaffold repo/config, copy requirements + brief into repo | Done | `package.json`, `vite.config.ts`, `index.html`, `.github/workflows/deploy.yml`, `docs/` |
| 2 | Core logic: types, parsing, winner selection, reducer, coupon layout, draw engine | Done — 20 unit tests; typecheck/build clean | `src/types.ts`, `src/raffle/*`, `src/layout/couponLayout.ts` |
| 3 | UI: App, Coupon, Cat, WinnerBanner, setup panel, styles | Done — built and browser-verified desktop/mobile | `src/App.tsx`, `src/components/*`, `src/styles.css` |
| 4 | Unit tests: parsing, selection, reducer, draw engine, layout | Done — `test/unit.test.mjs`, 20 passing | `test/unit.test.mjs` |
| 5 | Build + browser verification (desktop/mobile, 15s draw, Next Draw, completion, duplicates, demo clear, long names, 201 error) | Done — see Verified below | `dist/`, local preview, live Pages |
| 6 | Create GitHub repo, deploy Pages, verify live URL | Done — repo created, Pages enabled, workflow green, live 200 | `dev-jerik/whisker-atlas-mvp`; run 48989668570 |
| 7 | README + final report | Done — README.md, BUILD_PLAN.md, final report | `README.md` |

## Deploy

- Repo: https://github.com/dev-jerik/whisker-atlas-mvp (public)
- Live: https://dev-jerik.github.io/whisker-atlas-mvp/
- Workflow: Deploy to GitHub Pages, run 48989668570 (success); build + 20 tests green.
- Pages: enabled with Source: GitHub Actions (workflow), main /.

## Verified

- 15s draw completes in ~15.0s (the engine holds the selected budget, including
  the final sit on the winner); winner banner, cat centered on the winner,
  Next Draw removes the winner and rearranges the rest.
- Two-participant actual raffle: both winners, COMPLETED with 0 in draw / 2 won,
  New Raffle restores the list with 0 won.
- Demo clear -> Actual Mode; enter/update names; 201-name error; empty error;
  40-char name (332px coupon, no overlap); duplicate names stay separate entries.
- Desktop 1280x800 and mobile 390x844: coupons inside, no overlap, no horizontal
  overflow; mobile Start visible; cat on winner after the banner re-layout.
- Resize before a draw no longer leaves the cat on a stale tile (draw uses the
  latest layout; the cat is re-pinned to the winner when the banner re-lays-out).

## Key decisions

- New repo `whisker-atlas-mvp`; old `dev-jerik/whisker-atlas` is untouched.
- No backend, database, auth, analytics, or runtime external calls.
- In-memory session only; refresh may reset. No localStorage.
- Demo names preload on first launch and are labeled Demo Mode. Clearing or
  resetting leaves an empty Actual list; a deliberate "Load demo" action is the
  only way back to demo data.
- Coupon content is the name only; duplicate names are separate entries with
  hidden unique ids.
- Winner is selected with Web Crypto rejection sampling before the cat moves.
  The cat route, coupon placement, and visit history never affect the result.
- Draw budget 15/30/45/60/90/120s; includes travel + 0.8–2.0s pauses; the final
  route to the winner is prioritized; if needed the cat sits on the winner so
  the selected duration is actually filled.
- Next Draw is manual, removes the winner from the eligible pool/playground,
  clears visit state, and rearranges remaining coupons. Completion after the
  final winner (eligible pool empty). New Raffle keeps the list and resets
  winners; Reset clears all.
- Cat walks directly between coupon centers (pass-over is not a visit), sits on
  the destination coupon, and stays on the winner until Next Draw.

## Resume order if interrupted

1. Run `npm install`, `npm test`, `npm run build`.
2. Fix any typecheck/test failures in core logic first.
3. Build the UI next, then browser-test the flows above.
4. Only then create/push the repo and deploy Pages.
5. Verify the live URL in a fresh browser and report the link.