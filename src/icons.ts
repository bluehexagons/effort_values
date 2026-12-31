const paths = {
  auto: '<circle cx="12" cy="12" r="9"/><path d="M12 3a9 9 0 0 0 0 18Z" fill="currentColor"/>',
  light:
    '<circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.4 1.4m11.2 11.2L19 19M5 19l1.4-1.4M17.6 6.4 19 5"/>',
  dark: '<path d="M20.8 13A9 9 0 1 1 11 3.2a7 7 0 0 0 9.8 9.8Z"/>',
  game: '<path d="M7 5h10c3 0 4 4 5 10 1 5-3 6-6 1H8c-3 5-7 4-6-1C3 9 4 5 7 5Z"/><path d="M6 10.5h4m-2-2v4m7-1h.01M18 9h.01"/>',
  share:
    '<circle cx="6" cy="12" r="3"/><circle cx="18" cy="5" r="3"/><circle cx="18" cy="19" r="3"/><path d="m8.6 10.5 6.8-4m-6.8 7 6.8 4"/>',
  help: '<circle cx="12" cy="12" r="9.5"/><path d="M9.3 9a2.8 2.8 0 1 1 4.8 2c-.9.8-2.1 1-2.1 2.5M12 17h.01"/>',
  search: '<circle cx="10.5" cy="10.5" r="7.5"/><path d="m16 16 5 5"/>',
  filters:
    '<path d="M3 7h3m5 0h10M3 17h10m5 0h3"/><circle cx="8.5" cy="7" r="2.5"/><circle cx="15.5" cy="17" r="2.5"/>',
  star: '<path d="m12 2 3.1 6.4 7 1-5.1 5 1.3 7L12 18l-6.3 3.4 1.3-7-5.1-5 7-1Z"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  close: '<path d="M6 6l12 12M18 6 6 18"/>',
  down: '<path d="m6 9 6 6 6-6"/>',
  left: '<path d="m15 6-6 6 6 6"/>',
  right: '<path d="m9 6 6 6-6 6"/>',
  sort: '<path d="M6 4v16m-4-4 4 4 4-4M11 5h10m-10 5h7m-7 5h4"/>',
  edit: '<path d="m4 15-1 6 6-1L21 8q1-1-1-3l-1-1q-2-2-3-1ZM14 5l5 5"/>',
  goal: '<circle cx="12" cy="12" r="10"/><circle cx="12" cy="12" r="6"/><circle cx="12" cy="12" r="1.5" fill="currentColor"/>',
  undo: '<path d="M9 5 3 11l6 6m-6-6h11q7 0 7 8"/>',
  reset: '<path d="M3 4v6h6M3.5 10a8.8 8.8 0 1 1 .5 6"/>',
  external: '<path d="M14 4h6v6M20 4 9 15M9 4H4v16h16v-5"/>',
  check: '<path d="m4 12 5 5L20 6"/>',
  trash: '<path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/>',
  hp: '<path d="M12 21C7 17 2 13 2 8a5.5 5.5 0 0 1 10-3 5.5 5.5 0 0 1 10 3c0 5-5 9-10 13Z"/>',
  attack:
    '<path d="M21.8 2.2 20.9 9 11 17l-4-4L15 3.1Z"/><path d="m4 12 8 8m-4-4-5 5" stroke-width="3.2"/>',
  defense:
    '<path d="M12 2 3 5v5c0 5 4 9 9 12 5-3 9-7 9-12V5Z"/><path stroke="white" stroke-width="1.6" d="M12 6 7 8v2q0 4 5 7Z" fill="white" opacity=".7"/>',
  specialAttack:
    '<path d="M10 3Q9 11 1 13q8 1 9 9 2-8 9-9-7-2-9-10ZM19 1q0 4-4 5 4 0 4 4 1-4 4-4-3-1-4-5Z"/>',
  specialDefense:
    '<path d="m12 1.5 9.5 5.4v10.2L12 22.5l-9.5-5.4V6.9Z"/><path stroke="white" fill="white" d="m12 6 1.8 4.2L18 12l-4.2 1.8L12 18l-1.8-4.2L6 12l4.2-1.8Z"/>',
  speed: '<path d="M14 2 4 14h7l-1 8 10-13h-7Z" stroke-width="2"/>',
};

export const icon = (name: keyof typeof paths | "special"): string =>
  `<svg class="icon icon-${name}" viewBox="0 0 24 24" aria-hidden="true">${paths[name === "special" ? "specialAttack" : name]}</svg>`;
