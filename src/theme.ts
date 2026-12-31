import { byId } from "./dom.ts";
import { icon } from "./icons.ts";
import { THEME_KEY } from "./storage.ts";

const browser = matchMedia("(prefers-color-scheme: dark)");

const applyTheme = (): void => {
  const root = document.documentElement;
  const select = byId<HTMLSelectElement>("theme");
  const theme =
    select.value === "dark" || select.value === "light" ? select.value : "auto";
  root.dataset.theme = theme;
  root.dataset.scheme =
    theme === "auto" ? (browser.matches ? "dark" : "light") : theme;
  byId("theme-icon").innerHTML = icon(theme);
  byId("theme-label").textContent =
    theme === "auto" ? "Auto" : select.selectedOptions[0]!.text;
  select.title = `Color theme: ${select.selectedOptions[0]!.text}`;
  document.querySelector<HTMLMetaElement>('meta[name="theme-color"]')!.content =
    getComputedStyle(root).getPropertyValue("--panel").trim();
};

export const resetTheme = (): void => {
  byId<HTMLSelectElement>("theme").value = "auto";
  applyTheme();
};

export const bindTheme = (): void => {
  const select = byId<HTMLSelectElement>("theme");
  select.value = document.documentElement.dataset.theme ?? "auto";
  applyTheme();
  browser.addEventListener("change", applyTheme);
  select.addEventListener("change", () => {
    applyTheme();
    try {
      if (select.value === "auto") localStorage.removeItem(THEME_KEY);
      else localStorage.setItem(THEME_KEY, select.value);
    } catch {
      // Keep the selection for this page even if storage is blocked.
    }
  });
};
