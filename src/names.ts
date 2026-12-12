export const SAMPLE_NAMES = [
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

export const DEMO_TEXT = SAMPLE_NAMES.join("\n");

import type { Participant } from "./types";

export function createDemoParticipants(): Participant[] {
  return SAMPLE_NAMES.map((name, index) => ({ id: `demo-${index}`, name }));
}