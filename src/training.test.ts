import { describe, expect, it } from "vitest";
import {
  BattleHistory,
  battlesToGoal,
  goalProgress,
  calculateBattleBatch,
  recordBattleYield,
} from "./training.ts";
import { emptyEvs, type Pokemon, type Trainee } from "./types.ts";

const trainee = (): Trainee => ({ id: "one", name: "One", evs: emptyEvs() });
const source = (evs: Partial<Pokemon["evs"]>): Pokemon => ({
  id: "001",
  dex: "001",
  name: "Test source",
  evs: { ...emptyEvs(), ...evs },
});

describe("battle yield limits", () => {
  it("awards Speed before special stats at the final modern EV point", () => {
    const target = trainee();
    target.evs.hp = 252;
    target.evs.attack = 252;
    target.evs.defense = 5;
    expect(
      recordBattleYield(target, source({ speed: 1, specialAttack: 1 }), 9),
    ).toBe(1);
    expect(target.evs.speed).toBe(1);
    expect(target.evs.specialAttack).toBe(0);
  });

  it("keeps the earlier 255 per-stat cap", () => {
    const target = trainee();
    target.evs.speed = 254;
    expect(recordBattleYield(target, source({ speed: 3 }), 4)).toBe(1);
    expect(target.evs.speed).toBe(255);
  });

  it("allows independent stat experience up to 65,535", () => {
    const target = trainee();
    target.evs.hp = 65530;
    target.evs.attack = 65535;
    expect(
      recordBattleYield(target, source({ hp: 10, attack: 20, special: 5 }), 2),
    ).toBe(10);
    expect(target.evs.hp).toBe(65535);
    expect(target.evs.attack).toBe(65535);
    expect(target.evs.special).toBe(5);
  });
});

describe("battle history", () => {
  it("awards each battle separately and undoes the entire batch at the total cap", () => {
    const history = new BattleHistory();
    const target = trainee();
    Object.assign(target.evs, { hp: 252, attack: 252, defense: 3 });
    const before = { ...target.evs };
    const mixed = source({ speed: 1, specialAttack: 1 });
    const preview = calculateBattleBatch(target, mixed, 9, 10);
    expect(preview.gained).toBe(3);
    expect(target.evs).toEqual(before);
    expect(history.record(target, mixed, 9, 10)).toBe(3);
    expect(target.evs).toEqual(preview.evs);
    expect(target.evs.speed).toBe(2);
    expect(target.evs.specialAttack).toBe(1);
    expect(history.record(target, mixed, 9)).toBe(0);
    expect(history.last(target)).toMatchObject({ gained: 3, count: 10 });
    history.undo(target);
    expect(target.evs).toEqual(before);
    expect(history.last(target)).toBeUndefined();
  });

  it("keeps independent histories across trainees and generations, even with the same id", () => {
    const history = new BattleHistory();
    const first = trainee();
    const second = trainee();
    history.record(first, source({ hp: 40, special: 80 }), 2, 999);
    history.record(second, source({ speed: 2 }), 4, 100);
    expect(first.evs.hp).toBe(39960);
    expect(first.evs.special).toBe(65535);
    history.clear(first);
    history.undo(first);
    expect(first.evs.special).toBe(65535);
    expect(second.evs.speed).toBe(200);
    history.undo(second);
    expect(second.evs.speed).toBe(0);
  });

  it("ignores invalid batch sizes and keeps the latest 50 undo steps", () => {
    const history = new BattleHistory();
    const target = trainee();
    const one = source({ speed: 1 });
    for (const count of [0, 1.5, -1, NaN, 1000])
      expect(history.record(target, one, 4, count)).toBe(0);
    for (let i = 0; i < 51; i++) history.record(target, one, 4);
    for (let i = 0; i < 51; i++) history.undo(target);
    expect(target.evs.speed).toBe(1);
  });
});

describe("training goals", () => {
  it("counts earlier gains and untargeted stats toward the total budget", () => {
    const target = trainee();
    target.goals = { speed: 252, attack: 250, hp: 4 };
    Object.assign(target.evs, { speed: 245, attack: 252, defense: 3 });
    expect(goalProgress(target, 9)).toEqual({
      total: 3,
      reached: 1,
      remaining: 11,
      shortfall: 1,
    });
    expect(battlesToGoal(target, source({ speed: 2 }), 9, "speed")).toBe(4);
    expect(
      battlesToGoal(target, source({ attack: 1 }), 9, "attack"),
    ).toBeNull();
    expect(battlesToGoal(target, source({ hp: 2 }), 9, "speed")).toBeNull();
  });

  it("respects stat order with only one EV left and never changes the trainee", () => {
    const target = trainee();
    Object.assign(target.evs, { hp: 252, attack: 252, defense: 5 });
    target.goals = { specialAttack: 1 };
    const mixed = source({ speed: 1, specialAttack: 1 });
    expect(battlesToGoal(target, mixed, 9, "specialAttack")).toBeNull();
    expect(
      battlesToGoal(target, source({ specialAttack: 1 }), 9, "specialAttack"),
    ).toBe(1);
    expect(target.evs.specialAttack).toBe(0);
    expect(target.evs.speed).toBe(0);
  });

  it("plans beyond one batch of stat experience and keeps goals after undo", () => {
    const target = trainee();
    target.goals = { special: 65535 };
    const history = new BattleHistory();
    const opponent = source({ special: 65 });
    expect(battlesToGoal(target, opponent, 2, "special")).toBe(1009);
    history.record(target, opponent, 2, 999);
    expect(battlesToGoal(target, opponent, 2, "special")).toBe(10);
    history.record(target, opponent, 2, 10);
    expect(goalProgress(target, 2)).toEqual({
      total: 1,
      reached: 1,
      remaining: 0,
      shortfall: 0,
    });
    history.undo(target);
    expect(goalProgress(target, 2)).toEqual({
      total: 1,
      reached: 0,
      remaining: 600,
      shortfall: 0,
    });
  });
});
