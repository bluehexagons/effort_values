import { describe, expect, it } from "vitest";
import {
  renderBattlePreview,
  renderBrowser,
  renderDetails,
  renderGoalPlan,
  renderResult,
  renderTracker,
  traineeSprite,
} from "./render.ts";
import { emptyEvs, type Pokemon } from "./types.ts";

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

describe("result rendering", () => {
  it("uses the pinned sprite sheet for the species", () => {
    const result = renderResult(pikachu, 4, false, true);
    expect(result).toContain("sprites/gen1.png");
    expect(result).toContain('style="left:-320px;top:-40px"');
  });

  it("uses the same species sprite for different forms", () => {
    const result = renderResult(
      { ...pikachu, id: "025-costume", name: "Pikachu (Costume)" },
      4,
      false,
      true,
    );
    expect(result).toContain("sprites/gen1.png");
  });

  it("shows a later-generation sprite", () => {
    const result = renderResult(
      { ...pikachu, id: "1000", dex: "1000", name: "Gholdengo" },
      9,
      false,
      true,
    );
    expect(result).toContain("sprites/gen9.png");
  });

  it("shows a fallback for unknown numbers", () => {
    const result = renderResult(
      { ...pikachu, id: "9999", dex: "9999" },
      9,
      false,
      true,
    );
    expect(result).toContain('class="sprite-wrap no-sprite"');
  });

  it("lets a player log a battle without prior setup", () => {
    const html = renderResult(pikachu, 4, false, false);
    expect(html).toContain('aria-label="Log 1 win against Pikachu"');
    expect(html).not.toContain("disabled");
    expect(html).toContain("+2 Speed");
  });

  it("shows saved status as a reversible toggle", () => {
    expect(renderResult(pikachu, 4, false, true)).toContain(
      'aria-pressed="true" aria-label="Save Pikachu"',
    );
    expect(renderResult(pikachu, 4, false, false)).toContain(
      'aria-pressed="false" aria-label="Save Pikachu"',
    );
  });

  it("announces dimmed results as outside the filters", () => {
    expect(renderResult(pikachu, 9, true, false)).toContain(
      'aria-label="Pikachu #025, outside filters"',
    );
  });
});

describe("Pokédex details", () => {
  it("only offers directional controls when another result exists", () => {
    const browser = renderBrowser(true);
    expect(browser).toContain('aria-label="Previous Pokémon"');
    expect(browser).toContain('aria-label="Next Pokémon"');
    expect(renderBrowser(false)).not.toContain("aria-keyshortcuts");
  });

  it("offers the team in order with the active member selected for battles", () => {
    const one = { id: "first", name: "Pikachu", evs: emptyEvs() };
    const two = {
      id: "second",
      name: "Zap <2>",
      speciesId: pikachu.id,
      evs: emptyEvs(),
    };
    const html = renderBrowser(false, two, [one, two], [pikachu]);
    expect(html).toContain('<option value="first">1. Pikachu</option>');
    expect(html).toContain(
      '<option value="second" selected>2. Zap &lt;2&gt; (Pikachu)</option>',
    );
    expect(renderBrowser(false, one, [one])).not.toContain("battle-trainee");
    expect(html).toMatch(/id="battle-preview"[\s\S]*id="log-battle"/);
    expect(renderBrowser(false)).toContain("Add a trainee to log battles");
  });

  it("shows the current yield model and marks results outside the filters", () => {
    const modern = renderDetails(pikachu, 9);
    expect(modern).toContain("2 EVs per battle");
    expect(modern).toContain("#025");
    expect(modern).not.toContain("Outside filters");
    const legacy = renderDetails(pikachu, 1, true);
    expect(legacy).toContain("Stat experience per battle");
    expect(legacy).toContain("Outside filters");
  });

  it("identifies the artwork when a form uses the species sprite", () => {
    const form = { ...pikachu, id: "025-costume", name: "Pikachu (Costume)" };
    expect(renderDetails(form, 9)).toContain("Species sprite shown");
    expect(renderDetails(pikachu, 9)).not.toContain("Species sprite shown");
  });
});

describe("battle preview", () => {
  it("suggests a batch without hiding overshoot or an impossible remaining spread", () => {
    const target = {
      id: "one",
      name: "One",
      evs: { ...emptyEvs(), speed: 245 },
      goals: { speed: 252, attack: 252, hp: 6 },
    };
    expect(renderGoalPlan(pikachu, 4, target)).toContain("Use 4 battles");
    const preview = renderBattlePreview(pikachu, 4, target, 4);
    expect(preview.html).toContain("1 over goal");
    expect(preview.html).toContain("exceed the EV limit by 1");
    expect(preview.canLog).toBe(true);
    expect(renderBattlePreview(pikachu, 9, target, 4).html).toContain(
      "Goal met",
    );
    expect(renderBattlePreview(pikachu, 9, target, 3).html).toContain("1 left");
  });

  it("groups equivalent long batches and omits goals the opponent cannot train", () => {
    const target = {
      id: "one",
      name: "One",
      evs: emptyEvs(),
      goals: { speed: 65535, attack: 65535, hp: 100 },
    };
    const source = {
      ...pikachu,
      evs: { ...emptyEvs(), speed: 45, attack: 49 },
    };
    const plan = renderGoalPlan(source, 2, target);
    expect(plan.match(/Use 999 battles/g)).toHaveLength(1);
    expect(plan).toContain("1,457 battles");
    expect(plan).toContain("1,338 battles");
    expect(plan).not.toContain("HP");
  });

  it("does not suggest a mixed yield that cannot reach the target", () => {
    const target = {
      id: "one",
      name: "One",
      evs: { ...emptyEvs(), hp: 252, attack: 252, defense: 5 },
      goals: { specialAttack: 1 },
    };
    const mixed = {
      ...pikachu,
      evs: { ...emptyEvs(), speed: 1, specialAttack: 1 },
    };
    const plan = renderGoalPlan(mixed, 9, target);
    expect(plan).toContain("Blocked by EV cap");
    expect(plan).not.toContain("data-count");
  });

  it("explains why a batch would award no points", () => {
    const target = {
      id: "one",
      name: "One",
      evs: { ...emptyEvs(), hp: 252, attack: 252, speed: 6 },
    };
    expect(renderBattlePreview(pikachu, 9, target, 2)).toMatchObject({
      canLog: false,
      html: expect.stringContaining("510 EV limit"),
    });
  });

  it("shows partial stat experience gains without an overall cap", () => {
    const target = {
      id: "one",
      name: "One",
      evs: { ...emptyEvs(), hp: 65_535, speed: 65_532 },
    };
    const { html, canLog } = renderBattlePreview(pikachu, 1, target, 2);
    expect(canLog).toBe(true);
    expect(html).toContain("Stat experience gain");
    expect(html).toContain("+3 Speed");
    expect(html).toContain("Limited by training caps");
  });
});

describe("active trainee", () => {
  it("matches a legacy name, but keeps a chosen species after a nickname change", () => {
    const trainee = { id: "one", name: "PIKACHU", evs: emptyEvs() };
    expect(traineeSprite(trainee, [pikachu])).toBe(pikachu);
    expect(
      traineeSprite({ ...trainee, name: "Sparky", speciesId: pikachu.id }, [
        pikachu,
      ]),
    ).toBe(pikachu);
  });

  it("puts the most recent battle by Undo once training starts", () => {
    const trainee = { id: "one", name: "Pikachu", evs: emptyEvs() };
    expect(renderTracker(trainee, 9, "")).toContain("log multiple wins");
    const html = renderTracker(trainee, 9, "Ivysaur × 2 (+4)");
    expect(html).not.toContain("log multiple wins");
    expect(html).toMatch(/Ivysaur × 2 \(\+4\)[\s\S]*data-action="undo"/);
  });

  it("shows reached goals and warns when other EVs leave too little room", () => {
    const target = {
      id: "one",
      name: "One",
      evs: { ...emptyEvs(), hp: 252, defense: 7 },
      goals: { hp: 252, attack: 252 },
    };
    const html = renderTracker(target, 9, "");
    expect(html).toContain("1 of 2 goals met");
    expect(html).toContain("1 EV over budget");
    expect(html).toContain("goal-value reached");
    expect(renderTracker({ ...target, goals: {} }, 9, "")).not.toContain(
      "goal-summary",
    );
  });

  it("escapes nicknames and displays progress using the generation's stat model", () => {
    const trainee = {
      id: "one",
      name: "<b>Team</b>",
      evs: { ...emptyEvs(), speed: 123 },
    };
    const current = renderTracker(trainee, 9, "");
    expect(current).toContain('<canvas width="132" height="64"></canvas>');
    expect(current).toContain("&lt;b&gt;Team&lt;/b&gt;");
    expect(current).toContain("123</strong> / 510");
    expect(current).toContain('class="track overall"');
    const legacy = renderTracker(trainee, 2, "");
    expect(legacy).toContain("65,535");
    expect(legacy).toContain("Special");
    expect(legacy).not.toContain("Sp. Atk");
    expect(legacy).not.toContain("510");
  });
});
