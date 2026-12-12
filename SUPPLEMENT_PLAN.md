# Whisker Atlas — Supplement Implementation Record

**Source:** `WHISKER_ATLAS_ADDITIONAL_FR_NFR_2.md`  
**Integration:** `docs/WHISKER_ATLAS_REQUIREMENTS.md` v1.1 (section 14 traceability)  
**Status:** complete

## Requirements integration

- New canonical IDs: FR-085–113, TIME-018/019, ANN-021–023, NFR-041–064.
- Modified in place: FR-072, FR-084, NFR-017, ANN-013, ANN-014, ANN-017, ANN-018, ANN-020 (winner-handling conditional; Keep Winner is an explicit second-chance exception).
- Merged/restated without duplicates: TIME-001/004/007/008/009/011/012, FR-052/070/071/074, ANN-001/003/005/010/011/012, NFR-001/003/006/019/025.
- Full supplement-to-canonical mapping: `docs/WHISKER_ATLAS_REQUIREMENTS.md` section 14. The project brief was updated to match.

## Implemented

- Setup-first experience: participant manager (add/edit/remove), bulk replace, duration, and global winner-handling mode.
- `Remove Winner`: winner coupon removed after Next Draw, excluded from the next draw, eligible count decreases, auto-completes when the pool empties.
- `Keep Winner`: coupon stays, winner remains eligible, repeat wins allowed, previous winners marked, each win recorded with its draw number, no auto-complete, Finish Raffle confirmation.
- Mode is global and locked after the first draw; a new raffle returns to READY with Remove Winner default and a fresh mode choice.
- No visible countdown, remaining seconds, clock, or time-based progress bar; duration still drives the internal draw.
- Winner announcement separate from the playground, explicit Next Draw, no automatic progression, and idempotent recording keyed by `(drawNumber, participantId)`.
- Confirmations for clear/reset/new raffle/finish; cancelling changes nothing.

## Verification

- `npm test`: 30/30 passing.
- `npm run build`: passing (typecheck + Vite production build).
- Browser (foreground):
  - Remove Winner: 12 coupons → winner Gio announced → Next Draw leaves 11 coupons, Gio absent, panel reads “11 in draw · 1 winner”, Start enabled.
  - Keep Winner: winner stays, previous-winner badge appears, history increments, Finish Raffle confirms and completes while retaining history; New Raffle clears history and resets mode.
  - Hidden timing: no timer/progress element during draw; controls hidden; playground width stable at 780px desktop and 390px mobile.
  - Mobile 390×844: no horizontal overflow; announcement banner 358px wide inside the viewport.
  - Console clean after reload; no runtime errors.

## Residual risks / next step

- Live GitHub Pages deploy is performed by the existing `main` push workflow; verify the deployed URL after push.