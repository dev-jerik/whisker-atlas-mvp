# Whisker Atlas

A playful browser raffle. A cat walks between coupon cards and reveals a winner
that was already chosen at random — the cat's route is only the reveal.

No backend, database, account, or runtime external service. The whole app is a
static site that runs in the browser.

**Live:** https://dev-jerik.github.io/whisker-atlas-mvp/

## Requirements

The finalized MVP brief and requirements are the source of truth and are
included in this repo:

- `docs/WHISKER_ATLAS_PROJECT_BRIEF.md`
- `docs/WHISKER_ATLAS_REQUIREMENTS.md`

## What it does

- **Demo Mode** on first launch with 12 sample names, clearly labeled.
- Clear the demo and enter real participants, one name per line. Up to 200
  names; duplicate names stay separate entries with their own identities.
- Choose a draw length: 15s, 30s, 45s, 60s, 90s, or 120s. The draw fills the
  selected time; if there are few participants, the cat sits on the winner
  until the time is up.
- The winner is chosen with Web Crypto (rejection sampling, no modulo bias)
  before the cat moves. Coupon placement, the cat's route, and visit history
  never influence the result.
- Coupons scatter with no overlaps and stay readable; the layout re-scatters
  when the playground is resized. The cat may revisit coupons, but only a
  destination arrival counts as a visit. It pauses on each destination and
  stays on the winner.
- A separate winner banner announces the name. **Next Draw** removes that
  winner, rearranges the remaining coupons, and does not auto-start. The
  process repeats until everyone has won, then shows completion and **New
  Raffle** (keeps the list, resets winners).
- When the menu is open or the winner announcement is showing, the cat portrait
  gets a spotlight, warm glow, and gentle pulse in the playground.
- In-memory session only; refreshing resets it. There is no localStorage.

## Develop

```bash
npm install
npm run dev          # local dev server
npm test             # 20 unit tests (parsing, selection, reducer, draw engine, layout)
npm run build        # typecheck + production build
npm run preview -- --port 4173
```

## Deploy

The repository is `dev-jerik/whisker-atlas-mvp`. GitHub Actions builds `main`
and deploys it to GitHub Pages; the site is served from
`/whisker-atlas-mvp/`. The workflow runs the unit tests before building.

No secrets or environment variables are required.