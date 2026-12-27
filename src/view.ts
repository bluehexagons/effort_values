import type { App } from "./app.ts";
import { byId, setInput } from "./dom.ts";
import { icon } from "./icons.ts";
import { renderResult, renderTracker, statLabel } from "./render.ts";
import { drawScene } from "./scene.ts";
import { matchesPokemon, sortPokemon } from "./search.ts";
import { statLabels, statsForGeneration, type AppState } from "./types.ts";

const PAGE_SIZE = 24;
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
    state.generation <= 2 ? "Stat experience" : "EV yield";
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

export const renderTraining = (app: App): void => {
  const trainee = app.selectedTrainee();
  const last = trainee && app.history.last(trainee);
  const container = byId("evtracker");
  const focus = document.activeElement;
  const action =
    focus instanceof HTMLElement && container.contains(focus)
      ? focus.dataset.action
      : undefined;
  container.innerHTML = renderTracker(
    trainee,
    app.state.generation,
    last
      ? `${last.source}${last.count > 1 ? ` × ${last.count}` : ""} (+${last.gained})`
      : "",
  );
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
    const target =
      container.querySelector<HTMLButtonElement>(
        `[data-action="${action}"]:enabled`,
      ) ?? container.querySelector<HTMLButtonElement>("button");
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

export const renderResults = (app: App): void => {
  const state = app.state;
  updateSaved(app);
  updateFilters(state);
  const sort = byId<HTMLSelectElement>("result-sort");
  byId("sort-label").textContent = sort.selectedOptions[0]?.textContent ?? "";
  const direction = byId("reverse-sort");
  direction.classList.toggle("descending", state.sortDescending);
  direction.title = state.sortDescending ? "Sort ascending" : "Sort descending";
  direction.setAttribute("aria-label", direction.title);
  const saved = new Set(state.quickReference);
  const source = app.savedOnly
    ? app.pokemon.filter((entry) => saved.has(entry.id))
    : app.pokemon;
  const matching = source.filter((entry) => matchesPokemon(entry, state));
  const items = sortPokemon(matching, state);
  if (state.showNonMatches) {
    const matched = new Set(matching);
    items.push(
      ...sortPokemon(
        source.filter((entry) => !matched.has(entry)),
        state,
      ),
    );
  }
  const pages = Math.ceil(items.length / PAGE_SIZE);
  app.page = Math.max(0, Math.min(app.page, pages - 1));
  const start = app.page * PAGE_SIZE;
  byId("count").textContent =
    `${matching.length.toLocaleString("en-US")} Pokémon`;
  const emptySaved = app.savedOnly && !saved.size;
  byId("result-list").innerHTML = items.length
    ? items
        .slice(start, start + PAGE_SIZE)
        .map((entry, index) =>
          renderResult(
            entry,
            state.generation,
            start + index >= matching.length,
            saved.has(entry.id),
          ),
        )
        .join("")
    : `<div class="empty"><strong>${emptySaved ? "No saved Pokémon yet" : "No matching Pokémon"}</strong>
      ${emptySaved ? "Use the star next to a Pokémon to save it here." : "Try a different name or stat."}
      <button class="outline" data-action="clear-search">${emptySaved ? "Browse Pokédex" : "Clear search and filters"}</button></div>`;
  byId("pagination").innerHTML =
    pages > 1
      ? `<button class="outline" data-action="previous" ${app.page === 0 ? "disabled" : ""}>${icon("left")}Previous</button>
    <span>${app.page + 1} / ${pages}</span>
    <button class="outline" data-action="next" ${app.page === pages - 1 ? "disabled" : ""}>Next${icon("right")}</button>`
      : "";
};
