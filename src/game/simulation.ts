import { isWallTile, parseLevel } from './level';
import { GameState, InputState, LevelData, TILE_SIZE } from './types';

const BAT_RADIUS = 7;
const BAT_SPEED = 115; // pixels per second
const MONSTER_RADIUS = 8;

export function createGameState(levelRows: readonly string[]): GameState {
  const level = parseLevel(levelRows);

  return {
    level,
    bat: {
      x: level.spawn.x,
      y: level.spawn.y,
      radius: BAT_RADIUS,
      speed: BAT_SPEED,
      facingX: 1,
      facingY: 0,
    },
    monster: level.monsterSpawn
      ? {
          x: level.monsterSpawn.x,
          y: level.monsterSpawn.y,
          radius: MONSTER_RADIUS,
        }
      : null,
    elapsed: 0,
  };
}

function resolveCircleWallCollisions(
  level: LevelData,
  x: number,
  y: number,
  radius: number,
): { x: number; y: number } {
  let nextX = x;
  let nextY = y;

  const minCol = Math.floor((nextX - radius) / TILE_SIZE) - 1;
  const maxCol = Math.floor((nextX + radius) / TILE_SIZE) + 1;
  const minRow = Math.floor((nextY - radius) / TILE_SIZE) - 1;
  const maxRow = Math.floor((nextY + radius) / TILE_SIZE) + 1;

  for (let row = minRow; row <= maxRow; row++) {
    for (let col = minCol; col <= maxCol; col++) {
      if (!isWallTile(level, col, row)) {
        continue;
      }

      const rectLeft = col * TILE_SIZE;
      const rectRight = rectLeft + TILE_SIZE;
      const rectTop = row * TILE_SIZE;
      const rectBottom = rectTop + TILE_SIZE;

      const closestX = Math.max(rectLeft, Math.min(nextX, rectRight));
      const closestY = Math.max(rectTop, Math.min(nextY, rectBottom));

      const dx = nextX - closestX;
      const dy = nextY - closestY;
      const distSq = dx * dx + dy * dy;

      if (distSq >= radius * radius) {
        continue;
      }

      if (distSq > 1e-6) {
        const dist = Math.sqrt(distSq);
        const overlap = radius - dist;
        nextX += (dx / dist) * overlap;
        nextY += (dy / dist) * overlap;
      } else {
        // Center is inside the tile; push out along shallowest axis
        const leftPen = nextX - rectLeft;
        const rightPen = rectRight - nextX;
        const topPen = nextY - rectTop;
        const bottomPen = rectBottom - nextY;
        const minPen = Math.min(leftPen, rightPen, topPen, bottomPen);

        if (minPen === leftPen) nextX = rectLeft - radius;
        else if (minPen === rightPen) nextX = rectRight + radius;
        else if (minPen === topPen) nextY = rectTop - radius;
        else nextY = rectBottom + radius;
      }
    }
  }

  return { x: nextX, y: nextY };
}

export function stepSimulation(
  state: GameState,
  input: InputState,
  dt: number,
): void {
  state.elapsed += dt;

  let moveX = input.moveX;
  let moveY = input.moveY;
  const mag = Math.hypot(moveX, moveY);

  if (mag > 0) {
    moveX /= mag;
    moveY /= mag;
    state.bat.facingX = moveX;
    state.bat.facingY = moveY;

    const targetX = state.bat.x + moveX * state.bat.speed * dt;
    const targetY = state.bat.y + moveY * state.bat.speed * dt;

    // Two-pass resolution ensures smooth sliding along walls and corners
    const afterX = resolveCircleWallCollisions(
      state.level,
      targetX,
      state.bat.y,
      state.bat.radius,
    );
    const afterY = resolveCircleWallCollisions(
      state.level,
      afterX.x,
      targetY,
      state.bat.radius,
    );

    state.bat.x = afterY.x;
    state.bat.y = afterY.y;
  }
}

