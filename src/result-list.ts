import type { App } from "./app.ts";
import { byId } from "./dom.ts";
import { renderResult } from "./render.ts";

// Reserve the whole scroll range, but only build sprites and controls near
// the viewport. Filled groups keep their actual (variable) row heights.
const GROUP_SIZE = 20;
let observer: IntersectionObserver | undefined;

const fillGroup = (app: App, group: Element) => {
  if (group.childElementCount) return;
  observer?.unobserve(group);
  const { items, matchCount } = app.results;
  const start = Number(group.getAttribute("data-start"));
  const saved = new Set(app.state.quickReference);
  group.innerHTML = items
    .slice(start, start + GROUP_SIZE)
    .map((entry, index) =>
      renderResult(
        entry,
        app.state.generation,
        start + index >= matchCount,
        saved.has(entry.id),
      ),
    )
    .join("");
};

export const showResults = (app: App, keepPosition: boolean): void => {
  const { items, matchCount } = app.results;
  const list = byId("result-list");
  const offset = keepPosition ? list.scrollTop : 0;
  observer?.disconnect();
  byId("count").textContent =
    `${matchCount.toLocaleString("en-US")} ${items.length === matchCount ? "Pokémon" : matchCount === 1 ? "match" : "matches"}`;
  byId("back-to-top").hidden = !items.length || !offset;
  list.classList.toggle("stat-experience", app.state.generation <= 2);
  if (!items.length) {
    const emptySaved = app.savedOnly && !app.state.quickReference.length;
    list.innerHTML = `<div class="empty"><strong>${emptySaved ? "No saved Pokémon yet" : "No matching Pokémon"}</strong>
      ${emptySaved ? "Use the star next to a Pokémon to save it here." : "Try a different name or stat."}
      <button class="outline" data-action="clear-search">${emptySaved ? "Browse Pokédex" : "Clear search and filters"}</button></div>`;
    return;
  }

  observer = new IntersectionObserver(
    (entries) => {
      const nearby = entries.filter(
        ({ target, isIntersecting }) => isIntersecting && target.isConnected,
      );
      if (!nearby.length) return;
      // A jump to the end should stay there when long names or multiple
      // stat badges make the last groups taller than their estimates.
      const atEnd =
        list.scrollTop > 0 &&
        list.scrollHeight - list.clientHeight - list.scrollTop < 1;
      for (const { target } of nearby) fillGroup(app, target);
      if (atEnd) list.scrollTop = list.scrollHeight;
    },
    { root: list, rootMargin: "900px 0px" },
  );

  const groups = document.createDocumentFragment();
  for (let start = 0; start < items.length; start += GROUP_SIZE) {
    const group = document.createElement("div");
    group.dataset.start = String(start);
    group.style.setProperty(
      "--rows",
      String(Math.min(GROUP_SIZE, items.length - start)),
    );
    if (!start || app.savedOnly) fillGroup(app, group);
    else observer.observe(group);
    groups.append(group);
  }
  list.replaceChildren(groups);
  list.scrollTop = offset;
};

// A detail browser can step past the last rendered group. Reveal its final
// entry inside the list without moving the page or the training tracker.
export const focusResult = (
  app: App,
  index: number,
  action = "details",
): void => {
  const list = byId("result-list");
  const group = list.children[Math.floor(index / GROUP_SIZE)];
  if (!group || !app.results.items[index]) return;
  if (group.previousElementSibling)
    fillGroup(app, group.previousElementSibling);
  fillGroup(app, group);
  const row = group.children[index % GROUP_SIZE]!;
  const bounds = list.getBoundingClientRect();
  const rect = row.getBoundingClientRect();
  if (rect.top < bounds.top) list.scrollTop += rect.top - bounds.top;
  else if (rect.bottom > bounds.bottom)
    list.scrollTop += rect.bottom - bounds.bottom;
  row
    .querySelector<HTMLElement>(`[data-action="${action}"]`)
    ?.focus({ preventScroll: true });
};
