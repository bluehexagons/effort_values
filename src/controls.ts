import type { App } from "./app.ts";
import { byId, closeDialog, openDialog, setInput } from "./dom.ts";
import { generationNote } from "./generation.ts";
import { escapeHtml, statLabel } from "./render.ts";
import { focusResult } from "./result-list.ts";
import { filterPattern } from "./state-validation.ts";
import { clearStoredState, encodeState } from "./storage.ts";
import { resetTheme } from "./theme.ts";
import {
  defaultState,
  emptyFilters,
  statsForGeneration,
  type Generation,
  type SortKey,
  type StatKey,
} from "./types.ts";
import { activeFilters, renderResults, syncControls } from "./view.ts";

const showFilters = (app: App, refresh: () => void): void => {
  const state = app.state;
  const stats = statsForGeneration(state.generation);
  openDialog(
    "Filters",
    `<form id="filter-form">
    <p>Set the points you want per battle. Enter <b>2</b> for exactly 2, <b>2+</b> for at least 2 or <b>1-</b> for at most 1.</p>
    <div class="fields">${stats
      .map(
        (stat) =>
          `<label>${statLabel(stat)}<input id="filter-${stat}" maxlength="8" placeholder="Any" value="${state.filterEnabled ? escapeHtml(state.filters[stat]) : ""}"></label>`,
      )
      .join("")}</div>
    <label class="check"><input type="checkbox" id="prefix" ${state.matchAnywhere ? "" : "checked"}>Match only the start of a name</label>
    <label class="check"><input type="checkbox" id="dim" ${state.showNonMatches ? "checked" : ""}>Dim other results instead of hiding them</label>
    <div class="form-actions"><button type="button" class="plain" id="clear-filters">Clear filters</button>
    <button type="submit" class="primary">Apply filters</button></div>
  </form>`,
  );
  byId("clear-filters").addEventListener("click", () => {
    state.filters = emptyFilters();
    state.filterEnabled = false;
    state.matchAnywhere = true;
    state.showNonMatches = false;
    closeDialog();
    refresh();
  });
  const form = byId<HTMLFormElement>("filter-form");
  form.addEventListener("input", (event) => {
    if (event.target instanceof HTMLInputElement)
      event.target.setCustomValidity("");
  });
  form.addEventListener("submit", (event) => {
    event.preventDefault();
    const filters = emptyFilters();
    for (const stat of stats) {
      const input = byId<HTMLInputElement>(`filter-${stat}`);
      const value = input.value.trim();
      if (!filterPattern.test(value)) {
        input.setCustomValidity("Use a number, optionally followed by + or -.");
        input.reportValidity();
        return;
      }
      filters[stat] = value;
    }
    state.filters = filters;
    state.filterEnabled = true;
    state.matchAnywhere = !byId<HTMLInputElement>("prefix").checked;
    state.showNonMatches = byId<HTMLInputElement>("dim").checked;
    closeDialog();
    refresh();
  });
};

const showHelp = (app: App): void => {
  openDialog(
    "How to use EV Trainer",
    `<div class="help">
    <p><b>Choose who’s training.</b> Select the trainee’s name to add or compare team members. Tap a team sprite to switch, or focus it and use the arrow keys.</p>
    <p><b>Find an opponent.</b> Search by name or number. Choose a stat to see Pokémon that raise it. Star frequent opponents to find them under <b>Saved</b>.</p>
    <p><b>Log a win.</b> Use <b>+</b> for one battle. Select the opponent’s name to preview multiple wins or change the trainee. Swipe the picture or use the arrows to browse.</p>
    <p><b>Check progress.</b> On phones, expand <b>Stats</b>. Use <b>Goals</b> to plan battles or <b>Undo</b> to reverse the last entry for this trainee.</p>
    <h3>Generation ${app.state.generation}</h3>
    <p>${generationNote(app.state.generation)}</p>
    <h3>On this device</h3>
    <p>This browser saves each generation separately. <b>Share setup</b> copies a link to the current generation. Reloading clears undo history.</p>
    <button class="plain danger" id="reset-state">Clear all local data</button>
  </div>`,
  );
  byId("reset-state").addEventListener("click", () => {
    if (
      !window.confirm(
        "Remove trainees, progress, saved Pokémon and settings for ALL generations on this device?",
      )
    )
      return;
    try {
      clearStoredState();
    } catch {
      byId("reset-state").textContent =
        "Could not clear local data. Try again.";
      return;
    }
    closeDialog();
    resetTheme();
    app.sessionProfiles.clear();
    app.state = defaultState(app.state.generation);
    app.sessionProfiles.set(app.state.generation, app.state);
    app.savedOnly = false;
    syncControls(app);
    app.status("Local data cleared");
  });
};

export const bindControls = (app: App): void => {
  const refresh = (): void => {
    renderResults(app);
    app.persist();
  };
  const search = byId<HTMLInputElement>("search");
  const list = byId("result-list");
  const top = byId("back-to-top");
  list.addEventListener("scroll", () => {
    top.hidden = list.scrollTop < list.clientHeight;
  });
  top.addEventListener("click", () => {
    list.scrollTop = 0;
    list.focus({ preventScroll: true });
  });
  list.addEventListener("keydown", (event) => {
    if (
      !app.results.items.length ||
      event.altKey ||
      event.ctrlKey ||
      event.metaKey
    )
      return;
    const button =
      event.target instanceof HTMLButtonElement ? event.target : null;
    const id = button?.closest<HTMLElement>("[data-id]")?.dataset.id;
    const index = app.results.items.findIndex((entry) => entry.id === id);
    let target: number;
    if (event.key === "Home") target = 0;
    else if (event.key === "End") target = app.results.items.length - 1;
    else if (index >= 0 && event.key === "ArrowUp") target = index - 1;
    else if (index >= 0 && event.key === "ArrowDown") target = index + 1;
    else return;
    event.preventDefault();
    focusResult(app, target, button?.dataset.action);
  });
  search.addEventListener("input", () => {
    app.state.query = search.value;
    refresh();
  });
  byId("filters").addEventListener("click", () => showFilters(app, refresh));
  byId("stat-filters").addEventListener("click", (event) => {
    if (!(event.target instanceof Element)) return;
    const button = event.target.closest("button");
    if (!button) return;
    const stat = button.dataset.stat as StatKey;
    const active = activeFilters(app.state);
    const clear = !stat || (active.length === 1 && active[0] === stat);
    app.state.filters = emptyFilters();
    if (!clear) app.state.filters[stat] = "1+";
    app.state.filterEnabled = !clear;
    refresh();
  });
  byId("saved").addEventListener("click", () => {
    app.savedOnly = !app.savedOnly;
    renderResults(app);
  });
  byId("clear-saved").addEventListener("click", () => {
    if (
      !window.confirm(
        "Clear all saved Pokémon from this generation? Trainee progress will be kept.",
      )
    )
      return;
    app.state.quickReference = [];
    app.savedOnly = false;
    refresh();
    byId("saved").focus();
  });
  byId("results").addEventListener("click", (event) => {
    if (!(event.target instanceof Element)) return;
    const action =
      event.target.closest<HTMLElement>("[data-action]")?.dataset.action;
    if (action === "clear-search") {
      search.value = app.state.query = "";
      app.state.filters = emptyFilters();
      app.state.filterEnabled = false;
      app.state.matchAnywhere = true;
      app.state.showNonMatches = false;
      if (!app.state.quickReference.length) app.savedOnly = false;
      refresh();
      search.focus();
    }
  });
  const sort = byId<HTMLSelectElement>("result-sort");
  sort.addEventListener("change", () => {
    app.state.sortKey = sort.value as SortKey;
    app.state.sortDescending = sort.value !== "dex" && sort.value !== "name";
    refresh();
  });
  byId("reverse-sort").addEventListener("click", () => {
    app.state.sortDescending = !app.state.sortDescending;
    refresh();
  });
  const selector = byId<HTMLSelectElement>("generation");
  selector.addEventListener("change", async () => {
    const generation = Number(selector.value) as Generation;
    selector.disabled = true;
    byId("app").inert = true;
    byId<HTMLButtonElement>("help").disabled = true;
    byId<HTMLButtonElement>("share-state").disabled = true;
    app.hideStatus();
    try {
      await app.selectGeneration(generation);
      syncControls(app);
    } catch (error) {
      console.error(error);
      setInput("generation", String(app.state.generation));
      app.status(
        `Could not load Generation ${generation}. Try switching again.`,
      );
    } finally {
      selector.disabled = false;
      byId("app").inert = false;
      byId<HTMLButtonElement>("help").disabled = false;
      byId<HTMLButtonElement>("share-state").disabled = false;
    }
  });
  byId("help").addEventListener("click", () => showHelp(app));
  byId("share-state").addEventListener("click", async () => {
    const url = `${location.href.split("#")[0]}#state=${encodeState(app.state)}`;
    try {
      await navigator.clipboard.writeText(url);
      app.status("Setup link copied");
    } catch {
      openDialog(
        "Share setup",
        '<label>Copy this link to share the current generation’s trainees, saved Pokémon and filters.<input id="share-link" readonly /></label>',
      );
      const input = byId<HTMLInputElement>("share-link");
      input.value = url;
      input.select();
    }
  });
  const dialog = byId<HTMLDialogElement>("dialog");
  dialog.addEventListener("click", (event) => {
    if (event.target === dialog) closeDialog();
  });
  window.addEventListener("hashchange", () => {
    if (location.hash.startsWith("#state=")) location.reload();
  });
  document.addEventListener("keydown", (event) => {
    if (
      dialog.open ||
      !(event.target instanceof HTMLElement) ||
      event.target.matches("input, textarea, select, [contenteditable=true]")
    )
      return;
    if (
      event.key === "/" &&
      !event.metaKey &&
      !event.ctrlKey &&
      !event.altKey
    ) {
      event.preventDefault();
      search.focus();
      search.select();
    }
  });
};
