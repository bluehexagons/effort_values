import { afterEach, describe, expect, it, vi } from "vitest";
import {
  clearStoredState,
  encodeState,
  loadGenerationState,
  loadState,
} from "./storage.ts";
import { sanitizeState } from "./state-validation.ts";
import { defaultState } from "./types.ts";

afterEach(() => vi.unstubAllGlobals());

const stubStorage = (entries: Record<string, string> = {}) => {
  const data = new Map(Object.entries(entries));
  vi.stubGlobal("localStorage", {
    getItem: (key: string) => data.get(key) ?? null,
    setItem: (key: string, value: string) => data.set(key, value),
    removeItem: (key: string) => data.delete(key),
  });
  return data;
};

describe("saved-state validation", () => {
  it("rejects unsupported save formats", () => {
    expect(
      sanitizeState({ version: 4, trainees: [{ id: "old", name: "Old" }] }),
    ).toEqual(defaultState());
  });

  it("bounds untrusted values", () => {
    const state = sanitizeState({
      version: 5,
      generation: 4,
      trainees: [
        {
          id: "one",
          name: "bad/name",
          evs: {
            hp: 99_999,
            attack: -2,
            defense: 2.5,
            specialAttack: true,
            speed: "3oops",
          },
        },
      ],
      selectedTraineeId: "one",
    });
    expect(state.trainees[0]?.name).toBe("badname");
    expect(state.trainees[0]?.evs.hp).toBe(255);
    expect(state.trainees[0]?.evs.attack).toBe(0);
    expect(state.trainees[0]?.evs.defense).toBe(2);
    expect(state.trainees[0]?.evs.specialAttack).toBe(0);
    expect(state.trainees[0]?.evs.speed).toBe(0);
  });

  it("keeps only valid goals for this generation and drops impossible spreads", () => {
    const { trainees } = sanitizeState({
      ...defaultState(9),
      trainees: [
        {
          goals: {
            hp: 252,
            attack: 0,
            defense: 253,
            special: 10,
            speed: 1.5,
            specialDefense: "80",
          },
        },
        { goals: { hp: 252, speed: 252, specialAttack: 7 } },
        { evs: { attack: 100 }, goals: { hp: 252, speed: 252 } },
      ],
    });
    expect(trainees.map((t) => t.goals)).toEqual([
      { hp: 252 },
      undefined,
      { hp: 252, speed: 252 },
    ]);
    const old = sanitizeState({
      ...defaultState(1),
      trainees: [{ goals: { special: 65535, hp: 65535, specialAttack: 10 } }],
    });
    expect(old.trainees[0]?.goals).toEqual({ special: 65535, hp: 65535 });
  });

  it("deduplicates references and trainee identifiers", () => {
    const state = sanitizeState({
      version: 5,
      generation: 4,
      filters: { hp: "invalid" },
      quickReference: ["025", "025", "1000", "not-a-dex-number"],
      trainees: [
        { id: "same", name: "One", evs: {} },
        { id: "same", name: "Two", evs: {} },
      ],
      selectedTraineeId: "same",
    });
    expect(state.filters.hp).toBe("");
    expect(state.quickReference).toEqual(["025", "1000"]);
    expect(new Set(state.trainees.map(({ id }) => id)).size).toBe(2);
    expect(state.selectedTraineeId).toBe("same");
  });

  it("clears generation profiles and the local theme", () => {
    const data = stubStorage({
      "effort-values-state-v5-g1": "saved",
      "effort-values-state-v5-g9": "saved",
      "effort-values-active-generation": "9",
      "effort-values-theme": "dark",
      "other-app": "keep",
    });
    clearStoredState();
    expect([...data.entries()]).toEqual([["other-app", "keep"]]);
  });
});

describe("generation profiles", () => {
  it("keeps Generation I stat experience and uses its 65,535 cap", () => {
    const state = sanitizeState({
      version: 5,
      generation: 1,
      trainees: [
        {
          id: "red",
          name: "Red",
          evs: { hp: 70000, special: 1234, specialAttack: 50 },
        },
      ],
      filters: { special: "100+" },
      sortKey: "special",
    });
    expect(state.trainees[0]?.evs.hp).toBe(65535);
    expect(state.trainees[0]?.evs.special).toBe(1234);
    expect(state.trainees[0]?.evs.specialAttack).toBe(0);
    expect(state.filters.special).toBe("100+");
    expect(state.sortKey).toBe("special");
  });

  it("loads only the current format for the selected generation", () => {
    stubStorage({
      "effort-values-state-v4": JSON.stringify({ version: 4 }),
      "effort-values-state-v5-g3": JSON.stringify(defaultState(3)),
    });
    expect(loadGenerationState(3)).toEqual(defaultState(3));
    expect(loadGenerationState(4)).toEqual(defaultState(4));
  });

  it("uses local progress when a share link has an unsupported format", () => {
    const local = { ...defaultState(7), query: "Pikachu" };
    stubStorage({
      "effort-values-active-generation": "7",
      "effort-values-state-v5-g7": JSON.stringify(local),
    });
    vi.stubGlobal("window", {
      location: {
        hash: `#state=${btoa(JSON.stringify({ ...local, version: 4 }))}`,
      },
    });
    expect(loadState()).toEqual({ state: local, fromLink: false });
  });

  it("round trips a custom team order and active member through a share link", () => {
    const linked = defaultState(9);
    linked.trainees[0]!.goals = { speed: 252 };
    linked.trainees.unshift({
      ...linked.trainees[0]!,
      id: "sibling",
      name: "Twin",
      goals: { defense: 100 },
    });
    stubStorage();
    vi.stubGlobal("window", {
      location: { hash: `#state=${encodeState(linked)}` },
    });
    expect(loadState()).toEqual({ state: linked, fromLink: true });
  });

  it("loads a current share link", () => {
    const linked = { ...defaultState(2), query: "Eevee" };
    stubStorage();
    vi.stubGlobal("window", {
      location: { hash: `#state=${encodeState(linked)}` },
    });
    expect(loadState()).toEqual({ state: linked, fromLink: true });
  });
});

describe("profile compatibility", () => {
  it("preserves version 5 trainees without species and selects the first available trainee", () => {
    const state = sanitizeState({
      version: 5,
      generation: 5,
      trainees: [{ id: "my-id", name: "My team", evs: { defense: 155 } }],
      quickReference: ["025"],
      showAllWhenEmpty: false,
    });
    expect(state.trainees[0]).toMatchObject({
      name: "My team",
      evs: { defense: 155 },
    });
    expect(state.selectedTraineeId).toBe("my-id");
    expect(state.quickReference).toEqual(["025"]);
  });

  it("starts new profiles ready to log and preserves an intentionally empty team", () => {
    const fresh = defaultState(1);
    expect(fresh.trainees[0]?.id).toBe(fresh.selectedTraineeId);
    expect(sanitizeState({ ...fresh, trainees: [] })).toMatchObject({
      trainees: [],
      selectedTraineeId: null,
    });
  });

  it("can decline a shared profile without replacing local progress", () => {
    const local = defaultState(3);
    local.trainees[0]!.evs.speed = 12;
    const linked = defaultState(9);
    linked.trainees[0]!.name = "Sparky ✨";
    stubStorage({
      "effort-values-active-generation": "3",
      "effort-values-state-v5-g3": JSON.stringify(local),
    });
    vi.stubGlobal("window", {
      location: { hash: `#state=${encodeState(linked)}` },
    });
    expect(loadState()).toEqual({ state: linked, fromLink: true });
    expect(loadState(false)).toEqual({ state: local, fromLink: false });
  });
});
