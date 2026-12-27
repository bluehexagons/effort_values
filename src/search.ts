import {
  type AppState,
  type Pokemon,
  type SortKey,
  statsForGeneration,
} from "./types.ts";
export const matchesFilter = (value: number, filter: string): boolean => {
  const normalized = filter.trim();
  if (normalized === "" || normalized === "*") return true;
  const match = /^(\d+)([+-])?$/.exec(normalized);
  if (!match) return false;
  const target = Number(match[1]);
  if (match[2] === "+") return value >= target;
  if (match[2] === "-") return value <= target;
  return value === target;
};
const normalize = (text: string): string =>
  text
    .normalize("NFKD")
    .toLowerCase()
    .replaceAll(/[\p{M}\s.'’:-]/gu, "");

export const matchesName = (
  pokemon: Pokemon,
  search: string,
  anywhere = true,
): boolean => {
  const query = search.trim();
  if (!query) return true;
  if (/^#?\d+$/.test(query))
    return Number(pokemon.dex) === Number(query.replace("#", ""));
  const name = normalize(pokemon.name);
  const term = normalize(query);
  return !!term && (anywhere ? name.includes(term) : name.startsWith(term));
};

export const matchesPokemon = (pokemon: Pokemon, state: AppState): boolean => {
  const stats = statsForGeneration(state.generation);
  return (
    matchesName(pokemon, state.query, state.matchAnywhere) &&
    (!state.filterEnabled ||
      stats.every((stat) =>
        matchesFilter(pokemon.evs[stat], state.filters[stat]),
      ))
  );
};
const sortValue = (pokemon: Pokemon, key: Exclude<SortKey, "name">): number =>
  key === "dex" ? Number(pokemon.dex) : pokemon.evs[key];
export const sortPokemon = (
  pokemon: readonly Pokemon[],
  state: AppState,
): Pokemon[] => {
  const direction = state.sortDescending ? -1 : 1;
  return pokemon.toSorted((left, right) => {
    const comparison =
      state.sortKey === "name"
        ? left.name.localeCompare(right.name)
        : sortValue(left, state.sortKey) - sortValue(right, state.sortKey);
    return comparison * direction || left.name.localeCompare(right.name);
  });
};

// The list and the detail browser must use the same ordering, including forms.
export const searchResults = (
  pokemon: readonly Pokemon[],
  state: AppState,
  savedOnly: boolean,
) => {
  const saved = new Set(state.quickReference);
  const matches: Pokemon[] = [];
  const dimmed: Pokemon[] = [];
  for (const entry of pokemon) {
    if (savedOnly && !saved.has(entry.id)) continue;
    if (matchesPokemon(entry, state)) matches.push(entry);
    else if (state.showNonMatches) dimmed.push(entry);
  }
  return {
    items: sortPokemon(matches, state).concat(sortPokemon(dimmed, state)),
    matchCount: matches.length,
  };
};
