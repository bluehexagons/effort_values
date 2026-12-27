import { afterEach, describe, expect, it, vi } from "vitest";
import { drawScene } from "./scene.ts";
import { defaultState, emptyEvs } from "./types.ts";

afterEach(() => vi.unstubAllGlobals());

const setup = () => {
  vi.stubGlobal(
    "Image",
    class {
      src = "";
      async decode() {
        if (this.src.endsWith("gen1.png")) throw new Error("Sheet unavailable");
      }
    },
  );
  return {
    drawImage: vi.fn<(image: CanvasImageSource, ...args: number[]) => void>(),
    fillRect: vi.fn<CanvasRenderingContext2D["fillRect"]>(),
    fillStyle: "",
  };
};

describe("trainee scene", () => {
  it("draws the meadow and Pikipek at native size on the same grid", async () => {
    const ctx = setup();
    const bird = { id: "731", name: "Pikipek", dex: "731", evs: emptyEvs() };
    await drawScene(ctx, bird, [bird]);
    expect(ctx.drawImage.mock.calls).toEqual([
      [{ src: expect.stringMatching(/meadow\.png$/) }, 0, 0],
      [
        { src: expect.stringMatching(/sprites\/gen7\.png$/) },
        360,
        0,
        40,
        40,
        46,
        12,
        40,
        40,
      ],
    ]);
    expect(ctx.fillRect).toHaveBeenCalled();
  });

  it("centers the Poké Ball when a sprite sheet fails", async () => {
    const ctx = setup();
    const starter = defaultState().trainees[0];
    await drawScene(ctx, starter, [
      { id: "025", name: "Pikachu", dex: "025", evs: emptyEvs() },
    ]);
    expect(ctx.drawImage).toHaveBeenLastCalledWith(
      { src: expect.stringMatching(/ball-32\.png$/) },
      50,
      16,
    );
  });

  it("leaves the meadow clear when the team is empty", async () => {
    const ctx = setup();
    await drawScene(ctx, undefined, []);
    expect(ctx.drawImage).toHaveBeenCalledExactlyOnceWith(
      { src: expect.stringMatching(/meadow\.png$/) },
      0,
      0,
    );
    expect(ctx.fillRect).not.toHaveBeenCalled();
  });
});
