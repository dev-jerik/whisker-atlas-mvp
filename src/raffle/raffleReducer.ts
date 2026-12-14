import type {
  CatState,
  Participant,
  RaffleSession,
  WinnerHandlingMode,
} from "../types.ts";
import { MAX_PARTICIPANTS, createParticipant } from "./participants.ts";
import { appendWinnerRecord, createWinnerRecord } from "./winnerHistory.ts";
import {
  MIN_DRAW_MS,
  minDrawDurationForWinnerCount,
} from "./drawController.ts";

export { MIN_DRAW_MS };

export type RaffleAction =
  | {
      type: "SET_LIST";
      participants: Participant[];
      winnerHandling?: WinnerHandlingMode;
    }
  | { type: "ADD_PARTICIPANT"; name: string }
  | { type: "EDIT_PARTICIPANT"; id: string; name: string }
  | { type: "REMOVE_PARTICIPANT"; id: string }
  | { type: "SET_WINNER_HANDLING"; winnerHandling: WinnerHandlingMode }
  | { type: "SET_WINNER_COUNT"; winnerCount: number }
  | { type: "CLEAR_ENTRIES" }
  | { type: "RESET" }
  | { type: "NEW_RAFFLE" }
  | { type: "SET_DURATION"; durationMs: number }
  | {
      type: "START_DRAW";
      winnerIds: string[];
      durationMs: number;
      startedAt: number;
    }
  | { type: "CAT_STATE"; catState: CatState }
  | { type: "VISIT_ARRIVED"; id: string }
  | { type: "VISIT_DEPARTED"; id: string }
  | { type: "WINNER_MARKED"; id: string }
  | { type: "WINNER_FOUND"; winnerIds: string[] }
  | { type: "WAITING_FOR_NEXT" }
  | { type: "NEXT_DRAW" }
  | {
      type: "NEXT_DRAW_START";
      winnerIds: string[];
      durationMs: number;
      startedAt: number;
    }
  | { type: "FINISH_RAFFLE" };

export function createSession(
  participants: Participant[],
  drawDurationMs = 30000,
  winnerHandling: WinnerHandlingMode = "remove",
  winnerCount = 1,
): RaffleSession {
  const count = Math.max(1, Math.min(winnerCount, participants.length));
  return {
    state: participants.length > 0 ? "READY" : "SETUP",
    catState: "IDLE",
    winnerCount: count,
    winnerHandling,
    participants,
    eligibleIds: participants.map((participant) => participant.id),
    winnerHistory: [],
    visitedIds: [],
    currentWinnerIds: [],
    currentDestinationId: null,
    drawDurationMs,
    drawNumber: 0,
    drawId: 0,
    drawStartedAt: null,
    drawDeadline: null,
    finishedByUser: false,
  };
}

/** Management is available only before the first draw of a session. */
export function canManageParticipants(session: RaffleSession): boolean {
  return (
    (session.state === "SETUP" || session.state === "READY") &&
    session.drawNumber === 0 &&
    session.winnerHistory.length === 0 &&
    session.currentWinnerIds.length === 0
  );
}

/** The global mode can change only before the first draw. */
export function canChangeWinnerHandling(session: RaffleSession): boolean {
  return canManageParticipants(session);
}

/** The winner count can change only before the first draw. */
export function canChangeWinnerCount(session: RaffleSession): boolean {
  return canManageParticipants(session);
}

function clampedWinnerCount(session: RaffleSession, count: number): number {
  return Math.max(1, Math.min(count, session.participants.length));
}

function freshDrawTimings(session: RaffleSession): Pick<
  RaffleSession,
  "drawNumber" | "drawId" | "drawStartedAt" | "drawDeadline" | "finishedByUser"
> {
  return {
    drawNumber: 0,
    drawId: session.drawId + 1,
    drawStartedAt: null,
    drawDeadline: null,
    finishedByUser: false,
  };
}

function resetProgress(
  session: RaffleSession,
  participants: Participant[],
  winnerHandling: WinnerHandlingMode,
): RaffleSession {
  return {
    ...session,
    participants,
    eligibleIds: participants.map((participant) => participant.id),
    winnerHistory: [],
    visitedIds: [],
    currentWinnerIds: [],
    currentDestinationId: null,
    state: participants.length > 0 ? "READY" : "SETUP",
    catState: "IDLE",
    winnerHandling,
    ...freshDrawTimings(session),
  };
}

export function raffleReducer(
  session: RaffleSession,
  action: RaffleAction,
): RaffleSession {
  switch (action.type) {
    case "SET_LIST": {
      // Editing the list is a setup action. It never runs mid-draw or after
      // a winner has been recorded.
      if (!canManageParticipants(session)) return session;

      if (action.participants.length === 0) {
        return {
          ...resetProgress(session, [], "remove"),
          winnerHandling: "remove",
          winnerCount: 1,
        };
      }

      return {
        ...resetProgress(
          session,
          action.participants,
          action.winnerHandling ?? session.winnerHandling,
        ),
        winnerCount: Math.max(
          1,
          Math.min(session.winnerCount, action.participants.length),
        ),
      };
    }

    case "ADD_PARTICIPANT": {
      if (!canManageParticipants(session)) return session;
      const name = action.name.trim();
      if (!name) return session;
      if (session.participants.length >= MAX_PARTICIPANTS) return session;

      const participant = createParticipant(name);
      const participants = [...session.participants, participant];
      return {
        ...session,
        participants,
        eligibleIds: [...session.eligibleIds, participant.id],
        winnerCount: clampedWinnerCount(session, session.winnerCount),
        state: participants.length > 0 ? "READY" : "SETUP",
      };
    }

    case "EDIT_PARTICIPANT": {
      if (!canManageParticipants(session)) return session;
      const name = action.name.trim();
      if (!name) return session;

      let found = false;
      const participants = session.participants.map((participant) => {
        if (participant.id !== action.id) return participant;
        found = true;
        return { ...participant, name };
      });
      if (!found) return session;

      return { ...session, participants };
    }

    case "REMOVE_PARTICIPANT": {
      if (!canManageParticipants(session)) return session;
      const participants = session.participants.filter(
        (participant) => participant.id !== action.id,
      );
      if (participants.length === session.participants.length) return session;

      return {
        ...session,
        participants,
        eligibleIds: session.eligibleIds.filter(
          (id) => id !== action.id,
        ),
        winnerCount: clampedWinnerCount(session, session.winnerCount),
        state: participants.length > 0 ? "READY" : "SETUP",
      };
    }

    case "SET_WINNER_HANDLING": {
      if (!canChangeWinnerHandling(session)) return session;
      if (
        action.winnerHandling !== "remove" &&
        action.winnerHandling !== "keep"
      ) {
        return session;
      }
      return { ...session, winnerHandling: action.winnerHandling };
    }

    case "SET_WINNER_COUNT": {
      if (!canChangeWinnerCount(session)) return session;
      if (!Number.isInteger(action.winnerCount) || action.winnerCount < 1) {
        return session;
      }
      const winnerCount = clampedWinnerCount(session, action.winnerCount);
      return {
        ...session,
        winnerCount,
        drawDurationMs: Math.max(
          session.drawDurationMs,
          minDrawDurationForWinnerCount(winnerCount),
        ),
      };
    }

    case "CLEAR_ENTRIES": {
      return {
        ...resetProgress(session, [], "remove"),
        winnerHandling: "remove",
        winnerCount: 1,
      };
    }

    case "RESET": {
      return {
        ...resetProgress(session, [], "remove"),
        winnerHandling: "remove",
        winnerCount: 1,
      };
    }

    case "NEW_RAFFLE": {
      // Explicit new-raffle actions are allowed from any state, including
      // mid-draw, and discard the current draw/history. Participants stay in
      // the list; the winner count persists. The winner handling resets so the
      // user can choose again in the new session.
      return {
        ...session,
        eligibleIds: session.participants.map((participant) => participant.id),
        winnerHistory: [],
        visitedIds: [],
        currentWinnerIds: [],
        currentDestinationId: null,
        state: "READY",
        catState: "IDLE",
        winnerHandling: "remove",
        ...freshDrawTimings(session),
      };
    }

    case "SET_DURATION": {
      if (action.durationMs < MIN_DRAW_MS) return session;
      if (
        session.state !== "SETUP" &&
        session.state !== "READY" &&
        session.state !== "WAITING_FOR_NEXT_DRAW"
      ) {
        return session;
      }
      const durationMs = Math.max(
        action.durationMs,
        minDrawDurationForWinnerCount(session.winnerCount),
      );
      return { ...session, drawDurationMs: durationMs };
    }

    case "START_DRAW": {
      if (session.state !== "READY") return session;
      const winnerIds = [...new Set(action.winnerIds)];
      if (winnerIds.length === 0) return session;
      if (winnerIds.length !== session.winnerCount) return session;
      if (!winnerIds.every((id) => session.eligibleIds.includes(id))) return session;
      if (action.durationMs < MIN_DRAW_MS) return session;
      const durationMs = Math.max(
        action.durationMs,
        minDrawDurationForWinnerCount(session.winnerCount),
      );
      return {
        ...session,
        state: "EXPLORING",
        catState: "PULSING",
        currentWinnerIds: winnerIds,
        currentDestinationId: null,
        visitedIds: [],
        drawNumber: session.drawNumber + 1,
        drawId: session.drawId + 1,
        drawDurationMs: durationMs,
        drawStartedAt: action.startedAt,
        drawDeadline: action.startedAt + durationMs,
        finishedByUser: false,
      };
    }

    case "CAT_STATE": {
      if (session.state === "COMPLETED") return session;
      return { ...session, catState: action.catState };
    }

    case "VISIT_ARRIVED": {
      if (session.state !== "EXPLORING") return session;
      return {
        ...session,
        visitedIds: session.visitedIds.includes(action.id)
          ? session.visitedIds
          : [...session.visitedIds, action.id],
        currentDestinationId: action.id,
        catState: "THINKING",
      };
    }

    case "VISIT_DEPARTED": {
      if (session.state !== "EXPLORING") return session;
      return {
        ...session,
        currentDestinationId: null,
        catState: "WALKING",
      };
    }

    case "WINNER_MARKED": {
      // Record the winner as marked without changing the current destination,
      // so the coupon does not start its visit pulse while the cat is there.
      if (session.state !== "EXPLORING") return session;
      if (!session.currentWinnerIds.includes(action.id)) return session;
      if (session.visitedIds.includes(action.id)) return session;
      return {
        ...session,
        visitedIds: [...session.visitedIds, action.id],
        catState: "THINKING",
      };
    }

    case "WINNER_FOUND": {
      if (session.state !== "EXPLORING") return session;
      const winnerIds = [...new Set(action.winnerIds)];
      if (winnerIds.length === 0) return session;
      const current = new Set(session.currentWinnerIds);
      if (
        winnerIds.length !== session.currentWinnerIds.length ||
        !winnerIds.every((id) => current.has(id))
      ) {
        return session;
      }

      let winnerHistory = session.winnerHistory;
      for (const id of winnerIds) {
        const winner =
          session.participants.find((participant) => participant.id === id) ?? null;
        if (!winner) return session;
        winnerHistory = appendWinnerRecord(
          winnerHistory,
          createWinnerRecord(session.drawNumber, winner, session.winnerHandling),
        );
      }

      const eligibleIds =
        session.winnerHandling === "remove"
          ? session.eligibleIds.filter((id) => !winnerIds.includes(id))
          : session.eligibleIds;
      const isFinal =
        session.winnerHandling === "remove" &&
        eligibleIds.length < session.winnerCount;

      return {
        ...session,
        state: isFinal ? "COMPLETED" : "WINNER_FOUND",
        eligibleIds,
        winnerHistory,
        visitedIds: [...new Set([...session.visitedIds, ...winnerIds])],
        catState: "WINNER_IDLE",
        currentDestinationId: null,
        drawDeadline: null,
      };
    }

    case "WAITING_FOR_NEXT": {
      if (session.state !== "WINNER_FOUND") return session;
      return { ...session, state: "WAITING_FOR_NEXT_DRAW" };
    }

    case "NEXT_DRAW": {
      if (
        session.state !== "WINNER_FOUND" &&
        session.state !== "WAITING_FOR_NEXT_DRAW"
      ) {
        return session;
      }

      const eligibleIds =
        session.winnerHandling === "remove"
          ? session.eligibleIds.filter(
              (id) => !session.currentWinnerIds.includes(id),
            )
          : session.eligibleIds;

      if (eligibleIds.length < session.winnerCount) {
        return {
          ...session,
          state: "COMPLETED",
          catState: "IDLE",
          currentWinnerIds: [],
          currentDestinationId: null,
          visitedIds: [],
          drawStartedAt: null,
          drawDeadline: null,
        };
      }

      return {
        ...session,
        eligibleIds,
        currentWinnerIds: [],
        currentDestinationId: null,
        visitedIds: [],
        state: "READY",
        catState: "IDLE",
        drawId: session.drawId + 1,
        drawStartedAt: null,
        drawDeadline: null,
      };
    }

    case "NEXT_DRAW_START": {
      if (
        session.state !== "WINNER_FOUND" &&
        session.state !== "WAITING_FOR_NEXT_DRAW"
      ) {
        return session;
      }

      const eligibleIds =
        session.winnerHandling === "remove"
          ? session.eligibleIds.filter(
              (id) => !session.currentWinnerIds.includes(id),
            )
          : session.eligibleIds;
      const winnerIds = [...new Set(action.winnerIds)];

      if (winnerIds.length !== session.winnerCount) return session;
      if (!winnerIds.every((id) => eligibleIds.includes(id))) return session;
      if (action.durationMs < MIN_DRAW_MS) return session;

      return {
        ...session,
        eligibleIds,
        currentWinnerIds: winnerIds,
        currentDestinationId: null,
        visitedIds: [],
        state: "EXPLORING",
        catState: "PULSING",
        drawNumber: session.drawNumber + 1,
        drawId: session.drawId + 1,
        drawDurationMs: action.durationMs,
        drawStartedAt: action.startedAt,
        drawDeadline: action.startedAt + action.durationMs,
        finishedByUser: false,
      };
    }

    case "FINISH_RAFFLE": {
      if (session.winnerHandling !== "keep") return session;
      if (
        session.state !== "WINNER_FOUND" &&
        session.state !== "WAITING_FOR_NEXT_DRAW"
      ) {
        return session;
      }
      if (session.currentWinnerIds.length === 0) return session;

      return {
        ...session,
        state: "COMPLETED",
        catState: "IDLE",
        currentWinnerIds: [],
        currentDestinationId: null,
        visitedIds: [],
        drawStartedAt: null,
        drawDeadline: null,
        finishedByUser: true,
      };
    }

    default: {
      return session;
    }
  }
}