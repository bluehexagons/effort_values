import type { App } from "./app.ts";
import { byId, setInput } from "./dom.ts";
import { renderTracker, statLabel } from "./render.ts";
import { drawScene } from "./scene.ts";
import { searchResults } from "./search.ts";
import { showResults } from "./result-list.ts";
import { renderTeamStrip } from "./team.ts";
import { statLabels, statsForGeneration, type AppState } from "./types.ts";

export const activeFilters = (state: AppState) =>
  statsForGeneration(state.generation).filter(
    (stat) =>
      state.filterEnabled && state.filters[stat] && state.filters[stat] !== "*",
  );

export const syncControls = (app: App): void => {
  const state = app.state;
  const stats = statsForGeneration(state.generation);
  setInput("search", state.query);
  setInput("generation", String(state.generation));
  byId("generation-label").innerHTML =
    `<span class="gen-long">Generation</span><span class="gen-short">Gen</span> ${["I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX"][state.generation - 1]}`;
  byId("tracker-heading").textContent =
    state.generation <= 2 ? "Stat tracker" : "EV tracker";
  byId("yield-label").textContent =
    state.generation <= 2 ? "Stat experience" : "EVs per battle";
  byId("stat-filters").innerHTML =
    '<button class="stat-filter" data-stat="">All</button>' +
    stats
      .map(
        (stat) =>
          `<button class="stat-filter ${stat}" data-stat="${stat}">${statLabel(stat)}<span class="value"></span></button>`,
      )
      .join("");
  byId("result-sort").innerHTML =
    '<option value="dex">Dex #</option><option value="name">Name</option>' +
    stats
      .map((stat) => `<option value="${stat}">${statLabels[stat]}</option>`)
      .join("");
  setInput("result-sort", state.sortKey);
  renderResults(app);
  renderTraining(app);
};

export const revealActiveTrainee = (previousOffset?: number): void => {
  const strip = byId("evtracker").querySelector<HTMLElement>(".teammates");
  const selected = strip?.querySelector<HTMLButtonElement>(
    '[aria-pressed="true"]',
  );
  if (!strip || !selected) return;
  // Scroll only the strip, keeping the Pokédex and other visible teammates in place.
  const left = selected.offsetLeft;
  const right = left + selected.offsetWidth;
  const offset = previousOffset ?? strip.scrollLeft;
  strip.scrollLeft = Math.max(
    right - strip.clientWidth,
    Math.min(offset, left),
  );
};

export const renderTraining = (app: App): void => {
  const trainee = app.selectedTrainee();
  const last = trainee && app.history.last(trainee);
  const container = byId("evtracker");
  const offset = container.querySelector(".teammates")?.scrollLeft;
  const focus = document.activeElement;
  const action =
    focus instanceof HTMLElement && container.contains(focus)
      ? focus.dataset.action
      : undefined;
  container.innerHTML = renderTracker(
    trainee,
    app.state.generation,
    last
      ? `${last.source}${last.count > 1 ? ` × ${last.count}` : ""} (+${last.gained.toLocaleString("en-US")})`
      : "",
    renderTeamStrip(app.state, app.pokemon),
  );
  revealActiveTrainee(offset);
  const scene = container.querySelector("canvas")?.getContext("2d");
  if (scene) void drawScene(scene, trainee, app.pokemon);
  container.classList.toggle("empty-tracker", !trainee);
  container
    .querySelector(".expand")
    ?.setAttribute(
      "aria-expanded",
      String(container.classList.contains("expanded")),
    );
  if (action) {
    const selector =
      action === "switch"
        ? '.teammates [aria-pressed="true"]'
        : `[data-action="${action}"]:enabled`;
    const target =
      container.querySelector<HTMLButtonElement>(selector) ??
      container.querySelector<HTMLButtonElement>(
        ".trainee-name, [data-action=add-trainee]",
      );
    target?.focus({ preventScroll: true });
  }
};

const updateFilters = (state: AppState): void => {
  const active = activeFilters(state);
  const count = byId("filter-count");
  count.hidden =
    active.length === 0 && state.matchAnywhere && !state.showNonMatches;
  count.textContent = String(
    active.length + Number(!state.matchAnywhere) + Number(state.showNonMatches),
  );
  for (const button of byId("stat-filters").querySelectorAll("button")) {
    const stat = button.dataset.stat as keyof typeof state.filters;
    const selected = stat ? active.includes(stat) : !active.length;
    button.setAttribute("aria-pressed", String(selected));
    const value = button.querySelector(".value");
    if (value)
      value.textContent =
        selected && state.filters[stat] !== "1+" ? state.filters[stat] : "";
  }
};

export const updateSaved = (app: App): void => {
  byId("saved-count").textContent = String(app.state.quickReference.length);
  byId("saved").setAttribute("aria-pressed", String(app.savedOnly));
  byId("clear-saved").hidden =
    !app.savedOnly || !app.state.quickReference.length;
};

export const renderResults = (app: App, keepPosition = false): void => {
  const state = app.state;
  updateSaved(app);
  updateFilters(state);
  const sort = byId<HTMLSelectElement>("result-sort");
  byId("sort-label").textContent = sort.selectedOptions[0]?.textContent ?? "";
  const direction = byId("reverse-sort");
  direction.classList.toggle("descending", state.sortDescending);
  direction.title = state.sortDescending ? "Sort ascending" : "Sort descending";
  direction.setAttribute("aria-label", direction.title);
  app.results = searchResults(app.pokemon, state, app.savedOnly);
  showResults(app, keepPosition);
};
