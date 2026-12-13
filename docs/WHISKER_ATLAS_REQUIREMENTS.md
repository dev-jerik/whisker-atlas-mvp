# Whisker Atlas — Product Requirements Specification

**Document status:** Finalized baseline for MVP + supplements (v1.7)
**Product:** Whisker Atlas  
**Document type:** Functional and non-functional requirements  
**Version:** 1.7
**Date:** 2026-12-13

This version incorporates the earlier UI/UX, draw-timing, winner-handling, cat appearance/orientation, and overlay/background-focus supplements, plus the Next Draw auto-start and randomized starting-pulse revision. It also integrates the consolidated default-entry and winner-count requirements: predefined entries form one shared participant list with no demo mode, and a draw may select a configured number of winners that are announced simultaneously. New requirements use the next available IDs in each series; where a supplement point restates an existing requirement, it is mapped to the existing ID in the traceability table in section 14. Where the supplement deliberately changes an existing rule, the changed text and the supersession are stated in place. v1.5 adds session persistence across refresh (an active draw and its winner history resume with the same winners and remaining time) and menu access at any time, including a confirmed New Raffle/Reset during an active draw. v1.6 adds the generic pick/draw terminology and confetti announcement supplement; multiple winners are announced in a single banner, one per line. v1.7 adds the cat animation-timing and multiple-selection reveal-sequence supplement: a randomized announcement delay with the cat still pulsing for single selections, and a three-phase reveal (bounded random wander → randomized marking → single combined announcement with confetti) for multiple selections. These are adaptations of existing requirements: where the new behavior narrows or clarifies an existing rule, the adaptation and its basis are stated in section 16 and the traceability table.

---

## 1. Purpose

Whisker Atlas is a standalone, browser-based raffle application. It presents participants as coupon-like cards in a playful full-screen playground. An animated cat moves among the coupons, pauses on selected destinations, and eventually reaches a winner that was selected independently before exploration begins.

The application must provide a fair, understandable, visually engaging raffle experience without requiring a backend, database, account, or runtime external service.

This document defines the MVP behavior and implementation constraints. It is intended to be used as the source of truth for implementation and testing.

## 2. Product goals

1. Make a raffle feel playful and suspenseful through an animated cat.
2. Keep the winner selection random and independent of the cat's movement.
3. Make participant entries easy to create, review, and clear.
4. Provide a single shared participant list that starts with predefined default entries and can be edited or replaced, with no separate demo list or demo workflow.
5. Allow the user to configure the draw duration; Next Draw auto-starts with the current duration.
6. Support multiple sequential draws with a global winner-handling mode: Remove Winner (one win per participant per raffle session) or Keep Winner (second-chance repeat wins allowed).
7. Run entirely in the browser without a backend or runtime external service.
8. Configure a per-draw winner count and announce all selected winners simultaneously.

## 3. MVP scope

### In scope

- Manual participant entry, one name per line.
- Predefined default participant entries on first launch in a single shared list (no separate demo list).
- Coupon-style participant cards displaying names only.
- Responsive, non-overlapping randomized coupon layout.
- Animated cat with smooth movement, orientation, walking, and thinking/idle states.
- Random destination visits, including revisits.
- Independent random winner selection before exploration.
- Configurable draw duration, with 15 seconds as the minimum; Next Draw auto-starts with the current duration.
- No visible countdown, remaining-time value, or time-based progress bar during an active draw.
- Global winner-handling mode selected once per raffle session: Remove Winner or Keep Winner.
- Dedicated participant management before a draw: add, edit, and remove individual names.
- Separate winner announcement banner that can display one or more winners at once.
- Configurable winner count per draw (1–eligible), with unique winners, simultaneous announcement, and individual history records,
- Manual progression using a **Next Draw** action.
- Conditional winner removal: Remove Winner mode removes each winner after the draw; Keep Winner mode keeps coupons and winners eligible for repeat wins.
- Completion state in Remove Winner mode when fewer than the configured number of eligible participants remain; Keep Winner mode does not auto-complete and provides a way to finish or reset the session.
- Reset and new-raffle workflow.
- Participant list, draw settings, active draw progress, and winner history persist in the browser after refresh; an active draw resumes with the same winners and remaining time, and only New Raffle/Reset starts a new session.

### Out of scope for the MVP

- User accounts, authentication, roles, or collaboration.
- Backend services, hosted databases, or server-side raffle processing.
- Runtime calls to external APIs or third-party services.
- CSV/Excel import or export.
- Payments, ticket purchases, or paid-entry functionality.
- Public share links, hosted raffle rooms, or real-time multi-user synchronization.
- Analytics, advertising, or tracking.
- Server-side storage, accounts, or cross-device sync.
- Sound effects or music unless separately approved and specified.

## 4. Terminology

| Term | Definition |
|---|---|
| Participant | A name entered into the current raffle. |
| Coupon | The visual card representing one participant. |
| Playground | The bounded area in which coupons and the cat are displayed. |
| Visit | A completed cat arrival at a coupon followed by its thinking pause. |
| Pass-over | The cat's path crossing a coupon without landing on it. This is not a visit. |
| Winner | A participant selected randomly before the cat begins exploring; a draw selects the configured winner count. |
| Draw | One winner-selection and cat-exploration cycle, which may select multiple winners. |
| Eligible pool | Participants who have not yet won in the current raffle. |
| Default Entries | The predefined sample names shown on first launch; they are part of the single participant list and carry no separate mode or status. |
| Winner Count | The number of unique participants a single draw selects (1 or more, not exceeding the eligible pool). |

## 5. User experience and screen structure

The application should use a full-viewport layout with distinct regions:

1. **Application header:** product identity and mode indicator.
2. **Winner announcement area:** reserved space for the winner banner; hidden or inactive before a winner is found.
3. **Playground:** responsive area containing participant coupons and the animated cat.
4. **Controls area:** entry/setup controls before a draw and progression controls after a winner is found.

The winner banner must sit outside the playground. It must not cover coupons, the cat, or the cat's route. The playground should use the remaining available space and adapt when the banner or controls appear.

The visual style should be friendly, playful, polished, and readable. The cat and participant coupons should remain the primary visual focus.

## 6. Functional requirements

Priority definitions:
- **Must:** required for the MVP.
- **Should:** strongly recommended; may be deferred only by an explicit scope decision.
- **Could:** optional enhancement.

### 6.1 Participant setup and management

| ID | Priority | Requirement |
|---|---|---|
| FR-001 | Must | The user must be able to enter multiple participant names manually. |
| FR-002 | Must | The entry interface must support one participant name per line. |
| FR-003 | Must | Leading and trailing whitespace must be removed from each entered name. |
| FR-004 | Must | Empty or whitespace-only lines must not create participants. |
| FR-005 | Must | The user must be able to review and edit the participant list before starting a raffle. |
| FR-006 | Must | The application must prevent a draw from starting when there are no valid participants. |
| FR-007 | Must | Each participant must be represented by an individual coupon in the playground. |
| FR-008 | Must | A coupon must display the participant name only. Do not display entry numbers, ticket IDs, or visible numbering. |
| FR-009 | Must | Each participant must have a unique internal identifier, even when two or more participants have identical names. |
| FR-010 | Must | Duplicate names must remain separate eligible entries; the application must not silently merge them. |
| FR-011 | Must | The user must be able to clear the current entries. (Canonical statement: ENTRY-FR-006.) |
| FR-012 | Must | Clearing entries must also clear current raffle progress and previous winners for that raffle. (Canonical statement: ENTRY-FR-007; see the FR-090 supersession note.) |

FR-011 and FR-012 are retained for ID continuity. ENTRY-FR-006 and ENTRY-FR-007 in section 6.2 are the canonical statements for clearing and for resetting progress/history when the list is cleared or replaced.

### 6.2 Default Participant Entries

| ID | Priority | Requirement |
|---|---|---|
| ENTRY-FR-001 | Must | On initial launch, the application must display a predefined list of sample participant names so users can immediately explore the raffle functionality. |
| ENTRY-FR-002 | Must | Users must be able to edit, remove, or replace the predefined names with their actual participant entries. |
| ENTRY-FR-003 | Must | The application must use one participant list for all raffle activity. It must not maintain separate lists for predefined entries and user-provided entries. |
| ENTRY-FR-004 | Must | The user interface and application workflow must not display or use demo-specific wording, including a Demo Mode label, demo banner, demo indicator, or demo-specific instructions. |
| ENTRY-FR-005 | Must | All names in the participant list must be treated identically by the raffle system, regardless of whether they were present by default or entered by the user. |
| ENTRY-FR-006 | Must | Users must be able to clear all participant entries. Clearing the list must leave it empty; the application must not automatically restore the predefined names. |
| ENTRY-FR-007 | Must | When the participant list is cleared or replaced, the application must reset the current raffle progress and winner history so that the new list starts a fresh raffle session. |

The intended workflow is:

**Open app → review or edit/replace the default entries → start a raffle with the current participant list.**

There is no separate demo list, no demo-to-actual transition, and no mode indicator. Predefined entries are ordinary participants and follow the same validation, display, editing, removal, and raffle-eligibility rules as user-entered names (ENTRY-NFR-002). Clearing or replacing the list resets raffle progress and winner history and starts a fresh session (ENTRY-FR-007).

### 6.3 Playground and coupon layout

| ID | Priority | Requirement |
|---|---|---|
| FR-013 | Must | The playground must occupy the available display area between the header/banner and controls. |
| FR-014 | Must | Coupons must remain within the playground boundaries. |
| FR-015 | Must | Coupons must not overlap one another. |
| FR-016 | Must | Coupon positions must be randomized when a raffle is prepared. |
| FR-017 | Must | Coupon layout must adapt to the available viewport size. |
| FR-018 | Must | Coupon dimensions or typography must adapt to participant-name length while keeping names readable. |
| FR-019 | Must | The layout must be recalculated when the viewport is resized or the device orientation changes. |
| FR-020 | Must | After winners are removed, the remaining coupons must be rearranged into a valid non-overlapping layout. |
| FR-021 | Must | The layout algorithm must handle large participant lists gracefully. It must prioritize fitting all coupons within the playground by using responsive sizing, spacing, and layout adjustments. |
| FR-022 | Should | If the participant count exceeds practical readable capacity, the app should communicate the limitation and use a documented compact-layout strategy rather than allowing overlap or clipping. |
| FR-023 | Must | The cat must remain within the playground boundaries. |
| FR-024 | Must | Cat coordinates and movement calculations must be relative to the playground, not the browser viewport. |

### 6.4 Cat movement and navigation

| ID | Priority | Requirement |
|---|---|---|
| FR-025 | Must | An animated cat must move around the playground and visit participant coupons. |
| FR-026 | Must | The cat must be able to travel horizontally, vertically, and diagonally. |
| FR-027 | Must | The cat must move smoothly between destinations; it must not teleport. |
| FR-028 | Must | The cat may follow a direct or gently curved path to a destination. |
| FR-029 | Must | The cat may visually pass over other coupons while travelling to its destination. |
| FR-030 | Must | Passing over a coupon must not count as a visit and must not trigger that coupon's visit animation. |
| FR-031 | Must | The cat must stop at its selected destination coupon. |
| FR-032 | Must | The cat must be visually centered on, or naturally aligned with, the destination coupon when it arrives. |
| FR-033 | Must | The cat must render above coupons in the visual stacking order. |
| FR-034 | Must | The cat must orient in the direction of horizontal travel. |
| FR-035 | Should | The cat should support diagonal-facing orientation when the chosen artwork supports it; otherwise horizontal facing with natural movement is acceptable. |
| FR-036 | Must | The cat must use a walking animation while travelling. |
| FR-037 | Must | The cat must use a stationary, sitting, or thinking animation while paused on a coupon. |
| FR-038 | Must | Movement duration must be based on travel distance and a configurable/derived speed, with minimum and maximum duration limits. |
| FR-039 | Must | Movement must be frame-rate independent and use elapsed time rather than assuming a fixed frame rate. |
| FR-040 | Must | The cat must not leave the playground, including during curved or diagonal movement. |
| FR-041 | Must | The cat must be able to revisit a coupon it has visited previously. |
| FR-042 | Should | The destination selector should avoid immediately selecting the same coupon again when other valid destinations exist, while still allowing revisits later. |

### 6.5 Visits and coupon feedback

| ID | Priority | Requirement |
|---|---|---|
| FR-043 | Must | When the cat arrives at a destination coupon, that destination must be recorded as visited. |
| FR-044 | Must | A visit must begin only after the cat reaches the destination, not when it passes over a coupon. |
| FR-045 | Must | The cat must pause on each visited coupon for a randomized duration between 0.8 and 2.0 seconds, subject to the remaining draw-time budget. |
| FR-046 | Must | The destination coupon must pulse only while the cat is actually sitting/thinking on it. |
| FR-047 | Must | The pulse effect must stop when the cat leaves the coupon. |
| FR-048 | Must | If the cat revisits a coupon, its pulse effect must activate again during that visit. |
| FR-049 | Must | A previously visited coupon must remain eligible for future cat visits until it is removed because its participant won. |
| FR-050 | Must | A visit must not eliminate a participant or change that participant's winner eligibility. |
| FR-051 | Must | Visit history must be distinct from winner status and must not be used to determine the winner. |

### 6.6 Winner selection and fairness

| ID | Priority | Requirement |
|---|---|---|
| FR-052 | Must | The application must select the winner randomly from the eligible participant pool before cat exploration begins. |
| FR-053 | Must | Each eligible participant must have an equal probability of being selected as the winner for that draw. |
| FR-054 | Must | Winner selection must be independent of cat movement, visit order, coupon position, and visit history. |
| FR-055 | Must | The selected winners must remain fixed for the duration of the draw. |
| FR-056 | Must | The cat must eventually navigate to the already-selected winner coupons. |
| FR-070 | Must | The cat must stop on each selected winner coupon in turn and remain on the final one until the user proceeds to the next draw or resets the raffle. |
| FR-071 | Must | The application must not announce winners before the cat has reached all selected winner coupons. |
| FR-072 | Must | In Remove Winner mode, a participant may win only once in a raffle session. In Keep Winner mode, repeat wins are allowed (FR-106). |
| FR-073 | Must | Winner selection must use an unbiased random-index method. A simple modulo operation on a random integer must not be used if it introduces modulo bias. |
| FR-074 | Must | Winner selection must operate only on the current eligible pool. |
| FR-075 | Must | A draw must produce exactly the configured number of unique winners (DRAW-FR-004), with a minimum of one. |

**Fairness rule:** The cat's path is presentation only. It must never decide, influence, or alter the already-selected winners.

**Winner-handling rule:** FR-072 applies only in Remove Winner mode. Keep Winner mode is an explicit second-chance mode (section 6.11): previous wins do not change eligibility or selection probability, and the same participant may win repeatedly. The session's single winner-handling setting determines which rule applies.

**Multi-winner rule:** A draw selects the configured winner count before exploration, and all selected winners are fixed for the draw. The cat visits each selected winner before the single simultaneous announcement (section 6.14); for multiple selections, a bounded random wander precedes the marking route and selected entries are marked progressively on arrival (section 16).

### 6.7 Configurable draw duration

| ID | Priority | Requirement |
|---|---|---|
| TIME-001 | Must | The user must be able to configure the total duration before starting a draw. |
| TIME-002 | Must | The shortest available duration option must be 15 seconds. |
| TIME-003 | Must | The application must provide multiple predefined duration options. |
| TIME-004 | Must | The configured duration must include both cat travel time and coupon thinking/visitation time. |
| TIME-005 | Must | The cat's movement speed and number/frequency of intermediate visits must adapt to the configured duration. |
| TIME-006 | Must | Each visit should use a randomized 0.8–2.0 second pause when the remaining time budget permits. |
| TIME-007 | Must | The cat must reach every selected winner within the configured duration, allowing only a small animation/completion tolerance. |
| TIME-008 | Must | The selected duration must be visible to the user before the draw starts. |
| TIME-009 | Must | The duration control must be disabled while a draw is in progress. |
| TIME-010 | Must | The draw timer must reset for every new draw. |
| TIME-011 | Must | The configured duration applies to the draw that starts; after Next Draw auto-starts, the next draw uses the currently configured duration. The user can change the duration before starting a draw from READY or before the first draw. |
| TIME-012 | Must | The configured duration applies to one draw (including all winners selected in that draw), not the entire raffle session. |
| TIME-013 | Must | The timer must start when exploration begins, not while the user is still in setup or waiting to start. |
| TIME-014 | Must | The application must reserve sufficient remaining time to navigate the final route covering all selected winners rather than starting a visit pause that makes the deadline impossible. |
| TIME-015 | Must | The application is not required to visit every participant during a draw. The cat may visit a subset of coupons before reaching the winner. |
| TIME-016 | Must | If time is running short, the application must reduce or stop starting intermediate visits and prioritize reaching the winner. |
| TIME-017 | Must | The configured duration must be applied independently to each draw, including the final draw. |
| TIME-018 | Must | The application shall not display a countdown timer while a draw is active. The configured duration remains an internal timing constraint and must not be rendered as a countdown. |
| TIME-019 | Must | The application shall not display remaining seconds, a countdown clock, a ticking timer, or a time-based progress bar during active cat exploration. |

Recommended initial duration choices:

| Label | Duration |
|---|---:|
| Quick | 15 seconds |
| Balanced | 30 seconds |
| Relaxed | 45 seconds |
| Suspense | 60 seconds |
| Extended | 90 seconds |
| Long | 120 seconds |

These are initial product defaults. The duration list may be adjusted during implementation, but no option may be shorter than 15 seconds. The winner count is a separate pre-draw setting (section 6.14) and does not change the duration budget; it changes how many winners the draw selects and how many winner routes the cat must complete.

### 6.8 Winner announcement and next-draw progression

| ID | Priority | Requirement |
|---|---|---|
| ANN-001 | Must | A dedicated winner announcement banner must be displayed outside the playground. |
| ANN-002 | Must | The banner must be hidden or inactive during setup and exploration. |
| ANN-003 | Must | The banner must appear only after the cat reaches the selected winner coupons. |
| ANN-004 | Must | The banner must prominently display the winner's participant name. |
| ANN-005 | Must | The banner must remain visible while the application waits for the user to proceed. |
| ANN-006 | Must | The banner must update to show all winners of the subsequent draw. |
| ANN-007 | Must | The banner must not overlap or obstruct the playground, coupons, or cat. |
| ANN-008 | Must | When all participants have won, the banner/announcement area must show a raffle-completed message. |
| ANN-009 | Must | Starting a new raffle or resetting the current raffle must clear the previous winner announcement. |
| ANN-010 | Must | Winner announcement must be triggered once per draw, even if animation or state callbacks fire more than once. |
| ANN-011 | Must | A clearly visible **Next Draw** control must be shown after a draw is announced, provided at least the configured number of eligible participants remains. |
| ANN-012 | Must | When the user selects **Next Draw**, the application must apply the winner-handling mode and automatically start the next draw; it must not return to a waiting/ready state. (Changed: supersedes the previous manual-progression rule.) |
| ANN-013 | Must | Selecting **Next Draw** must apply the session's global winner-handling mode before preparing the next draw: in Remove Winner mode, remove all winners from the current draw from the active playground and eligible pool; in Keep Winner mode, leave the coupons and eligibility unchanged. |
| ANN-014 | Must | After applying the winner-handling mode, the application must reset visit state for the next draw and rearrange the remaining coupons without overlap. In Keep Winner mode, the previous winners' coupons remain in place and are marked as previous winners. |
| ANN-015 | Must | The next draw must begin only after the user explicitly selects the Next Draw action, and then must start immediately; no additional Start Draw step is required. |
| ANN-016 | Must | The next draw must use the duration currently configured for the raffle. The user can change the duration before starting a draw from READY or before the first draw; because Next Draw starts automatically, a new duration cannot be selected between draws. (Changed: per-draw duration selection between draws is superseded by auto-start.) |
| ANN-017 | Must | In Remove Winner mode, only participants who have not yet won may be selected in subsequent draws. In Keep Winner mode, every current participant, including previous winners, remains eligible. |
| ANN-018 | Must | In Remove Winner mode, when fewer than the configured number of eligible participants remain, the application must enter a completed state and must not show a Next Draw control. In Keep Winner mode, the raffle must not auto-complete when every participant has won; the user may continue or choose **Finish Raffle**. |
| ANN-019 | Must | The completed state must provide a clear way to start a new raffle or reset the current one. |
| ANN-020 | Must | Previous winners must be retained in the current session's winner history, including the draw number and repeat wins, until the raffle is reset. |
| ANN-021 | Must | When **Next Draw** is selected, the application must apply the configured global winner-handling mode before preparing the next draw: Remove Winner mode removes all winners from the current draw from the eligible pool and playground; Keep Winner mode leaves both unchanged. The next draw must start automatically after that action. (Changed: supersedes the previous no-automatic-start wording.) |
| ANN-022 | Must | After each completed draw, the application must append one winner-history record per winner selected in the draw, with the draw number and participant, and must update participant presentation: Remove Winner mode removes the coupons of all winners; Keep Winner mode keeps each coupon visible and marks it as a previous winner. |
| ANN-023 | Must | A completed draw must be announced once (all winners together) and recorded once per winner. Repeated winner-arrival events, state updates, or Next Draw actions must not duplicate the history entries, re-announce the win, or advance the raffle more than once. |
| ANN-024 | Must | When a draw starts (initial Start or automatic Next Draw), the cat must pause at its starting position and pulse with a randomized pulse duration and delay before moving. |
| ANN-025 | Must | The starting pulse must be cosmetic: its randomized duration/delay must not affect winner selection, eligibility, visit choices, or the draw deadline. |

### 6.9 Raffle state and reset behavior

| ID | Priority | Requirement |
|---|---|---|
| FR-076 | Must | The application must maintain explicit raffle states: `SETUP`, `READY`, `EXPLORING`, `WINNER_FOUND`, `WAITING_FOR_NEXT_DRAW`, and `COMPLETED`. |
| FR-077 | Must | The cat movement controller must maintain explicit states such as IDLE, PULSING, WALKING, THINKING, and WINNER_IDLE; SELECT_DESTINATION is replaced by PULSING for the starting pulse. |
| FR-078 | Must | The application must distinguish eligible participants, visited participants, current destination, selected winners, and previous winners. |
| FR-079 | Must | The application must prevent multiple concurrent draws. |
| FR-080 | Must | Resetting or clearing entries must cancel active timers, animations, and pending callbacks associated with the previous raffle state. |
| FR-081 | Must | Stale asynchronous callbacks must not change the state of a newly reset or newly started raffle. |
| FR-082 | Must | The application must prevent duplicate winner processing or duplicate winner announcements. |
| FR-083 | Must | The final eligible participants (up to the configured winner count) must be selected as the final winners through the same draw flow. |
| FR-084 | Must | In Remove Winner mode, once the final winners are announced, the raffle must transition to `COMPLETED`. In Keep Winner mode, `COMPLETED` is reached only when the user chooses Finish Raffle or starts/resets a new raffle; winning every participant does not auto-complete. |

### 6.10 Setup experience and participant management

| ID | Priority | Requirement |
|---|---|---|
| FR-085 | Must | The application shall provide a setup experience that is visually distinct from active gameplay. Setup uses a dedicated setup panel/overlay with participant management, draw-duration, and winner-handling controls; active gameplay uses the playground with minimal status. |
| FR-086 | Must | Before a raffle starts, setup shall allow the user to review and manage the participant list, select the draw duration and winner count, and choose the global winner-handling mode. All of these must be available before the first draw; duration and winner count may change before a draw from READY or before the first draw, while the mode is global (FR-096). Because Next Draw auto-starts, a new duration or winner count cannot be selected between draws. |
| FR-087 | Must | During an active draw, the playground shall use the maximum practical available screen area. No large setup panel or overlay may cover the playground, and showing or hiding the announcement/controls must not resize the playground viewport. |
| FR-088 | Must | The active gameplay interface shall display only essential game information and controls. During active exploration this means the playground, cat, coupons, and a minimal non-time status. Participant lists, duration controls, winner-handling controls, and countdowns must not be shown. After a winner is found, only the announcement and progression actions are shown. |
| FR-089 | Must | The floating menu/controls panel shall be accessible at all times, including during `EXPLORING`, `WINNER_FOUND`, `WAITING_FOR_NEXT_DRAW`, and `COMPLETED`. Setup and participant-management controls are locked while a draw is active: they are hidden or read-only during `EXPLORING`; during `WINNER_FOUND` and `WAITING_FOR_NEXT_DRAW` only the announcement, progression, and reset actions are shown; during `COMPLETED` only completion and reset actions are shown. The menu must provide **New Raffle/Reset** during an active draw with the confirmation required by FR-091; confirming discards the active draw, current winners, visits, and winner history and starts a fresh session. Editable setup fields (participant list, winner count, winner-handling mode, duration) must not be changed mid-draw. |
| FR-090 | Must | The application shall provide a dedicated participant-management interface for adding, editing, and removing participant names before a draw. The interface is available in `SETUP` and in `READY` only when no winner has been recorded in the current session. It must support adding non-empty trimmed names up to 200, editing a name while preserving the participant's internal ID, removing a participant and updating the eligible pool, and keeping duplicate names as separate entries. Bulk replacement is allowed only before the first draw; per ENTRY-FR-007, clearing or replacing the list resets raffle progress and winner history and starts a fresh session, while individual edits and removals do not. |
| FR-091 | Must | The application shall provide confirmation before an action that clears all participant entries or resets the current raffle. The confirmation must state what will be discarded and require an explicit confirmation. It applies to clearing entries, starting a new raffle that discards winner history, and finishing a raffle when that action discards the current session. Cancellation must not change state. |
| FR-092 | Must | The application should preserve the current raffle state when the user opens and closes a non-destructive information or settings panel. Toggling the panel must not mutate participants, duration, winner-handling mode, draw progress, winners/history, or draft/bulk edits; reopening restores the same state. The only state-changing actions are explicit actions such as Start Draw, Next Draw, commit/clear/replace the list, New Raffle, Reset, and Finish Raffle. |
| FR-093 | Must | The application shall provide distinct visual states for setup, active gameplay, winner announcement, and raffle completion. Map `SETUP`/`READY` to setup, `EXPLORING` to active gameplay, `WINNER_FOUND`/`WAITING_FOR_NEXT_DRAW` to winner announcement, and `COMPLETED` to raffle completion. Each state must have a distinct visual treatment and status label while sharing the core styling (NFR-044). |
| FR-114 | Must | The menu/controls toggle shall remain available in every state, including during an active draw and in `COMPLETED`. Opening or closing the menu must not mutate the raffle state; the only state-changing actions remain explicit actions such as Start Draw, Next Draw, Finish Raffle, New Raffle/Reset, and clearing/replacing the participant list. |
| FR-115 | Must | During an active draw, the menu must state that the draw is in progress and that edits/settings are locked, and must provide **New Raffle/Reset** with the confirmation required by FR-091. Confirming New Raffle/Reset during a draw discards the current draw, current winners, visits, and winner history, resets the draw number, restores the full eligible pool, and starts a new session; cancelling leaves the active draw unchanged. |
| FR-116 | Must | On refresh, an `EXPLORING` session must be restored and resumed with the same winners, eligible pool, and remaining draw time; if the deadline has already passed, the same winners must be announced immediately. `WINNER_FOUND`, `WAITING_FOR_NEXT_DRAW`, and `COMPLETED` sessions must restore their banner/history state. A New Raffle/Reset or a cleared/replaced participant list must start a fresh session and must not restore the prior draw or history. |

### 6.11 Global winner-handling mode

The raffle session has one winner-handling mode. It is selected during initial setup and applies to every draw in that session.

| ID | Priority | Requirement |
|---|---|---|
| FR-094 | Must | The application shall provide a winner-handling setting during initial raffle setup. The setting is available in `SETUP` and `READY` before the first draw and is part of the session configuration. |
| FR-095 | Must | The setting shall provide two choices: **Remove Winner** and **Keep Winner**. Remove Winner means one win per participant and removal of the winners after the draw. Keep Winner is a second-chance mode: the winners stay in the pool and may win again. The default is Remove Winner unless the user chooses Keep Winner. |
| FR-096 | Must | The selected winner-handling mode shall apply globally to every draw in the current raffle session. |
| FR-097 | Must | The winner-handling mode shall not be configurable separately for individual draws. No per-draw override is permitted. |
| FR-098 | Must | The winner-handling mode shall not be changeable after the raffle session has started (the first draw has begun). A new raffle session shall allow the user to choose again. Before the first draw, the mode may be changed. |
| FR-099 | Must | When **Remove Winner** is selected, the application shall remove the winning participants' coupons from the playground after the winners have been announced and the user proceeds to the next draw. |
| FR-100 | Must | A participant who has won in Remove Winner mode shall be excluded from all subsequent draws in that raffle session. |
| FR-101 | Must | The next draw shall select its winners only from participants who have not yet won in Remove Winner mode. |
| FR-102 | Must | The remaining eligible participant count shall decrease by the number of winners selected in that draw after each completed draw in Remove Winner mode. |
| FR-103 | Must | The raffle shall be marked complete when fewer than the configured number of eligible participants remain in Remove Winner mode (no further draw can be configured). |
| FR-104 | Must | When **Keep Winner** is selected, the winning participants' coupons shall remain in the playground after the draw. |
| FR-105 | Must | A participant who has won in Keep Winner mode shall remain eligible for all subsequent draws in the same raffle session. |
| FR-106 | Must | The same participant shall be allowed to win multiple times in Keep Winner mode, including in consecutive draws. |
| FR-107 | Must | Each draw in Keep Winner mode shall select from the full set of current participants, including previous winners. |
| FR-108 | Must | Previous wins shall not reduce a participant's eligibility or selection probability in Keep Winner mode. Every current participant has an equal probability of winning each draw (NFR-060). |
| FR-109 | Must | The application shall visually distinguish participants who have previously won in Keep Winner mode while keeping their coupons visible and eligible. Use a persistent, non-obscuring marker (for example, a small star badge) in addition to the current-winner highlights. The marker must not reveal any current winner before the cat arrives. |
| FR-110 | Must | The application shall retain a record of winners and the draw in which each win occurred, including repeat wins. A winner-history record contains the draw number (1-based), participant ID/name, and mode. A draw with k winners appends k records sharing that draw number; repeat wins are separate records. The history must remain visible in announcement/completion states and be retained until reset. |
| FR-111 | Must | The participant count shall not decrease merely because a participant wins in Keep Winner mode. The eligible set remains the full participant list, and the UI must not show a decreasing "in draw" count in that mode. |
| FR-112 | Must | Keep Winner mode shall not automatically end because every participant has won at least once. The user may continue drawing until choosing to end or reset the raffle. If every participant has won, show a non-blocking continue note; do not enter `COMPLETED` automatically. |
| FR-113 | Must | The application shall provide a way to finish or reset the raffle session in Keep Winner mode. **Finish Raffle** explicitly ends the session and moves to `COMPLETED` with history retained; **New Raffle/Reset** starts or returns to setup. Finishing requires confirmation. |

**Multi-winner note:** In Remove Winner mode, each draw removes every winner selected in that draw; the eligible pool decreases by that draw's winner count. In Keep Winner mode, the eligible pool is unchanged.

**Mode behavior summary**

| Mode | Eligible pool after a completed draw | Coupon after Next Draw | Repeat wins | Auto-complete |
|---|---|---|---|---|
| Remove Winner | All winners from the draw removed | Removed (all winners) | Not allowed | Yes, when fewer than the configured number of eligible participants remain |
| Keep Winner | Unchanged (full participant list) | Remains and is marked as a previous winner | Allowed | No; user may Finish Raffle or New Raffle/Reset |

### 6.12 Cat appearance and orientation

The cat's body orientation and facial orientation are separate visual properties. The body uses a side-facing or slightly three-quarter profile during gameplay; the face remains oriented toward the viewer/player and does not automatically follow the body's movement direction.

| ID | Priority | Requirement |
|---|---|---|
| CAT-041 | Must | The cat shall use a side-facing or slightly three-quarter body orientation during gameplay. |
| CAT-042 | Must | The cat's face shall remain oriented toward the viewer/player rather than automatically following the body's movement direction. |
| CAT-043 | Must | The cat's body orientation and face orientation shall be treated as separate visual properties. |
| CAT-044 | Must | The cat shall maintain its front-facing facial expression while walking in different directions. |
| CAT-045 | Must | The cat shall preserve its facial orientation when moving horizontally, vertically, or diagonally. |
| CAT-046 | Must | The cat shall maintain a consistent body and face orientation when stopping on a participant coupon. |
| CAT-047 | Must | The cat shall support appropriate walking, sitting, and thinking animations without losing its intended appearance. |
| CAT-048 | Should | The cat shall support subtle head and facial movements to make its behavior feel more expressive and natural. |

**Orientation rule:** The cat must not rotate the entire sprite to follow its movement direction. Body orientation communicates the walking posture; facial orientation remains toward the viewer. A diagonal move may use a three-quarter body pose without turning the face away from the viewer.

**Animation rule:** Walking, sitting, and thinking animations must preserve the intended body/face split. State transitions must not flip, shear, or distort the face. The cat keeps the same body and face orientation when it stops on a participant coupon.

**Relationship to movement requirements:** CAT-041–045 supersede FR-034 and FR-035. The cat's body is not required to turn to face horizontal or diagonal travel direction; the walking, stationary, and timing requirements (FR-036–FR-038) still apply. FR-032 (visual centering on the destination) and FR-040 (stay within the playground) are unchanged.

### 6.13 Overlay and background focus

Floating interface components that require user attention use a shared overlay system: the playground is blurred and dimmed, while the floating component remains sharp, opaque, and fully interactive. Ordinary HUD elements do not activate the overlay.

| ID | Priority | Requirement |
|---|---|---|
| OVERLAY-FR-001 | Must | The application shall provide a reusable overlay system for floating interface components that require user attention. |
| OVERLAY-FR-002 | Must | When a focus-requiring floating component is displayed, the playground behind it shall become visually blurred. |
| OVERLAY-FR-003 | Must | The application shall apply a translucent dark overlay over the playground while a floating component is active. |
| OVERLAY-FR-004 | Must | Floating components shall remain sharp, fully opaque, and visually prominent above the blurred background. |
| OVERLAY-FR-005 | Must | Background blur and dimming shall affect the playground only and shall not affect the foreground floating component. |
| OVERLAY-FR-006 | Must | The application shall remove the blur and dimming effects when the floating component is dismissed. |
| OVERLAY-FR-007 | Must | The application shall prevent unintended interaction with the playground while a blocking modal or announcement is active. |
| OVERLAY-FR-008 | Must | The overlay shall remain visible for the entire duration that its associated blocking component is displayed. |
| OVERLAY-FR-009 | Must | The overlay system shall support winner announcements, menus, settings panels, and participant-management panels. |
| OVERLAY-FR-010 | Must | The overlay system shall use consistent visual behavior across all supported floating components. |
| OVERLAY-FR-011 | Must | Activating an overlay shall not change participant coupon positions, coupon dimensions, cat position, or playground layout. |
| OVERLAY-FR-012 | Must | The application shall restore the normal playground appearance when the active floating component is closed. |
| OVERLAY-FR-013 | Must | The winner announcement shall use the background overlay while displaying the winner, winner history, and Next Draw or Finish Raffle actions. |
| OVERLAY-FR-014 | Should | Blocking floating components should only be dismissible through their intended actions. Tapping the background should not accidentally dismiss them. |

**Component behavior:**

| Component | Background behavior | Foreground behavior |
|---|---|---|
| Winner Announcement | Blur and dim playground | Display winner, winner history, and Next Draw / Finish Raffle actions clearly |
| Main Menu | Blur and dim playground | Display menu options |
| Settings Panel | Blur and dim playground | Display settings controls |
| Participant Management | Blur and dim playground | Display participant editing interface |
| Confirmation Dialog | Blur and dim playground | Display confirmation message and actions |
| Non-modal HUD | No blur or dimming | Remain visible during gameplay |

**Modal/non-modal rule:** The application shall distinguish modal from non-modal components. Small status labels, participant counters, and ordinary HUD elements shall not activate the blocking overlay system.

**Winner announcement placement:** The winner announcement is a modal overlay while the application is in `WINNER_FOUND` or `WAITING_FOR_NEXT_DRAW`. It sits above the blurred/dimmed playground and does not resize or reposition the playground, coupons, or cat. This modifies ANN-007 and the banner-outside-the-playground layout guidance for the announcement state; the playground returns to its normal appearance when the announcement is dismissed or the next draw begins. During `EXPLORING`, no overlay is active (NFR-042).

**Dismissal rule:** Blocking components are dismissed only through their intended actions (Next Draw, Finish Raffle, or the applicable close/confirm/cancel action). Tapping the backdrop does not dismiss them.

### 6.14 Winner count configuration

The winner count is a pre-draw setting for each draw. It is not a separate participant list, raffle mode, or announcement system.

| ID | Priority | Requirement |
|---|---|---|
| DRAW-FR-001 | Must | The application shall allow users to configure the number of winners to be selected in a raffle draw. |
| DRAW-FR-002 | Must | Users shall be able to select the desired number of winners before starting the raffle. |
| DRAW-FR-003 | Must | The configured number of winners shall: be a positive whole number; have a minimum value of 1; and not exceed the number of eligible participants available for the draw. |
| DRAW-FR-004 | Must | When multiple winners are configured, the raffle shall select the specified number of unique winners from the eligible participant list. |
| DRAW-FR-005 | Must | A participant shall not be selected more than once within the same draw. |
| DRAW-FR-006 | Must | When multiple winners are selected, the application shall announce all winners clearly and simultaneously using the existing winner announcement banner or announcement component. The application shall reuse and adapt the existing component rather than creating a duplicate announcement system. |
| DRAW-FR-007 | Must | All winners selected during the draw shall be recorded in the existing winner history, one record per winner, reusing the existing history behavior and data structure where appropriate. |
| DRAW-FR-008 | Must | Resetting raffle progress or clearing the participant list shall follow the existing raffle reset behavior. The configured winner count shall remain available after a reset unless the user explicitly changes it. |
| DRAW-FR-009 | Must | The winner count configuration shall not be changed while a raffle draw is in progress. |
| DRAW-FR-010 | Must | If the configured winner count exceeds the number of eligible participants, the application shall prevent the draw from starting and clearly explain that more eligible participants are required or that the winner count must be reduced. |

**Integration notes**

- Treat winner count as a setting for each draw, not as a separate participant list or separate raffle mode.
- Integrate the setting into the existing raffle configuration UI and draw-start workflow.
- Reuse existing winner selection, animation, announcement, and history mechanisms wherever possible.
- Do not create duplicate UI components, state, data models, or workflows when equivalent functionality already exists.
- The behavior of previously selected winners across separate draws is not defined by this requirement. Preserve the application's existing eligibility behavior across draws unless a separate requirement explicitly changes it.

**Multi-winner draw behavior**

- All winners are selected before exploration and remain fixed for the draw.
- The cat visits each selected winner (in a randomized order) before the single announcement. The announcement displays all winners simultaneously in the existing banner.
- Winner history receives one record per winner for the draw; records share the draw number and are deduplicated by draw number + participant ID.
- In Remove Winner mode, every winner selected in the draw is removed from the playground and eligible pool when the user proceeds to the next draw; the eligible count decreases by that draw's winner count.
- In Keep Winner mode, every winner's coupon remains and is marked as a previous winner; the eligible pool is unchanged.
- The raffle completes in Remove Winner mode when fewer than the configured number of eligible participants remain, because no further draw can be configured. The final draw may select exactly the remaining participants when that count equals the configured winner count.
- The winner count is locked during a draw and may be changed before the first draw; because Next Draw auto-starts, it cannot be changed between draws. It persists across a reset per DRAW-FR-008.
- If the configured count exceeds the eligible pool, the draw is prevented and the user is told to add participants or reduce the count.

## 7. Non-functional requirements

### 7.1 Performance and animation

| ID | Priority | Requirement |
|---|---|---|
| NFR-001 | Must | The application must provide smooth animation on supported modern desktop and mobile browsers. |
| NFR-002 | Must | Cat movement must use interpolation or an equivalent animation approach to avoid abrupt position changes. |
| NFR-003 | Must | Animation timing must be independent of frame rate. |
| NFR-004 | Must | Layout calculations must be efficient enough to avoid visible stutter during normal use. |
| NFR-005 | Must | The application must avoid unnecessary CPU and memory consumption, especially on mobile devices. |
| NFR-006 | Should | Animation should respect reduced-motion accessibility preferences where practical, while preserving the raffle's functional flow. |

### 7.2 Usability and accessibility

| ID | Priority | Requirement |
|---|---|---|
| NFR-007 | Must | Participant names must remain readable at supported viewport sizes. |
| NFR-008 | Must | The cat and coupons must remain visually distinguishable from the background. |
| NFR-009 | Must | The winner must be visually distinguishable from ordinary participant coupons. |
| NFR-010 | Must | The Next Draw control must be easy to find after a winner is announced. |
| NFR-011 | Must | Invalid or empty participant input must produce clear feedback. |
| NFR-012 | Must | Long participant names must not break the coupon layout or winner banner. |
| NFR-013 | Must | Controls must be usable with touch input on mobile devices and pointer/keyboard input where applicable. |
| NFR-014 | Should | Text and interactive controls should have sufficient contrast and accessible labels. |

### 7.3 Reliability and fairness

| ID | Priority | Requirement |
|---|---|---|
| NFR-015 | Must | Random winner selection must provide equal selection probability for each eligible entry. |
| NFR-016 | Must | Cat movement and coupon visitation must not affect winner selection. |
| NFR-017 | Must | In Remove Winner mode, each participant entry wins no more than once per raffle session. In Keep Winner mode, repeat wins are allowed and do not affect eligibility or probability (NFR-060). |
| NFR-018 | Must | Winner announcement must occur only after the cat has arrived at all predetermined winners. |
| NFR-019 | Must | Race conditions and repeated animation callbacks must not create duplicate winners or inconsistent state. |
| NFR-020 | Must | Timer behavior must remain reasonably accurate when frame rates fluctuate. |
| NFR-021 | Must | The application must handle browser-tab throttling without corrupting raffle state. |

### 7.4 Compatibility and responsiveness

| ID | Priority | Requirement |
|---|---|---|
| NFR-022 | Must | The application must support current versions of major modern browsers, including Chrome, Edge, Firefox, and Safari. |
| NFR-023 | Must | The interface must support desktop, tablet, and mobile viewport sizes. |
| NFR-024 | Must | The layout must adapt to portrait and landscape orientations. |
| NFR-025 | Must | Viewport resize and orientation changes must not cause coupons or the cat to become permanently misplaced. |
| NFR-026 | Should | The MVP should be tested on both iOS Safari and Android Chrome. |

### 7.5 Privacy and standalone operation

| ID | Priority | Requirement |
|---|---|---|
| NFR-027 | Must | Participant names and raffle results must not be transmitted to an external service. |
| NFR-028 | Must | The application must not require user authentication. |
| NFR-029 | Must | The application must not include analytics, advertising, or tracking in the MVP. |
| NFR-030 | Must | The application must not require a backend, hosted database, or server-side raffle processing. |
| NFR-031 | Must | Raffle state is held in browser memory and persisted locally, including an active draw and winner history, per NFR-032. |
| NFR-032 | Must | The participant list, winner count, winner-handling mode, draw duration, active draw progress (visited coupons, current winners, and deadline), and winner history shall persist in browser storage and be restored after a refresh. On restore, an active draw resumes with the same winners and remaining time, or announces the same winners immediately if the deadline has passed; announcement, waiting, and completed states restore their banner/history. New Raffle/Reset or clearing/replacing the participant list starts a fresh session and must not restore the prior draw or history. |
| NFR-033 | Must | The application must not make runtime API calls to external services. |
| NFR-034 | Must | Required images, sprites, fonts, and other runtime assets must be bundled with the application or otherwise served as part of the app deployment. |

### 7.6 Maintainability and architecture

| ID | Priority | Requirement |
|---|---|---|
| NFR-035 | Must | The implementation must separate raffle state/business logic from visual presentation. |
| NFR-036 | Must | Cat movement/animation, coupon layout, and raffle orchestration must be separate modules or clearly separated components. |
| NFR-037 | Must | Winner selection must be implemented as an isolated, testable utility. |
| NFR-038 | Must | Timing and animation logic must not rely on React render frequency. |
| NFR-039 | Must | Dependencies used by the application must be bundled at build time; no dependency may require a runtime external service. |
| NFR-040 | Should | The architecture should allow future enhancements without requiring a rewrite of the raffle state model. |

### 7.7 Supplement: usability, presentation, fairness, and state management

| ID | Priority | Requirement |
|---|---|---|
| NFR-041 | Must | The interface shall prioritize the playground and cat animation during active gameplay rather than configuration controls. Configuration controls are hidden during active exploration, and the playground receives the available screen space. |
| NFR-042 | Must | The playground shall remain visually unobstructed by large setup panels during an active draw. No setup panel or overlay may cover the playground during `EXPLORING`; the announcement appears only after the draw completes. |
| NFR-043 | Must | The interface shall maintain a clear visual hierarchy between game status, participant coupons, cat, winner announcement, and controls. Use size, color, contrast, and stacking order consistently: coupons as the participant surface, current winners as an accent, the cat above coupons, the announcement above the playground, and controls only in setup/progression states. |
| NFR-044 | Must | The interface shall use consistent visual styling across setup, gameplay, winner announcement, and completion states. Share tokens, components, and typography; use state-specific accent/status treatment rather than one-off visual languages. |
| NFR-045 | Must | Interactive controls shall provide clear visual feedback for pressed, selected, focused, and disabled states. Include selected state for the winner-handling mode and other toggle controls; use visible focus indicators and disabled styling; do not rely on color alone to convey state. |
| NFR-046 | Must | Essential text and controls shall remain readable on supported mobile, tablet, and desktop screen sizes. Use responsive sizing, wrapping, and scrolling within panels; avoid horizontal scrolling and clipped essential content. |
| NFR-047 | Must | Touch targets for primary interactive controls shall be at least 44 × 44 CSS pixels where practical. Apply this to primary/secondary buttons, the winner-handling selector, manager row actions, and dismissal/close controls; document any exceptional exception. |
| NFR-048 | Must | The layout shall account for mobile safe areas and changing browser viewport dimensions. Use `viewport-fit=cover`, safe-area insets, dynamic viewport units, and resize/orientation handling so essential elements remain inside the playable area. |
| NFR-049 | Should | Interface transitions should be smooth and should avoid unexpected layout shifts. Keep the playground viewport fixed, use overlay/absolute panels for announcement and setup, and animate transform/opacity/max-height rather than resizing the playground. Respect reduced-motion preferences. |
| NFR-050 | Should | The visual design should retain the established Whisker Atlas identity, including its playful cat mascot, green playground, and cream-colored participant coupons. Previous-winner and completion treatments should use the existing palette and mascot rather than a new theme. |
| NFR-051 | Must | The active draw experience shall not expose the remaining time to the user through a visible countdown or equivalent time indicator. Do not render remaining seconds, a countdown clock, a ticking timer, or a time-based progress bar during active exploration. |
| NFR-052 | Must | The absence of a visible timer shall not alter the internal timing behavior or configured draw-duration constraint. Keep the monotonic deadline and draw budget in the draw engine; do not derive timing from React renders or UI updates. |
| NFR-053 | Must | The winner shall not be visually or textually revealed before the cat reaches the winning coupons. Winner highlighting, previous-winner markers, and announcement text must be gated on the post-arrival state; the previous-winner marker must exclude the current winners. |
| NFR-054 | Must | Cat movement, coupon visitation, and winner arrival shall remain visually coherent and uninterrupted by the hidden timing mechanism. Removing timer UI must not change pauses, routes, or arrival behavior, and the deadline must not cause visible jumps or lost state. |
| NFR-055 | Should | The application should use restrained visual and animation effects to build suspense without obscuring participant names or the cat. Keep existing pulse/tail/blink effects subtle; avoid confetti, full-screen flashes, or overlays that cover names or the cat. |
| NFR-056 | Must | UI transitions shall not block the raffle state machine or cause duplicate draw events. State transitions belong in the reducer; draw callbacks are guarded by a draw token; Next Draw is guarded by raffle state; banner/modal transitions are cosmetic. Duplicate WINNER_FOUND/NEXT_DRAW events must be ignored. |
| NFR-057 | Must | Winner selection shall follow the selected winner-handling mode's eligibility rules. Remove Winner selects from participants who have not won; Keep Winner selects from all current participants, including previous winners. |
| NFR-058 | Must | In Remove Winner mode, a participant shall not be selected again after winning in the same raffle session. Eligibility is removed at winner completion and is not restored by Next Draw. |
| NFR-059 | Must | In Keep Winner mode, every current participant, including previous winners, shall remain eligible for each draw. The eligible pool remains the full participant list. |
| NFR-060 | Must | In Keep Winner mode, previous wins shall not introduce an eligibility penalty or bonus. Selection remains uniform over the full eligible pool. |
| NFR-061 | Must | Winner history shall accurately record repeat wins without treating a repeat win as a duplicate event. Append one record per winner per completed draw; records from the same draw share the draw number, and a repeated participant ID is allowed in a separate record. Deduplicate by draw number plus participant ID, not by participant alone. |
| NFR-062 | Must | The application shall maintain a single authoritative winner-handling setting for the active raffle session. Store one mode value in the session; do not keep a parallel per-draw mode. Allow changes only before the first draw; reset/new-raffle behavior must be explicit. |
| NFR-063 | Must | The application shall prevent race conditions between winner arrival, announcement, history updates, and next-draw actions. Use reducer state guards, a draw token for stale callbacks, idempotent WINNER_FOUND (exploration state + current winners + draw number), and Next Draw only in the waiting states. |
| NFR-064 | Must | Resetting or starting a new raffle shall clear the prior session's winner history and session configuration before the new session begins, except that the configured winner count persists per DRAW-FR-008. Clear history, reset eligibility/draw number, and reset or re-expose the mode choice; stale asynchronous callbacks must not touch the new session. |
| NFR-065 | Must | The start pulse must respect reduced-motion preferences by removing the pulse and start delay or minimizing them to a near-instant state change. |
| NFR-066 | Must | The start pause and pulse must be lightweight and must not cause noticeable frame drops; the configured draw deadline remains authoritative. |

### 7.8 Overlay and background focus (non-functional)

| ID | Priority | Requirement |
|---|---|---|
| OVERLAY-NFR-001 | Must | Background blur shall create a clear visual distinction between the foreground component and the playground. |
| OVERLAY-NFR-002 | Must | Background dimming shall reduce the prominence of playground elements while retaining enough visibility to preserve game context. |
| OVERLAY-NFR-003 | Must | Floating components shall maintain sufficient contrast, readable text, and clearly distinguishable actions. |
| OVERLAY-NFR-004 | Must | Overlay styling shall remain consistent across all supported floating-component types. |
| OVERLAY-NFR-005 | Must | Floating components shall remain within the visible viewport and respect mobile safe areas. |
| OVERLAY-NFR-006 | Must | The foreground component shall not inherit the background blur effect. |
| OVERLAY-NFR-007 | Must | Blur and dimming effects shall not cause noticeable degradation to cat animation or gameplay responsiveness on supported devices. |
| OVERLAY-NFR-008 | Must | Displaying or hiding an overlay shall not cause layout shifts or unnecessary repositioning of playground elements. |
| OVERLAY-NFR-009 | Should | Overlay transitions should be smooth, with an initial target duration of 200–300 milliseconds. |
| OVERLAY-NFR-010 | Must | The application shall provide a dimming-only fallback when backdrop blur is unsupported or causes unacceptable performance degradation. |
| OVERLAY-NFR-011 | Should | The application should respect reduced-motion preferences by minimizing or removing non-essential overlay transitions. |
| OVERLAY-NFR-012 | Must | The overlay shall not interfere with the application's raffle state management or cat animation logic. |
| OVERLAY-NFR-013 | Must | Floating components shall maintain readable text and sufficient contrast against their backgrounds. |
| OVERLAY-NFR-014 | Must | Keyboard focus and assistive-technology access shall remain within the active modal component where applicable. |
| OVERLAY-NFR-015 | Must | Interactive elements within floating components shall remain accessible and usable on touch devices. |

### 7.9 Cat appearance and orientation (non-functional)

| ID | Priority | Requirement |
|---|---|---|
| CAT-NFR-041 | Must | Body and face orientation shall remain visually consistent across all animation frames. |
| CAT-NFR-042 | Must | Separating body and face orientation shall not introduce visible distortion or unnatural character proportions. |
| CAT-NFR-043 | Must | Animation transitions shall remain smooth when switching between walking, sitting, and thinking states. |
| CAT-NFR-044 | Must | The cat's facial features shall remain recognizable at normal mobile gameplay scale. |
| CAT-NFR-045 | Should | The implementation should use coordinated sprite frames or independently animated body and head layers to achieve the desired orientation. |

### 7.10 Default entries (non-functional)

| ID | Priority | Requirement |
|---|---|---|
| ENTRY-NFR-001 | Must | The initial participant list shall make the application immediately usable without requiring users to complete a separate setup or demo workflow. |
| ENTRY-NFR-002 | Must | Predefined and user-entered names shall follow the same validation, display, editing, removal, and raffle-eligibility rules. |
| ENTRY-NFR-003 | Must | Clearing all entries shall not trigger automatic repopulation, hidden restoration, or unexpected changes to the participant list. |

### 7.11 Winner count (non-functional)

| ID | Priority | Requirement |
|---|---|---|
| DRAW-NFR-001 | Must | The winner count setting shall be easy to locate and configure before starting a raffle. |
| DRAW-NFR-002 | Must | The application shall clearly display the configured number of winners before the draw begins. |
| DRAW-NFR-003 | Must | The raffle system shall select exactly the configured number of unique winners when enough eligible participants are available. |
| DRAW-NFR-004 | Must | Multiple winners shall be presented consistently with the application's existing visual design and winner announcement experience. |

## 8. Timing and animation behavior

### 8.1 Draw clock

- The draw clock begins when the cat starts exploring.
- The configured duration is a total elapsed-time budget for the draw.
- The budget includes walking, thinking pauses, and the final trips to the winners.
- Use a monotonic elapsed-time source such as `performance.now()` for duration measurement.
- Do not count animation frames to determine elapsed time.
- Browser background throttling may delay visual updates. On resume, reconcile the draw using elapsed time and the current state rather than replaying an unbounded backlog of missed frames.
- The winners must not be announced until the cat is visually/logically at all winner destinations.

### 8.2 Time-budget strategy

The implementation should manage the draw as a finite time budget:

1. Select and store all winners before exploration.
2. Start the clock and begin cat movement.
3. Select intermediate destinations while enough time remains.
4. Estimate travel time to each destination and reserve enough time for the final route covering all winners.
5. Apply a randomized 0.8–2.0 second thinking pause when the remaining budget allows.
6. As the deadline approaches, stop starting optional visits and prioritize the final route covering all winners.
7. Complete the final route and transition to winner-found state within the configured duration plus a small animation tolerance.

The application is not required to visit all coupons. The number of intermediate visits may vary with the duration, participant count, and travel distances.

### 8.3 Cat destination behavior

- Only the selected destination is a visit.
- Passing across or visually overlapping another coupon during travel is not a visit.
- On arrival, update the current destination/visit state, start the destination coupon pulse, and begin the thinking pause.
- On departure, stop the pulse and return the cat to walking state.
- When the destination is a selected winner, continue to the next selected winner if any remain; after the last winner, do not resume exploration. Keep the cat on the final winner coupon until the user proceeds, and transition to the winner-found state once all selected winners have been visited. For a multiple-selection draw, a bounded random wander precedes this winner route, and each winner is marked progressively on arrival before the final announcement (section 16).

## 9. Recommended application architecture

The following is a recommended implementation structure, not a requirement to use a specific library.

### 9.1 Suggested stack

- **UI:** React
- **Language:** TypeScript
- **Build tooling:** Vite
- **Styling:** CSS or CSS modules
- **Animation:** CSS transforms plus a small dedicated animation controller; a locally bundled animation library may be used if it materially simplifies implementation.
- **State:** React reducer or a small state machine/reducer module.
- **Testing:** unit tests for winner selection, state transitions, time-budget logic, and coupon layout; browser-level tests for the full draw flow.

### 9.2 Suggested modules

| Module | Responsibility |
|---|---|
| `raffle/raffleReducer` | Raffle state transitions and invariants. |
| `raffle/winnerSelection` | Uniform random selection of the configured count of unique winners from eligible entries, without replacement. |
| `raffle/winnerHistory` | Winner-record helpers: append, dedupe by draw number + participant, previous-winner IDs, and all-have-won checks. |
| `raffle/participants` | Parsing, validation, and participant add/edit/remove operations with stable IDs and the 200-entry cap. |
| `raffle/drawController` | Draw lifecycle, time budget, destination selection, and winner arrival. |
| `cat/CatController` | Cat position, path interpolation, orientation, and animation state. |
| `layout/couponLayout` | Responsive coupon placement and collision avoidance. |
| `components/Playground` | Playground rendering and coordinate boundary. |
| `components/Coupon` | Participant coupon display and active-visit pulse. |
| `components/Cat` | Cat sprite/animation presentation. |
| `components/WinnerBanner` | Separate winner announcement area. |
| `components/SetupPanel` | Default-entry and participant management, duration selection, winner count, winner-handling mode, and start action. |
| `components/ParticipantManager` | Dedicated add/edit/remove list for participants before the first draw. |
| `components/ConfirmDialog` | Explicit confirmation for destructive reset/clear/finish/new-raffle actions. |

### 9.3 State model

Recommended raffle states:

```text
SETUP (participants, duration, winner-handling mode)
  └── valid entries → READY

READY
  └── Start Draw → EXPLORING

EXPLORING
  └── cat reaches all predetermined winners → WINNER_FOUND

WINNER_FOUND
  ├── Remove Winner mode and enough eligible participants remain → WAITING_FOR_NEXT_DRAW
  ├── Remove Winner mode and fewer than the configured winner count remain → COMPLETED
  └── Keep Winner mode → WAITING_FOR_NEXT_DRAW (eligible pool unchanged)

WAITING_FOR_NEXT_DRAW
  ├── user selects Next Draw → apply winner-handling mode → auto-start EXPLORING (with starting pulse)
  ├── Keep Winner mode: user selects Finish Raffle → COMPLETED
  └── user selects New Raffle/Reset → SETUP

COMPLETED
  └── New Raffle / Reset → SETUP
```

In Keep Winner mode, `WAITING_FOR_NEXT_DRAW` is not terminal: the user may draw again or explicitly finish. In Remove Winner mode, `COMPLETED` is reached when the eligible pool has fewer than the configured number of participants. A draw selects the configured winner count; the draw controller tracks the full winner set and the cat visits each winner before `WINNER_FOUND`.

Recommended cat states:

```text
IDLE → PULSING → WALKING → THINKING
                    ↑              │
                    └──────────────┘

PULSING → WANDERING → WALKING → THINKING   (multiple-selection reveal)
WALKING → WINNER_IDLE (when the selected destination is the winner)
```

The cat controller must not own or alter winner selection. The draw controller supplies the selected winners as the final destinations, and the cat visits each before the announcement.

### 9.4 Participant data model

A participant should have a unique internal ID and a display name. The ID must never be shown on the coupon.

```ts
type Participant = {
  id: string;
  name: string;
};

type WinnerHandlingMode = "remove" | "keep";

type WinnerRecord = {
  drawNumber: number;
  participantId: string;
  participantName: string;
  mode: WinnerHandlingMode;
};

type RaffleSession = {
  state: RaffleState;
  catState: CatState;
  winnerCount: number;
  winnerHandling: WinnerHandlingMode;
  participants: Participant[];
  eligibleIds: string[];
  winnerHistory: WinnerRecord[];
  visitedIds: string[];
  currentWinnerIds: string[];
  currentDestinationId: string | null;
  drawDurationMs: number;
  drawNumber: number;
  drawId: number;
  drawStartedAt: number | null;
  drawDeadline: number | null;
  finishedByUser: boolean;
};
```

The exact implementation may differ, but duplicate display names must remain distinguishable internally. `winnerHistory` is the authoritative winner record; `eligibleIds` is derived from it and the selected mode. Repeat wins appear as separate records with different draw numbers. A draw with multiple winners stores all winner IDs in `currentWinnerIds`; its history records share the draw number and are distinguished by participant ID.

### 9.5 Random selection

- Select the configured count of unique indices uniformly without replacement from the eligible pool (for example, partial Fisher-Yates or repeated rejection-sampled draws with removal).
- Prefer the Web Crypto API with rejection sampling to avoid modulo bias.
- Do not derive the winners from cat movement, visit order, or visual position.
- Store the selected winners before the first cat movement begins.
- Keep all winners fixed until the draw completes or is explicitly reset.

## 10. Acceptance criteria

The MVP is acceptable when all of the following can be demonstrated:

1. The app opens with predefined default names in a single participant list, with no demo mode indicator or demo wording.
2. A user can complete a raffle using the default entries, treated identically to user-entered names.
3. The user can clear the default entries and replace them without default names returning automatically.
4. Two participants with the same display name appear as separate coupons and remain separately eligible.
5. Coupons stay inside the playground and do not overlap at supported viewport sizes.
6. The cat moves smoothly in horizontal, vertical, and diagonal directions.
7. The cat may pass over coupons without triggering their visit effect.
8. Only the destination coupon is marked as visited and pulses while the cat is sitting on it.
9. The cat can revisit a previously visited coupon.
10. The winner is selected before exploration and is not influenced by the cat's path.
11. The cat eventually reaches every predetermined winner and remains on the final one.
12. The winner banner appears only after the cat has reached all winners, and it displays all winners simultaneously.
13. The user selects Next Draw; the next draw starts automatically after the click.
14. All winners from the draw are removed from the eligible pool and cannot win again in that raffle (Remove Winner mode).
15. Each draw supports a configurable duration, with no option below 15 seconds.
16. The configured duration includes travel and visit pauses.
17. The next draw uses the currently configured duration; the duration can be changed before a draw from READY or before the first draw, but not between auto-started draws.
18. The final eligible participants (up to the configured count) can win in the final draw, after which the app displays a completed state.
19. Resetting clears winners, visits, active timers, and draw progress.
20. No backend, database, authentication, analytics, tracking, or runtime external API is required.
21. The user can configure a winner count from 1 up to the eligible pool before the first draw.
22. A draw selects exactly that many unique winners, with no participant repeated.
23. All winners are announced simultaneously in the existing banner and recorded individually in winner history.
24. The winner count cannot be changed during a draw and persists across a reset.
25. A draw is blocked, with a clear explanation, when the configured count exceeds the eligible participants.
26. In Remove Winner mode, the raffle completes when fewer than the configured number of participants remain.
27. Refreshing during an active draw restores and resumes that draw with the same winners, eligible pool, and remaining time (or announces the same winners immediately if the deadline has passed), and preserves winner history; refreshing a waiting/completed state restores its banner and history. New Raffle/Reset starts a fresh session and does not restore the prior draw or history.
28. The menu can be opened at any time, including during an active draw and in the completed state; during a draw it shows the locked/active state and offers a confirmed New Raffle/Reset that starts a fresh session.
29. Confirming New Raffle/Reset mid-draw discards the current draw, winners, visits, and winner history, restores the full eligible pool, and returns the raffle to a fresh ready/setup state; cancelling leaves the active draw unchanged.
30. For a single selection, the cat continues pulsing through the randomized announcement delay and the announcement appears only after it expires, with a smooth transition and confetti.
31. For a multiple selection, the cat completes a bounded random wander that does not target or reveal any selected entry before visiting them.
32. For a multiple selection, the cat visits and marks every selected entry in randomized order, marks each once, and keeps earlier markings visible.
33. The multiple-selection final announcement appears only after all entries are marked, shows all of them together, and plays confetti once.
34. Starting a new draw clears only the previous draw's visual markings; entry data, configuration, and winner history remain intact.
35. Reset or interruption cancels pending reveal timers, and stale callbacks do not affect the new draw.
36. Existing cat movement, body positioning, four-leg animations, selection mechanics, entry tracking, announcement, and confetti behavior remain unchanged outside the specified reveal sequence.

### Supplement scenarios

#### Scenario A — Hidden countdown

1. The user selects a draw duration during setup.
2. The user starts a draw.
3. The cat explores and visits coupons.
4. No countdown, remaining-time value, ticking timer, or time-based progress bar is visible.
5. The cat reaches all winning coupons.
6. Only then does the application announce the winners.

#### Scenario B — Remove Winner

1. The user selects Remove Winner before starting the raffle.
2. Participants win.
3. The winners are announced and remain visible until the user selects Next Draw.
4. On Next Draw, all winners selected in that draw are removed.
5. They are excluded from the next draw's eligible pool.
6. The eligible participant count decreases by the number of winners.

#### Scenario C — Keep Winner / Second-Chance Mode

1. The user selects Keep Winner before starting the raffle.
2. Participants win.
3. The winners are announced and remain visible until the user selects Next Draw.
4. On Next Draw, all winners from that draw remain in the playground.
5. Each remains eligible for the next draw.
6. The same participant can win again, including on consecutive draws.
7. The application records each win separately and visually identifies previous winners.
8. The participant count does not decrease solely because someone wins.

#### Scenario D — Global setting

1. The user selects a winner-handling mode during initial setup.
2. The user completes one or more draws.
3. The selected mode is applied consistently to every draw.
4. The application does not offer a per-draw override.
5. A new raffle session allows the user to select a different mode.

#### Scenario E — Responsive game experience

1. The user opens the game on a supported mobile device.
2. Setup controls are distinct from active gameplay.
3. During the draw, the playground receives the available screen space and is not covered by a large setup panel.
4. Participant names, cat, essential status information, and winner announcement remain readable and usable.

#### Scenario F — Finish in Keep Winner mode

1. The user selects Keep Winner and completes several draws, including a repeat win.
2. Every participant may have won, but the raffle does not auto-complete.
3. The user selects Finish Raffle and confirms.
4. The session moves to completed with the full winner history retained.
5. New Raffle returns to setup and allows the user to choose a different winner-handling mode.

#### Scenario G — Winner announcement overlay

1. A draw completes and the cat reaches all winning coupons.
2. The winner announcement appears as a modal overlay over the playground.
3. The playground behind the announcement is blurred and dimmed; the announcement remains sharp, opaque, readable, and prominent.
4. Participant coupons and the cat do not move or resize because of the overlay.
5. The user can interact with the winner, winner history, and Next Draw or Finish Raffle actions.
6. The user cannot accidentally interact with playground elements while the announcement is active.
7. The overlay remains active until the user selects Next Draw or Finish Raffle.
8. Closing or advancing removes the blur and dimming and restores the normal playground appearance.

#### Scenario H — Menu, settings, and participant-management overlay

1. The user opens a menu, settings panel, or participant-management panel.
2. The playground becomes blurred and dimmed; the active floating component remains sharp and interactive.
3. Background interaction is blocked while the modal is active.
4. Closing the floating component removes the blur and dimming.
5. The playground returns to its original appearance without changing coupon positions or cat position.
6. Tapping the background does not dismiss a blocking component.

#### Scenario I — Mobile responsiveness

1. The application displays a floating component on a supported mobile device.
2. The floating component fits within the visible viewport and respects mobile safe areas.
3. The playground becomes blurred and dimmed.
4. The foreground component remains readable and usable.
5. If blur is unsupported or causes unacceptable performance degradation, the application uses the dimming-only fallback.
6. The overlay does not cause noticeable animation stuttering or layout shifts.

#### Scenario J — Non-modal HUD

1. The application displays ordinary gameplay information such as participant count or raffle status.
2. The HUD remains visible without activating the background overlay.
3. The cat and participant coupons remain fully visible and interactive as appropriate.

#### Scenario K — Cat orientation during movement and stops

1. The cat walks horizontally, vertically, and diagonally with a side-facing or three-quarter body.
2. The face remains front-facing toward the viewer throughout.
3. The cat stops on a coupon with the same body and face orientation.
4. Walking, sitting, and thinking transitions remain smooth and free of distortion.
5. The facial features remain recognizable at mobile gameplay scale.

#### Scenario L — Multiple winners per draw

1. The user configures 3 winners and starts a draw with at least 3 eligible participants.
2. The draw selects 3 unique winners before exploration.
3. The cat visits each of the 3 winner coupons in a randomized order.
4. The announcement appears once and shows all 3 winners simultaneously.
5. The winner history contains 3 records sharing the draw number.
6. In Remove Winner mode, Next Draw removes all 3 and the next draw excludes them.
7. In Keep Winner mode, all 3 remain and are marked as previous winners, and the eligible pool is unchanged.

#### Scenario M — Refresh during an active draw

1. The user starts a draw with a configured duration and at least two winners.
2. The cat visits at least one coupon; the current winners are fixed.
3. The user refreshes the page.
4. The app restores the same draw number, winners, eligible pool, and remaining time; the cat resumes and the draw completes with the same winners.
5. Winner history contains the records for that draw, and the banner/history state is correct.
6. If the deadline has already passed when the page loads, the same winners are announced immediately without restarting the draw.
7. The user chooses New Raffle/Reset and confirms; the prior draw/history is gone, the full eligible pool is restored, and a new raffle starts.

#### Scenario N — Menu access and mid-draw New Raffle

1. During `EXPLORING`, the user opens the menu.
2. The panel shows that a draw is in progress and that edits/settings are locked; setup fields are not editable.
3. The panel provides **New Raffle/Reset**. Cancel leaves the active draw unchanged.
4. Confirm **New Raffle/Reset**: the current draw, winners, visits, and history are discarded; the raffle returns to `READY`/setup with the full eligible pool and a fresh draw number.
5. Open the menu during `WINNER_FOUND`, `WAITING_FOR_NEXT_DRAW`, and `COMPLETED`; the menu remains accessible and offers the same reset path, while non-destructive actions do not change raffle state.

#### Scenario O — Cat pulse timing and multiple-selection reveal

1. A single-pick draw starts; the cat reaches the selected winner.
2. The cat is still pulsing when a randomized 1.0–2.0s announcement delay begins; no announcement appears before it expires.
3. When the delay expires, the cat transitions smoothly out of the pulse and the single announcement with confetti appears.
4. A multi-pick draw selects all winners before exploration.
5. The cat completes a bounded random wander inside the entry area without targeting, marking, or revealing any winner; no individual announcements appear.
6. The cat then visits every winner in randomized order, marking each on arrival; earlier marks remain visible.
7. After the last mark, the single announcement shows all winners together and confetti plays once.
8. All markings remain visible; Next Draw or reset clears only the previous draw's markings and preserves entry data and winner history.
9. Selection results and duplicate-prevention behavior are unchanged throughout.

## 11. Key implementation decisions

| Topic | Final MVP decision |
|---|---|
| Coupon content | Participant name only; no visible number or ticket ID. |
| Duplicate names | Allowed and treated as separate entries using hidden unique IDs. |
| Cat path | Smooth direct or curved travel in any direction; passing over coupons is allowed. |
| Visit definition | Only a destination arrival counts as a visit. |
| Visit duration | Random 0.8–2.0 seconds, constrained by remaining draw time. |
| Revisits | Allowed; visits do not eliminate participants. |
| Winner selection | Randomly selected before exploration and independent of cat movement. |
| Winner presentation | After a bounded random wander, the cat visits and marks every selected winner in randomized order; the separate announcement banner displays all winners at once once all are marked. |
| Progression | Next Draw auto-starts the next draw; the user selects Next Draw. |
| Winner removal | Global winner-handling mode: Remove Winner removes all winners from the draw from the eligible pool and playground after Next Draw; Keep Winner keeps the coupons and eligibility for repeat wins. |
| Winner-handling mode | Selected once per raffle session during setup; default Remove Winner; locked after the first draw; a new raffle re-exposes the choice. |
| Winner history | One record per winner per completed draw, sharing the draw number, with participant and mode; repeat wins are separate records; deduplicated by draw number + participant. |
| Participant management | Dedicated add/edit/remove list before the first draw; duplicate names remain separate; bulk replacement only before the first draw. |
| Draw countdown | No visible countdown, remaining-time value, or time-based progress bar during a draw; the internal deadline and draw budget remain authoritative. |
| Previous-winner display | Keep Winner coupons remain visible and carry a non-obscuring previous-winner marker; current winners are highlighted only after arrival. |
| Finish/reset | Keep Winner mode offers Finish Raffle (confirmed) in addition to New Raffle/Reset; auto-complete only when Remove Winner leaves fewer than the configured number of eligible participants. |
| Draw duration | Configurable before a draw; minimum 15 seconds; Next Draw auto-starts with the current duration. |
| Winner count | Configurable per draw, 1–eligible, locked during a draw, set before the first draw, and persistent across reset. |
| Default entries | Predefined on first launch and part of the single participant list; no demo mode or demo wording. |
| User entries | Edited or replaced in the same single list; no separate actual mode or demo-to-actual transition. |
| Persistence | Participants, draw settings, active draw progress, and winner history persist in browser storage across refresh; an active draw resumes with the same winners and remaining time. New Raffle/Reset starts a fresh session. |
| Menu/reset | The menu is available at all times; during an active draw, setup fields are locked and New Raffle/Reset is available with confirmation, discarding the current draw/history and starting a fresh session. |
| Backend/services | None required; no runtime external service calls. |

## 12. Assumptions and boundaries

- The user is responsible for entering the correct participant list.
- Each line represents one raffle entry, including duplicate names.
- The raffle is intended as a lightweight local experience, not a certified or regulated lottery platform.
- The random-selection mechanism is designed for fair equal-probability selection within the app, but the product does not claim third-party certification or auditability.
- The selected duration is a target total duration. Small timing variation may occur because browsers can throttle animation and JavaScript execution, especially when a tab is backgrounded.
- The application does not need to visit every participant coupon before announcing the winners.
- A new raffle is a separate session; previous winners do not carry over after reset.
- The default winner-handling mode is Remove Winner. Keep Winner is an explicit second-chance choice; repeat wins are allowed and do not affect eligibility or probability.
- In Remove Winner mode, a participant can win only once per raffle session. In Keep Winner mode, a participant may win multiple times, including consecutively.
- A draw selects the configured winner count (at least 1); all winners are announced simultaneously and the cat visits each before the announcement.

## 13. Open implementation notes

These are implementation choices rather than unresolved product requirements:

- Choose and bundle the final cat sprite/artwork.
- Decide exact coupon dimensions, visual theme, and animation easing.
- Define the maximum recommended participant count based on layout testing.
- Define whether the winner count can be changed between draws (currently: before the first draw only, because Next Draw auto-starts).
- Define the precise small completion tolerance for the configured draw duration.
- Confirm target browser versions during implementation and testing.
- Confirm the default winner-handling mode (Remove Winner) and whether users may change it before the first draw only.
- Define the Finish Raffle confirmation copy and whether finishing retains the final participant list for a new raffle.
- Define the winner-history presentation limit and scrolling behavior for long sessions.
- Define the participant-manager editing UX (inline edit vs. prompt) and duplicate-name confirmation behavior.

## 14. Supplement integration and traceability

The supplemental document is fully integrated into this specification. Its IDs are traceability labels only; the canonical IDs are in the **Resolution** column. Requirements marked *merged* restate or strengthen an existing requirement and do not create a duplicate. Requirements marked *modified* replace the existing text, with the mode condition stated in place.

| Supplement ID | Topic | Resolution | Status / notes |
|---|---|---|---|
| UX-FR-001 | Setup visually distinct from gameplay | FR-085 | New |
| UX-FR-002 | Setup: manage list, duration, global mode | FR-086 | New |
| UX-FR-003 | Active draw uses maximum screen area | FR-087 | New |
| UX-FR-004 | Active interface shows only essentials | FR-088 | New |
| UX-FR-005 | Setup controls hidden/minimized during draw | FR-089 | New |
| UX-FR-006 | Dedicated add/edit/remove participant management | FR-090 | New |
| UX-FR-007 | Confirmation before clear/reset | FR-091 | New |
| UX-FR-008 | Preserve state across non-destructive panel toggles | FR-092 | New (Should) |
| UX-FR-009 | Distinct visual states | FR-093 | New |
| TIME-FR-001 | Select duration before each draw | TIME-001, TIME-011 | Merged |
| TIME-FR-002 | Duration controls internal timing | TIME-007, TIME-012 | Merged |
| TIME-FR-003 | Duration includes movement and visits | TIME-004 | Merged |
| TIME-FR-004 | No countdown timer during active draw | TIME-018 | New |
| TIME-FR-005 | No remaining seconds/clock/progress bar | TIME-019 | New |
| TIME-FR-006 | Reveal winner only after arrival | FR-071, ANN-003 | Merged |
| TIME-FR-007 | Cat stops on winning coupon | FR-070 | Merged |
| TIME-FR-008 | Duration visible before draw | TIME-008 | Merged |
| TIME-FR-009 | Duration not changeable during draw | TIME-009 | Merged |
| TIME-FR-010 | Duration before a draw; Next Draw auto-starts with current duration | TIME-011, ANN-012, ANN-016 | Changed |
| WIN-FR-001 | Winner-handling setting in setup | FR-094 | New |
| WIN-FR-002 | Exactly two choices | FR-095 | New |
| WIN-FR-003 | Mode applies globally | FR-096 | New |
| WIN-FR-004 | No per-draw override | FR-097 | New |
| WIN-FR-005 | Locked after start; new raffle may choose again | FR-098 | New |
| WIN-FR-006 | Remove Winner removes coupon after Next Draw | FR-099, ANN-013 | New / strengthened |
| WIN-FR-007 | Remove Winner excludes winner | FR-100, FR-072 | New / modified |
| WIN-FR-008 | Remove Winner selects only from non-winners | FR-101, FR-074 | New / strengthened |
| WIN-FR-009 | Remove Winner eligible count decreases | FR-102 | New |
| WIN-FR-010 | Remove Winner completes when pool empty | FR-103, ANN-018 | New / modified |
| WIN-FR-011 | Keep Winner coupon remains | FR-104, ANN-013 | New |
| WIN-FR-012 | Keep Winner winner remains eligible | FR-105 | New |
| WIN-FR-013 | Keep Winner repeat wins allowed | FR-106, FR-072 | New / modified |
| WIN-FR-014 | Keep Winner selects from full pool | FR-107, FR-052 | New / strengthened |
| WIN-FR-015 | Keep Winner no penalty/bonus | FR-108, NFR-060 | New / strengthened |
| WIN-FR-016 | Keep Winner visually distinguishes previous winners | FR-109 | New |
| WIN-FR-017 | Keep Winner records draw number and repeats | FR-110, ANN-022 | New |
| WIN-FR-018 | Keep Winner count does not decrease | FR-111 | New |
| WIN-FR-019 | Keep Winner does not auto-complete | FR-112, ANN-018, FR-084 | New / modified |
| WIN-FR-020 | Keep Winner finish/reset path | FR-113 | New |
| ANN-FR-001 | Dedicated announcement area | ANN-001 | Merged |
| ANN-FR-002 | Announce only after arrival | ANN-003 | Merged |
| ANN-FR-003 | Announcement remains visible | ANN-005 | Merged |
| ANN-FR-004 | Explicit Next Draw action | ANN-011 | Merged |
| ANN-FR-005 | Automatic next draw on Next Draw | ANN-012, ANN-021 | Changed; supersedes the old manual-progression rule |
| ANN-FR-006 | Apply global mode on Next Draw | ANN-021 | New / changed |
| ANN-FR-007 | Update history and participant presentation | ANN-022 | New |
| ANN-FR-008 | No duplicate announcement/recording | ANN-023, ANN-010, FR-082 | New / strengthened |
| ANN-FR-009 | Randomized start pulse at the starting position | ANN-024, ANN-025 | New |
| ANN-FR-010 | Start-pulse reduced motion and performance | NFR-065, NFR-066 | New |
| UX-NFR-001 | Playground priority during play | NFR-041 | New |
| UX-NFR-002 | Playground unobstructed by setup panels | NFR-042 | New |
| UX-NFR-003 | Clear visual hierarchy | NFR-043 | New |
| UX-NFR-004 | Consistent styling across states | NFR-044 | New |
| UX-NFR-005 | Control pressed/selected/focused/disabled feedback | NFR-045 | New |
| UX-NFR-006 | Readable on mobile/tablet/desktop | NFR-046 | New |
| UX-NFR-007 | 44 × 44 touch targets | NFR-047 | New |
| UX-NFR-008 | Safe areas/viewport changes | NFR-048 | New |
| UX-NFR-009 | Smooth transitions, no layout shift | NFR-049 | New (Should) |
| UX-NFR-010 | Retain visual identity | NFR-050 | New (Should) |
| GAME-NFR-001 | No remaining time visible | NFR-051 | New |
| GAME-NFR-002 | Hidden timer does not alter timing | NFR-052 | New |
| GAME-NFR-003 | Winner not revealed before arrival | NFR-053 | New |
| GAME-NFR-004 | Coherent movement/visits/arrival | NFR-054 | New |
| GAME-NFR-005 | Restrained suspense effects | NFR-055 | New (Should) |
| ANIM-NFR-001 | Smooth animation | NFR-001 | Merged |
| ANIM-NFR-002 | Elapsed-time animation | NFR-003 | Merged |
| ANIM-NFR-003 | Resize/orientation adaptation | NFR-025 | Merged |
| ANIM-NFR-004 | Transitions do not block state/duplicate events | NFR-056 | New |
| ANIM-NFR-005 | Reduced-motion preferences | NFR-006 | Merged |
| FAIR-NFR-001 | Selection follows mode eligibility | NFR-057 | New |
| FAIR-NFR-002 | Remove Winner no repeat | NFR-058, FR-072 | New / modified |
| FAIR-NFR-003 | Keep Winner full pool eligible | NFR-059 | New |
| FAIR-NFR-004 | Keep Winner no penalty/bonus | NFR-060 | New |
| FAIR-NFR-005 | History records repeats accurately | NFR-061 | New |
| FAIR-NFR-006 | Single authoritative mode setting | NFR-062 | New |
| FAIR-NFR-007 | Prevent race conditions | NFR-063, NFR-019 | New / strengthened |
| FAIR-NFR-008 | Reset clears history/config | NFR-064 | New |
| START-NFR-001 | Reduced-motion start pulse | NFR-065 | New |
| START-NFR-002 | Lightweight start pulse/draw budget | NFR-066 | New |

|| CAT-041 | Side/three-quarter body orientation | CAT-041 | New |
|| CAT-042 | Face remains viewer-facing | CAT-042 | New |
|| CAT-043 | Body and face orientation are separate | CAT-043 | New |
|| CAT-044 | Front-facing expression while walking | CAT-044 | New |
|| CAT-045 | Face orientation preserved in all movement directions | CAT-045 | New; supersedes FR-034/FR-035 |
|| CAT-046 | Consistent body/face when stopped on a coupon | CAT-046 | New |
|| CAT-047 | Walking, sitting, and thinking animations | CAT-047 | New / strengthened (FR-036–FR-038) |
|| CAT-048 | Subtle head and facial movement | CAT-048 | New (Should) |
|| CAT-NFR-041 | Orientation consistent across frames | CAT-NFR-041 | New |
|| CAT-NFR-042 | No distortion or unnatural proportions | CAT-NFR-042 | New |
|| CAT-NFR-043 | Smooth walking/sitting/thinking transitions | CAT-NFR-043 | New |
|| CAT-NFR-044 | Facial features recognizable at mobile scale | CAT-NFR-044 | New |
|| CAT-NFR-045 | Coordinated sprites or body/head layers | CAT-NFR-045 | New (Should) |
|| OVERLAY-FR-001 | Reusable overlay system | OVERLAY-FR-001 | New |
|| OVERLAY-FR-002 | Playground blurs when a modal is active | OVERLAY-FR-002 | New |
|| OVERLAY-FR-003 | Translucent dark overlay over playground | OVERLAY-FR-003 | New |
|| OVERLAY-FR-004 | Foreground sharp, opaque, prominent | OVERLAY-FR-004 | New |
|| OVERLAY-FR-005 | Blur/dim affects playground only | OVERLAY-FR-005 | New |
|| OVERLAY-FR-006 | Effects removed on dismissal | OVERLAY-FR-006 | New |
|| OVERLAY-FR-007 | Background interaction blocked | OVERLAY-FR-007 | New |
|| OVERLAY-FR-008 | Overlay persists for the component duration | OVERLAY-FR-008 | New |
|| OVERLAY-FR-009 | Supports winner, menu, settings, participant panels | OVERLAY-FR-009 | New |
|| OVERLAY-FR-010 | Consistent overlay behavior across components | OVERLAY-FR-010 | New |
|| OVERLAY-FR-011 | No coupon/cat/layout changes when overlay opens | OVERLAY-FR-011 | New / strengthens FR-087, NFR-049 |
|| OVERLAY-FR-012 | Normal playground restored on close | OVERLAY-FR-012 | New |
|| OVERLAY-FR-013 | Winner announcement uses the overlay | OVERLAY-FR-013 | New; modifies ANN-007 and section 5 placement |
|| OVERLAY-FR-014 | Blocking components not dismissed by backdrop tap | OVERLAY-FR-014 | New (Should) |
|| OVERLAY-NFR-001 | Clear visual distinction foreground/background | OVERLAY-NFR-001 | New |
|| OVERLAY-NFR-002 | Dimming preserves game context | OVERLAY-NFR-002 | New |
|| OVERLAY-NFR-003 | Contrast, readable text, distinguishable actions | OVERLAY-NFR-003 | New |
|| OVERLAY-NFR-004 | Consistent overlay styling | OVERLAY-NFR-004 | New |
|| OVERLAY-NFR-005 | Foreground fits viewport and safe areas | OVERLAY-NFR-005 | New |
|| OVERLAY-NFR-006 | Foreground does not inherit blur | OVERLAY-NFR-006 | New |
|| OVERLAY-NFR-007 | No noticeable animation/responsiveness degradation | OVERLAY-NFR-007 | New |
|| OVERLAY-NFR-008 | No layout shifts or unnecessary repositioning | OVERLAY-NFR-008 | New |
|| OVERLAY-NFR-009 | Smooth 200–300 ms transition target | OVERLAY-NFR-009 | New (Should) |
|| OVERLAY-NFR-010 | Dimming-only fallback when blur is unsuitable | OVERLAY-NFR-010 | New |
|| OVERLAY-NFR-011 | Reduced-motion preference respected | OVERLAY-NFR-011 | New (Should) |
|| OVERLAY-NFR-012 | No interference with raffle state or cat animation | OVERLAY-NFR-012 | New |
|| OVERLAY-NFR-013 | Readable text and sufficient contrast | OVERLAY-NFR-013 | New |
|| OVERLAY-NFR-014 | Keyboard/AT focus remains within modal | OVERLAY-NFR-014 | New |
|| OVERLAY-NFR-015 | Touch-accessible interactive elements | OVERLAY-NFR-015 | New |
|| ENTRY-FR-001 | Predefined default entries on launch | FR-057 | Replaces; demo mode removed |
|| ENTRY-FR-002 | Editable/replaceable entries | FR-005, FR-090 | Strengthened |
|| ENTRY-FR-003 | Single participant list | FR-066 | Supersedes separate demo storage |
|| ENTRY-FR-004 | No demo terminology | FR-058, FR-065 | Supersedes mode labels |
|| ENTRY-FR-005 | Uniform treatment | FR-059 | Merged |
|| ENTRY-FR-006 | Clear list | FR-011 | Merged |
|| ENTRY-FR-007 | Reset on clear/replace | FR-012, FR-090 | Modified; supersedes FR-090 no-erase clause |
|| ENTRY-NFR-001 | Simple initial experience | FR-085 | New |
|| ENTRY-NFR-002 | Consistent data handling | FR-059, FR-072 | New / strengthened |
|| ENTRY-NFR-003 | Predictable clearing | FR-011, FR-068 | New / strengthened |
|| DRAW-FR-001 | Configurable winner count | FR-075 | New |
|| DRAW-FR-002 | Winner count selection | FR-075 | New |
|| DRAW-FR-003 | Winner count validation | FR-006, FR-075 | New / strengthened |
|| DRAW-FR-004 | Multiple unique winners | FR-075 | Modified |
|| DRAW-FR-005 | No duplicate winners | FR-075 | Modified |
|| DRAW-FR-006 | Simultaneous announcement | ANN-006, ANN-023 | Modified |
|| DRAW-FR-007 | Winner history per winner | FR-110, NFR-061, ANN-022 | Modified |
|| DRAW-FR-008 | Winner count persistence | NFR-064 | Modified (persists) |
|| DRAW-FR-009 | Configuration lock during draw | TIME-009 | Merged |
|| DRAW-FR-010 | Insufficient participants | FR-006 | New |
|| DRAW-NFR-001 | Simple configuration | FR-086 | New |
|| DRAW-NFR-002 | Clear feedback | TIME-008, NFR-045 | New |
|| DRAW-NFR-003 | Reliable selection | NFR-015, NFR-037 | New / strengthened |
|| DRAW-NFR-004 | Consistent presentation | NFR-044, ANN-001 | New |
| UI-FR-001–005 | Generic selection terminology | New supplement §15 | New |
| CONF-FR-001–006 | Confetti announcement | New supplement §15 | New |
| CONF-NFR-001–004 | Confetti non-functional requirements | New supplement §15 | New |
| CAT-ANIM-FR-001–006 | Single-selection pulse held through randomized announcement delay | CAT-ANIM-FR-001–006; adapts ANN-024/ANN-025 scope | New / adapted |
| CAT-ANIM-FR-007–012 | Multiple-selection random wander before marking | CAT-ANIM-FR-007–012 | New |
| CAT-ANIM-FR-013–021 | Randomized marking, marking retention, and final combined announcement | CAT-ANIM-FR-013–021; adapts FR-070, FR-071, ANN-003, ANN-004, NFR-053 | New / adapted |
| CAT-ANIM-FR-022–026 | Selection integrity, new-draw marking reset, and reuse of existing tracking | CAT-ANIM-FR-022–026; adapts FR-080, FR-081, FR-115 | New / adapted |

**Supersession summary:** FR-072, NFR-017, FR-084, ANN-013, ANN-014, ANN-017, ANN-018, and ANN-020 are modified to be winner-handling-mode conditional. Keep Winner mode is an explicit second-chance exception to the former one-win-per-participant rule; Remove Winner mode retains it. FR-034 and FR-035 are superseded by CAT-041–045: the cat's body stays side-facing or three-quarter and its face stays front-facing; the whole sprite is not rotated to follow travel direction. ANN-007 and the winner-banner-outside-the-playground guidance in section 5 are modified for the winner announcement state, which is a modal overlay over a blurred/dimmed playground while waiting; the playground no longer resizes for that state. ANN-012, ANN-015, and ANN-021 are changed so Next Draw applies winner handling and automatically starts the next draw; ANN-016, TIME-011, and FR-086 are changed so the next draw uses the currently configured duration and per-draw selection between draws is no longer available. ANN-024/ANN-025 and NFR-065/NFR-066 are new. ENTRY-FR-001 through ENTRY-FR-007 replace FR-057–FR-069 and remove Demo Mode/Actual Mode; ENTRY-FR-007 supersedes the no-erase clause in FR-090. DRAW-FR-001 through DRAW-FR-010 amend FR-070, FR-071, FR-075, FR-083, FR-084, FR-095, FR-099, FR-101, FR-104, FR-102, FR-103, FR-110, ANN-006, ANN-011, ANN-013, ANN-014, ANN-018, ANN-021, ANN-022, ANN-023, TIME-007, TIME-012, TIME-014, NFR-061, and NFR-064, and add the multi-winner draw behavior in section 6.14. All other original requirements remain in effect unless this document explicitly supersedes them. v1.5 modifies FR-089 to make the menu available at all times while locking editable setup fields mid-draw, adds FR-114–FR-116 for always-available menu access, confirmed mid-draw New Raffle/Reset, and refresh resume of an active draw/history, and modifies NFR-031/NFR-032 to persist and restore the active draw, deadline, and winner history. The former behavior that an active draw or winner history is not restored is superseded by FR-116/NFR-032; New Raffle/Reset or clearing/replacing the participant list remains the only trigger that discards them. AC-27–AC-29 and Scenarios M–N cover these behaviors.

**v1.7 adaptation summary:** v1.7 adds section 16 for cat animation timing and the multiple-selection reveal sequence. Single selections hold the cat's pulse through a randomized 1.0–2.0s announcement delay after the cat reaches the winner, then announce once with confetti. Multiple selections use a bounded reveal-free wander (3–5 waypoints, or 2–3 when the draw budget is tight), then a randomized visit/mark route in which every selected entry is marked once on arrival and earlier marks remain, followed by one combined announcement and confetti. These adapt FR-046–FR-051, FR-070, FR-071, FR-077, FR-078, FR-080, FR-081, FR-115, ANN-003, ANN-004, ANN-024/ANN-025, TIME-007, TIME-014, and NFR-053; unchanged parts of those requirements remain in effect. AC-30–AC-36 and Scenario O cover these behaviors.

## 15. Supplement: Generic Pick and Draw Terminology and Confetti Announcement

This supplement adds two requirement areas: generic, raffle-neutral terminology across the entire interface, and a confetti effect that accompanies the existing announcement. It applies to every user-facing surface, including screens, dialogs, buttons, labels, tooltips, notifications, empty states, announcements, and accessibility text.

For user-facing wording, this supplement supersedes raffle-specific terms used in earlier sections. Internal identifiers, data-model names, state names, and non-UI prose are not renamed by this supplement unless a change is explicitly required; this avoids unnecessary refactoring and preserves existing behavior.

### 15.1 Generic terminology

| ID | Priority | Requirement |
|---|---|---|
| UI-FR-001 | Must | The application shall use generic terminology suitable for different types of random selection activities. The interface shall avoid raffle-specific terminology, particularly "Winner", "Winners", "Participant", and "Participants". |
| UI-FR-002 | Must | The application shall use "Entry" or "Entries" when referring to items in the selection list. Examples: "Participant List" → "Entry List"; "Participants" → "Entries"; "Add Participant" → "Add Entry"; "Remove Participant" → "Remove Entry"; "Selected Winner" → "Picked Entry". |
| UI-FR-003 | Must | The application shall use neutral selection terminology throughout the interface. Preferred user-facing terms: Draw, Next Draw, Finish Draw, Reset Draw, Picks, Picked Entries, Number of Picks, and History. Internal selection logic/data-model names may retain "selection" per the supplement's non-UI rule. The terminology shall remain consistent across all application screens, dialogs, buttons, notifications, and announcements. |
| UI-FR-004 | Must | The application shall remove or replace raffle-specific wording where it appears in the user interface. The application shall not assume that the user is conducting a raffle. |
| UI-FR-005 | Must | Changing terminology shall not change the underlying selection logic, entry management, draw duration, pick count configuration, animation, or history behavior. |

**Implemented user-facing mapping.** The following mappings reflect the current interface. They remove the specified raffle-specific words and use consistent neutral wording.

| Current / raffle-specific text | Generic replacement | Notes |
|---|---|---|
| Participant / Participants | Entry / Entries | Includes field labels, empty states, helper text, and aria-labels. |
| Add Participant / Remove Participant | Add Entry / Remove Entry | Includes buttons, menu items, and confirmation prompts. |
| Selected Winner / Winners | Congratulations (announcement); Picked Entry/Entries (prose/references) | Celebratory announcement label; history uses History. |
| Winner history | History (n) | Includes the panel title, empty state, and count label. |
| Winners per draw | Number of Picks | Includes the field label, aria-label, and +/- labels. |
| Winners per draw / eligible pool (header) | Picks / Entries | Header count and eligible pool. |
| Remove Winner / Keep Winner | Remove after draw / Keep after draw | Approved; preserves the two-mode behavior. |
| New Raffle / Finish Raffle / Raffle complete or finished | Reset Draw / Finish Draw / Draw finished or complete | Implemented; preserves the primary actions and completion states. |
| Raffle controls / Raffle playground / Winner announcement | Draw controls / Draw playground / Draw announcement | Implemented; includes accessibility labels. |

"Coupon" remains the visual card name; it describes the visual element, not a selection status or role.

The announcement uses a celebratory label, "Congratulations", for impact; counts and history use "Picks" and "History", and prose uses "Picked entries."

### 15.2 Confetti announcement

| ID | Priority | Requirement |
|---|---|---|
| CONF-FR-001 | Must | When one or more entries are successfully selected and announced, the application shall display a celebratory confetti animation. |
| CONF-FR-002 | Must | The confetti animation shall accompany the existing selected-entry announcement. It shall not obstruct the selected entry names or other important announcement information. |
| CONF-FR-003 | Must | When multiple entries are selected in one draw, the announcement shall display all selected entries in a single banner, one per line. The confetti animation shall play with that single announcement and shall not be replayed per line. |
| CONF-FR-004 | Must | The confetti animation shall begin when the selected entries are announced. It shall play smoothly and finish naturally without interfering with subsequent application interactions. |
| CONF-FR-005 | Must | The confetti animation shall complement the existing Whisker Atlas visual design, colors, and animation style. |
| CONF-FR-006 | Must | The confetti animation shall be a visual effect only. It shall not interfere with random selection logic, selection accuracy, entry eligibility, or the draw process. |

| ID | Priority | Requirement |
|---|---|---|
| CONF-NFR-001 | Must | The confetti animation shall run smoothly without causing noticeable UI lag or affecting application responsiveness. |
| CONF-NFR-002 | Should | The confetti effect shall be celebratory but not excessively distracting. |
| CONF-NFR-003 | Must | The confetti animation and announcement shall display properly on supported screen sizes and devices. |
| CONF-NFR-004 | Must | The animation shall cleanly complete and release any associated resources. Repeated draws shall not cause overlapping or accumulating animation effects. |

**Behavior notes.**

- Trigger: after the draw has selected the configured entries and the existing announcement banner is shown. Confetti does not play during setup, editing, draw start, or cat exploration.
- Multiple winners: one banner, with all selected entries listed one per line; one confetti playback for the announcement. This is the agreed interpretation of the multiple-selection requirement.
- Readability: the banner and selected names remain fully visible and readable. Confetti may animate behind or around the banner but must not cover, dim, or shift the announcement text.
- Interaction: the confetti layer must not intercept pointer events or block Next Draw, Finish Draw, or other controls.
- Accessibility: the existing reduced-motion preference applies. When reduced motion is active, confetti is omitted or substantially reduced while the announcement remains clear.
- Lifecycle: the animation starts with the announcement, completes cleanly, and releases its resources on completion, reset, new draw, or unmount. Repeated draws start a fresh animation only after the previous one has completed or been cleanly replaced; effects must not accumulate or overlap.
- Performance: follow the project's existing animation conventions; prefer lightweight or GPU-accelerated rendering; avoid layout thrashing and persistent timers or listeners; keep the effect subordinate to the announcement and cat animation.
- Responsiveness: scale with the viewport and container, respect mobile safe areas, and avoid layout shift on supported screen sizes and devices.

### 15.3 Updated application workflow

1. Open the application.
2. Review or edit the entry list.
3. Configure the draw duration.
4. Configure the number of picks.
5. Start the draw.
6. The confetti announcement runs.
7. The application selects the configured number of unique entries.
8. The selected entries are announced using the existing announcement component, all in one banner, one per line.
9. Confetti plays alongside the announcement.
10. All selected entries are recorded in the history.

### 15.4 Acceptance criteria

**Terminology**

- Raffle-specific "Winner" and "Winners" wording is removed from the application interface.
- "Participant" and "Participants" are replaced with generic entry terminology.
- Entry management uses consistent generic terminology.
- The announcement uses "Congratulations"; counts and history use "Picks" and "History."
- Pick configuration uses neutral terminology.
- History uses neutral terminology.
- No existing functionality is broken by terminology changes.

**Confetti announcement**

- Confetti animation plays when entries are successfully selected and announced.
- The confetti animation accompanies the existing announcement component.
- The selected entries' names remain clearly visible, one per line in the banner.
- Multiple selected entries are announced correctly in a single banner.
- Confetti is synchronized with the single announcement and is not replayed per line.
- The animation does not interfere with selection logic.
- The animation performs smoothly on supported devices.
- Repeated draws do not create accumulating or unwanted animation effects.

### 15.5 Integration and implementation notes

- Review the existing application UI and source code before changing terminology.
- Update existing components rather than creating duplicate announcement or entry-management components.
- Search the entire application for hardcoded raffle-specific terminology, including buttons, labels, dialogs, tooltips, notifications, and empty states. Include aria-labels and screen-reader text.
- Update internal variable names, types, and data models only when necessary and safe. Avoid unnecessary refactoring or breaking existing persisted data.
- Preserve the existing cat animation, draw mechanics, duration configuration, pick-count functionality, and history behavior.
- Ensure the confetti animation works with the existing announcement system.
- Follow the project's existing animation and styling conventions.
- Do not introduce unrelated visual or functional changes.

## 16. Supplement: Cat Animation Timing and Multiple-Selection Reveal Sequence

This supplement targets two behavior corrections in the existing draw/reveal flow:

- **Single selection:** the cat's pulsing must continue through a randomized announcement delay before the selected entry is announced.
- **Multiple selection:** the reveal must run as three phases — a bounded random wander, a randomized visit/mark phase in which every selected entry is marked, and one final combined announcement with confetti.

It is a targeted behavior correction, not a redesign. It adapts the existing selection, cat-movement, visit, tracking, announcement, and confetti requirements rather than replacing them. Where this supplement narrows or clarifies an existing rule, the adaptation is stated in section 16.6 and the unchanged parts of that requirement remain in effect. Only the existing draw/reveal logic and the visual states needed for these sequences should change.

### 16.1 Design decisions

These decisions preserve suspense and challenge while keeping the existing mechanics:

- **Multiple winners:** one combined announcement at the end. Playground marks appear progressively during the visit/mark phase, not during the initial wander. The wander is reveal-free and target-free; marking begins only after it ends.
- **Single winner:** after the cat reaches the winner, a short randomized 1.0–2.0s pause with the cat still pulsing, then a smooth transition into the announcement and confetti. The delay is cosmetic, sits outside the draw deadline, and cannot change the winner or the draw result.
- **Wander length:** 3–5 randomized waypoints, reduced to 2–3 when the remaining draw budget cannot cover the route plus the reserved winner route (TIME-007/TIME-014). This keeps longer draws feeling exploratory and protects short draws.
- **Route after wander:** selected winners only, in randomized order, with no intermediate non-winner stops. The wander provides the exploration; the marking route provides the payoff and keeps the progressive reveal clear.

New requirements use the next available IDs in the `CAT-ANIM` series.

### 16.2 Definitions

- **Pulse state** — the cat's standing pulse animation. It is cosmetic and is distinct from a coupon's visit pulse in FR-046–FR-048.
- **Announcement delay** — the randomized waiting period after a single selection is complete and before its announcement.
- **Wandering phase** — the first phase of a multiple-selection reveal, in which the cat moves around the entry area without targeting any preselected entry and without marking or revealing any selected entry.
- **Marking** — the existing selected-entry visual treatment applied when the cat arrives at a selected entry during the visit/mark phase. Marking is not a visit to a non-selected coupon and is not a winner determination.
- **Marked set** — the selected entries marked during the current draw. It is separate from visited coupons, winners, and previous winners (FR-078).
- **Final announcement** — the single combined announcement shown after every selected entry has been marked.

### 16.3 Single-selection sequence

The single-selection outcome is unchanged: one selected entry is announced once, with confetti. This supplement governs the timing between the cat reaching the winner and that announcement.

| ID | Priority | Requirement |
|---|---|---|
| CAT-ANIM-FR-001 | Must | When a single entry is selected, the cat must not stop, pause, or reset its pulsing animation when the selection process finishes. The pulse must continue until the announcement delay expires. |
| CAT-ANIM-FR-002 | Must | After the cat reaches the single selected winner, the application must generate or use a randomized announcement delay of 1.0–2.0 seconds. The selected entry must be fixed before the delay begins. |
| CAT-ANIM-FR-003 | Must | The cat must remain in its pulsing state for the entire announcement delay. The delay must be cosmetic and must not affect winner selection, eligibility, visit choices, duplicate prevention, or the draw deadline. |
| CAT-ANIM-FR-004 | Must | When the delay expires, the cat must smoothly transition out of the pulsing state into the appropriate next animation state, without an abrupt stop, freeze, or visual jump. |
| CAT-ANIM-FR-005 | Must | The single-entry announcement must appear only after the delay has expired, and confetti must play alongside that announcement. |
| CAT-ANIM-FR-006 | Must | Pulsing during the announcement delay is cosmetic. It must not create a visit, mark the coupon, change eligibility, or alter the selection result. |

**Timing note:** the announcement hold is the randomized 1.0–2.0s beat capped by the draw deadline. If the remaining budget is shorter than the beat, the deadline wins and the announcement fires at the deadline; the hold never extends the deadline.

The existing starting pulse at draw start (ANN-024/ANN-025) is separate and unchanged; it occurs before exploration, not after the winner is reached.

**Reduced motion:** when reduced motion is active, the announcement delay and standing pulse should be minimized or omitted while the announcement remains clear, consistent with NFR-006, NFR-065, and NFR-066.

### 16.4 Multiple-selection sequence — three phases

When a draw selects more than one entry, the existing outcome is preserved: one combined announcement of all selected entries, with confetti, after the cat has visited all of them. This supplement adds the phases and ordering that produce that outcome.

**Phase 1 — Random wandering**

| ID | Priority | Requirement |
|---|---|---|
| CAT-ANIM-FR-007 | Must | Before any preselected entry is visited or marked, the cat must enter a randomized wandering phase. |
| CAT-ANIM-FR-008 | Must | Wandering destinations must be generated independently of the preselected entry locations. The cat must not target, follow, or move directly toward any preselected entry during this phase. |
| CAT-ANIM-FR-009 | Must | The cat must move naturally and unpredictably within the designated entry/playground area, using the existing movement and four-leg animation mechanisms. It must not teleport, make abrupt position changes, or leave the area. |
| CAT-ANIM-FR-010 | Must | Selected entries must not be visually revealed, marked, or otherwise highlighted during the wandering phase, and no individual selected-entry announcement may appear. |
| CAT-ANIM-FR-011 | Must | The wandering phase must use a bounded randomized route of 3–5 waypoints, reduced to 2–3 when the remaining draw budget cannot cover the route plus the reserved winner route. It must complete before the visit/mark phase begins and must not jeopardize reaching every selected winner within the draw duration. |
| CAT-ANIM-FR-012 | Must | The cat must transition smoothly from wandering into the visit/mark route, without an abrupt stop, teleport, or visual jump. |

**Phase 2 — Randomized visit and mark**

| ID | Priority | Requirement |
|---|---|---|
| CAT-ANIM-FR-013 | Must | After wandering, the cat must visit every preselected entry in a randomized order that is independent of the original selection order. |
| CAT-ANIM-FR-014 | Must | Each preselected entry must be visibly marked when the cat reaches or visits it, using the existing selected-entry visual treatment. Marking must occur on arrival, not when the cat passes over the entry. |
| CAT-ANIM-FR-015 | Must | Each selected entry must be marked exactly once per draw. Duplicate-prevention rules and selection results must remain unchanged. |
| CAT-ANIM-FR-016 | Must | Previously marked entries must remain marked while the cat visits the remaining selected entries, and all markings must remain visible after the final announcement. |
| CAT-ANIM-FR-017 | Must | No individual selected-entry announcement may appear during the wandering or visit/mark phases. Only the final combined announcement may display selected entries. |
| CAT-ANIM-FR-018 | Must | The cat must transition smoothly from the final marked entry into the announcement state, without an abrupt stop, freeze, or visual jump. |

**Phase 3 — Final reveal**

| ID | Priority | Requirement |
|---|---|---|
| CAT-ANIM-FR-019 | Must | The final announcement must appear only after every selected entry has been visited and marked. |
| CAT-ANIM-FR-020 | Must | The final announcement must display all selected entries together in the existing announcement area and visual design, and must trigger confetti once alongside it. |
| CAT-ANIM-FR-021 | Must | All markings must remain visible after the final announcement, and the cat must remain on the final marked entry until the user proceeds or the raffle resets, consistent with FR-070. |

### 16.5 Selection integrity, reset, and reuse

| ID | Priority | Requirement |
|---|---|---|
| CAT-ANIM-FR-022 | Must | All selected entries must be determined and stored before any animation, wandering, marking, or announcement begins. Animation and movement must never change the selected entries, eligibility, or duplicate-prevention results. |
| CAT-ANIM-FR-023 | Must | Wandering destinations and the visiting order must not use preselected entry locations as selection inputs; randomization must not affect selection results. |
| CAT-ANIM-FR-024 | Must | When a new draw begins, the application must clear only the previous draw's visual selection markings and return those entries to their normal appearance. It must not clear or alter entry data, configuration, winner history, or unrelated tracking mechanisms. |
| CAT-ANIM-FR-025 | Must | Reset or interruption must cancel pending wandering, marking, announcement, and confetti timers and callbacks. Stale callbacks must not change the state of a new draw or raffle. |
| CAT-ANIM-FR-026 | Must | The existing selected-entry visual treatment and entry-tracking mechanisms must be reused. No separate tracking system or duplicate announcement component may be introduced. |

### 16.6 Adaptations to existing requirements

| Existing requirement | Adaptation introduced by this supplement | What remains unchanged |
|---|---|---|
| FR-046–FR-048 (coupon pulse only while the cat sits; pulse stops on departure; revisit reactivates it) | The cat's standing pulse during the announcement delay or wander is a separate cosmetic cat animation, not a coupon pulse or a visit. | Coupon pulse behavior, including stopping on departure and reactivating on revisit, is unchanged. |
| FR-070 (cat stops on each selected winner in turn and remains on the final one until the user proceeds) | Applied to the visit/mark phase after wandering: the cat stops on each selected entry in randomized order and remains on the final marked entry until the user proceeds or resets. | Stop-on-arrival and final-hold behavior are unchanged. |
| FR-071 and ANN-003 (no announcement before the cat reaches all selected winners) | Adapted: no announcement before the cat has visited and marked all selected entries. The final announcement is gated on completion of the visit/mark phase, not on the start of exploration. | The single combined announcement and the all-winners-together rule are unchanged. |
| ANN-004 (banner prominently displays the winner's name) | Adapted for multiple selections: the banner displays all selected entries together, one per line, using the existing banner design. | Existing banner visual design and announcement area are unchanged. |
| NFR-053 (winner not revealed before the cat reaches the winning coupons; highlighting gated on the post-arrival state) | Adapted: the gate is per-coupon arrival. A winner may receive its existing selected-entry mark when the cat reaches that specific coupon, but must not be revealed or marked before that arrival. The final announcement remains gated on all arrivals. | No pre-arrival reveal; the previous-winner marker still excludes current winners; the final announcement waits for all selected entries. |
| FR-077 (cat states IDLE, PULSING, WALKING, THINKING, WINNER_IDLE) | Add WANDERING as an explicit cat state used only for the pre-marking phase. PULSING remains for the starting pulse and the single-selection announcement delay. | Existing states and transitions are otherwise unchanged. |
| FR-078 (distinguish eligible, visited, current destination, selected winners, and previous winners) | Add "marked this draw" as a distinct state/set from visited, winner, and previous winner. Marking is not a visit. | Existing distinctions remain. |
| TIME-007 and TIME-014 (cat reaches every winner within the duration; reserve time for the final route) | Adapted: the time budget must cover the wandering phase, the randomized visit/mark route, and the final route/reservation. The wander must be bounded so all selected winners are still reached within the configured duration plus the existing small tolerance. | Deadline, duration options, and the no-countdown rules are unchanged. |
| FR-080, FR-081, and FR-115 (reset/interrupt cancels timers and stale callbacks; reset discards draw, winners, visits, and history) | Adapted: reset or a new draw must also clear only the current draw's visual markings and must cancel wander/mark/announcement timers. | Existing reset, persistence, and history rules are unchanged. |
| ANN-024/ANN-025 (starting pulse at draw start) | Unchanged and scoped to the starting pulse before exploration. The post-arrival announcement delay is a separate pulse period defined by CAT-ANIM-FR-001–006. | Starting-pulse behavior is unchanged. |
| FR-043–FR-051 (visits, visit recording, destination pulse, visit history) | Wandering movements are not visits and create no visit records. Marking a selected entry is not a visit record; it is the existing selected-entry visual treatment. | Visit definition, recording, and eligibility rules are unchanged. |
| CONF-FR-001–CONF-FR-006 (confetti with the announcement) | Unchanged: one confetti playback with the single final announcement, not per entry and not during wander or marking. | Confetti behavior is unchanged. |

### 16.7 Acceptance criteria

**Single selection**

- The cat does not stop pulsing when the selection process finishes.
- The cat continues pulsing throughout the entire randomized announcement delay after it reaches the winner.
- The announcement does not appear before the delay expires.
- The cat transitions smoothly out of the pulsing animation, with no freeze, abrupt stop, or visual jump.
- The selected entry is determined and fixed before the delay begins, and the delay does not change it.
- Confetti plays when the selected entry is announced.
- Pulsing during the delay creates no visit, marking, eligibility, or selection-result change.

**Multiple selection — wandering**

- All selected entries are determined before the cat begins wandering.
- The cat enters a bounded randomized wandering phase of 3–5 waypoints, or 2–3 when the draw budget is tight.
- Initial wandering destinations are independent of the selected-entry locations.
- The cat does not directly target, follow, or move toward preselected entries during wandering.
- Wandering movement appears natural and unpredictable and stays within the designated entry area.
- Selected entries are not visually revealed, marked, or highlighted during wandering.
- No teleportation, abrupt position changes, or unnatural movement occurs.
- The wandering phase completes before visit/mark begins, and all selected winners remain reachable within the draw duration.

**Multiple selection — visit and mark**

- The cat begins visiting selected entries only after wandering finishes.
- Selected entries are visited in randomized order, independent of the original selection order, with no intermediate non-winner stops.
- Every selected entry is visited and marked.
- Each entry is marked only once per draw.
- Previous markings remain visible while the cat visits other selected entries.
- No individual announcements appear during the visit/mark sequence.
- Wandering and marking do not change the selection results or duplicate-prevention behavior.

**Multiple selection — final announcement**

- The final announcement appears only after all selected entries are marked.
- All selected entries appear together in the existing announcement.
- Confetti plays alongside the final announcement, once.
- All selection markings remain visible after the announcement.

**New draw and reset**

- Starting a new draw clears previous visual selection markings only.
- Previously marked entries return to their normal visual appearance.
- Existing entry data, configuration, winner history, and unrelated tracking remain intact.
- Existing selection and duplicate-prevention behavior remains unchanged.
- Reset or interruption cancels pending timers, and stale callbacks do not affect the new draw.

**Existing functionality**

- Existing cat movement, body positioning, four-leg animations, selection mechanics, entry tracking, announcement, and confetti behavior remain unchanged outside the specified reveal sequence.

### 16.8 Integration and implementation notes

- Inspect the existing cat state machine, draw controller, reveal gating, and announcement trigger before changing timing.
- Keep selection determination separate from animation and announcement timing; the selected entries are already fixed before the cat moves.
- Reuse the existing pulse animation, movement and four-leg animations, announcement component, confetti, and entry-tracking mechanisms.
- Single selection: after the cat reaches the winner, run the 1.0–2.0s randomized delay with the pulse still active, then transition to the existing idle/winner state and fire the existing announcement and confetti once.
- Multiple selection: add a bounded wander route with destinations sampled independently of winner coordinates, then a shuffled visit/mark route over the selected entries; mark on arrival; fire the existing announcement and confetti once after the last mark.
- Represent markings as a visual set for the current draw, not a new persistence or tracking system; clear it at the start of a new draw and on reset.
- Coordinate all timers with the draw deadline, bound the wander phase, and preserve the TIME-007/TIME-014 final-route reservation. Clean up on reset/interrupt and guard stale callbacks.
- Do not refactor selection, movement, body orientation, leg animation, or announcement/confetti behavior beyond the sequencing needed for this supplement.