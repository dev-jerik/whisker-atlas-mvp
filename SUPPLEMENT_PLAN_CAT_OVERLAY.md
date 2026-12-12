# Whisker Atlas — Supplement Implementation Record: Cat Appearance and Overlay

**Sources:**
- `Additional_Cat_Appearance_and_Orientation_Requirements.md` (CAT-041–048, CAT-NFR-041–045)
- `Whisker_Atlas_Additional_UI_Overlay_and_Background_Focus_Requirements.md` (OVERLAY-FR-001–014, OVERLAY-NFR-001–015)

**Integration:** `docs/WHISKER_ATLAS_REQUIREMENTS.md` v1.2 (sections 6.12–6.13, 7.8–7.9, acceptance scenarios G–K, section 14)
**Status:** Requirements integrated; implementation pending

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

## Verification

- Requirements/traceability check: all 42 new IDs present, no duplicate canonical IDs, supersessions stated.
- Implementation verification: pending.