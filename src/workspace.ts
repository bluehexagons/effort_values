import type { App } from "./app.ts";
import { showDetails } from "./details.ts";
import { byId, closeDialog } from "./dom.ts";
import { focusResult } from "./result-list.ts";
import {
  chooseTrainee,
  editGoals,
  editTrainee,
  updateTeam,
} from "./trainees.ts";
import {
  emptyEvs,
  MAX_QUICK_REFERENCE,
  statLabels,
  statsForGeneration,
  type Pokemon,
} from "./types.ts";
import { renderResults, revealActiveTrainee, updateSaved } from "./view.ts";

export const bindWorkspace = (app: App): void => {
  const tracker = byId("evtracker");
  window.addEventListener("resize", () => revealActiveTrainee());
  tracker.addEventListener("keydown", (event) => {
    const target = event.target;
    if (
      !(target instanceof HTMLButtonElement) ||
      target.dataset.action !== "switch" ||
      event.altKey ||
      event.ctrlKey ||
      event.metaKey
    )
      return;
    const buttons = tracker.querySelectorAll<HTMLButtonElement>(
      '[data-action="switch"]',
    );
    const index = Array.from(buttons).indexOf(target);
    let next: number;
    if (event.key === "Home") next = 0;
    else if (event.key === "End") next = buttons.length - 1;
    else if (event.key === "ArrowLeft") next = index - 1;
    else if (event.key === "ArrowRight") next = index + 1;
    else return;
    event.preventDefault();
    buttons[next]?.click();
  });
  const toggleSaved = (entry: Pokemon, button: HTMLElement): void => {
    const saved = app.state.quickReference;
    const index = saved.indexOf(entry.id);
    if (index >= 0) saved.splice(index, 1);
    else if (saved.length < MAX_QUICK_REFERENCE) saved.push(entry.id);
    else {
      app.status(
        `You can save up to ${MAX_QUICK_REFERENCE} Pokémon per generation`,
      );
      return;
    }
    app.persist();
    if (app.savedOnly) {
      const position = app.results.items.indexOf(entry);
      renderResults(app, true);
      if (app.results.items.length)
        focusResult(
          app,
          Math.min(position, app.results.items.length - 1),
          "reference",
        );
      else byId("saved").focus({ preventScroll: true });
    } else {
      updateSaved(app);
      button.setAttribute("aria-pressed", String(index < 0));
      button.title = index < 0 ? "Remove from saved" : "Save for later";
    }
  };

  const addBattle = (entry: Pokemon, count = 1): void => {
    const trainee = app.selectedTrainee();
    if (!trainee) {
      editTrainee(app, {
        pending: { entry, count, apply: () => addBattle(entry, count) },
      });
      return;
    }
    closeDialog();
    const pending = statsForGeneration(app.state.generation).filter(
      (stat) => (trainee.goals?.[stat] ?? 0) > trainee.evs[stat],
    );
    const gained = app.history.record(
      trainee,
      entry,
      app.state.generation,
      count,
    );
    if (!gained) {
      app.status("No points gained. Check the trainee’s stat limits.");
      return;
    }
    updateTeam(app);
    const { before } = app.history.last(trainee)!;
    const changed = statsForGeneration(app.state.generation).filter(
      (stat) => trainee.evs[stat] > before[stat],
    );
    for (const stat of changed)
      tracker.querySelector(`.stat-row.${stat}`)?.classList.add("gained");
    const summary =
      app.state.generation <= 2
        ? `+${gained.toLocaleString("en-US")} stat experience`
        : changed
            .map(
              (stat) =>
                `+${trainee.evs[stat] - before[stat]} ${statLabels[stat]}`,
            )
            .join(" · ");
    const met = pending.filter(
      (stat) => trainee.evs[stat] >= (trainee.goals?.[stat] ?? 0),
    );
    const milestone =
      met.length === 1
        ? ` · ${statLabels[met[0]!]} goal met`
        : met.length
          ? ` · ${met.length} goals met`
          : "";
    app.status(`${trainee.name || "Trainee"} · ${summary}${milestone}`, true);
  };

  document.addEventListener("click", (event) => {
    if (!(event.target instanceof Element)) return;
    const button =
      event.target.closest<HTMLButtonElement>("[data-action]") ??
      event.target
        .closest(".result")
        ?.querySelector<HTMLButtonElement>('[data-action="details"]');
    if (!button) return;
    const action = button.dataset.action;
    const id = button.closest<HTMLElement>("[data-id]")?.dataset.id;
    const entry = id && app.pokemonById(id);
    const trainee = app.selectedTrainee();
    if (entry && action === "reference") toggleSaved(entry, button);
    if (entry && action === "details") showDetails(app, entry, addBattle);
    if (entry && action === "yield") addBattle(entry);
    if (action === "add-trainee") editTrainee(app);
    if (action === "goals" && trainee) editGoals(app, trainee);
    if (action === "edit-trainee" && trainee) editTrainee(app, { trainee });
    if (action === "team" || action === "manage-team") {
      chooseTrainee(app);
      const dialog = byId<HTMLDialogElement>("dialog");
      // Team edits can replace the button that opened the dialog.
      dialog.addEventListener(
        "close",
        () => {
          if (
            dialog.open ||
            (document.activeElement !== document.body &&
              !dialog.contains(document.activeElement))
          )
            return;
          const opener =
            tracker.querySelector<HTMLButtonElement>(
              `[data-action="${action}"]`,
            ) ??
            tracker.querySelector<HTMLButtonElement>(
              ".trainee-name, [data-action=add-trainee]",
            );
          opener?.focus({ preventScroll: true });
        },
        { once: true },
      );
    }
    if (
      action === "switch" &&
      button.dataset.trainee &&
      button.dataset.trainee !== trainee?.id
    ) {
      app.state.selectedTraineeId = button.dataset.trainee;
      updateTeam(app);
    }
    if (action === "expand") {
      const expanded = tracker.classList.toggle("expanded");
      button.setAttribute("aria-expanded", String(expanded));
      if (expanded && tracker.getBoundingClientRect().top < 0)
        tracker.scrollIntoView();
    }
    if (action === "undo" && trainee && app.history.last(trainee)) {
      app.history.undo(trainee);
      updateTeam(app);
      app.status("Undid the last battle entry");
    }
    if (
      action === "reset-trainee" &&
      trainee &&
      window.confirm(
        `Reset all training totals for ${trainee.name || "this trainee"} to zero?`,
      )
    ) {
      trainee.evs = emptyEvs();
      app.history.clear(trainee);
      updateTeam(app);
    }
  });

  document.addEventListener(
    "error",
    (event) => {
      const image = event.target;
      if (image instanceof HTMLImageElement)
        image.closest(".sprite-wrap")?.classList.add("no-sprite");
    },
    true,
  );
  byId("result-list").addEventListener("dragstart", (event) => {
    if (!(event.target instanceof Element)) return;
    const id = event.target.closest<HTMLElement>("[data-id]")?.dataset.id;
    if (id) event.dataTransfer?.setData("application/x-pokemon", id);
  });
  for (const target of [tracker, byId("saved")]) {
    target.addEventListener("dragover", (event) => {
      if (!event.dataTransfer?.types.includes("application/x-pokemon")) return;
      event.preventDefault();
      target.classList.add("drop-target");
    });
    target.addEventListener("dragleave", () =>
      target.classList.remove("drop-target"),
    );
    target.addEventListener("drop", (event) => {
      event.preventDefault();
      target.classList.remove("drop-target");
      const entry = app.pokemonById(
        event.dataTransfer?.getData("application/x-pokemon") ?? "",
      );
      if (!entry) return;
      if (target === tracker) addBattle(entry);
      else if (!app.state.quickReference.includes(entry.id)) {
        const button = document.querySelector<HTMLElement>(
          `[data-id="${entry.id}"] .favorite`,
        );
        if (button) toggleSaved(entry, button);
      }
    });
  }
};
