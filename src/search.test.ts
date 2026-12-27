import { describe, expect, it } from "vitest";
import {
  matchesFilter,
  matchesName,
  matchesPokemon,
  searchResults,
  sortPokemon,
} from "./search.ts";
import { defaultState, type Pokemon } from "./types.ts";

const pikachu: Pokemon = {
  id: "025",
  name: "Pikachu",
  dex: "025",
  evs: {
    hp: 0,
    attack: 0,
    defense: 0,
    specialAttack: 0,
    specialDefense: 0,
    speed: 2,
    special: 0,
  },
};

describe("yield filters", () => {
  it("supports exact, minimum, maximum, wildcard, and invalid expressions", () => {
    expect(matchesFilter(2, "2")).toBe(true);
    expect(matchesFilter(2, "1+")).toBe(true);
    expect(matchesFilter(2, "3-")).toBe(true);
    expect(matchesFilter(2, "*")).toBe(true);
    expect(matchesFilter(2, "oops")).toBe(false);
  });
});

describe("Pokédex browsing order", () => {
  const raichu = { ...pikachu, id: "026", dex: "026", name: "Raichu" };
  const alolan = { ...raichu, id: "026-alola", name: "Raichu (Alolan Form)" };
  const starters = [pikachu, alolan, raichu];

  it("keeps saved forms separate and follows the active search and direction", () => {
    const state = defaultState(9);
    state.sortKey = "name";
    state.sortDescending = true;
    state.query = "chu";
    state.quickReference = [pikachu.id, alolan.id];
    expect(searchResults(starters, state, true)).toEqual({
      items: [alolan, pikachu],
      matchCount: 2,
    });
    state.query = "rai";
    expect(searchResults(starters, state, false).items).toEqual([
      alolan,
      raichu,
    ]);
  });

  it("places dimmed entries after the matches, in the same sort order", () => {
    const state = defaultState(9);
    state.filterEnabled = true;
    state.filters.speed = "2";
    state.sortKey = "speed";
    state.sortDescending = true;
    const slow = { ...alolan, evs: { ...alolan.evs, speed: 1 } };
    const fast = { ...raichu, evs: { ...raichu.evs, speed: 3 } };
    const entries = [slow, fast, pikachu];
    expect(searchResults(entries, state, false).items).toEqual([pikachu]);
    state.showNonMatches = true;
    expect(searchResults(entries, state, false)).toEqual({
      items: [pikachu, fast, slow],
      matchCount: 1,
    });
  });

  it("returns every result across the former page boundary", () => {
    const species = Array.from({ length: 151 }, (_, index) => ({
      ...pikachu,
      id: String(index + 1),
      dex: String(index + 1),
    }));
    const state = defaultState(1);
    const { items, matchCount } = searchResults(
      species.toReversed(),
      state,
      false,
    );
    expect(items).toEqual(species);
    expect(matchCount).toBe(151);
    expect(searchResults(species, state, true).items).toEqual([]);
  });
});

describe("Pokémon search", () => {
  it("combines name and EV filters", () => {
    const state = defaultState();
    state.query = "kachu";
    state.filterEnabled = true;
    state.filters.speed = "2";
    expect(matchesPokemon(pikachu, state)).toBe(true);
    state.filters.speed = "3+";
    expect(matchesPokemon(pikachu, state)).toBe(false);
  });

  it("browses by default and filters without a name query", () => {
    const state = defaultState();
    expect(matchesPokemon(pikachu, state)).toBe(true);
    state.filterEnabled = true;
    state.filters.speed = "2";
    expect(matchesPokemon(pikachu, state)).toBe(true);
  });

  it("matches complete Pokédex numbers with or without padding", () => {
    for (const query of ["25", "#025", " 0025 "])
      expect(matchesName(pikachu, query)).toBe(true);
    for (const query of ["2", "#250", "#"])
      expect(matchesName(pikachu, query)).toBe(false);
  });

  it("accepts common punctuation and accents and respects prefix mode", () => {
    expect(matchesName({ ...pikachu, name: "Flabébé" }, "flabebe")).toBe(true);
    expect(matchesName({ ...pikachu, name: "Mr. Mime" }, "mrmime")).toBe(true);
    expect(matchesName({ ...pikachu, name: "Farfetch’d" }, "Farfetch'd")).toBe(
      true,
    );
    expect(matchesName(pikachu, "kachu", false)).toBe(false);
    expect(matchesName(pikachu, "PIKA", false)).toBe(true);
  });

  it("sorts without mutating the source", () => {
    const bulbasaur = { ...pikachu, name: "Bulbasaur", dex: "001" };
    const source = [pikachu, bulbasaur];
    const state = defaultState();
    const sorted = sortPokemon(source, state);
    expect(sorted.map(({ dex }) => dex)).toEqual(["001", "025"]);
    expect(source[0]).toBe(pikachu);
  });
});
