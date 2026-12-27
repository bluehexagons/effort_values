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
