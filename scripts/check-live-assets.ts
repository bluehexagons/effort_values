import { readFile } from "node:fs/promises";
import { spriteSheets } from "../src/sprite-sheets.ts";
import { generations } from "../src/types.ts";

// Vite copies these files unchanged. The planner loads them after startup,
// so a check of references in the HTML and CSS cannot see them.
const assets = [
  "meadow.png",
  ...generations.map((generation) => `data/gen${generation}.json`),
  ...spriteSheets.map(({ generation }) => `sprites/gen${generation}.png`),
];

export const checkLiveAssets = async (site: string): Promise<void> => {
  const base = new URL(site);
  if (!base.pathname.endsWith("/")) base.pathname += "/";
  const signal = AbortSignal.timeout(60_000);
  for (const path of assets) {
    const url = new URL(path, base);
    try {
      const expected = await readFile(
        new URL(`../public/${path}`, import.meta.url),
      );
      const response = await fetch(url, { signal, redirect: "manual" });
      if (response.status !== 200) throw new Error(`HTTP ${response.status}`);
      const actual = Buffer.from(await response.arrayBuffer());
      if (!expected.equals(actual))
        throw new Error(`contents differ from public/${path}`);
    } catch (error) {
      const reason = error instanceof Error ? error.message : String(error);
      throw new Error(`${url.href} — ${reason}`, { cause: error });
    }
  }
};

if (import.meta.main) {
  try {
    const site = process.argv[2];
    if (!site)
      throw new Error("Pass the deployed site URL including its project path.");
    await checkLiveAssets(site);
    console.log(`All ${assets.length} runtime assets match this checkout.`);
  } catch (error) {
    console.error(error instanceof Error ? error.message : String(error));
    process.exitCode = 1;
  }
}
