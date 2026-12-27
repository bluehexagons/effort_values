import type { App } from "./app.ts";
import { byId, closeDialog, openDialog } from "./dom.ts";
import { icon } from "./icons.ts";
import {
  escapeHtml,
  identity,
  sprite,
  statLabel,
  traineeName,
  traineeSprite,
} from "./render.ts";
import { matchesName } from "./search.ts";
import { totalStats } from "./training.ts";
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

interface TraineeForm {
  trainee?: Trainee;
  species?: Pokemon;
  pending?: { entry: Pokemon; count: number; apply: () => void };
}

export const editTrainee = (
  app: App,
  { trainee, species, pending }: TraineeForm = {},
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
    ${pending ? `<p>Your new trainee will receive the yield from ${escapeHtml(pending.entry.name)} × ${pending.count}.</p>` : ""}
    <label>Pokémon<input type="search" id="species" placeholder="Search name or number" autocomplete="off" maxlength="80" value="${escapeHtml(selected?.name ?? "")}" autofocus></label>
    <div id="choices"></div>
    <label>Nickname (optional)<input id="nickname" maxlength="40" value="${escapeHtml(initialNickname)}" placeholder="Use Pokémon name"></label>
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
    </div>
  </form>`,
  );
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
    } else state.trainees.push(next);
    state.selectedTraineeId = next.id;
    closeDialog();
    updateTeam(app);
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
      state.trainees = state.trainees.filter((entry) => entry !== trainee);
      state.selectedTraineeId = state.trainees[0]?.id ?? null;
      closeDialog();
      updateTeam(app);
    });
};

export const chooseTrainee = (app: App): void => {
  const state = app.state;
  openDialog(
    "Choose trainee",
    `<div class="team">
    ${state.trainees
      .map(
        (
          trainee,
        ) => `<button class="plain identity" data-trainee="${escapeHtml(trainee.id)}" aria-pressed="${trainee.id === state.selectedTraineeId}">
      ${sprite(traineeSprite(trainee, app.pokemon))}
      <span class="name">${traineeName(trainee)}<small>${totalStats(trainee, state.generation).toLocaleString("en-US")} ${state.generation <= 2 ? "stat experience" : "/ 510 EVs"}</small></span>
      ${trainee.id === state.selectedTraineeId ? icon("check") : ""}
    </button>`,
      )
      .join("")}
  </div><button class="outline" data-action="add-trainee">${icon("plus")}Add trainee</button>`,
  );
  for (const button of byId("dialog").querySelectorAll<HTMLButtonElement>(
    "[data-trainee]",
  )) {
    button.addEventListener("click", () => {
      state.selectedTraineeId = button.dataset.trainee ?? null;
      closeDialog();
      updateTeam(app);
    });
  }
};
