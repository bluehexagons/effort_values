import { totalYield } from "./data.ts";
import { icon } from "./icons.ts";
import { spriteForDex } from "./sprites.ts";
import {
  battlesToGoal,
  calculateBattleBatch,
  goalProgress,
  MAX_BATTLES,
  totalStats,
} from "./training.ts";
import {
  emptyEvs,
  type Generation,
  type Pokemon,
  statCap,
  statLabels,
  type StatKey,
  statsForGeneration,
  totalCap,
  type Trainee,
} from "./types.ts";

export const escapeHtml = (value: string | number): string =>
  String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");

export const sprite = (pokemon?: Pokemon): string => {
  const sheet = pokemon && spriteForDex(pokemon.dex);
  const fallback = '<span class="sprite-fallback" aria-hidden="true"></span>';
  if (!sheet) return `<span class="sprite-wrap no-sprite">${fallback}</span>`;
  return `<span class="sprite-wrap"><span class="sprite-art"><img src="${sheet.url}" alt="" width="${sheet.width}" height="${sheet.height}" loading="lazy" decoding="async" style="left:-${sheet.x}px;top:-${sheet.y}px" /></span>${fallback}</span>`;
};

export const statLabel = (stat: StatKey): string =>
  `<span class="stat ${stat}">${icon(stat)}${statLabels[stat]}</span>`;

const yields = (evs: Pokemon["evs"], generation: Generation): string => {
  const badges = statsForGeneration(generation)
    .filter((stat) => evs[stat] > 0)
    .map((stat) => {
      const value = evs[stat];
      const amount = value < 1000 ? value : value.toLocaleString("en-US");
      return `<span class="yield ${stat}">+${amount} ${statLabels[stat]}</span>`;
    });
  return `<span class="yields">${badges.join("") || "No yield"}</span>`;
};

export const identity = (pokemon: Pokemon): string =>
  `${sprite(pokemon)}<span class="name">${escapeHtml(pokemon.name)}<small>#${pokemon.dex}</small></span>`;

export const renderResult = (
  pokemon: Pokemon,
  generation: Generation,
  dimmed: boolean,
  saved: boolean,
): string => {
  const name = escapeHtml(pokemon.name);
  const detailLabel = dimmed
    ? ` aria-label="${name} #${pokemon.dex}, outside filters"`
    : "";
  return `<article class="result${generation <= 2 ? " legacy" : ""}${dimmed ? " dim" : ""}" data-id="${pokemon.id}" draggable="true">
    <button class="identity plain" data-action="details" title="View ${name} and log battles"${detailLabel}>${identity(pokemon)}</button>
    ${yields(pokemon.evs, generation)}
    <div class="result-actions">
      <button class="plain favorite" data-action="reference" aria-pressed="${saved}" aria-label="Save ${name}" title="${saved ? "Remove from saved" : "Save for later"}">${icon("star")}</button>
      <button class="add-yield" data-action="yield" aria-label="Log 1 win against ${name}" title="Log one win against ${name}">${icon("plus")}<span>1 win</span></button>
    </div>
  </article>`;
};

export const traineeName = (trainee: Trainee): string =>
  escapeHtml(trainee.name || "Unnamed trainee");

export const traineeSprite = (
  trainee: Trainee,
  pokemon: readonly Pokemon[],
): Pokemon | undefined =>
  pokemon.find((entry) =>
    trainee.speciesId
      ? entry.id === trainee.speciesId
      : entry.name.toLowerCase() === trainee.name.toLowerCase(),
  );

export const teamLabel = (
  trainee: Trainee,
  index: number,
  species?: Pokemon,
): string =>
  `${index + 1}. ${traineeName(trainee)}${species && species.name !== trainee.name ? ` (${escapeHtml(species.name)})` : ""}`;

export const goalSummary = ({
  total,
  reached,
}: ReturnType<typeof goalProgress>): string =>
  total === 1
    ? reached
      ? "Goal met"
      : "Goal in progress"
    : `${reached} of ${total} goals met`;

export const renderTracker = (
  trainee: Trainee | undefined,
  generation: Generation,
  lastBattle: string,
  teamStrip = "",
): string => {
  const scene =
    '<div class="scene" aria-hidden="true"><canvas width="132" height="64"></canvas></div>';
  if (!trainee)
    return `${scene}<div class="empty"><strong>Who’s training?</strong>
    <button class="primary" data-action="add-trainee">${icon("plus")}Add trainee</button></div>`;
  const cap = statCap(generation);
  const total = totalStats(trainee, generation);
  const limit = totalCap(generation);
  const stats = statsForGeneration(generation);
  const progress = goalProgress(trainee, generation);
  const rows = stats
    .map((stat) => {
      const value = trainee.evs[stat];
      const goal = trainee.goals?.[stat];
      const reached = goal && value >= goal;
      return `<div class="stat-row ${stat}">${statLabel(stat)}
      <span class="track">${value ? `<span style="width:${(100 * value) / cap}%"></span>` : ""}${goal ? `<i style="left:${(100 * goal) / cap}%"></i>` : ""}</span>
      <strong>${value.toLocaleString("en-US")}${goal ? `<span class="goal-value${reached ? " reached" : ""}"> / ${goal.toLocaleString("en-US")}${reached ? icon("check") : ""}</span>` : ""}</strong>
    </div>`;
    })
    .join("");
  const totalText = limit
    ? `<strong>${total}</strong> / ${limit}`
    : `<strong>${cap.toLocaleString("en-US")}</strong> per stat`;
  const totalBar = limit
    ? `<div class="track overall">${stats
        .filter((stat) => trainee.evs[stat] > 0)
        .map(
          (stat) =>
            `<span class="${stat}" style="width:${(100 * trainee.evs[stat]) / limit}%"></span>`,
        )
        .join("")}</div>`
    : "";
  return `${scene}${teamStrip}
    <div class="tracker-top">
      <button data-action="team" class="plain trainee-name" title="Manage team" aria-haspopup="dialog"><span>${traineeName(trainee)}</span>${icon("down")}</button>
      <button data-action="edit-trainee" class="plain edit" aria-label="Edit trainee and totals">${icon("edit")}Edit</button>
    </div>
    <div class="total${limit && total > limit ? " warning" : ""}">
      <div class="total-summary"><span>${limit ? "Total EVs" : "Stat experience"}</span><span>${totalText}</span></div>${totalBar}
    </div>
    <button class="plain expand" aria-controls="stats" aria-expanded="false" data-action="expand">Stats ${icon("down")}</button>
    <div id="stats">
      <div class="stat-list">
        ${
          progress.total
            ? `<div class="goal-summary"><span>${goalSummary(progress)}</span>
          ${progress.shortfall ? `<span class="warning">${progress.shortfall} EV${progress.shortfall === 1 ? "" : "s"} over budget</span>` : `<span>${progress.remaining.toLocaleString("en-US")} left</span>`}
        </div>`
            : ""
        }
        ${rows}
      </div>
      ${lastBattle ? `<div class="last-battle">Last battle <strong>${escapeHtml(lastBattle)}</strong></div>` : '<p class="battle-hint">Select a Pokémon to log multiple wins.</p>'}
      <div class="tracker-actions">
        <button class="plain" data-action="undo" ${lastBattle ? "" : "disabled"}>${icon("undo")}Undo</button>
        <button class="plain text-action" data-action="goals" aria-haspopup="dialog">${icon("goal")}Goals</button>
        <button class="plain" data-action="reset-trainee" ${total ? "" : "disabled"}>${icon("reset")}Reset</button>
      </div>
    </div>`;
};

export const renderDetails = (
  pokemon: Pokemon,
  generation: Generation,
  dimmed = false,
): string => {
  const name = escapeHtml(pokemon.name);
  const url = `https://bulbapedia.bulbagarden.net/wiki/${encodeURIComponent(pokemon.name.split(" (")[0] ?? pokemon.name)}_(Pok%C3%A9mon)`;
  const amount = totalYield(pokemon, generation);
  return `<h3><a target="_blank" rel="noopener noreferrer" href="${url}" title="View ${name} on Bulbapedia" aria-label="${name} on Bulbapedia">${name} ${icon("external")}</a><small>#${pokemon.dex}</small></h3>
    <p>${dimmed ? "Outside filters · " : ""}${generation <= 2 ? "Stat experience" : `${amount} EV${amount === 1 ? "" : "s"}`} per battle</p>
    ${yields(pokemon.evs, generation)}
    ${pokemon.id !== pokemon.dex ? '<small class="sprite-note">Species sprite shown</small>' : ""}`;
};

export const renderGoalPlan = (
  pokemon: Pokemon,
  generation: Generation,
  trainee: Trainee,
): string => {
  if (!trainee.goals) return "";
  const groups = new Map<number | null, string[]>();
  for (const stat of statsForGeneration(generation)) {
    const goal = trainee.goals[stat];
    if (!goal || trainee.evs[stat] >= goal || !pokemon.evs[stat]) continue;
    const count = battlesToGoal(trainee, pokemon, generation, stat);
    const batch = count === null ? null : Math.min(count, MAX_BATTLES);
    const rows = groups.get(batch) ?? [];
    const note =
      count && count > MAX_BATTLES
        ? `${count.toLocaleString("en-US")} battles`
        : `goal ${goal.toLocaleString("en-US")}`;
    rows.push(`<span>${statLabel(stat)} ${note}</span>`);
    groups.set(batch, rows);
  }
  return Array.from(groups, ([batch, rows], index) => {
    const id = `goal-plan-${index}`;
    const action = batch
      ? `<button type="button" class="plain text-action" data-count="${batch}" aria-describedby="${id}">Use ${batch} ${batch === 1 ? "battle" : "battles"}</button>`
      : '<span class="warning">Blocked by EV cap</span>';
    return `<div class="goal-plan"><div id="${id}">${rows.join("")}</div>${action}</div>`;
  }).join("");
};

export const renderBattlePreview = (
  pokemon: Pokemon,
  generation: Generation,
  trainee: Trainee,
  count: number,
): { html: string; canLog: boolean } => {
  const { evs, gained } = calculateBattleBatch(
    trainee,
    pokemon,
    generation,
    count,
  );
  const expected = totalYield(pokemon, generation) * count;
  if (!gained) {
    const limit = totalCap(generation);
    const message =
      expected === 0
        ? "This Pokémon gives no training points."
        : limit !== null && totalStats(trainee, generation) >= limit
          ? `The trainee has reached the ${limit} EV limit.`
          : "The stats this Pokémon trains are already at their caps.";
    return { html: `<p>${message}</p>`, canLog: false };
  }
  const limited = gained < expected;
  const projections = statsForGeneration(generation)
    .map((stat) => {
      const goal = trainee.goals?.[stat];
      const after = evs[stat];
      if (!goal || after === trainee.evs[stat]) return "";
      const delta = after - goal;
      const note =
        delta > 0
          ? `${delta.toLocaleString("en-US")} over goal`
          : delta === 0
            ? "Goal met"
            : `${(-delta).toLocaleString("en-US")} left`;
      return `<p>${statLabels[stat]} ${trainee.evs[stat].toLocaleString("en-US")} → ${after.toLocaleString("en-US")} · <strong${delta > 0 ? ' class="warning"' : ""}>${note}</strong></p>`;
    })
    .join("");
  const { shortfall } = goalProgress({ ...trainee, evs }, generation);
  const warning = shortfall
    ? `<p class="warning">Your goals would exceed the EV limit by ${shortfall}.</p>`
    : "";
  if (count === 1 && !limited)
    return { html: projections + warning, canLog: true };

  const gains = emptyEvs();
  for (const stat of statsForGeneration(generation))
    gains[stat] = evs[stat] - trainee.evs[stat];
  const title = generation <= 2 ? "Stat experience gain" : "EV gain";
  const capNote = limited ? " · Limited by training caps" : "";
  return {
    html: `<p><strong>${title}</strong>${capNote}</p>${yields(gains, generation)}${projections}${warning}`,
    canLog: true,
  };
};

export const renderBrowser = (
  multiple: boolean,
  trainee?: Trainee,
  team: readonly Trainee[] = [],
  pokemon: readonly Pokemon[] = [],
): string =>
  `<div id="dex-browser">
    <div id="detail-art">
      <div class="scene" aria-hidden="true"></div>
      ${
        multiple
          ? `<button class="previous" aria-label="Previous Pokémon" aria-keyshortcuts="ArrowLeft">${icon("left")}</button>
      <button class="next" aria-label="Next Pokémon" aria-keyshortcuts="ArrowRight">${icon("right")}</button>`
          : ""
      }
    </div>
    <div class="details" aria-live="polite" aria-atomic="true"></div>
  </div>
  <div id="battle-goals"></div>
  <form id="battle-form">
    <label>Battles<input aria-label="Number of battles" id="battle-count" type="number" inputmode="numeric" min="1" max="${MAX_BATTLES}" required value="1"></label>
    ${
      team.length > 1
        ? `<label>Trainee<select id="battle-trainee">${team
            .map(
              (member, index) =>
                `<option value="${escapeHtml(member.id)}"${member.id === trainee?.id ? " selected" : ""}>${teamLabel(member, index, traineeSprite(member, pokemon))}</option>`,
            )
            .join("")}</select></label>`
        : ""
    }
    <div id="battle-preview" role="status" aria-atomic="true"></div>
    <button id="log-battle" class="primary" type="submit" aria-describedby="battle-preview">${icon("plus")}<span>${trainee ? "Log 1 win" : "Add a trainee to log battles"}</span></button>
  </form>
  <button id="train-this" class="plain text-action"></button>`;
