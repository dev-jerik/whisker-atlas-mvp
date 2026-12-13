export const DEFAULT_NAMES = [
  "Alex",
  "Bianca",
  "Carlo",
  "Diana",
  "Evan",
  "Fiona",
  "Gio",
  "Hana",
  "Ivan",
  "Jessa",
  "Kyle",
  "Lina",
] as const;

export const DEFAULT_TEXT = DEFAULT_NAMES.join("\n");

import type { Participant } from "./types";

export function createDefaultParticipants(): Participant[] {
  return DEFAULT_NAMES.map((name, index) => ({ id: `default-${index}`, name }));
}