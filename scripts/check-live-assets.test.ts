import { readFile } from "node:fs/promises";
import { afterEach, expect, it, vi } from "vitest";
import { checkLiveAssets } from "./check-live-assets.ts";

afterEach(() => vi.unstubAllGlobals());

it("checks each generation and the meadow under the project URL", async () => {
  const paths: string[] = [];
  vi.stubGlobal("fetch", async (url: URL) => {
    paths.push(url.pathname);
    const file = url.pathname.replace(/^\/planner\//, "../public/");
    const bytes = await readFile(new URL(file, import.meta.url));
    return new Response(new Uint8Array(bytes));
  });
  await checkLiveAssets("https://example.org/planner");
  expect(paths).toContain("/planner/meadow.png");
  for (let generation = 1; generation <= 9; generation++) {
    expect(paths).toContain(`/planner/data/gen${generation}.json`);
    expect(paths).toContain(`/planner/sprites/gen${generation}.png`);
  }
});

it.each([
  [404, "HTTP 404"],
  [200, "contents differ"],
] as const)(
  "reports the affected file on a bad %i response",
  async (status, reason) => {
    vi.stubGlobal(
      "fetch",
      async () => new Response("<html></html>", { status }),
    );
    await expect(
      checkLiveAssets("https://example.org/planner/"),
    ).rejects.toThrow(`https://example.org/planner/meadow.png — ${reason}`);
  },
);
