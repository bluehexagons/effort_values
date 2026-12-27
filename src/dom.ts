import { icon } from "./icons.ts";

export const byId = <T extends HTMLElement>(id: string): T => {
  const element = document.getElementById(id);
  if (!(element instanceof HTMLElement)) throw new Error(`Missing #${id}`);
  return element as T;
};

export const setInput = (id: string, value: string): void => {
  byId<HTMLInputElement | HTMLSelectElement>(id).value = value;
};

export const closeDialog = (): void =>
  byId<HTMLDialogElement>("dialog").close();

export const openDialog = (title: string, body: string): void => {
  const dialog = byId<HTMLDialogElement>("dialog");
  byId("dialog-body").innerHTML =
    `<div class="dialog-header"><h2 id="dialog-title">${title}</h2>
    <button class="plain" id="close-dialog" aria-label="Close">${icon("close")}</button></div>${body}`;
  byId("close-dialog").addEventListener("click", closeDialog);
  dialog.showModal();
  dialog.scrollTop = 0;
  dialog.querySelector<HTMLElement>("[autofocus]")?.focus();
};
