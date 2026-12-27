import { traineeSprite } from "./render.ts";
import { drawShadow, spriteFootprint } from "./shadow.ts";
import { spriteCellSize } from "./sprite-sheets.ts";
import { spriteForDex } from "./sprites.ts";
import type { Pokemon, Trainee } from "./types.ts";

const images = new Map<string, Promise<HTMLImageElement | null>>();

const loadImage = (url: string) => {
  const cached = images.get(url);
  if (cached) return cached;
  const image = new Image();
  image.src = url;
  const result = image.decode().then(
    () => image,
    () => {
      images.delete(url);
      return null;
    },
  );
  images.set(url, result);
  return result;
};

type SceneContext = Pick<
  CanvasRenderingContext2D,
  "drawImage" | "fillStyle" | "fillRect"
>;

export const drawScene = (
  ctx: SceneContext,
  trainee: Trainee | undefined,
  pokemon: readonly Pokemon[],
) =>
  drawPokemonScene(
    ctx,
    trainee && (traineeSprite(trainee, pokemon)?.dex ?? ""),
  );

// Composite at native resolution so fractional display scales can only round
// a pixel boundary once, even where the sprite overlaps the meadow.
export const drawPokemonScene = async (ctx: SceneContext, dex?: string) => {
  const sheet = dex && spriteForDex(dex);
  const spriteImage = sheet && loadImage(sheet.url);
  const meadow = await loadImage(`${import.meta.env.BASE_URL}meadow.png`);
  if (meadow) ctx.drawImage(meadow, 0, 0);
  if (dex === undefined) return;

  const sprite = await spriteImage;
  if (sheet && sprite) {
    const size = spriteCellSize;
    const spriteLeft = 66 - size / 2;
    const { left, bottom, width, hovering } = spriteFootprint(sprite, sheet);
    // Row 44 is the back of the clearing. Ground short poses on the grass
    // and keep at least one clear pixel below airborne poses.
    const top = hovering
      ? Math.min(12, 44 - bottom)
      : Math.max(12, 44 - bottom);
    const shadowY = hovering ? 48 : top + bottom;
    drawShadow(ctx, spriteLeft + left, shadowY, width, hovering);
    ctx.drawImage(
      sprite,
      sheet.x,
      sheet.y,
      size,
      size,
      spriteLeft,
      top,
      size,
      size,
    );
  } else {
    const ball = await loadImage(`${import.meta.env.BASE_URL}ball-32.png`);
    if (ball) {
      drawShadow(ctx, 55, 47, 22);
      ctx.drawImage(ball, 50, 16);
    }
  }
};
