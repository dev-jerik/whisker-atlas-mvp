# Whisker Atlas — Product Requirements Specification

**Document status:** Finalized baseline for MVP  
**Product:** Whisker Atlas  
**Document type:** Functional and non-functional requirements  
**Version:** 1.0  
**Date:** 2026-12-12

---

## 1. Purpose

Whisker Atlas is a standalone, browser-based raffle application. It presents participants as coupon-like cards in a playful full-screen playground. An animated cat moves among the coupons, pauses on selected destinations, and eventually reaches a winner that was selected independently before exploration begins.

The application must provide a fair, understandable, visually engaging raffle experience without requiring a backend, database, account, or runtime external service.

This document defines the MVP behavior and implementation constraints. It is intended to be used as the source of truth for implementation and testing.

## 2. Product goals

1. Make a raffle feel playful and suspenseful through an animated cat.
2. Keep the winner selection random and independent of the cat's movement.
3. Make participant entries easy to create, review, and clear.
4. Support both a clearly identified demo mode and a separate actual raffle mode.
5. Allow the user to configure the duration of each draw.
6. Support multiple sequential draws without allowing a participant to win more than once in the same raffle.
7. Run entirely in the browser without a backend or runtime external service.

## 3. MVP scope

### In scope

- Manual participant entry, one name per line.
- Preloaded sample participants on first launch in Demo Mode.
- Coupon-style participant cards displaying names only.
- Responsive, non-overlapping randomized coupon layout.
- Animated cat with smooth movement, orientation, walking, and thinking/idle states.
- Random destination visits, including revisits.
- Independent random winner selection before exploration.
- Configurable per-draw duration, with 15 seconds as the minimum.
- Separate winner announcement banner.
- Manual progression using a **Next Draw** action.
- Removal of each winner from the eligible pool after the draw.
- Completion state after all participants have won.
- Reset and new-raffle workflow.
- In-memory session state; no account or server persistence required.

### Out of scope for the MVP

- User accounts, authentication, roles, or collaboration.
- Backend services, hosted databases, or server-side raffle processing.
- Runtime calls to external APIs or third-party services.
- CSV/Excel import or export.
- Payments, ticket purchases, or paid-entry functionality.
- Public share links, hosted raffle rooms, or real-time multi-user synchronization.
- Analytics, advertising, or tracking.
- Guaranteed persistence after refresh or browser closure.
- Sound effects or music unless separately approved and specified.

## 4. Terminology

| Term | Definition |
|---|---|
| Participant | A name entered into the current raffle. |
| Coupon | The visual card representing one participant. |
| Playground | The bounded area in which coupons and the cat are displayed. |
| Visit | A completed cat arrival at a coupon followed by its thinking pause. |
| Pass-over | The cat's path crossing a coupon without landing on it. This is not a visit. |
| Winner | The participant selected randomly before the cat begins exploring. |
| Draw | One winner-selection and cat-exploration cycle. |
| Eligible pool | Participants who have not yet won in the current raffle. |
| Demo Mode | A mode populated with predefined sample participants. |
| Actual Mode | A mode populated by names entered by the user. |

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
| FR-011 | Must | The user must be able to clear the current entries. |
| FR-012 | Must | Clearing entries must also clear current raffle progress and previous winners for that raffle. |

### 6.2 Demo Mode and Actual Mode

| ID | Priority | Requirement |
|---|---|---|
| FR-057 | Must | On first launch, the application must preload a predefined list of sample participant names. |
| FR-058 | Must | The preloaded sample list must be clearly identified as **Demo Mode**. |
| FR-059 | Must | Demo Mode must use the same coupon layout, cat animation, draw timing, winner flow, and progression behavior as Actual Mode. |
| FR-060 | Must | The user must be able to complete a full demo raffle. |
| FR-061 | Must | Demo winners and demo progress must remain isolated from any actual raffle entries or results. |
| FR-062 | Must | The user must be able to clear the demo entries and prepare an actual raffle. |
| FR-063 | Must | Clearing demo entries must leave the participant list empty and ready for manual entry. |
| FR-064 | Must | The user must be able to enter actual participant names after clearing the demo entries. |
| FR-065 | Must | The application must clearly identify the user-entered list as **Actual Mode**. |
| FR-066 | Must | Predefined demo data must be stored separately from the current user-entered participant data. |
| FR-067 | Must | Clearing entries must reset previous winners, visit history, active timers, and draw progress. |
| FR-068 | Must | Demo names must not automatically reappear after the user has cleared them in the current session. |
| FR-069 | Must | Demo names must be predefined in the application source/bundle; no network request may be needed to load them. |

The intended workflow is:

**Open app → explore Demo Mode → clear/reset entries → enter actual names → run Actual Mode raffle.**

A reset must not silently switch an actual list back to the demo list. The user must deliberately choose to load demo data again if a reload-demo action is provided.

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
| FR-020 | Must | After a winner is removed, the remaining coupons must be rearranged into a valid non-overlapping layout. |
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
| FR-055 | Must | The selected winner must remain fixed for the duration of the draw. |
| FR-056 | Must | The cat must eventually navigate to the already-selected winner coupon. |
| FR-070 | Must | The cat must stop on the selected winner coupon and remain there until the user proceeds to the next draw or resets the raffle. |
| FR-071 | Must | The application must not announce a winner before the cat reaches the selected winner coupon. |
| FR-072 | Must | A participant may win only once in a raffle session. |
| FR-073 | Must | Winner selection must use an unbiased random-index method. A simple modulo operation on a random integer must not be used if it introduces modulo bias. |
| FR-074 | Must | Winner selection must operate only on the current eligible pool. |
| FR-075 | Must | A draw must produce exactly one winner. |

**Fairness rule:** The cat's path is presentation only. It must never decide, influence, or alter the already-selected winner.

### 6.7 Configurable draw duration

| ID | Priority | Requirement |
|---|---|---|
| TIME-001 | Must | The user must be able to configure the total duration before starting a draw. |
| TIME-002 | Must | The shortest available duration option must be 15 seconds. |
| TIME-003 | Must | The application must provide multiple predefined duration options. |
| TIME-004 | Must | The configured duration must include both cat travel time and coupon thinking/visitation time. |
| TIME-005 | Must | The cat's movement speed and number/frequency of intermediate visits must adapt to the configured duration. |
| TIME-006 | Must | Each visit should use a randomized 0.8–2.0 second pause when the remaining time budget permits. |
| TIME-007 | Must | The cat must reach the predetermined winner within the configured duration, allowing only a small animation/completion tolerance. |
| TIME-008 | Must | The selected duration must be visible to the user before the draw starts. |
| TIME-009 | Must | The duration control must be disabled while a draw is in progress. |
| TIME-010 | Must | The draw timer must reset for every new draw. |
| TIME-011 | Must | The user must be able to select a different duration for each subsequent draw before starting it. |
| TIME-012 | Must | The configured duration applies to one draw, not the entire multi-winner raffle session. |
| TIME-013 | Must | The timer must start when exploration begins, not while the user is still in setup or waiting to start. |
| TIME-014 | Must | The application must reserve sufficient remaining time to navigate to the predetermined winner rather than starting a visit pause that makes the deadline impossible. |
| TIME-015 | Must | The application is not required to visit every participant during a draw. The cat may visit a subset of coupons before reaching the winner. |
| TIME-016 | Must | If time is running short, the application must reduce or stop starting intermediate visits and prioritize reaching the winner. |
| TIME-017 | Must | The configured duration must be applied independently to each draw, including the final draw. |

Recommended initial duration choices:

| Label | Duration |
|---|---:|
| Quick | 15 seconds |
| Balanced | 30 seconds |
| Relaxed | 45 seconds |
| Suspense | 60 seconds |
| Extended | 90 seconds |
| Long | 120 seconds |

These are initial product defaults. The duration list may be adjusted during implementation, but no option may be shorter than 15 seconds.

### 6.8 Winner announcement and manual progression

| ID | Priority | Requirement |
|---|---|---|
| ANN-001 | Must | A dedicated winner announcement banner must be displayed outside the playground. |
| ANN-002 | Must | The banner must be hidden or inactive during setup and exploration. |
| ANN-003 | Must | The banner must appear only after the cat reaches the selected winner coupon. |
| ANN-004 | Must | The banner must prominently display the winner's participant name. |
| ANN-005 | Must | The banner must remain visible while the application waits for the user to proceed. |
| ANN-006 | Must | The banner must update to show the next winner after a subsequent draw completes. |
| ANN-007 | Must | The banner must not overlap or obstruct the playground, coupons, or cat. |
| ANN-008 | Must | When all participants have won, the banner/announcement area must show a raffle-completed message. |
| ANN-009 | Must | Starting a new raffle or resetting the current raffle must clear the previous winner announcement. |
| ANN-010 | Must | Winner announcement must be triggered once per draw, even if animation or state callbacks fire more than once. |
| ANN-011 | Must | A clearly visible **Next Draw** control must be shown after a winner is announced, provided eligible participants remain. |
| ANN-012 | Must | The application must use manual progression; it must not automatically start the next draw. |
| ANN-013 | Must | Selecting **Next Draw** must remove the previous winner from the active playground and eligible pool. |
| ANN-014 | Must | After removing the winner, the application must reset visit state for the next draw and rearrange the remaining coupons without overlap. |
| ANN-015 | Must | The next draw must begin only after the user explicitly selects the Next Draw action. |
| ANN-016 | Must | The user must be able to configure the duration for the next draw before it starts. |
| ANN-017 | Must | Only participants who have not yet won may be selected in subsequent draws. |
| ANN-018 | Must | When no eligible participants remain, the application must enter a completed state and must not show a Next Draw control. |
| ANN-019 | Must | The completed state must provide a clear way to start a new raffle or reset the current one. |
| ANN-020 | Must | Previous winners must be retained in the current session's winner history until the raffle is reset. |

### 6.9 Raffle state and reset behavior

| ID | Priority | Requirement |
|---|---|---|
| FR-076 | Must | The application must maintain explicit raffle states: `SETUP`, `READY`, `EXPLORING`, `WINNER_FOUND`, `WAITING_FOR_NEXT_DRAW`, and `COMPLETED`. |
| FR-077 | Must | The cat movement controller must maintain explicit states such as `IDLE`, `SELECT_DESTINATION`, `WALKING`, `THINKING`, and `WINNER_IDLE`. |
| FR-078 | Must | The application must distinguish eligible participants, visited participants, current destination, selected winner, and previous winners. |
| FR-079 | Must | The application must prevent multiple concurrent draws. |
| FR-080 | Must | Resetting or clearing entries must cancel active timers, animations, and pending callbacks associated with the previous raffle state. |
| FR-081 | Must | Stale asynchronous callbacks must not change the state of a newly reset or newly started raffle. |
| FR-082 | Must | The application must prevent duplicate winner processing or duplicate winner announcements. |
| FR-083 | Must | The final remaining participant must be selected as the final winner through the same draw flow. |
| FR-084 | Must | Once the final winner is announced, the raffle must transition to `COMPLETED`. |

### 6.10 Presentation and portrait effects

| ID | Priority | Requirement |
|---|---|---|
| FR-085 | Must | When the menu is open or the winner announcement is showing, the playground must display portrait effects on the cat portrait (a spotlight, warm glow, and gentle pulse) so the cat remains the visual focus. |

**Acceptance criteria:**
- The cat portrait shows the spotlight, glow, and pulse when the menu is open or the winner announcement is showing.
- The effects stop when neither the menu nor the announcement is showing.
- The effects do not move, resize, or overlap the coupons; the playground viewport and coupon positions stay stable.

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
| NFR-017 | Must | Each participant entry must win no more than once per raffle session. |
| NFR-018 | Must | Winner announcement must occur only after the cat arrives at the predetermined winner. |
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
| NFR-031 | Must | Raffle state may remain in browser memory for the active session. |
| NFR-032 | Must | The MVP must not promise persistence after refresh or browser closure. |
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

## 8. Timing and animation behavior

### 8.1 Draw clock

- The draw clock begins when the cat starts exploring.
- The configured duration is a total elapsed-time budget for the draw.
- The budget includes walking, thinking pauses, and the final trip to the winner.
- Use a monotonic elapsed-time source such as `performance.now()` for duration measurement.
- Do not count animation frames to determine elapsed time.
- Browser background throttling may delay visual updates. On resume, reconcile the draw using elapsed time and the current state rather than replaying an unbounded backlog of missed frames.
- The winner must not be announced until the cat is visually/ logically at the winner destination.

### 8.2 Time-budget strategy

The implementation should manage the draw as a finite time budget:

1. Select and store the winner before exploration.
2. Start the clock and begin cat movement.
3. Select intermediate destinations while enough time remains.
4. Estimate travel time to each destination and reserve enough time for the final route to the winner.
5. Apply a randomized 0.8–2.0 second thinking pause when the remaining budget allows.
6. As the deadline approaches, stop starting optional visits and prioritize the winner route.
7. Complete the final route and transition to winner-found state within the configured duration plus a small animation tolerance.

The application is not required to visit all coupons. The number of intermediate visits may vary with the duration, participant count, and travel distances.

### 8.3 Cat destination behavior

- Only the selected destination is a visit.
- Passing across or visually overlapping another coupon during travel is not a visit.
- On arrival, update the current destination/visit state, start the destination coupon pulse, and begin the thinking pause.
- On departure, stop the pulse and return the cat to walking state.
- When the destination is the winner, do not resume exploration after arrival. Keep the cat on the winner coupon until the user proceeds.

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
| `raffle/winnerSelection` | Uniform random winner selection from eligible entries. |
| `raffle/drawController` | Draw lifecycle, time budget, destination selection, and winner arrival. |
| `cat/CatController` | Cat position, path interpolation, orientation, and animation state. |
| `layout/couponLayout` | Responsive coupon placement and collision avoidance. |
| `components/Playground` | Playground rendering and coordinate boundary. |
| `components/Coupon` | Participant coupon display and active-visit pulse. |
| `components/Cat` | Cat sprite/animation presentation. |
| `components/WinnerBanner` | Separate winner announcement area. |
| `components/SetupPanel` | Demo/actual mode, participant entry, duration selection, and start action. |

### 9.3 State model

Recommended raffle states:

```text
SETUP
  └── valid entries → READY

READY
  └── Start Draw → EXPLORING

EXPLORING
  └── cat reaches predetermined winner → WINNER_FOUND

WINNER_FOUND
  └── eligible participants remain → WAITING_FOR_NEXT_DRAW
  └── no eligible participants remain → COMPLETED

WAITING_FOR_NEXT_DRAW
  └── user selects Next Draw → prepare next draw → READY
      (the next draw begins only after the user confirms/starts it)

COMPLETED
  └── New Raffle / Reset → SETUP
```

Recommended cat states:

```text
IDLE → SELECT_DESTINATION → WALKING → THINKING
                         ↑              │
                         └──────────────┘

WALKING → WINNER_IDLE (when the selected destination is the winner)
```

The cat controller must not own or alter winner selection. The draw controller supplies the predetermined winner as the final destination.

### 9.4 Participant data model

A participant should have a unique internal ID and a display name. The ID must never be shown on the coupon.

```ts
type Participant = {
  id: string;
  name: string;
};

type RaffleMode = "demo" | "actual";

type RaffleSession = {
  mode: RaffleMode;
  participants: Participant[];
  eligibleParticipantIds: string[];
  winners: Participant[];
  visitedParticipantIds: string[];
  currentWinnerId: string | null;
  drawDurationMs: number;
};
```

The exact implementation may differ, but duplicate display names must remain distinguishable internally.

### 9.5 Random selection

- Select an index uniformly from the eligible pool.
- Prefer the Web Crypto API with rejection sampling to avoid modulo bias.
- Do not derive the winner from cat movement, visit order, or visual position.
- Store the selected winner before the first cat movement begins.
- Keep the winner fixed until the draw completes or is explicitly reset.

## 10. Acceptance criteria

The MVP is acceptable when all of the following can be demonstrated:

1. The app opens with predefined sample names and a visible Demo Mode indicator.
2. A user can complete a demo raffle using the same flow as an actual raffle.
3. The user can clear demo entries and enter actual names without demo names returning automatically.
4. Two participants with the same display name appear as separate coupons and remain separately eligible.
5. Coupons stay inside the playground and do not overlap at supported viewport sizes.
6. The cat moves smoothly in horizontal, vertical, and diagonal directions.
7. The cat may pass over coupons without triggering their visit effect.
8. Only the destination coupon is marked as visited and pulses while the cat is sitting on it.
9. The cat can revisit a previously visited coupon.
10. The winner is selected before exploration and is not influenced by the cat's path.
11. The cat eventually reaches the predetermined winner and remains on that coupon.
12. The winner banner appears outside the playground only after the cat arrives.
13. The user must select Next Draw; the next draw never starts automatically.
14. The previous winner is removed from the eligible pool and cannot win again in that raffle.
15. Each draw supports a configurable duration, with no option below 15 seconds.
16. The configured duration includes travel and visit pauses.
17. The user can change the duration before a subsequent draw, but not during an active draw.
18. The final remaining participant can win, after which the app displays a completed state.
19. Resetting clears winners, visits, active timers, and draw progress.
20. No backend, database, authentication, analytics, tracking, or runtime external API is required.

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
| Winner presentation | Cat stays on winner coupon; separate announcement banner outside playground. |
| Progression | Manual; user selects Next Draw. |
| Winner removal | Remove the winner from the eligible pool and active playground before the next draw. |
| Draw duration | Configurable independently for each draw; minimum 15 seconds. |
| Demo data | Preloaded on first launch and clearly marked Demo Mode. |
| Actual data | Manually entered and isolated from predefined demo data. |
| Persistence | In-memory session state for MVP; refresh may reset the session. |
| Backend/services | None required; no runtime external service calls. |

## 12. Assumptions and boundaries

- The user is responsible for entering the correct participant list.
- Each line represents one raffle entry, including duplicate names.
- The raffle is intended as a lightweight local experience, not a certified or regulated lottery platform.
- The random-selection mechanism is designed for fair equal-probability selection within the app, but the product does not claim third-party certification or auditability.
- The selected duration is a target total duration. Small timing variation may occur because browsers can throttle animation and JavaScript execution, especially when a tab is backgrounded.
- The application does not need to visit every participant coupon before announcing the winner.
- A new raffle is a separate session; previous winners do not carry over after reset.

## 13. Open implementation notes

These are implementation choices rather than unresolved product requirements:

- Choose and bundle the final cat sprite/artwork.
- Decide exact coupon dimensions, visual theme, and animation easing.
- Define the maximum recommended participant count based on layout testing.
- Decide whether a user can explicitly reload the predefined demo list after clearing it.
- Define the precise small completion tolerance for the configured draw duration.
- Confirm target browser versions during implementation and testing.
