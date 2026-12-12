import type { Participant } from "../types";

export const MAX_PARTICIPANTS = 200;

let fallbackCounter = 0;

function newId(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  fallbackCounter += 1;
  return `p-${Date.now().toString(36)}-${fallbackCounter.toString(36)}-${Math.random()
    .toString(36)
    .slice(2, 8)}`;
}

export function createParticipant(name: string): Participant {
  return { id: newId(), name };
}

export function inspectNames(
  raw: string,
  max = MAX_PARTICIPANTS,
): { count: number; tooMany: boolean } {
  let count = 0;
  let tooMany = false;
  for (const line of raw.split(/\r?\n/)) {
    if (!line.trim()) continue;
    count += 1;
    if (count > max) tooMany = true;
  }
  return { count, tooMany };
}

/**
 * Parse one participant per line. Whitespace is trimmed, blank lines are
 * ignored, and duplicate names are kept as separate entries with separate ids.
 */
export function parseParticipants(
  raw: string,
  max = MAX_PARTICIPANTS,
): { participants: Participant[]; error: string | null } {
  const lines = raw.split(/\r?\n/);
  const participants: Participant[] = [];

  for (const line of lines) {
    const name = line.trim();
    if (!name) continue;
    if (participants.length >= max) {
      return {
        participants: [],
        error: `Please enter ${max} or fewer participants (one name per line).`,
      };
    }
    participants.push(createParticipant(name));
  }

  if (participants.length === 0) {
    return { participants: [], error: "Add at least one name, one per line." };
  }

  return { participants, error: null };
}