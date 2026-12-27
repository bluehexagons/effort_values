# Pokémon Training Planner

Follow the [development guide](README.md#development). Run the checks, tests and
production build before committing. If Basaltwater is installed, use the
[project manifest](README.md#basaltwater) and rerun the survey after changing
scripts or the Node version.

- Keep the site usable from a subdirectory. Preserve the pinned yield data,
  sprites and attribution unless deliberately regenerating them.
- Keep existing generation profiles and shared links readable. Exercise both
  stat experience and modern EV training when changing the tracker.
- For web edits check for an existing preview of this checkout. Refresh that
  route, verify a changed resource there and leave it running. Keep its access
  settings. The T3 development action runs Vite on loopback.
