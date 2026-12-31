// oxlint-disable-next-line import/no-unassigned-import -- Vite bundles this stylesheet for its side effect.
import "./styles.css";
import { App } from "./app.ts";
import { bindControls } from "./controls.ts";
import { byId } from "./dom.ts";
import { icon } from "./icons.ts";
import { bindTheme } from "./theme.ts";
import { syncControls } from "./view.ts";
import { bindWorkspace } from "./workspace.ts";

const app = new App();
const header = document.querySelector("header")!;
header.inert = true;
for (const placeholder of document.querySelectorAll<HTMLElement>(
  "[data-icon]",
)) {
  placeholder.outerHTML = icon(
    placeholder.dataset.icon as Parameters<typeof icon>[0],
  );
}

bindTheme();

const start = async (): Promise<void> => {
  try {
    await app.initialize();
    syncControls(app);
    bindControls(app);
    bindWorkspace(app);
    header.inert = false;
  } catch (error) {
    console.error(error);
    byId("count").textContent = "Data unavailable";
    byId("results").innerHTML =
      '<div class="panel empty"><strong>Could not load Pokémon data.</strong><button class="primary" id="retry">Try again</button></div>';
    byId("retry").addEventListener("click", () => location.reload());
    byId("tracker").hidden = true;
  }
  byId("app").inert = false;
};

void start();
