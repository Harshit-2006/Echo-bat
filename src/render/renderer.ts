import { BatState, GameState, TILE_SIZE } from '../game/types';

const BG_COLOR = '#050508';
const FLOOR_COLOR = '#0d1018';
const WALL_FILL = '#252b3d';
const WALL_BORDER = '#3c4561';
const EXIT_COLOR = '#38f29d';
const MONSTER_COLOR = '#ff3b5c';
const BAT_BODY_COLOR = '#c9d6ff';
const BAT_WING_COLOR = '#7a8bb8';
const BAT_EYE_COLOR = '#4deeea';

function drawBat(ctx: CanvasRenderingContext2D, bat: BatState, elapsed: number): void {
  const cx = Math.round(bat.x);
  const cy = Math.round(bat.y);
  const flap = Math.sin(elapsed * 14) > 0 ? 1 : -1;

  // Wings
  ctx.fillStyle = BAT_WING_COLOR;
  ctx.fillRect(cx - 7, cy - 2 + flap, 4, 3);
  ctx.fillRect(cx + 3, cy - 2 + flap, 4, 3);

  // Body
  ctx.fillStyle = BAT_BODY_COLOR;
  ctx.fillRect(cx - 3, cy - 3, 6, 6);

  // Ears
  ctx.fillRect(cx - 3, cy - 5, 2, 2);
  ctx.fillRect(cx + 1, cy - 5, 2, 2);

  // Eyes facing direction slightly
  const eyeOffsetX = Math.round(bat.facingX);
  const eyeOffsetY = Math.round(bat.facingY);
  ctx.fillStyle = BAT_EYE_COLOR;
  ctx.fillRect(cx - 2 + eyeOffsetX, cy - 1 + eyeOffsetY, 1, 1);
  ctx.fillRect(cx + 1 + eyeOffsetX, cy - 1 + eyeOffsetY, 1, 1);
}

export function renderGame(
  ctx: CanvasRenderingContext2D,
  state: GameState,
): void {
  const { level, bat, monster, elapsed } = state;
  const widthPx = level.width * TILE_SIZE;
  const heightPx = level.height * TILE_SIZE;

  ctx.fillStyle = BG_COLOR;
  ctx.fillRect(0, 0, widthPx, heightPx);

  for (let row = 0; row < level.height; row++) {
    for (let col = 0; col < level.width; col++) {
      const tile = level.tiles[row][col];
      const x = col * TILE_SIZE;
      const y = row * TILE_SIZE;

      if (tile === 'wall') {
        ctx.fillStyle = WALL_FILL;
        ctx.fillRect(x, y, TILE_SIZE, TILE_SIZE);
        ctx.fillStyle = WALL_BORDER;
        ctx.fillRect(x, y, TILE_SIZE, 2);
        ctx.fillRect(x, y, 2, TILE_SIZE);
      } else if (tile === 'exit') {
        ctx.fillStyle = FLOOR_COLOR;
        ctx.fillRect(x, y, TILE_SIZE, TILE_SIZE);
        ctx.fillStyle = EXIT_COLOR;
        ctx.fillRect(x + 4, y + 4, TILE_SIZE - 8, TILE_SIZE - 8);
        ctx.fillStyle = '#050508';
        ctx.fillRect(x + 8, y + 8, TILE_SIZE - 16, TILE_SIZE - 16);
      } else {
        ctx.fillStyle = FLOOR_COLOR;
        ctx.fillRect(x, y, TILE_SIZE, TILE_SIZE);
      }
    }
  }

  if (monster) {
    const mx = Math.round(monster.x);
    const my = Math.round(monster.y);
    ctx.fillStyle = MONSTER_COLOR;
    ctx.fillRect(mx - 6, my - 6, 12, 12);
    ctx.fillStyle = '#050508';
    ctx.fillRect(mx - 3, my - 2, 2, 2);
    ctx.fillRect(mx + 1, my - 2, 2, 2);
  }

  drawBat(ctx, bat, elapsed);
}

