import { describe, expect, it } from "vitest";
import { sanitizeState } from "./state-validation.ts";
import {
  moveTrainee,
  removeTrainee,
  renderTeamRows,
  renderTeamStrip,
} from "./team.ts";
import { BattleHistory } from "./training.ts";
import { defaultState, emptyEvs, type Generation } from "./types.ts";

const eevee = {
  id: "133",
  dex: "133",
  name: "Eevee",
  evs: { ...emptyEvs(), specialDefense: 1 },
};

const makeTeam = (generation: Generation = 9) => {
  const state = defaultState(generation);
  const first = state.trainees[0]!;
  const second = {
    id: "two",
    name: "Maple & Co.",
    speciesId: eevee.id,
    evs: emptyEvs(),
  };
  const third = { id: "three", name: "<Maple>", evs: emptyEvs() };
  state.trainees.push(second, third);
  state.selectedTraineeId = second.id;
  return { state, first, second, third };
};

describe("team management", () => {
  it("keeps progress and undo attached to the active member after a move", () => {
    const { state, first, second, third } = makeTeam();
    const history = new BattleHistory();
    history.record(second, eevee, state.generation, 10);
    moveTrainee(state, second, -1);
    moveTrainee(state, second, -1);
    moveTrainee(state, third, 1);
    expect(state.trainees).toEqual([second, first, third]);
    expect(state.selectedTraineeId).toBe(second.id);
    expect(state.trainees[0]?.evs.specialDefense).toBe(10);
    expect(sanitizeState(state)).toEqual(state);
    history.undo(state.trainees[0]!);
    expect(second.evs.specialDefense).toBe(0);
    moveTrainee(state, second, 1);
    expect(state.trainees).toEqual([first, second, third]);
  });

  it("only changes selection when removing the active member, preferring the next one", () => {
    const { state, first, second, third } = makeTeam();
    removeTrainee(state, second);
    expect(state.selectedTraineeId).toBe(third.id);
    removeTrainee(state, third);
    expect(state.selectedTraineeId).toBe(first.id);
    removeTrainee(state, first);
    expect(state.selectedTraineeId).toBeNull();
    const other = makeTeam();
    removeTrainee(other.state, other.first);
    expect(other.state.selectedTraineeId).toBe(other.second.id);
  });

  it("offers one keyboard entry point and distinguishes nicknames and species", () => {
    expect(renderTeamStrip(defaultState(), [])).toBe("");
    const { state } = makeTeam();
    const strip = renderTeamStrip(state, [eevee]);
    expect(strip.match(/tabindex="0"/g)).toHaveLength(1);
    expect(strip).toContain(
      'data-trainee="two" aria-pressed="true" tabindex="0"',
    );
    expect(strip).toContain("2. Maple &amp; Co. (Eevee)");
    expect(strip).toContain("&lt;Maple&gt;");
  });

  it("finds nicknames, species and dex numbers without changing the team", () => {
    const { state } = makeTeam();
    for (const query of ["maple &", "EEV", "#133"]) {
      const rows = renderTeamRows(state, [eevee], query);
      expect(rows).toContain("Maple &amp; Co.");
      expect(rows).not.toContain("Pikachu");
      expect(rows).not.toContain("move-up");
    }
    expect(renderTeamRows(state, [], "MAPLE")).toContain("&lt;Maple&gt;");
    expect(renderTeamRows(state, [], "other")).toContain(
      "No matching trainees",
    );
    expect(state.trainees).toHaveLength(3);
  });

  it("compares stats using each generation's rules", () => {
    const { state, second } = makeTeam(2);
    second.evs.special = 65535;
    const legacy = renderTeamRows(state, [], "");
    expect(legacy).toContain("65,535 stat experience");
    expect(legacy).toContain('title="Special"');
    expect(legacy).not.toContain("510 EVs");
    const modern = renderTeamRows(makeTeam().state, [], "");
    expect(modern).toContain('title="Sp. Def"');
    expect(modern).toContain("0 / 510 EVs");
  });
});
