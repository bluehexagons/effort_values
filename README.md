# EV Trainer

EV Trainer is a static Pokémon battle-yield search and training tracker for Generations I–IX. It saves your trainees, battle sources and search settings separately for each generation in this browser.

## Game rules and scope

- **Generations I–II:** Defeated Pokémon award their base stats as stat experience. Generation I has one Special stat; Generation II's Special gain uses the defeated Pokémon's Special Attack base stat. Each stat has a 65,535 cap and there is no combined 510 cap. When multiple Pokémon participate in a battle, the stat experience is divided among them.
- **Generations III–V:** The tracker uses a 510 total EV cap and a 255 per-stat cap. Generation V uses the Black 2/White 2 yield table; some original Black/White yields differ. In Generations III–IV, level 100 Pokémon do not receive battle EVs.
- **Generations VI–IX:** The tracker uses a 510 total EV cap and a 252 per-stat cap. Generation VII excludes Let's Go, and Generation VIII excludes Legends: Arceus, which use different training systems.

The lists contain species and forms from a generation, not game-specific encounter or Pokédex availability. The **+ 1 win** action records the base battle yield only. It does not calculate effects from held items, Pokérus, vitamins, or other bonuses. Where a species has forms with different yields, each differing form appears as its own result.

## Using the planner

1. Choose a generation. New profiles start with a zero-point Pikachu. Use **Edit** to change its species, nickname or totals. Select the trainee name to open your team and add trainees.
2. Search by name or Pokédex number, or press `/` to jump to search. Select a stat for positive yields. **Filters** combines stats and accepts exact values, minimums like `2+` and maximums like `1-`.
3. Scroll inside the Pokédex to browse all results. Select a row to open its details. Swipe across the picture, use the arrow buttons or press the left and right arrow keys to browse in the current search and sort order. Closing the details returns you to the last Pokémon you viewed.
4. Use **+** on a result to record one battle for the active trainee. Open its details for multiple battles or to add it as a trainee. The batch preview shows the points the trainee can gain within their current training limits. Star common opponents and use **Saved** to filter the list.
5. Check progress in the tracker. On phones, **Stats** expands the breakdown. **Undo** reverses one entry, including a whole batch. Each trainee keeps up to 50 undo steps in the current session. Reloading the page, resetting totals or manually changing them clears the corresponding undo history.
6. **Share setup** copies a snapshot of the current generation, including nicknames, totals, goals, saved Pokémon and search settings. Opening a link asks before replacing local progress for that generation. Undo history stays private.

The theme selector in the header defaults to **Auto**, which follows the browser’s color scheme. Choose **Light** or **Dark** to override it. This preference applies to every generation in this browser and stays out of shared links.

### Planning training goals

Select **Goals** under the tracker stats (on phones, expand **Stats** first). Enter the totals you want to reach and leave other stats blank. The planner counts points you already have toward the 510 EV limit. Generations I and II use separate stat experience limits.

The tracker marks each goal on its stat bar. Open an opponent in the Pokédex to see how many battles you need. For example, if you have 245 Speed EVs and want 252, an opponent worth 2 Speed EVs takes four battles. Select **Use 4 battles** to preview the actual gains before logging. The preview accounts for caps, shows any overshoot and warns if the batch would leave too few EVs for other goals. For long stat experience plans you can log up to 999 battles at a time.

Goals are optional and never limit recorded gains. Undo and Reset change progress while keeping the plan. **Clear goals** followed by **Save goals** removes targets without changing totals or undo history.

### Managing a team

Each generation holds up to 50 trainees. Use **Add & continue** to save one member and start the next with blank fields. When you have more than one, tap a sprite in the tracker to switch who receives battles. With a sprite focused, use the left and right arrow keys to switch, or Home and End to jump to the first and last members.

In Pokédex details, choose a different **Trainee** to preview their gains for the same opponent and battle count. Logging the battles makes that member active. Closing the preview without logging keeps your previous selection.

Select **Team** or the active trainee’s name to compare stats, search by nickname, species or Pokédex number, or edit any member. Clear the search to move members up and down. Reordering and editing other members keep the active trainee selected. Removing the active trainee selects the next member, or the previous one at the end of the list. The team order and selection are saved with the generation and included in shared links.

## Data and attribution

The committed `public/data/gen3.json` through `gen9.json` files were generated from pinned revisions of Bulbapedia's [Generation III](https://bulbapedia.bulbagarden.net/wiki/List_of_Pok%C3%A9mon_by_effort_value_yield_in_Generation_III), [Generation IV](https://bulbapedia.bulbagarden.net/wiki/List_of_Pok%C3%A9mon_by_effort_value_yield_in_Generation_IV), [Generations V–VI](https://bulbapedia.bulbagarden.net/wiki/List_of_Pok%C3%A9mon_by_effort_value_yield_in_Generations_V_and_VI), [Generation VII](https://bulbapedia.bulbagarden.net/wiki/List_of_Pok%C3%A9mon_by_effort_value_yield_in_Generation_VII), [Generation VIII](https://bulbapedia.bulbagarden.net/wiki/List_of_Pok%C3%A9mon_by_effort_value_yield_in_Generation_VIII), and [Generation IX](https://bulbapedia.bulbagarden.net/wiki/List_of_Pok%C3%A9mon_by_effort_value_yield_in_Generation_IX) yield tables. Bulbapedia content is available under [CC BY-NC-SA 2.5](https://bulbapedia.bulbagarden.net/wiki/Bulbapedia:Copyright_policy); the derived JSON files follow that license. Revision IDs are pinned in `scripts/generate_data.py`.

Generation I–II stat-experience values are derived from historical base stats in [PokéAPI](https://github.com/PokeAPI/pokeapi)'s pinned CSV dataset, released under the BSD 3-Clause license. Its copyright and license notice are retained in [DATA-LICENSES.md](public/DATA-LICENSES.md). `scripts/generate_data.py` regenerates the JSON with Python's standard library and an internet connection. Run `npm run format` afterward to format the generated files.

The local sprite sheets are generated from the [PokéAPI sprites repository](https://github.com/PokeAPI/sprites) at the revision pinned in `scripts/generate_sprites.py`. One sheet holds species introduced in each generation. The browser loads a sheet only when a visible Pokémon needs it; forms currently use their species image. To regenerate the sheets, install ImageMagick 7 and run `npm run generate:sprites`, then `npm run format`. The generated sheets are committed, so ordinary development and deployment do not need ImageMagick or network access. The images retain their original owners' rights and are not covered by the application's Apache license; see [DATA-LICENSES.md](public/DATA-LICENSES.md).

The interface uses a local copy of [Nunito](public/NUNITO-LICENSE.txt) under the SIL Open Font License.

The [meadow backdrop](public/meadow.png) is an original pixel drawing inspired by [Mount Coronet and Lake Verity in Sinnoh](https://diamondpearl.pokemon.com/en-us/story/). The pink flowers are based on [Gracideas](https://bulbapedia.bulbagarden.net/wiki/Gracidea_Flower).

Edit the indexed PNG at its native size of 132 × 64. The tracker draws the meadow, shadow and trainee together on one 132 × 64 canvas so their pixel boundaries stay aligned at fractional display scales. The browser enlarges the canvas by 3× on desktop and 2× in the compact layout, cropping the landscape at the panel edges.

The tracker measures each trainee sprite once per species to fit the shadow to its stance. Flying and swimming poses have a lighter shadow below the body. If you replace the sprite sheets, review the [pose list](src/sprite-poses.ts) against the new artwork.

The Poké Ball has three pixel drawings. The header displays the [20 px](public/ball-20.png) or [16 px](public/ball-16.png) version at 2×. The [32 px](public/ball-32.png) version stands in for missing sprites. Browser tabs use the 16 px and 32 px versions.

## Development

Use Node.js 24.24.0+ within 24.x (LTS) or 26.15.0+ within 26.x (Current); `.nvmrc` selects Node 24.24.0 for development and CI.

```sh
npm ci
npm run dev
```

Basaltwater on Debian is the reference development environment, following the
[shared project standards](https://github.com/bluehexagons/basaltwater/blob/main/docs/agents/project-standards.md).
Ordinary Node and npm also work on Linux and Windows 11. Select `.nvmrc` with
`nvm use`, or use `basaltw node exec -- npm run check` on Basaltwater without
changing its default Node version. Run `npm run check`, `npm test`, and
`npm run build` before submitting changes; the check command alone does not run
the tests or build. Preserve the committed data and sprite sheets under
`public/`; ordinary development does not require regenerating them.

- `npm run build` — type-check and create the production bundle
- `npm run generate:sprites` — regenerate the pinned sprite sheets (requires ImageMagick 7 and network access)
- `npm test` — run unit tests
- `npm run check` — lint, format-check, and type-check
- `npm run check:fix` — apply lint fixes and formatting
- `npm run preview` — serve the production bundle

### Basaltwater

Use `basaltw node exec -- npm ci` and `basaltw node exec -- npm run dev` to
develop with the pinned runtime. T3 Code also offers actions to install,
start the loopback preview, check, test and build. New T3 worktrees install
the locked dependencies during setup.

The [Basaltwater manifest](basaltwater.json) uses the same npm scripts as
GitHub Actions. Use a Basaltwater build that supports
[`live_checks`](https://github.com/bluehexagons/basaltwater/blob/main/docs/services/release-and-live-checks.md).
If `basaltw manifest live-checks --help` is unavailable, older builds may reject
the entire manifest. The native npm commands above still work.

To run the entire pipeline from a clean install locally, stop the dev server
first, then run these commands from the project root.

```sh
basaltw manifest survey
basaltw manifest check
basaltw manifest ci --dry-run
basaltw node exec -- basaltw manifest ci
basaltw manifest check-output --component site --mount /effort_values/ --require-complete
```

The static component builds only `dist/` for serving. It is the only generated
directory declared for cleanup. Worker enrollment, domains and access settings
are managed outside this repository. GitHub Pages deployment remains unchanged.

#### Asset caching

Vite writes the JavaScript, stylesheet and font with content hashes under
`dist/_immutable/`. Basaltwater’s static server can cache them for a year.
Keep fixed names such as `index.html`, generation data and sprite sheets
outside that directory so browsers can pick up changes at the same URL.
After building, run `basaltw manifest rehearse --output dist --mount /effort_values/`
on Linux with Nginx to check the generated serving rules locally.

[GitHub Pages controls its own response headers](https://github.com/orgs/community/discussions/60087).
It currently sends `Cache-Control: max-age=600` even for hashed files, so the
live check can report `fingerprint_rechecked` warnings. After ten minutes
a browser can revalidate an unchanged file with its ETag and receive a
`304 Not Modified` without downloading the contents again.

#### Check the deployed planner

Run `basaltw manifest live-checks` to check GitHub Pages. To run just one check,
append `--check site` or `--check assets`.

- **site** checks the page and files referenced by HTML and CSS. A host configured
  with Basaltwater live checks runs it daily. The manifest alone starts no timer.
- **assets** compares the generation data, sprite sheets and meadow loaded by
  JavaScript against this checkout’s `public/` files. Run it on demand after
  deployment so an unpublished change to those files won’t trigger a false alarm.

The asset check also works with Node alone, without installing dependencies.

```sh
node scripts/check-live-assets.ts https://bluehexagons.github.io/effort_values/
```

## Code layout

- `src/main.ts` binds the app and starts the initial render.
- `src/app.ts` owns profile loading, the current Pokémon list, and autosave.
- `src/controls.ts` binds search, filter, sort, generation, share, and reset controls.
- `src/workspace.ts` handles saved Pokémon, battles, undo and drag and drop.
- `src/trainees.ts` handles the team picker, species search and manual totals. `src/team.ts` renders the team and manages member order and removal.
- `src/view.ts` updates the DOM; `src/render.ts` contains the HTML templates, with SVG icons from `src/icons.ts`.
- `src/state-validation.ts` validates saved state; `src/storage.ts` handles local storage and share links.
- `src/types.ts`, `src/data.ts`, `src/search.ts`, and `src/training.ts` hold the shared models and game logic.
- `src/generation.ts` holds the generation-specific guidance shown in the interface.
- `src/sprites.ts` locates a species in a generated sprite sheet; `scripts/generate_sprites.py` rebuilds the sheets and manifest.

`npm run build` writes the static site to `dist/`. Vite uses relative asset paths, so the output works from a GitHub Pages project subdirectory.

The GitHub Actions workflow verifies and deploys pushes to `main`. Maintainers can also run it manually on `main`. Run the development checks locally before opening a pull request. In **Settings → Actions → General**, keep **Require approval for all external contributors** enabled so fork pull requests that add or change workflows still require maintainer approval.

## License

The application code is licensed under Apache 2.0; see [LICENSE](LICENSE). The generated data has the licenses described above. Pokémon-related names and images belong to their respective owners.
