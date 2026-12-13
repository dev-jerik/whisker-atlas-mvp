# Whisker Atlas — Project Brief

**Document status:** Finalized MVP brief (v1.4: session persistence/resume and always-available menu with mid-draw reset)  
**Product:** Whisker Atlas  
**Version:** 1.4
**Date:** 2026-12-13

---

## 1. Overview

Whisker Atlas is a standalone, browser-based raffle playground that turns a conventional name draw into a playful animated experience.

Participants appear as individual coupon-like cards scattered across a responsive playground. An animated cat wanders between the coupons, pausing on selected participants before eventually reaching a winner. The winner is selected randomly before the cat begins moving, so the cat's route is purely an entertaining reveal and never determines the result.

The application starts with predefined default participant entries in a single shared list, with no separate demo mode, and can be edited or replaced with actual participant names. It requires no backend, database, account, or runtime external service.

## 2. Product vision

Make a simple raffle feel delightful and suspenseful without compromising fairness, clarity, or ease of use.

The cat is the visual host of the raffle. Its movement creates anticipation, while the underlying selection logic remains independent, predictable, and testable.

## 3. Target users

People who need to conduct a small-to-medium raffle or random name draw in a casual setting, such as:

- Family and friends.
- Classrooms and school activities.
- Small team or workplace activities.
- Events and informal group games.

The MVP is designed for one person operating the raffle on one device.

## 4. Core experience

1. Open Whisker Atlas.
2. The app loads a predefined default participant list in a single shared list, with no demo label.
3. The user can run a complete raffle with those entries.
4. The user can edit, remove, or replace those entries with actual participant names, one per line.
5. Each name appears as a coupon in the playground. Coupons show names only.
6. The user configures the draw duration before starting. The shortest available option is 15 seconds.
7. The user starts the draw.
8. The app selects the configured number of winners randomly from eligible participants before the cat begins exploring.
9. The cat walks between coupon destinations, sometimes revisiting them. A coupon pulses only while the cat is sitting on it.
10. The cat reaches every predetermined winner and remains on the final one.
11. A separate winner banner announces the names.
12. The user selects **Next Draw**. The app applies the global winner-handling mode: Remove Winner removes those winners from the eligible pool and playground; Keep Winner keeps the coupons and eligibility. The next draw starts automatically, and the cat pulses at its starting position with a randomized pulse before moving.
13. In Remove Winner mode the process repeats until every participant has won. In Keep Winner mode it is a second-chance mode: the same participant may win again, and the user continues until choosing **Finish Raffle** or **New Raffle/Reset**.
14. The app shows the winner history (including draw numbers and repeat wins) and a completion or finish state, and offers a clear way to start a new raffle.

## 5. Key product principles

### Fairness first

- The winner is selected randomly before cat movement.
- Every eligible entry has an equal chance.
- Cat movement, coupon placement, and visit history do not affect selection.
- A participant can win only once in Remove Winner mode; Keep Winner mode is an explicit second-chance mode that allows repeat wins without affecting eligibility or probability.

### Playful presentation

- Coupons are visually distinct, readable, and non-overlapping.
- The cat moves smoothly in any direction.
- The cat keeps a side-facing or three-quarter body and a front-facing face; body and face are separate orientation properties.
- The cat may pass over coupons without selecting them.
- Only a destination arrival counts as a visit.
- The cat can revisit coupons.
- The cat stays on the final winner coupon until the user proceeds.

### Clear progression

- The winner announcement is separate from the playground.
- Next Draw starts the next draw automatically.
- Previous winners are removed from the eligible pool.
- The final draw ends with a clear completed state.

### Standalone and private

- No backend or database.
- No login or account.
- No runtime API calls to external services.
- No analytics, advertising, or tracking.
- Participant names and results remain in the browser session.

## 6. MVP feature set

| Area | MVP capability |
|---|---|
| Participant entry | Manual multi-line entry, one name per line. |
| Default entries | Predefined sample names in the single participant list; complete raffle flow. |
| Participant list | One editable list; default entries and user entries are interchangeable. |
| Coupons | Individual cards displaying participant names only. |
| Layout | Randomized, responsive, collision-aware placement. |
| Cat | Animated sprite/character with walking and thinking states. |
| Cat orientation | Side/three-quarter body; face stays front-facing; body and face are separate visual properties. |
| Overlays | Modal floating components blur/dim the playground; foreground stays sharp; HUD remains non-modal. |
| Navigation | Smooth horizontal, vertical, and diagonal movement. |
| Visits | Random 0.8–2.0 second pause on each destination; revisits allowed. |
| Winner | Randomly selected before exploration, independently of cat movement. |
| Draw duration | User-configurable before a draw; minimum 15 seconds; Next Draw auto-starts with the current duration; includes travel and pauses; no visible countdown or time progress bar. |
| Winner-handling mode | Global per raffle session: Remove Winner or Keep Winner (second-chance repeats); selected once and locked after the first draw. |
| Participant management | Add, edit, and remove individual names before the first draw; duplicates stay separate; bulk replacement only before the first draw. |
| Announcement | Dedicated winner banner outside the playground, with winner history (draw numbers and repeat wins). |
| Progression | Next Draw auto-starts the next draw; Finish Raffle in Keep Winner mode; New Raffle/Reset. |
| Raffle completion | Remove Winner completes when fewer than the configured number of eligible participants remain; Keep Winner does not auto-complete and offers Finish Raffle. |
| Reset | Clear entries and reset winners, visits, timers, and progress. |
| Session persistence | Participants, draw settings, active draw progress, and winner history persist across refresh; an active draw resumes with the same winners and remaining time. New Raffle/Reset starts a fresh session. |
| Menu access | The menu can be opened at any time, including mid-draw; during a draw, setup fields are locked and New Raffle/Reset is available with confirmation. |

## 7. Draw duration behavior

The user selects a duration before a draw. Recommended presets are:

- 15 seconds — Quick
- 30 seconds — Balanced
- 45 seconds — Relaxed
- 60 seconds — Suspense
- 90 seconds — Extended
- 120 seconds — Long

The duration is the total time budget from the start of exploration until the cat reaches the predetermined winners. It includes walking and coupon thinking pauses.

The cat should adjust movement speed and the number of intermediate visits to fit the selected duration. Visit pauses remain randomized between 0.8 and 2.0 seconds when the remaining time allows. As the deadline approaches, the app prioritizes the final route to the winners. The cat is not required to visit every participant.

The duration can be changed before a draw from READY or before the first draw, but not while a draw is active or between auto-started Next Draws. Each draw has its own timer. The duration is shown in setup before the draw starts, but it is never displayed as a countdown, remaining-time value, or progress bar during the draw; the draw engine enforces the budget internally. The winner count is a separate pre-draw setting: a draw selects that many unique winners, which are announced simultaneously and recorded individually.

## 8. Default and user-entered participants

The application uses one participant list for all raffle activity.

- On first launch, the list is populated with predefined default names.
- There is no Demo Mode label, banner, or indicator, and no separate demo list.
- The user can edit, remove, or replace the default names with actual participant names.
- Default and user-entered names follow the same rules and are treated identically by the raffle.
- Clearing the list leaves it empty and does not restore the default names; clearing or replacing the list resets raffle progress and winner history and starts a fresh session.

## 9. UX layout

The interface should have four clear regions:

1. **Header:** Whisker Atlas identity and current mode.
2. **Winner banner:** dedicated announcement area, inactive until winners are reached.
3. **Playground:** coupons and animated cat.
4. **Controls:** participant setup, duration selection, Start Draw, Next Draw, and reset actions as appropriate to the current state. The menu can be opened at any time; during an active draw, setup fields are locked and New Raffle/Reset is available with confirmation.

The winner announcement is a modal overlay while a winner is waiting; it blurs and dims the playground and does not resize it. Setup and participant-management panels may also use overlay layers. Non-modal HUD elements remain visible without the overlay.

## 10. Technical direction

Recommended implementation:

- React
- TypeScript
- Vite
- CSS or CSS modules
- A small dedicated cat animation controller, with any optional animation library bundled locally
- Reducer/state-machine approach for raffle lifecycle
- Browser Web Crypto API with unbiased index selection for winner selection

Keep these concerns separate:

- Raffle state and progression.
- Winner selection.
- Draw timing and destination orchestration.
- Cat movement and animation.
- Coupon layout and collision avoidance.
- UI components and winner announcement.

All runtime assets must be bundled with the application or served as part of the app itself. Build-time dependencies are acceptable if they do not require runtime external services.

## 11. MVP success criteria

The MVP is successful when:

- A user can run a complete raffle immediately after opening the app with the default entries.
- A user can replace the default entries with an actual participant list.
- Coupons remain readable and non-overlapping.
- The cat moves smoothly and visits coupons without confusing pass-over with arrival.
- The cat keeps a side/three-quarter body and a front-facing face during movement and stops.
- Modal floating components blur/dim the playground without moving coupons or the cat, while HUD elements stay non-modal.
- The selected winner is independent of the cat's movement.
- The winners are announced only after the cat reaches all winner coupons.
- The user advances each draw with Next Draw, which starts the next draw automatically.
- In Remove Winner mode, no participant can win twice in one raffle; in Keep Winner mode, repeat wins are allowed and do not affect eligibility or probability.
- The user can add, edit, and remove individual participants before the first draw, and duplicate names remain separate entries.
- No countdown, remaining-time value, or time-based progress bar is visible during a draw.
- Keep Winner mode does not auto-complete when every participant has won; the user can finish the raffle or start/reset a new one.
- The configured duration includes movement and visit pauses, with a minimum of 15 seconds.
- The user can configure a winner count before the draw; all winners are announced together and recorded individually.
- The draw is blocked, with a clear explanation, when the winner count exceeds the eligible participants.
- In Remove Winner mode, the raffle completes correctly when fewer than the configured number of participants remains.
- The app runs without a backend, database, account, or runtime external service.
- The participant list, draw settings, active draw progress, and winner history survive a refresh in browser storage; an active draw resumes with the same winners and remaining time. New Raffle/Reset starts a fresh session.
- A refresh during an active draw resumes the same draw with the same winners and remaining time (or announces immediately if expired) and preserves winner history.
- The menu is accessible at any time, including mid-draw; during a draw it shows the locked state and offers a confirmed New Raffle/Reset that starts a fresh session.

## 12. Out of scope

The MVP does not include:

- Authentication or user accounts.
- Backend or database.
- Cloud synchronization or multi-user sessions.
- CSV/Excel import or export.
- Runtime third-party APIs.
- Analytics, advertising, or tracking.
- Server-side storage or cross-device sync.
- Payments or paid raffle entries.
- Certified lottery/audit functionality.

## 13. Source of truth

The companion document **`WHISKER_ATLAS_REQUIREMENTS.md`** contains the detailed functional requirements, non-functional requirements, state model, timing rules, architecture guidance, and acceptance criteria.

When implementation decisions arise, follow the requirements document. If a requirement must change, update the requirements document and this brief together.