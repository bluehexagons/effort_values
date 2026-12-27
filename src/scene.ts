import { traineeSprite } from "./render.ts";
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

// Composite at native resolution so fractional display scales can only round
// a pixel boundary once, even where the sprite overlaps the meadow.
export const drawScene = async (
  ctx: Pick<CanvasRenderingContext2D, "drawImage" | "fillStyle" | "fillRect">,
  trainee: Trainee | undefined,
  pokemon: readonly Pokemon[],
) => {
  const sheet =
    trainee && spriteForDex(traineeSprite(trainee, pokemon)?.dex ?? "");
  const [meadow, sprite] = await Promise.all([
    loadImage(`${import.meta.env.BASE_URL}meadow.png`),
    sheet && loadImage(sheet.url),
  ]);
  if (meadow) ctx.drawImage(meadow, 0, 0);
  if (!trainee) return;

  ctx.fillStyle = "#74b849";
  ctx.fillRect(59, 45, 14, 6);
  ctx.fillRect(55, 46, 22, 4);
  ctx.fillRect(53, 47, 26, 2);

  if (sheet && sprite) {
    const size = spriteCellSize;
    ctx.drawImage(sprite, sheet.x, sheet.y, size, size, 46, 12, size, size);
  } else {
    const ball = await loadImage(`${import.meta.env.BASE_URL}ball-32.png`);
    if (ball) ctx.drawImage(ball, 50, 16);
  }
};
