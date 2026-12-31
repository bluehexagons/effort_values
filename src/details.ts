import type { App } from "./app.ts";
import { byId, openDialog } from "./dom.ts";
import {
  renderBattlePreview,
  renderBrowser,
  renderDetails,
  renderGoalPlan,
} from "./render.ts";
import { focusResult } from "./result-list.ts";
import { drawPokemonScene } from "./scene.ts";
import { editTrainee } from "./trainees.ts";
import type { Pokemon } from "./types.ts";

export const showDetails = (
  app: App,
  entry: Pokemon,
  addBattle: (entry: Pokemon, count: number) => void,
): void => {
  const { items, matchCount } = app.results;
  let index = items.indexOf(entry);
  if (index < 0) return;
  const multiple = items.length > 1;
  let trainee = app.selectedTrainee();
  const { generation, trainees } = app.state;
  openDialog(
    'Log battles <span id="detail-position"></span>',
    renderBrowser(multiple, trainee, trainees, app.pokemon),
  );
  const dialog = byId<HTMLDialogElement>("dialog");
  const browser = byId("dex-browser");
  const picture = byId("detail-art");
  const prev = browser.querySelector<HTMLButtonElement>(".previous");
  const next = browser.querySelector<HTMLButtonElement>(".next");
  const train = byId("train-this");
  const position = byId("detail-position");
  const count = byId<HTMLInputElement>("battle-count");
  const submit = byId("log-battle");
  const preview = byId("battle-preview");
  const updatePreview = () => {
    const { html, canLog } =
      trainee && count.validity.valid
        ? renderBattlePreview(
            items[index]!,
            generation,
            trainee,
            count.valueAsNumber,
          )
        : { html: "", canLog: true };
    preview.innerHTML = html;
    if (trainee) {
      const wins = count.validity.valid
        ? `${count.valueAsNumber} ${count.valueAsNumber === 1 ? "win" : "wins"}`
        : "wins";
      submit.querySelector("span")!.textContent =
        `Log ${wins} for ${trainee.name || "trainee"}`;
    }
    submit.setAttribute("aria-disabled", String(!canLog));
  };
  const plan = byId("battle-goals");
  const updatePlan = () => {
    plan.innerHTML = trainee
      ? renderGoalPlan(items[index]!, generation, trainee)
      : "";
    updatePreview();
  };
  plan.addEventListener("click", (event) => {
    if (!(event.target instanceof Element)) return;
    const value = event.target.closest("button")?.dataset.count;
    if (!value) return;
    count.value = value;
    updatePreview();
    count.focus();
    count.select();
    preview.scrollIntoView({ block: "nearest" });
  });
  const update = () => {
    const current = items[index]!;
    position.textContent = multiple
      ? `${(index + 1).toLocaleString("en-US")} of ${items.length.toLocaleString("en-US")}`
      : "";
    const canvas = document.createElement("canvas");
    canvas.width = 132;
    canvas.height = 64;
    // A slow sprite request can only paint its own (possibly detached) canvas.
    browser.querySelector(".scene")!.replaceChildren(canvas);
    const ctx = canvas.getContext("2d");
    if (ctx) void drawPokemonScene(ctx, current.dex);
    browser.querySelector(".details")!.innerHTML = renderDetails(
      current,
      generation,
      index >= matchCount,
    );
    train.textContent = `Add ${current.name} as a trainee`;
    updatePlan();
    if (prev && next) {
      // Keep focus on the arrow the player used when they reach an endpoint.
      prev.setAttribute("aria-disabled", String(index === 0));
      next.setAttribute("aria-disabled", String(index === items.length - 1));
      prev.title = items[index - 1]?.name ?? "First result";
      next.title = items[index + 1]?.name ?? "Last result";
    }
  };
  const move = (step: number) => {
    if (!items[index + step]) return;
    index += step;
    const focus = document.activeElement;
    const inPlan = plan.contains(focus);
    update();
    if (inPlan)
      (plan.querySelector("button") ?? count).focus({ preventScroll: true });
    if (focus instanceof HTMLAnchorElement)
      browser.querySelector("a")?.focus({ preventScroll: true });
  };
  update();
  prev?.addEventListener("click", () => move(-1));
  next?.addEventListener("click", () => move(1));
  const onKey = (event: KeyboardEvent) => {
    if (
      !browser.isConnected ||
      event.altKey ||
      event.ctrlKey ||
      event.metaKey ||
      event.target instanceof HTMLInputElement ||
      event.target instanceof HTMLSelectElement
    )
      return;
    if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
      event.preventDefault();
      move(event.key === "ArrowLeft" ? -1 : 1);
    }
  };
  dialog.addEventListener("keydown", onKey);
  dialog.addEventListener(
    "close",
    () => {
      dialog.removeEventListener("keydown", onKey);
      if (!dialog.open && app.results.items === items) focusResult(app, index);
    },
    { once: true },
  );

  let start: Touch | undefined;
  picture.addEventListener(
    "touchstart",
    (event) => {
      start = event.touches.length === 1 ? event.touches[0] : undefined;
    },
    { passive: true },
  );
  picture.addEventListener("touchcancel", () => {
    start = undefined;
  });
  picture.addEventListener("touchend", (event) => {
    const end = event.changedTouches[0];
    if (!start || !end) return;
    const dx = end.clientX - start.clientX;
    const dy = end.clientY - start.clientY;
    start = undefined;
    if (Math.abs(dx) >= 44 && Math.abs(dx) > Math.abs(dy) * 1.5)
      move(dx < 0 ? 1 : -1);
  });
  train.addEventListener("click", () =>
    editTrainee(app, { species: items[index]! }),
  );
  const recipient = dialog.querySelector<HTMLSelectElement>("#battle-trainee");
  recipient?.addEventListener("change", () => {
    trainee = trainees.find((member) => member.id === recipient.value);
    updatePlan();
  });
  count.addEventListener("input", updatePreview);
  byId("battle-form").addEventListener("submit", (event) => {
    event.preventDefault();
    if (submit.getAttribute("aria-disabled") === "true") return;
    // Browsing another member's gains should not switch the tracker on cancel.
    if (trainee) app.state.selectedTraineeId = trainee.id;
    addBattle(items[index]!, count.valueAsNumber);
  });
};
