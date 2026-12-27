import { afterEach, describe, expect, it, vi } from "vitest";
import { drawScene } from "./scene.ts";
import { spriteCellSize } from "./sprite-sheets.ts";
import { defaultState, emptyEvs } from "./types.ts";

afterEach(() => vi.unstubAllGlobals());

const setup = () => {
  const data = new Uint8ClampedArray(spriteCellSize * spriteCellSize * 4);
  const fill = (left: number, top: number, width: number, height: number) => {
    for (let y = top; y < top + height; y++) {
      for (let x = left; x < left + width; x++)
        data[(y * spriteCellSize + x) * 4 + 3] = 255;
    }
  };
  const getImageData = vi.fn<() => { data: Uint8ClampedArray }>(() => ({
    data,
  }));
  vi.stubGlobal("document", {
    createElement: () => ({
      getContext: () => ({ drawImage() {}, getImageData }),
    }),
  });
  vi.stubGlobal(
    "Image",
    class {
      src = "";
      async decode() {
        if (this.src.endsWith("gen2.png")) throw new Error("Sheet unavailable");
      }
    },
  );
  return {
    fill,
    getImageData,
    drawImage: vi.fn<(image: CanvasImageSource, ...args: number[]) => void>(),
    fillRect: vi.fn<CanvasRenderingContext2D["fillRect"]>(),
    fillStyle: "",
  };
};

describe("trainee scene", () => {
  it("paints the meadow while the sprite sheet is still loading", async () => {
    const ctx = setup();
    const sheet = Promise.withResolvers<void>();
    vi.stubGlobal(
      "Image",
      class {
        src = "";
        async decode() {
          if (this.src.endsWith("gen5.png")) await sheet.promise;
        }
      },
    );
    const dog = { id: "506", name: "Lillipup", dex: "506", evs: emptyEvs() };
    const drawing = drawScene(ctx, dog, [dog]);
    try {
      await vi.waitFor(() =>
        expect(ctx.drawImage).toHaveBeenCalledExactlyOnceWith(
          { src: expect.stringMatching(/meadow\.png$/) },
          0,
          0,
        ),
      );
    } finally {
      sheet.resolve();
      await drawing;
    }
    expect(ctx.drawImage).toHaveBeenCalledTimes(2);
  });

  it("draws the meadow and Pikipek at native size on the same grid", async () => {
    const ctx = setup();
    ctx.fill(14, 4, 12, 32);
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
    expect(ctx.fillRect).toHaveBeenCalledWith(58, 47, 16, 1);
  });

  it("centers the shadow on staggered feet despite a raised tail", async () => {
    const ctx = setup();
    ctx.fill(8, 8, 14, 24);
    ctx.fill(6, 32, 5, 3);
    ctx.fill(18, 32, 5, 4);
    ctx.fill(22, 13, 12, 7);
    const starter = defaultState().trainees[0];
    const pokemon = [
      { id: "025", name: "Pikachu", dex: "025", evs: emptyEvs() },
    ];
    await drawScene(ctx, starter, pokemon);
    expect(ctx.fillRect).toHaveBeenCalledWith(50, 47, 21, 1);
    expect(ctx.fillRect.mock.calls.flat().every(Number.isInteger)).toBe(true);
    await drawScene(ctx, starter, pokemon);
    expect(ctx.getImageData).toHaveBeenCalledTimes(1);
  });

  it("keeps short, broad sprites and their shadows on the grass", async () => {
    const ctx = setup();
    ctx.fill(5, 10, 30, 18);
    const team = { id: "925", name: "Maushold", dex: "925", evs: emptyEvs() };
    await drawScene(ctx, team, [team]);
    expect(ctx.drawImage.mock.calls.at(-1)?.slice(-4)).toEqual([
      46, 17, 40, 40,
    ]);
    expect(ctx.fillRect).toHaveBeenCalledWith(49, 44, 34, 1);
  });

  it("leaves air below a low wing and keeps the shadow under the body", async () => {
    const ctx = setup();
    ctx.fill(10, 8, 20, 16);
    ctx.fill(30, 23, 2, 13);
    const bird = { id: "278", name: "Wingull", dex: "278", evs: emptyEvs() };
    await drawScene(ctx, bird, [bird]);
    expect(ctx.drawImage.mock.calls.at(-1)?.slice(-4)).toEqual([46, 9, 40, 40]);
    expect(ctx.fillRect).toHaveBeenCalledWith(58, 48, 18, 1);
    expect(Math.min(...ctx.fillRect.mock.calls.map(([, y]) => y))).toBe(46);
  });

  it("still draws the trainee if the browser blocks reading canvas pixels", async () => {
    const ctx = setup();
    ctx.getImageData.mockImplementationOnce(() => {
      throw new Error("Unavailable");
    });
    const fox = { id: "133", name: "Eevee", dex: "133", evs: emptyEvs() };
    await drawScene(ctx, fox, [fox]);
    expect(ctx.drawImage.mock.calls.at(-1)?.slice(-4)).toEqual([
      46, 12, 40, 40,
    ]);
    expect(ctx.fillRect).toHaveBeenCalledWith(55, 47, 22, 1);
  });

  it("centers the Poké Ball when a sprite sheet fails", async () => {
    const ctx = setup();
    const starter = {
      id: "152",
      name: "Chikorita",
      dex: "152",
      evs: emptyEvs(),
    };
    await drawScene(ctx, starter, [starter]);
    expect(ctx.fillRect).toHaveBeenCalledWith(55, 47, 22, 1);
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
