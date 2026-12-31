import { icon } from "./icons.ts";
import {
  escapeHtml,
  goalSummary,
  sprite,
  teamLabel,
  traineeName,
  traineeSprite,
} from "./render.ts";
import { matchesName } from "./search.ts";
import { goalProgress, totalStats } from "./training.ts";
import {
  type AppState,
  type Pokemon,
  statLabels,
  statsForGeneration,
  totalCap,
  type Trainee,
} from "./types.ts";

export const moveTrainee = (
  state: AppState,
  trainee: Trainee,
  step: -1 | 1,
): void => {
  const team = state.trainees;
  const from = team.indexOf(trainee);
  const to = from + step;
  if (from < 0 || !team[to]) return;
  team.splice(from, 1);
  team.splice(to, 0, trainee);
};

export const removeTrainee = (state: AppState, trainee: Trainee): void => {
  const team = state.trainees;
  const index = team.indexOf(trainee);
  if (index < 0) return;
  team.splice(index, 1);
  if (state.selectedTraineeId === trainee.id)
    state.selectedTraineeId = (team[index] ?? team[index - 1])?.id ?? null;
};

export const renderTeamStrip = (
  state: AppState,
  pokemon: readonly Pokemon[],
): string => {
  const { trainees, selectedTraineeId } = state;
  if (trainees.length < 2) return "";
  return `<div class="team-strip">
    <div class="teammates" role="group" aria-label="Switch trainee">
      ${trainees
        .map((trainee, index) => {
          const species = traineeSprite(trainee, pokemon);
          const active = trainee.id === selectedTraineeId;
          const label = teamLabel(trainee, index, species);
          return `<button class="plain" data-action="switch" data-trainee="${escapeHtml(trainee.id)}" aria-pressed="${active}" tabindex="${active ? 0 : -1}" title="${label}" aria-label="${label}">${sprite(species)}</button>`;
        })
        .join("")}
    </div>
    <button class="plain text-action" data-action="manage-team" aria-haspopup="dialog">Team ${trainees.length}${icon("right")}</button>
  </div>`;
};

export const renderTeamRows = (
  state: AppState,
  pokemon: readonly Pokemon[],
  search: string,
): string => {
  const { generation, trainees, selectedTraineeId } = state;
  const stats = statsForGeneration(generation);
  const limit = totalCap(generation);
  const query = search.trim();
  return (
    trainees
      .map((trainee, index) => {
        const species = traineeSprite(trainee, pokemon);
        if (
          query &&
          !trainee.name.toLowerCase().includes(query.toLowerCase()) &&
          !(species && matchesName(species, query))
        )
          return "";
        const name = traineeName(trainee);
        const active = trainee.id === selectedTraineeId;
        const total = totalStats(trainee, generation).toLocaleString("en-US");
        const progress = goalProgress(trainee, generation);
        const summary = limit
          ? `${total} / ${limit} EVs`
          : `${total} stat experience`;
        return `<div class="team-row" data-trainee="${escapeHtml(trainee.id)}">
      <button class="plain pick" aria-pressed="${active}" title="Train ${name}">
        ${sprite(species)}
        <span class="name">${name}${active ? icon("check") : ""}
          ${species && species.name !== trainee.name ? `<small>${escapeHtml(species.name)}</small>` : ""}
          <small>${summary}</small>
          ${progress.total ? `<small class="text-action">${goalSummary(progress)}</small>` : ""}
        </span>
        <span class="team-stats">${stats
          .map((stat) => {
            const value = trainee.evs[stat].toLocaleString("en-US");
            return `<span class="stat ${stat}" title="${statLabels[stat]}"><span class="stat-name">${statLabels[stat]}</span>${icon(stat)}${value}</span>`;
          })
          .join("")}</span>
      </button>
      <div class="team-actions">
        ${
          query || trainees.length < 2
            ? ""
            : `<button class="plain move-up" title="Move up" aria-label="Move ${name} up" ${index === 0 ? "disabled" : ""}>${icon("down")}</button>
        <button class="plain move-down" title="Move down" aria-label="Move ${name} down" ${index === trainees.length - 1 ? "disabled" : ""}>${icon("down")}</button>`
        }
        <button class="plain edit" title="Edit trainee" aria-label="Edit ${name}">${icon("edit")}</button>
      </div>
    </div>`;
      })
      .join("") ||
    '<p class="empty" role="status">No matching trainees. Try another name or number.</p>'
  );
};
