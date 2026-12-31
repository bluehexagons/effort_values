import type { App } from "./app.ts";
import { byId, closeDialog, openDialog } from "./dom.ts";
import { icon } from "./icons.ts";
import {
  escapeHtml,
  identity,
  statLabel,
  traineeName,
  traineeSprite,
} from "./render.ts";
import { matchesName } from "./search.ts";
import { moveTrainee, removeTrainee, renderTeamRows } from "./team.ts";
import { goalProgress, totalStats } from "./training.ts";
import {
  emptyEvs,
  MAX_TRAINEES,
  statCap,
  statsForGeneration,
  totalCap,
  type Pokemon,
  type Trainee,
} from "./types.ts";
import { renderTraining } from "./view.ts";

export const updateTeam = (app: App): void => {
  app.hideStatus();
  renderTraining(app);
  app.persist();
};

export const editGoals = (app: App, trainee: Trainee): void => {
  const { generation } = app.state;
  const stats = statsForGeneration(generation);
  const cap = statCap(generation);
  const limit = totalCap(generation);
  openDialog(
    "Training goals",
    `<form id="goal-form">
    <p>Set targets for <b>${traineeName(trainee)}</b>. Leave unused stats blank. You can still earn points past a goal.</p>
    <div class="goal-grid">
      <span>Stat</span><span id="current-label">Current</span><span>Goal</span><span id="left-label">Left</span>
      ${stats
        .map(
          (stat) => `<label for="goal-${stat}">${statLabel(stat)}</label>
        <span id="current-${stat}">${trainee.evs[stat].toLocaleString("en-US")}</span>
        <input id="goal-${stat}" aria-describedby="current-label current-${stat} left-label left-${stat}" type="number" min="1" max="${cap}" inputmode="numeric" placeholder="—" value="${trainee.goals?.[stat] ?? ""}">
        <span id="left-${stat}"></span>`,
        )
        .join("")}
    </div>
    <p id="goal-budget" role="status"></p>
    <div class="form-actions">
      <button type="button" class="plain" id="clear-goals">Clear goals</button>
      <button type="submit" class="primary">Save goals</button>
    </div>
  </form>`,
  );
  const form = byId<HTMLFormElement>("goal-form");
  const budget = byId("goal-budget");
  const inputs = stats.map((stat) => ({
    stat,
    input: byId<HTMLInputElement>(`goal-${stat}`),
  }));
  const review = () => {
    const goals: NonNullable<Trainee["goals"]> = {};
    for (const { stat, input } of inputs) {
      const target = input.valueAsNumber;
      if (input.validity.valid && target) goals[stat] = target;
      const left = byId(`left-${stat}`);
      left.textContent = goals[stat]
        ? Math.max(0, target - trainee.evs[stat]).toLocaleString("en-US")
        : "—";
    }
    const { total, remaining, shortfall } = goalProgress(
      { ...trainee, goals },
      generation,
    );
    budget.classList.toggle("warning", shortfall > 0);
    budget.textContent = shortfall
      ? `Reduce goals by ${shortfall} EV${shortfall === 1 ? "" : "s"} to fit the ${limit} EV limit with current totals.`
      : limit
        ? `${totalStats(trainee, generation) + remaining} / ${limit} EVs including current totals · ${cap} per stat`
        : `${cap.toLocaleString("en-US")} stat experience per stat`;
    return { goals, total, shortfall };
  };
  review();
  form.addEventListener("input", review);
  byId("clear-goals").addEventListener("click", () => {
    for (const { input } of inputs) input.value = "";
    review();
  });
  form.addEventListener("submit", (event) => {
    event.preventDefault();
    const { goals, total, shortfall } = review();
    if (shortfall) {
      inputs
        .find(({ stat, input }) => input.valueAsNumber > trainee.evs[stat])
        ?.input.focus();
      return;
    }
    if (total) trainee.goals = goals;
    else delete trainee.goals;
    closeDialog();
    updateTeam(app);
    app.status(total ? "Training goals saved" : "Training goals cleared");
  });
};

interface TraineeForm {
  trainee?: Trainee;
  species?: Pokemon;
  backToTeam?: () => void;
  pending?: { entry: Pokemon; count: number; apply: () => void };
}

export const editTrainee = (
  app: App,
  { trainee, species, pending, backToTeam }: TraineeForm = {},
): void => {
  const state = app.state;
  if (!trainee && state.trainees.length >= MAX_TRAINEES) {
    closeDialog();
    app.status(`You can track up to ${MAX_TRAINEES} trainees per generation`);
    return;
  }
  const selected = trainee ? traineeSprite(trainee, app.pokemon) : species;
  const initialNickname =
    trainee && trainee.name !== selected?.name ? trainee.name : "";
  const stats = statsForGeneration(state.generation);
  const cap = statCap(state.generation);
  const limit = totalCap(state.generation);
  const title = trainee ? "Edit trainee" : "Add trainee";
  openDialog(
    title,
    `<form id="trainee-form">
    ${backToTeam ? `<button class="plain text-action" type="button" id="back-team">${icon("left")}Back to team</button>` : ""}
    <p id="added-trainee" role="status"></p>
    ${pending ? `<p>Your new trainee will earn points for ${pending.count} ${pending.count === 1 ? "win" : "wins"} against <b>${escapeHtml(pending.entry.name)}</b>.</p>` : ""}
    <label>Pokémon<input type="search" id="species" placeholder="Search by name or number" autocomplete="off" maxlength="80" value="${escapeHtml(selected?.name ?? "")}" autofocus></label>
    <div id="choices"></div>
    <label>Nickname (optional)<input id="nickname" maxlength="40" value="${escapeHtml(initialNickname)}" placeholder="Defaults to species name"></label>
    <div class="limits"><strong>${limit ? "Effort values" : "Stat experience"}</strong> <span>${cap.toLocaleString("en-US")} per stat${limit ? ", 510 total" : ""}</span></div>
    <div class="fields">${stats
      .map(
        (stat) =>
          `<label>${statLabel(stat)}<input type="number" inputmode="numeric" min="0" max="${cap}" id="edit-${stat}" value="${trainee?.evs[stat] ?? 0}"></label>`,
      )
      .join("")}</div>
    <div id="form-error" role="alert"></div>
    <div class="form-actions">
      ${trainee ? `<button type="button" id="remove-trainee" class="plain danger">${icon("trash")}Remove</button>` : ""}
      <button class="primary" type="submit">${trainee ? "Save changes" : "Add trainee"}</button>
      ${!trainee && !pending && state.trainees.length < MAX_TRAINEES - 1 ? '<button class="outline text-action" type="submit" id="add-another">Add &amp; continue</button>' : ""}
    </div>
  </form>`,
  );
  if (backToTeam) byId("back-team").addEventListener("click", backToTeam);
  const input = byId<HTMLInputElement>("species");
  const nicknameInput = byId<HTMLInputElement>("nickname");
  const choices = byId("choices");
  const error = byId("form-error");
  const form = byId<HTMLFormElement>("trainee-form");
  input.select();
  input.addEventListener("input", () => {
    const query = input.value.trim();
    const results = query
      ? app.pokemon.filter((entry) => matchesName(entry, query)).slice(0, 5)
      : [];
    choices.innerHTML = results
      .map(
        (entry) =>
          `<button type="button" class="plain identity" data-species="${entry.id}">${identity(entry)}</button>`,
      )
      .join("");
  });
  choices.addEventListener("click", (event) => {
    if (!(event.target instanceof Element)) return;
    const id = event.target.closest("button")?.dataset.species;
    const match = id && app.pokemonById(id);
    if (!match) return;
    input.value = match.name;
    choices.innerHTML = "";
    nicknameInput.focus();
  });
  form.addEventListener("input", () => {
    error.textContent = "";
  });
  form.addEventListener("submit", (event) => {
    event.preventDefault();
    const query = input.value.trim();
    const nickname = nicknameInput.value.trim().replaceAll(/[\\/]/g, "");
    const matches = query
      ? app.pokemon.filter((entry) => matchesName(entry, query))
      : [];
    const chosen =
      matches.find(
        (entry) => entry.name.toLowerCase() === query.toLowerCase(),
      ) ?? (matches.length === 1 ? matches[0] : undefined);
    if (!chosen && (query || !nickname)) {
      error.textContent =
        "Choose a Pokémon from this generation or leave it blank and enter a nickname.";
      input.focus();
      return;
    }
    const evs = emptyEvs();
    for (const stat of stats)
      evs[stat] = byId<HTMLInputElement>(`edit-${stat}`).valueAsNumber || 0;
    const next: Trainee = {
      id: trainee?.id ?? crypto.randomUUID(),
      name: nickname || chosen?.name || "",
      ...(chosen ? { speciesId: chosen.id } : {}),
      evs,
    };
    if (limit && totalStats(next, state.generation) > limit) {
      error.textContent = `The total is ${totalStats(next, state.generation)} EVs. Reduce it to ${limit} or less.`;
      return;
    }
    if (trainee) {
      if (stats.some((stat) => evs[stat] !== trainee.evs[stat]))
        app.history.clear(trainee);
      delete trainee.speciesId;
      Object.assign(trainee, next);
    } else {
      state.trainees.push(next);
      state.selectedTraineeId = next.id;
    }
    if (event.submitter?.id === "add-another") {
      updateTeam(app);
      form.reset();
      input.value = "";
      choices.replaceChildren();
      byId("added-trainee").textContent =
        `${next.name} added. ${state.trainees.length} on your team.`;
      if (state.trainees.length >= MAX_TRAINEES - 1) event.submitter.remove();
      input.focus();
      byId("dialog").scrollTop = 0;
      return;
    }
    if (!backToTeam) closeDialog();
    updateTeam(app);
    backToTeam?.();
    pending?.apply();
  });

  if (trainee)
    byId("remove-trainee").addEventListener("click", () => {
      if (
        !window.confirm(
          `Remove ${trainee.name || "this trainee"} and their progress?`,
        )
      )
        return;
      removeTrainee(state, trainee);
      const returnToTeam = state.trainees.length && backToTeam;
      if (!returnToTeam) closeDialog();
      updateTeam(app);
      if (returnToTeam) returnToTeam();
    });
};

export const chooseTrainee = (
  app: App,
  query = "",
  previous?: Trainee,
): void => {
  const state = app.state;
  const team = state.trainees;
  openDialog(
    `Your team (${team.length})`,
    `<div class="team-tools">
      <input type="search" id="team-search" placeholder="Search team" aria-label="Search team by nickname, species or Pokédex number" autocomplete="off" maxlength="80" value="${escapeHtml(query)}">
      ${team.length < MAX_TRAINEES ? `<button class="outline text-action" id="team-add">${icon("plus")}Add trainee</button>` : `<p>Team full</p>`}
    </div>
    <div class="team"></div>`,
  );
  const search = byId<HTMLInputElement>("team-search");
  const list = byId("dialog").querySelector<HTMLElement>(".team")!;
  const refresh = () => {
    list.innerHTML = renderTeamRows(state, app.pokemon, search.value);
  };
  const focusRow = (trainee: Trainee, selector: string) => {
    const row = list.querySelector(
      `[data-trainee="${CSS.escape(trainee.id)}"]`,
    );
    const button = row?.querySelector<HTMLButtonElement>(selector);
    (button && !button.disabled
      ? button
      : (row?.querySelector<HTMLButtonElement>(".pick") ?? search)
    )?.focus();
  };
  refresh();
  if (previous) focusRow(previous, ".edit");
  else {
    list
      .querySelector('[aria-pressed="true"]')
      ?.scrollIntoView({ block: "nearest" });
  }
  search.addEventListener("input", refresh);
  byId("dialog")
    .querySelector("#team-add")
    ?.addEventListener("click", () =>
      editTrainee(app, { backToTeam: () => chooseTrainee(app) }),
    );
  list.addEventListener("click", (event) => {
    if (!(event.target instanceof Element)) return;
    const button = event.target.closest("button");
    const id = button?.closest<HTMLElement>(".team-row")?.dataset.trainee;
    const trainee = team.find((member) => member.id === id);
    if (!button || !trainee) return;
    if (button.classList.contains("pick")) {
      state.selectedTraineeId = trainee.id;
      closeDialog();
      updateTeam(app);
    } else if (button.classList.contains("edit")) {
      editTrainee(app, {
        trainee,
        backToTeam: () => chooseTrainee(app, search.value, trainee),
      });
    } else {
      const up = button.classList.contains("move-up");
      moveTrainee(state, trainee, up ? -1 : 1);
      updateTeam(app);
      refresh();
      focusRow(trainee, up ? ".move-up" : ".move-down");
    }
  });
};
