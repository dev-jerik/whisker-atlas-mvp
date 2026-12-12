export type Participant = {
  id: string;
  name: string;
};

export type RaffleMode = "demo" | "actual";

export type RaffleState =
  | "SETUP"
  | "READY"
  | "EXPLORING"
  | "WINNER_FOUND"
  | "WAITING_FOR_NEXT_DRAW"
  | "COMPLETED";

export type CatState =
  | "IDLE"
  | "SELECT_DESTINATION"
  | "WALKING"
  | "THINKING"
  | "WINNER_IDLE";

export type RaffleSession = {
  state: RaffleState;
  catState: CatState;
  mode: RaffleMode;
  participants: Participant[];
  eligibleIds: string[];
  winners: Participant[];
  visitedIds: string[];
  currentWinnerId: string | null;
  currentDestinationId: string | null;
  drawDurationMs: number;
  drawId: number;
  drawStartedAt: number | null;
  drawDeadline: number | null;
};

export type Rect = {
  x: number;
  y: number;
  w: number;
  h: number;
};

export type Area = {
  minX: number;
  minY: number;
  maxX: number;
  maxY: number;
};

export type Point = {
  x: number;
  y: number;
};

export type LayoutTile = {
  id: string;
  x: number;
  y: number;
  w: number;
  h: number;
  scale: number;
};