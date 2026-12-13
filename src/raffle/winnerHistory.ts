import type { Participant, RaffleSession, WinnerRecord, WinnerHandlingMode } from "../types";

export function createWinnerRecord(
  drawNumber: number,
  participant: Participant,
  mode: WinnerHandlingMode,
): WinnerRecord {
  return {
    drawNumber,
    participantId: participant.id,
    participantName: participant.name,
    mode,
  };
}

/**
 * Append one winner record per winner per completed draw. The dedupe key is
 * the draw number plus participant ID, so a repeated win in a later draw is a
 * new record while a duplicate callback for the same draw cannot double-record.
 */
export function appendWinnerRecord(
  history: readonly WinnerRecord[],
  record: WinnerRecord,
): WinnerRecord[] {
  const duplicate = history.some(
    (entry) =>
      entry.drawNumber === record.drawNumber &&
      entry.participantId === record.participantId,
  );
  return duplicate ? [...history] : [...history, record];
}

export function previousWinnerIds(session: RaffleSession): Set<string> {
  return new Set(session.winnerHistory.map((entry) => entry.participantId));
}

/** Previous winners currently shown as coupons; excludes all current winners. */
export function visiblePreviousWinnerIds(session: RaffleSession): Set<string> {
  const ids = previousWinnerIds(session);
  for (const id of session.currentWinnerIds) ids.delete(id);
  return ids;
}

export function hasParticipantWon(
  session: RaffleSession,
  participantId: string,
): boolean {
  return session.winnerHistory.some(
    (entry) => entry.participantId === participantId,
  );
}

export function hasEveryoneWon(session: RaffleSession): boolean {
  if (session.participants.length === 0) return false;
  const won = previousWinnerIds(session);
  return session.participants.every((participant) => won.has(participant.id));
}

export function lastWinner(session: RaffleSession): WinnerRecord | null {
  return session.winnerHistory.length > 0
    ? session.winnerHistory[session.winnerHistory.length - 1]
    : null;
}