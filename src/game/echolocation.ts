import { isWallTile } from './level';
import { alertMonsterFromNoise } from './monster';
import {
  ECHO_DOT_FADE_TIME,
  ECHO_RAY_COUNT,
  EXIT_GLOW_TIME,
  EchoPulse,
  EchoRay,
  GameState,
  LOUD_PULSE_TILES,
  LevelData,
  MONSTER_REVEAL_TIME,
  PulseKind,
  SOFT_PULSE_TILES,
  TILE_SIZE,
} from './types';

export const BEAM_SPEED = 420; // pixels per second
export const BEAM_TRAIL_LENGTH = 28; // pixels

function castRay(
  level: LevelData,
  ox: number,
  oy: number,
  dx: number,
  dy: number,
  maxDist: number,
): EchoRay {
  let col = Math.floor(ox / TILE_SIZE);
  let row = Math.floor(oy / TILE_SIZE);

  const stepX = dx >= 0 ? 1 : -1;
  const stepY = dy >= 0 ? 1 : -1;

  const tDeltaX = Math.abs(dx) > 1e-8 ? Math.abs(TILE_SIZE / dx) : Infinity;
  const tDeltaY = Math.abs(dy) > 1e-8 ? Math.abs(TILE_SIZE / dy) : Infinity;

  let tMaxX =
    dx > 1e-8
      ? ((col + 1) * TILE_SIZE - ox) / dx
      : dx < -1e-8
        ? (ox - col * TILE_SIZE) / -dx
        : Infinity;

  let tMaxY =
    dy > 1e-8
      ? ((row + 1) * TILE_SIZE - oy) / dy
      : dy < -1e-8
        ? (oy - row * TILE_SIZE) / -dy
        : Infinity;

  let t = 0;
  let hitWall = false;
  let exitHitDist: number | null = null;

  if (
    row >= 0 &&
    row < level.height &&
    col >= 0 &&
    col < level.width &&
    level.tiles[row][col] === 'exit'
  ) {
    exitHitDist = 0;
  }

  while (t <= maxDist) {
    if (tMaxX < tMaxY) {
      t = tMaxX;
      tMaxX += tDeltaX;
      col += stepX;
    } else {
      t = tMaxY;
      tMaxY += tDeltaY;
      row += stepY;
    }

    if (t > maxDist) {
      break;
    }

    if (isWallTile(level, col, row)) {
      hitWall = true;
      break;
    }

    if (
      exitHitDist === null &&
      row >= 0 &&
      row < level.height &&
      col >= 0 &&
      col < level.width &&
      level.tiles[row][col] === 'exit'
    ) {
      exitHitDist = t;
    }
  }

  const rayMaxDist = hitWall ? t : maxDist;
  return {
    dx,
    dy,
    maxDist: rayMaxDist,
    hitWall,
    hitX: ox + dx * rayMaxDist,
    hitY: oy + dy * rayMaxDist,
    exitHitDist,
    exitTriggered: false,
    dotSpawned: false,
  };
}

export function spawnEchoPulse(state: GameState, kind: PulseKind): void {
  const tilesRadius = kind === 'loud' ? LOUD_PULSE_TILES : SOFT_PULSE_TILES;
  const pulseMaxDist = tilesRadius * TILE_SIZE;
  const rays: EchoRay[] = [];

  for (let i = 0; i < ECHO_RAY_COUNT; i++) {
    const angle = (Math.PI * 2 * i) / ECHO_RAY_COUNT;
    const dx = Math.cos(angle);
    const dy = Math.sin(angle);
    rays.push(
      castRay(state.level, state.bat.x, state.bat.y, dx, dy, pulseMaxDist),
    );
  }

  const pulse: EchoPulse = {
    originX: state.bat.x,
    originY: state.bat.y,
    kind,
    pulseMaxDist,
    currentDist: 0,
    rays,
  };

  state.echoPulses.push(pulse);
  state.pulsesUsed += 1;
  state.pendingPulseRecord = { x: state.bat.x, y: state.bat.y, kind };
  state.events.push(kind === 'loud' ? 'loud_pulse' : 'soft_pulse');
  state.lastNoise = {
    x: state.bat.x,
    y: state.bat.y,
    hearingRadius: kind === 'loud' ? Infinity : SOFT_PULSE_TILES * TILE_SIZE,
    kind,
  };

  for (const monster of state.monsters) {
    alertMonsterFromNoise(state.level, monster, state.lastNoise);
  }
}

function raySegmentHitsCircle(
  ox: number,
  oy: number,
  dx: number,
  dy: number,
  minDist: number,
  maxDist: number,
  cx: number,
  cy: number,
  radius: number,
): boolean {
  if (maxDist <= minDist) {
    return false;
  }
  const relX = cx - ox;
  const relY = cy - oy;
  const proj = relX * dx + relY * dy;
  const clamped = Math.max(minDist, Math.min(maxDist, proj));
  const closestX = ox + dx * clamped;
  const closestY = oy + dy * clamped;
  const distSq = (cx - closestX) ** 2 + (cy - closestY) ** 2;
  return distSq <= radius * radius;
}

export function updateEcholocation(state: GameState, dt: number): void {
  if (state.exitGlowTimer > 0) {
    state.exitGlowTimer = Math.max(0, state.exitGlowTimer - dt);
  }

  for (let i = state.echoPulses.length - 1; i >= 0; i--) {
    const pulse = state.echoPulses[i];
    const prevDist = pulse.currentDist;
    pulse.currentDist += BEAM_SPEED * dt;

    for (const ray of pulse.rays) {
      if (
        !ray.exitTriggered &&
        ray.exitHitDist !== null &&
        pulse.currentDist >= ray.exitHitDist
      ) {
        ray.exitTriggered = true;
        state.exitGlowTimer = EXIT_GLOW_TIME;
      }

      for (const monster of state.monsters) {
        const segEnd = Math.min(pulse.currentDist, ray.maxDist);
        if (
          raySegmentHitsCircle(
            pulse.originX,
            pulse.originY,
            ray.dx,
            ray.dy,
            prevDist,
            segEnd,
            monster.x,
            monster.y,
            monster.radius,
          )
        ) {
          monster.revealTimer = MONSTER_REVEAL_TIME;
        }
      }

      if (ray.hitWall && !ray.dotSpawned && pulse.currentDist >= ray.maxDist) {
        ray.dotSpawned = true;
        state.echoDots.push({
          x: ray.hitX,
          y: ray.hitY,
          ttl: ECHO_DOT_FADE_TIME,
          kind: pulse.kind,
        });
      }
    }

    if (pulse.currentDist >= pulse.pulseMaxDist + BEAM_TRAIL_LENGTH) {
      state.echoPulses.splice(i, 1);
    }
  }

  for (let i = state.echoDots.length - 1; i >= 0; i--) {
    const dot = state.echoDots[i];
    dot.ttl -= dt;
    if (dot.ttl <= 0) {
      state.echoDots.splice(i, 1);
    }
  }
}

