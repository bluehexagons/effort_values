import type { App } from "./app.ts";
import { byId } from "./dom.ts";
import { renderResult } from "./render.ts";

// Group offscreen rows so the browser can defer layout while every result
// stays available to keyboard navigation, assistive technology and Find.
const GROUP_SIZE = 20;

export const showResults = (app: App, keepPosition: boolean): void => {
  const { items, matchCount } = app.results;
  const list = byId("result-list");
  const offset = keepPosition ? list.scrollTop : 0;
  if (!keepPosition) list.scrollTop = 0;
  byId("count").textContent =
    `${matchCount.toLocaleString("en-US")} ${items.length === matchCount ? "Pokémon" : matchCount === 1 ? "match" : "matches"}`;
  const top = byId("back-to-top");
  top.hidden = true;
  list.classList.toggle("stat-experience", app.state.generation <= 2);
  if (!items.length) {
    const emptySaved = app.savedOnly && !app.state.quickReference.length;
    list.innerHTML = `<div class="empty"><strong>${emptySaved ? "No saved Pokémon yet" : "No matching Pokémon"}</strong>
      ${emptySaved ? "Use the star next to a Pokémon to save it here." : "Try a different name or stat."}
      <button class="outline" data-action="clear-search">${emptySaved ? "Browse Pokédex" : "Clear search and filters"}</button></div>`;
    return;
  }

  const saved = new Set(app.state.quickReference);
  const groups: string[] = [];
  for (let start = 0; start < items.length; start += GROUP_SIZE) {
    const rows = items.slice(start, start + GROUP_SIZE);
    groups.push(
      `<div class="result-group" style="--rows:${rows.length}">${rows
        .map((entry, index) =>
          renderResult(
            entry,
            app.state.generation,
            start + index >= matchCount,
            saved.has(entry.id),
          ),
        )
        .join("")}</div>`,
    );
  }
  list.innerHTML = groups.join("");
  if (offset) {
    list.scrollTop = offset;
    top.hidden = list.scrollTop < list.clientHeight;
  }
};

export const focusResult = (
  app: App,
  index: number,
  action = "details",
): void => {
  const list = byId("result-list");
  const group = list.children[Math.floor(index / GROUP_SIZE)];
  if (!group || !app.results.items[index]) return;
  const row = group.children[index % GROUP_SIZE]!;
  row
    .querySelector<HTMLElement>(`[data-action="${action}"]`)
    ?.focus({ preventScroll: true });
  // On short screens the row can also be outside the page viewport.
  row.scrollIntoView({ block: "nearest", inline: "nearest" });
};
