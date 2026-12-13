import type {
  CatState,
  Participant,
  RaffleMode,
  RaffleSession,
  WinnerHandlingMode,
} from "../types";
import { MAX_PARTICIPANTS, createParticipant } from "./participants.ts";
import { appendWinnerRecord, createWinnerRecord } from "./winnerHistory.ts";

export const MIN_DRAW_MS = 15000;

export type RaffleAction =
  | {
      type: "SET_LIST";
      participants: Participant[];
      mode: RaffleMode;
      winnerHandling?: WinnerHandlingMode;
    }
  | { type: "LOAD_DEMO"; participants: Participant[] }
  | { type: "ADD_PARTICIPANT"; name: string }
  | { type: "EDIT_PARTICIPANT"; id: string; name: string }
  | { type: "REMOVE_PARTICIPANT"; id: string }
  | { type: "SET_WINNER_HANDLING"; winnerHandling: WinnerHandlingMode }
  | { type: "CLEAR_ENTRIES" }
  | { type: "RESET" }
  | { type: "NEW_RAFFLE" }
  | { type: "SET_DURATION"; durationMs: number }
  | {
      type: "START_DRAW";
      winnerId: string;
      durationMs: number;
      startedAt: number;
    }
  | { type: "CAT_STATE"; catState: CatState }
  | { type: "VISIT_ARRIVED"; id: string }
  | { type: "VISIT_DEPARTED"; id: string }
  | { type: "WINNER_FOUND"; id: string }
  | { type: "WAITING_FOR_NEXT" }
  | { type: "NEXT_DRAW" }
  | { type: "NEXT_DRAW_START"; winnerId: string; durationMs: number; startedAt: number }
  | { type: "FINISH_RAFFLE" };

export function createSession(
  mode: RaffleMode,
  participants: Participant[],
  drawDurationMs = 30000,
  winnerHandling: WinnerHandlingMode = "remove",
): RaffleSession {
  return {
    state: participants.length > 0 ? "READY" : "SETUP",
    catState: "IDLE",
    mode,
    winnerHandling,
    participants,
    eligibleIds: participants.map((participant) => participant.id),
    winnerHistory: [],
    visitedIds: [],
    currentWinnerId: null,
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
    session.currentWinnerId === null
  );
}

/** The global mode can change only before the first draw. */
export function canChangeWinnerHandling(session: RaffleSession): boolean {
  return (
    (session.state === "SETUP" || session.state === "READY") &&
    session.drawNumber === 0 &&
    session.winnerHistory.length === 0 &&
    session.currentWinnerId === null
  );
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
          ...session,
          participants: [],
          eligibleIds: [],
          winnerHistory: [],
          visitedIds: [],
          currentWinnerId: null,
          currentDestinationId: null,
          state: "SETUP",
          catState: "IDLE",
          mode: action.mode,
          winnerHandling: "remove",
          ...freshDrawTimings(session),
        };
      }

      return {
        ...session,
        participants: action.participants,
        eligibleIds: action.participants.map((participant) => participant.id),
        winnerHistory: [],
        visitedIds: [],
        currentWinnerId: null,
        currentDestinationId: null,
        state: "READY",
        catState: "IDLE",
        mode: action.mode,
        winnerHandling: action.winnerHandling ?? session.winnerHandling,
        ...freshDrawTimings(session),
      };
    }

    case "LOAD_DEMO": {
      if (action.participants.length === 0) {
        return {
          ...session,
          participants: [],
          eligibleIds: [],
          winnerHistory: [],
          visitedIds: [],
          currentWinnerId: null,
          currentDestinationId: null,
          state: "SETUP",
          catState: "IDLE",
          mode: "actual",
          winnerHandling: "remove",
          ...freshDrawTimings(session),
        };
      }
      return {
        ...session,
        participants: action.participants,
        eligibleIds: action.participants.map((participant) => participant.id),
        winnerHistory: [],
        visitedIds: [],
        currentWinnerId: null,
        currentDestinationId: null,
        state: "READY",
        catState: "IDLE",
        mode: "demo",
        winnerHandling: "remove",
        ...freshDrawTimings(session),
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

    case "CLEAR_ENTRIES": {
      return {
        ...session,
        participants: [],
        eligibleIds: [],
        winnerHistory: [],
        visitedIds: [],
        currentWinnerId: null,
        currentDestinationId: null,
        state: "SETUP",
        catState: "IDLE",
        mode: "actual",
        winnerHandling: "remove",
        ...freshDrawTimings(session),
      };
    }

    case "RESET": {
      return {
        ...session,
        participants: [],
        eligibleIds: [],
        winnerHistory: [],
        visitedIds: [],
        currentWinnerId: null,
        currentDestinationId: null,
        state: "SETUP",
        catState: "IDLE",
        mode: "actual",
        winnerHandling: "remove",
        ...freshDrawTimings(session),
      };
    }

    case "NEW_RAFFLE": {
      // Allowed after a draw has produced a winner, or after completion.
      // Returns to SETUP with participants kept so the user can choose the
      // winner-handling mode again.
      if (session.state === "EXPLORING") return session;
      if (session.state !== "COMPLETED" && session.winnerHistory.length === 0) {
        return session;
      }
      return {
        ...session,
        eligibleIds: session.participants.map((participant) => participant.id),
        winnerHistory: [],
        visitedIds: [],
        currentWinnerId: null,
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
      return { ...session, drawDurationMs: action.durationMs };
    }

    case "START_DRAW": {
      if (session.state !== "READY") return session;
      if (!session.eligibleIds.includes(action.winnerId)) return session;
      if (action.durationMs < MIN_DRAW_MS) return session;
      return {
        ...session,
        state: "EXPLORING",
        catState: "PULSING",
        currentWinnerId: action.winnerId,
        currentDestinationId: null,
        visitedIds: [],
        drawNumber: session.drawNumber + 1,
        drawId: session.drawId + 1,
        drawDurationMs: action.durationMs,
        drawStartedAt: action.startedAt,
        drawDeadline: action.startedAt + action.durationMs,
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

    case "WINNER_FOUND": {
      if (session.state !== "EXPLORING") return session;
      if (session.currentWinnerId !== action.id) return session;

      const winner =
        session.participants.find(
          (participant) => participant.id === action.id,
        ) ?? null;
      if (!winner) return session;

      const record = createWinnerRecord(
        session.drawNumber,
        winner,
        session.winnerHandling,
      );
      const winnerHistory = appendWinnerRecord(
        session.winnerHistory,
        record,
      );
      const eligibleIds =
        session.winnerHandling === "remove"
          ? session.eligibleIds.filter((id) => id !== winner.id)
          : session.eligibleIds;
      const isFinal =
        session.winnerHandling === "remove" && eligibleIds.length === 0;

      return {
        ...session,
        state: isFinal ? "COMPLETED" : "WINNER_FOUND",
        eligibleIds,
        winnerHistory,
        catState: "WINNER_IDLE",
        currentDestinationId: winner.id,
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
      if (!session.currentWinnerId) return session;

      const eligibleIds =
        session.winnerHandling === "remove"
          ? session.eligibleIds.filter(
              (id) => id !== session.currentWinnerId,
            )
          : session.eligibleIds;

      return {
        ...session,
        eligibleIds,
        visitedIds: [],
        currentWinnerId: null,
        currentDestinationId: null,
        state: eligibleIds.length === 0 ? "COMPLETED" : "READY",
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
      if (!session.currentWinnerId) return session;

      const eligibleIds =
        session.winnerHandling === "remove"
          ? session.eligibleIds.filter(
              (id) => id !== session.currentWinnerId,
            )
          : session.eligibleIds;

      if (!eligibleIds.includes(action.winnerId)) return session;
      if (action.durationMs < MIN_DRAW_MS) return session;

      return {
        ...session,
        eligibleIds,
        visitedIds: [],
        currentWinnerId: action.winnerId,
        currentDestinationId: null,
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
      if (!session.currentWinnerId) return session;

      return {
        ...session,
        state: "COMPLETED",
        catState: "IDLE",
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