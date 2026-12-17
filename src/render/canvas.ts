import { TILE_SIZE } from '../game/types';

export function fitCanvasToWindow(
  canvas: HTMLCanvasElement,
  ctx: CanvasRenderingContext2D,
  levelWidth: number,
  levelHeight: number,
): void {
  const logicalWidth = levelWidth * TILE_SIZE;
  const logicalHeight = levelHeight * TILE_SIZE;

  if (canvas.width !== logicalWidth || canvas.height !== logicalHeight) {
    canvas.width = logicalWidth;
    canvas.height = logicalHeight;
  }

  const padding = 16;
  const availWidth = Math.max(100, window.innerWidth - padding);
  const availHeight = Math.max(100, window.innerHeight - padding);
  const scale = Math.min(availWidth / logicalWidth, availHeight / logicalHeight);

  canvas.style.width = `${Math.floor(logicalWidth * scale)}px`;
  canvas.style.height = `${Math.floor(logicalHeight * scale)}px`;

  ctx.imageSmoothingEnabled = false;
}

