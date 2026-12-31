import { loadPokemon } from "./data.ts";
import { byId } from "./dom.ts";
import { loadGenerationState, loadState, saveState } from "./storage.ts";
import { BattleHistory } from "./training.ts";
import {
  type AppState,
  defaultState,
  type Generation,
  type Pokemon,
  type Trainee,
} from "./types.ts";

export class App {
  state: AppState = defaultState();
  pokemon: Pokemon[] = [];
  readonly sessionProfiles = new Map<Generation, AppState>();
  readonly history = new BattleHistory();
  savedOnly = false;
  results: { items: Pokemon[]; matchCount: number } = {
    items: [],
    matchCount: 0,
  };
  private statusTimer?: number;

  async initialize(): Promise<void> {
    const loaded = loadState();
    let state = loaded.state;
    if (loaded.fromLink) {
      const useLink = window.confirm(
        `Load this shared Generation ${state.generation} setup? This replaces this generation’s trainees and saved Pokémon on this device. Cancel to keep your own setup.`,
      );
      if (!useLink) state = loadState(false).state;
    }
    await this.openProfile(state);
    if (loaded.fromLink)
      history.replaceState(null, "", location.href.split("#")[0]);
  }

  async selectGeneration(generation: Generation): Promise<void> {
    await this.openProfile(
      this.sessionProfiles.get(generation) ?? loadGenerationState(generation),
    );
  }

  private async openProfile(state: AppState): Promise<void> {
    const pokemon = await loadPokemon(state.generation);
    const known = new Set(pokemon.map(({ id }) => id));
    state.quickReference = state.quickReference.filter((id) => known.has(id));
    this.pokemon = pokemon;
    this.state = state;
    this.savedOnly = false;
    this.sessionProfiles.set(state.generation, state);
    this.persist();
  }

  pokemonById(id: string): Pokemon | undefined {
    return this.pokemon.find((entry) => entry.id === id);
  }

  selectedTrainee(): Trainee | undefined {
    return this.state.trainees.find(
      (entry) => entry.id === this.state.selectedTraineeId,
    );
  }

  status(message: string, undo = false): void {
    window.clearTimeout(this.statusTimer);
    byId("status-message").textContent = message;
    byId("toast-undo").hidden = !undo;
    byId("toast").hidden = false;
    this.statusTimer = window.setTimeout(() => this.hideStatus(), 3500);
  }

  hideStatus(): void {
    byId("toast").hidden = true;
    // Expanding a collapsed tracker later must not replay an old gain.
    for (const row of document.querySelectorAll(".stat-row.gained"))
      row.classList.remove("gained");
  }

  persist(): void {
    try {
      saveState(this.state);
      byId("save-error").hidden = true;
    } catch {
      byId("save-error").hidden = false;
    }
  }
}
