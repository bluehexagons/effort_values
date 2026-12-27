import { airborne } from "./sprite-poses.ts";
import { spriteCellSize } from "./sprite-sheets.ts";
import type { spriteForDex } from "./sprites.ts";

type Footprint = { left: number; bottom: number; width: number };
const standard: Footprint = { left: 9, bottom: 35, width: 22 };
const footprints = new Map<number, Footprint & { hovering: boolean }>();

const measureFootprint = (
  rgba: Uint8ClampedArray,
  hovering: boolean,
): Footprint => {
  const size = spriteCellSize;
  let bottom = -1;
  let left = size;
  let right = 0;
  let sum = 0;
  let count = 0;

  // Read upwards. Both feet usually fall within the last four visible rows,
  // even when the pose puts one a few pixels higher than the other.
  for (let y = size - 1; y >= 0; y--) {
    for (let x = 0; x < size; x++) {
      const alpha = rgba[(y * size + x) * 4 + 3]!;
      if (alpha < 128) continue;
      if (bottom < 0) bottom = y;
      if (bottom - y < 4) {
        left = Math.min(left, x);
        right = Math.max(right, x + 1);
      }
      sum += x + 0.5;
      count++;
    }
  }
  if (!count) return standard;

  const body = Math.round(sum / count);
  // A flying pose has no contact points. Use its center of mass and area.
  if (hovering) {
    const radius = Math.max(7, Math.round(Math.sqrt(count) / 2));
    return { left: body - radius, bottom, width: radius * 2 };
  }
  // Keep some shade beneath the body even if only a limb or tail hangs low.
  left = Math.min(left, body - 5);
  right = Math.max(right, body + 5);
  // Preserve odd widths so both sides get exactly two pixels of padding.
  return { left: left - 2, bottom, width: right - left + 4 };
};

const readFootprint = (
  sprite: HTMLImageElement,
  x: number,
  y: number,
  hovering: boolean,
) => {
  const size = spriteCellSize;
  const cell = document.createElement("canvas");
  cell.width = cell.height = size;
  const ctx = cell.getContext("2d");
  if (!ctx) return standard;
  ctx.drawImage(sprite, x, y, size, size, 0, 0, size, size);
  let pixels: ImageData;
  try {
    pixels = ctx.getImageData(0, 0, size, size);
  } catch {
    // Some browsers allow drawing images but block reading canvas pixels.
    return standard;
  }
  return measureFootprint(pixels.data, hovering);
};

export const spriteFootprint = (
  sprite: HTMLImageElement,
  { dex, x, y }: NonNullable<ReturnType<typeof spriteForDex>>,
) => {
  const cached = footprints.get(dex);
  if (cached) return cached;
  const hovering = airborne.has(dex);
  const footprint = { ...readFootprint(sprite, x, y, hovering), hovering };
  footprints.set(dex, footprint);
  return footprint;
};

export const drawShadow = (
  ctx: Pick<CanvasRenderingContext2D, "fillStyle" | "fillRect">,
  x: number,
  y: number,
  width: number,
  hovering = false,
) => {
  // One row per native pixel. Let the meadow show through both bands.
  const row = (offset: number, fraction: number) => {
    const inset = Math.round((width * (1 - fraction)) / 2);
    ctx.fillRect(x + inset, y + offset, width - 2 * inset, 1);
  };
  ctx.fillStyle = hovering
    ? "rgba(20, 96, 85, 0.16)"
    : "rgba(20, 96, 85, 0.24)";
  row(-2, 0.6);
  row(-1, 0.88);
  row(0, 1);
  row(1, 0.88);
  row(2, 0.6);
  ctx.fillStyle = hovering
    ? "rgba(20, 96, 85, 0.24)"
    : "rgba(20, 96, 85, 0.36)";
  row(-1, 0.55);
  row(0, 0.8);
  row(1, 0.55);
};
