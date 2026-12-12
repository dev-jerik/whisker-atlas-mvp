import type {
  CatState,
  Participant,
  RaffleMode,
  RaffleSession,
} from "../types";

export const MIN_DRAW_MS = 15000;

export type RaffleAction =
  | { type: "SET_LIST"; participants: Participant[]; mode: RaffleMode }
  | { type: "LOAD_DEMO"; participants: Participant[] }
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
  | { type: "NEXT_DRAW" };

export function createSession(
  mode: RaffleMode,
  participants: Participant[],
  drawDurationMs = 30000,
): RaffleSession {
  return {
    state: participants.length > 0 ? "READY" : "SETUP",
    catState: "IDLE",
    mode,
    participants,
    eligibleIds: participants.map((participant) => participant.id),
    winners: [],
    visitedIds: [],
    currentWinnerId: null,
    currentDestinationId: null,
    drawDurationMs,
    drawId: 0,
    drawStartedAt: null,
    drawDeadline: null,
  };
}

function cancelledDraw(s: RaffleSession): RaffleSession {
  return {
    ...s,
    winners: [],
    visitedIds: [],
    currentWinnerId: null,
    currentDestinationId: null,
    eligibleIds: s.participants.map((participant) => participant.id),
    state: s.participants.length > 0 ? "READY" : "SETUP",
    catState: "IDLE",
    drawId: s.drawId + 1,
    drawStartedAt: null,
    drawDeadline: null,
  };
}

export function raffleReducer(
  session: RaffleSession,
  action: RaffleAction,
): RaffleSession {
  switch (action.type) {
    case "SET_LIST": {
      // Editing the list is a setup action. It never runs mid-draw.
      if (
        session.state === "EXPLORING" ||
        session.state === "WINNER_FOUND" ||
        session.state === "WAITING_FOR_NEXT_DRAW" ||
        session.state === "COMPLETED"
      ) {
        return session;
      }
      if (action.participants.length === 0) {
        return {
          ...session,
          participants: [],
          eligibleIds: [],
          winners: [],
          visitedIds: [],
          currentWinnerId: null,
          currentDestinationId: null,
          state: "SETUP",
          catState: "IDLE",
          mode: action.mode,
          drawId: session.drawId + 1,
          drawStartedAt: null,
          drawDeadline: null,
        };
      }
      return {
        ...session,
        participants: action.participants,
        eligibleIds: action.participants.map((participant) => participant.id),
        winners: [],
        visitedIds: [],
        currentWinnerId: null,
        currentDestinationId: null,
        state: "READY",
        catState: "IDLE",
        mode: action.mode,
        drawId: session.drawId + 1,
        drawStartedAt: null,
        drawDeadline: null,
      };
    }

    case "LOAD_DEMO": {
      if (action.participants.length === 0) {
        return { ...session, state: "SETUP", participants: [], eligibleIds: [] };
      }
      return {
        ...session,
        participants: action.participants,
        eligibleIds: action.participants.map((participant) => participant.id),
        winners: [],
        visitedIds: [],
        currentWinnerId: null,
        currentDestinationId: null,
        state: "READY",
        catState: "IDLE",
        mode: "demo",
        drawId: session.drawId + 1,
        drawStartedAt: null,
        drawDeadline: null,
      };
    }

    case "CLEAR_ENTRIES": {
      return {
        ...session,
        participants: [],
        eligibleIds: [],
        winners: [],
        visitedIds: [],
        currentWinnerId: null,
        currentDestinationId: null,
        state: "SETUP",
        catState: "IDLE",
        mode: "actual",
        drawId: session.drawId + 1,
        drawStartedAt: null,
        drawDeadline: null,
      };
    }

    case "RESET": {
      return {
        ...session,
        participants: [],
        eligibleIds: [],
        winners: [],
        visitedIds: [],
        currentWinnerId: null,
        currentDestinationId: null,
        state: "SETUP",
        catState: "IDLE",
        mode: "actual",
        drawId: session.drawId + 1,
        drawStartedAt: null,
        drawDeadline: null,
      };
    }

    case "NEW_RAFFLE": {
      if (session.state !== "COMPLETED") return session;
      return {
        ...session,
        winners: [],
        visitedIds: [],
        currentWinnerId: null,
        currentDestinationId: null,
        eligibleIds: session.participants.map((participant) => participant.id),
        state: "READY",
        catState: "IDLE",
        drawId: session.drawId + 1,
        drawStartedAt: null,
        drawDeadline: null,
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
        catState: "SELECT_DESTINATION",
        currentWinnerId: action.winnerId,
        currentDestinationId: null,
        visitedIds: [],
        drawId: session.drawId + 1,
        drawDurationMs: action.durationMs,
        drawStartedAt: action.startedAt,
        drawDeadline: action.startedAt + action.durationMs,
      };
    }

    case "CAT_STATE": {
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
        session.participants.find((participant) => participant.id === action.id) ?? null;
      const winners =
        winner && !session.winners.some((item) => item.id === winner.id)
          ? [...session.winners, winner]
          : session.winners;
      const isFinal = session.eligibleIds.length <= 1;
      return {
        ...session,
        state: isFinal ? "COMPLETED" : "WINNER_FOUND",
        eligibleIds: isFinal
          ? session.eligibleIds.filter((id) => id !== action.id)
          : session.eligibleIds,
        catState: "WINNER_IDLE",
        currentDestinationId: action.id,
        winners,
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
      const eligibleIds = session.eligibleIds.filter(
        (id) => id !== session.currentWinnerId,
      );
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

    default: {
      return session;
    }
  }
}