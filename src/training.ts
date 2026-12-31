import {
  type Generation,
  type Pokemon,
  statCap,
  type StatKey,
  statsForGeneration,
  totalCap,
  type Trainee,
} from "./types.ts";

// The games process modern battle EVs in their internal stat order. This
// matters when a mixed yield fills the last available point of the 510 cap.
const modernAwardOrder: readonly StatKey[] = [
  "hp",
  "attack",
  "defense",
  "speed",
  "specialAttack",
  "specialDefense",
];

export const recordBattleYield = (
  trainee: Trainee,
  pokemon: Pokemon,
  generation: Generation,
): number => {
  const cap = totalCap(generation);
  const stats = statsForGeneration(generation);
  let remaining =
    cap === null
      ? Infinity
      : Math.max(
          0,
          cap - stats.reduce((sum, stat) => sum + trainee.evs[stat], 0),
        );
  let gained = 0;
  for (const stat of generation <= 2 ? stats : modernAwardOrder) {
    const gain = Math.max(
      0,
      Math.min(
        pokemon.evs[stat],
        statCap(generation) - trainee.evs[stat],
        remaining,
      ),
    );
    trainee.evs[stat] += gain;
    gained += gain;
    remaining -= gain;
  }
  return gained;
};

export const totalStats = (trainee: Trainee, generation: Generation): number =>
  statsForGeneration(generation).reduce(
    (sum, stat) => sum + trainee.evs[stat],
    0,
  );

export const MAX_BATTLES = 999;

export const calculateBattleBatch = (
  trainee: Trainee,
  pokemon: Pokemon,
  generation: Generation,
  count: number,
): { evs: Trainee["evs"]; gained: number } => {
  const after = { ...trainee, evs: { ...trainee.evs } };
  let gained = 0;
  if (Number.isInteger(count) && count >= 1 && count <= MAX_BATTLES) {
    for (let i = 0; i < count; i++) {
      const gain = recordBattleYield(after, pokemon, generation);
      if (!gain) break;
      gained += gain;
    }
  }
  return { evs: after.evs, gained };
};

export const goalProgress = (trainee: Trainee, generation: Generation) => {
  let total = 0;
  let reached = 0;
  let remaining = 0;
  for (const stat of statsForGeneration(generation)) {
    const goal = trainee.goals?.[stat];
    if (!goal) continue;
    total++;
    if (trainee.evs[stat] >= goal) reached++;
    else remaining += goal - trainee.evs[stat];
  }
  const limit = totalCap(generation);
  return {
    total,
    reached,
    remaining,
    shortfall:
      limit && remaining
        ? Math.max(0, totalStats(trainee, generation) + remaining - limit)
        : 0,
  };
};

// A mixed yield can use the final EV on another stat. Verify the theoretical
// minimum against the same award order used for logging a batch.
export const battlesToGoal = (
  trainee: Trainee,
  pokemon: Pokemon,
  generation: Generation,
  stat: StatKey,
): number | null => {
  const goal = trainee.goals?.[stat];
  if (!goal || trainee.evs[stat] >= goal || !pokemon.evs[stat]) return null;
  const count = Math.ceil((goal - trainee.evs[stat]) / pokemon.evs[stat]);
  if (
    totalCap(generation) &&
    calculateBattleBatch(trainee, pokemon, generation, count).evs[stat] < goal
  )
    return null;
  return count;
};

interface Battle {
  before: Trainee["evs"];
  source: string;
  count: number;
  gained: number;
}

// Store actual totals before each action. Subtracting nominal yields at a cap
// would take away points earned before this battle.
export class BattleHistory {
  private readonly entries = new WeakMap<Trainee, Battle[]>();

  record(
    trainee: Trainee,
    pokemon: Pokemon,
    generation: Generation,
    count = 1,
  ): number {
    const { evs, gained } = calculateBattleBatch(
      trainee,
      pokemon,
      generation,
      count,
    );
    if (gained) {
      const before = { ...trainee.evs };
      Object.assign(trainee.evs, evs);
      const entries = this.entries.get(trainee) ?? [];
      entries.push({ before, source: pokemon.name, count, gained });
      if (entries.length > 50) entries.shift();
      this.entries.set(trainee, entries);
    }
    return gained;
  }

  last(trainee: Trainee): Battle | undefined {
    return this.entries.get(trainee)?.at(-1);
  }

  undo(trainee: Trainee): void {
    const battle = this.entries.get(trainee)?.pop();
    if (battle) trainee.evs = battle.before;
  }

  clear(trainee: Trainee): void {
    this.entries.delete(trainee);
  }
}
