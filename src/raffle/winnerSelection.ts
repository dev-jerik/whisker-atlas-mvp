import type { Participant } from "../types";

/**
 * Uniform index from the Web Crypto API using rejection sampling, so no
 * remainder bias is introduced. The caller supplies the eligible pool; the
 * cat and the visual layout never influence the result.
 */
export function secureRandomIndex(count: number): number {
  if (count <= 0) return -1;
  if (count > 0xfffffffe) {
    // Not reachable with real participant lists; keep the function total.
    return Math.floor(Math.random() * count);
  }

  const buffer = new Uint32Array(1);
  const limit = Math.floor(0x1_0000_0000 / count) * count;
  let value = 0;
  do {
    crypto.getRandomValues(buffer);
    value = buffer[0];
  } while (value >= limit);
  return value % count;
}

/** Injected random source for tests and deterministic simulations. */
export function randomIndex(
  count: number,
  random: () => number = Math.random,
): number {
  if (count <= 0) return -1;
  const safe = Math.min(Math.max(random(), 0), 0.999999999);
  return Math.floor(safe * count);
}

export function selectWinnerIndex(
  eligibleIds: readonly string[],
  random: (count: number) => number = secureRandomIndex,
): number {
  if (eligibleIds.length === 0) return -1;
  return random(eligibleIds.length);
}

export function selectWinner(
  participants: readonly Participant[],
  eligibleIds: readonly string[],
  random: (count: number) => number = secureRandomIndex,
): Participant | null {
  if (eligibleIds.length === 0) return null;
  const index = selectWinnerIndex(eligibleIds, random);
  const id = eligibleIds[index];
  if (!id) return null;
  return participants.find((participant) => participant.id === id) ?? null;
}

/**
 * Select `count` unique winners uniformly without replacement from the
 * eligible pool. A partial Fisher-Yates shuffle uses only the unbiased
 * secure random index, so no participant can be selected twice and every
 * subset of the requested size has equal probability.
 */
export function selectWinners(
  participants: readonly Participant[],
  eligibleIds: readonly string[],
  count: number,
  random: (count: number) => number = secureRandomIndex,
): Participant[] {
  if (count <= 0 || eligibleIds.length === 0) return [];
  const pool = [...eligibleIds];
  const picks = Math.min(count, pool.length);
  const pickedIds: string[] = [];

  for (let index = 0; index < picks; index += 1) {
    const swapWith = index + random(pool.length - index);
    if (swapWith < 0) continue;
    const tmp = pool[index];
    pool[index] = pool[swapWith];
    pool[swapWith] = tmp;
    pickedIds.push(pool[index]);
  }

  return pickedIds
    .map((id) => participants.find((participant) => participant.id === id) ?? null)
    .filter((participant): participant is Participant => participant !== null);
}