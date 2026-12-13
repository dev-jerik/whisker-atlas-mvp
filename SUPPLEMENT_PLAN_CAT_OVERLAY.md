# Whisker Atlas — Supplement Implementation Record: Cat Appearance and Overlay

**Sources:**
- `Additional_Cat_Appearance_and_Orientation_Requirements.md` (CAT-041–048, CAT-NFR-041–045)
- `Whisker_Atlas_Additional_UI_Overlay_and_Background_Focus_Requirements.md` (OVERLAY-FR-001–014, OVERLAY-NFR-001–015)

**Integration:** `docs/WHISKER_ATLAS_REQUIREMENTS.md` v1.2 (sections 6.12–6.13, 7.8–7.9, acceptance scenarios G–K, section 14)
**Status:** Implemented and verified

## Requirements integration

- New canonical IDs: CAT-041–048, CAT-NFR-041–045, OVERLAY-FR-001–014, OVERLAY-NFR-001–015.
- Superseded in place: FR-034 and FR-035 by CAT-041–045 (no whole-sprite rotation; body side/three-quarter, face front-facing).
- Modified for the winner-announcement state: ANN-007 and section 5 banner placement by OVERLAY-FR-013; the announcement is a modal overlay over a blurred/dimmed playground, and the playground no longer resizes for that state.
- Merged/strengthened without duplicates: FR-036–FR-038 with CAT-047; FR-087/NFR-049 with OVERLAY-FR-011/OVERLAY-NFR-008.
- Full mapping: `docs/WHISKER_ATLAS_REQUIREMENTS.md` section 14.

## Decisions recorded

- One reusable overlay layer, separate from the playground and foreground component; no blur filter on a parent that also contains the foreground.
- Modal vs non-modal: winner announcement, main menu, settings, participant management, and confirmation dialogs block; HUD counters and status labels do not.
- Winner announcement becomes a modal overlay in `WINNER_FOUND`/`WAITING_FOR_NEXT_DRAW`; no overlay during `EXPLORING`.
- Dimming-only fallback when backdrop blur is unsupported or too costly; reduced-motion respected; 200–300 ms target transition.
- Background taps do not dismiss blocking components.

## Implementation

- Shared `Overlay` component: backdrop blur (6px) + 26–40% dim, 0.25s fade-in, focus trap, Escape handling, background blocking, and stack-aware Escape for nested dialogs.
- Menu, winner announcement, and confirmation dialogs use the shared overlay; foreground panels are opaque and sharp, and all overlays are absolutely positioned so the playground never resizes.
- Cat art is a side/three-quarter body (body ellipse 176×84 in a 240×200 viewBox) with a front-facing face; whole-sprite flipping was removed. Cat container increased to 40×34 so facial features remain visible at gameplay scale.
- `CAT_WIDTH`/`CAT_HEIGHT` updated to 40/34 and the unit test assertions updated.

## Verification

- Requirements/traceability check: all 42 new IDs present, no duplicate canonical IDs, supersessions stated.
- `npm test`: 30/30 passing.
- `npm run build`: passing (typecheck + Vite production build).
- Desktop 1440×900: menu and winner overlays blur/dim the playground; playground, coupon positions, and cat geometry stay stable; winner banner is centered (680×204) and opaque; Next Draw removes the winner, closes the overlay, and keeps the remaining coupon positions; focus is trapped and moves to Next Draw; background clicks are blocked; no console errors.
- Live desktop (GitHub Pages): new bundle confirmed with the 40×34 cat and 88×42 body; winner overlay centered, Next Draw focus, and 12→11 coupons after Next Draw.
- Next Draw leaves the menu closed and shows no overlay; the menu can still be opened manually; repeated Next Draw cycles keep it closed (desktop and mobile).
- Mobile 390×844: menu 350×574 fits the viewport with no horizontal overflow; winner banner 350×188 is centered and within the viewport; Next Draw leaves the playground and remaining coupon positions unchanged; no console errors.
- Nested dialogs: confirmation stacks above the menu, blurs the playground, blocks background clicks, and Escape closes only the confirmation (the menu remains open).
- Reduced motion: `prefers-reduced-motion: reduce` collapses the banner transition to ~0s.
- Cat: no `is-flipped` state; body ellipse 88×42 versus head 50×48; face remains front-facing.

## Residual risks / notes

- The dimming-only fallback is implemented via `@supports not` for `backdrop-filter`; it was not emulated in the browser run.
- Winner/confirmation overlays are scoped to the stage, so the topbar remains visible. This matches the playground-only blur/dim requirement; the overlays still block playground and menu interaction.