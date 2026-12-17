import { spawnEchoPulse, updateEcholocation } from './echolocation';
import { LEVELS, isWallTile, parseLevel } from './level';
import { updateMonster } from './monster';
import {
  DEATH_SCREEN_TIME,
  GameState,
  InputState,
  LOADING_DURATION,
  LOUD_CHARGE_TIME,
  LevelData,
  PULSE_COOLDOWN,
  RED_FLASH_TIME,
  TILE_SIZE,
} from './types';

const BAT_RADIUS = 7; // 14px diameter, smaller than 24px TILE_SIZE
const BAT_SPEED = 115; // pixels per second
const BAT_IDLE_FLAP_FPS = 5;
const BAT_MOVE_FLAP_FPS = 13;
const MONSTER_RADIUS = 8;
const MONSTER_SPEED = 75; // slower than bat (115 px/s)

function createInitialBat(level: LevelData) {
  return {
    x: level.spawn.x,
    y: level.spawn.y,
    radius: BAT_RADIUS,
    speed: BAT_SPEED,
    facingX: 1,
    facingY: 0,
    isMoving: false,
    wingPhase: 0,
    isChargingPulse: false,
    pulseChargeTime: 0,
    pulseCooldown: 0,
  };
}

function createInitialMonster(level: LevelData) {
  if (!level.monsterSpawn) {
    return null;
  }
  return {
    x: level.monsterSpawn.x,
    y: level.monsterSpawn.y,
    homeX: level.monsterSpawn.x,
    homeY: level.monsterSpawn.y,
    radius: MONSTER_RADIUS,
    speed: MONSTER_SPEED,
    state: 'idle' as const,
    path: [],
    waitTimer: 0,
    revealTimer: 0,
  };
}

function loadLevelIntoState(state: GameState, index: number): void {
  const level = parseLevel(LEVELS[index]);
  state.levelIndex = index;
  state.level = level;
  state.bat = createInitialBat(level);
  state.monster = createInitialMonster(level);
  state.echoPulses = [];
  state.echoDots = [];
  state.lastNoise = null;
  state.exitGlowTimer = 0;
  state.levelTime = 0;
  state.pulsesUsed = 0;
}

export function createGameState(): GameState {
  const level = parseLevel(LEVELS[0]);

  return {
    screen: 'loading',
    loadingTimer: 0,
    howToPlayOpen: false,
    muted: false,
    levelIndex: 0,
    levelCount: LEVELS.length,
    level,
    bat: createInitialBat(level),
    monster: createInitialMonster(level),
    echoPulses: [],
    echoDots: [],
    lastNoise: null,
    exitGlowTimer: 0,
    redFlashTimer: 0,
    deathTimer: 0,
    debugShowMap: false,
    levelTime: 0,
    pulsesUsed: 0,
    totalTime: 0,
    totalPulses: 0,
    events: [],
    elapsed: 0,
  };
}

export function startNewGame(state: GameState): void {
  state.totalTime = 0;
  state.totalPulses = 0;
  state.howToPlayOpen = false;
  state.redFlashTimer = 0;
  loadLevelIntoState(state, 0);
  state.screen = 'playing';
}

export function resumeGame(state: GameState): void {
  if (state.screen === 'paused') {
    state.screen = 'playing';
  }
}

export function restartCurrentLevel(state: GameState): void {
  state.redFlashTimer = 0;
  loadLevelIntoState(state, state.levelIndex);
  state.screen = 'playing';
}

export function advanceToNextLevel(state: GameState): void {
  if (state.levelIndex + 1 < LEVELS.length) {
    loadLevelIntoState(state, state.levelIndex + 1);
    state.screen = 'playing';
  } else {
    state.screen = 'final';
  }
}

export function returnToMenu(state: GameState): void {
  state.howToPlayOpen = false;
  state.redFlashTimer = 0;
  state.screen = 'menu';
}

export function toggleMute(state: GameState): void {
  state.muted = !state.muted;
}

export function setHowToPlay(state: GameState, open: boolean): void {
  state.howToPlayOpen = open;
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

  if (state.redFlashTimer > 0) {
    state.redFlashTimer = Math.max(0, state.redFlashTimer - dt);
  }

  if (state.screen === 'loading') {
    state.loadingTimer += dt;
    if (input.skipPressed || state.loadingTimer >= LOADING_DURATION) {
      state.screen = 'menu';
    }
    return;
  }

  if (state.screen === 'dead') {
    state.deathTimer -= dt;
    if (state.deathTimer <= 0) {
      restartCurrentLevel(state);
    }
    return;
  }

  if (state.screen === 'paused') {
    if (input.pausePressed) {
      state.screen = 'playing';
    } else if (input.restartPressed) {
      restartCurrentLevel(state);
    }
    return;
  }

  if (state.screen !== 'playing') {
    return;
  }

  if (input.pausePressed) {
    state.screen = 'paused';
    state.bat.isChargingPulse = false;
    state.bat.pulseChargeTime = 0;
    return;
  }

  if (input.restartPressed) {
    restartCurrentLevel(state);
    return;
  }

  if (input.toggleDebug) {
    state.debugShowMap = !state.debugShowMap;
  }

  state.levelTime += dt;

  // Pulse cooldown & Space hold-to-charge
  if (state.bat.pulseCooldown > 0) {
    state.bat.pulseCooldown = Math.max(0, state.bat.pulseCooldown - dt);
  }

  if (input.pulseHeld) {
    if (!state.bat.isChargingPulse && state.bat.pulseCooldown <= 0) {
      state.bat.isChargingPulse = true;
      state.bat.pulseChargeTime = 0;
    } else if (state.bat.isChargingPulse) {
      state.bat.pulseChargeTime += dt;
    }
  } else if (state.bat.isChargingPulse) {
    const kind =
      state.bat.pulseChargeTime >= LOUD_CHARGE_TIME ? 'loud' : 'soft';
    spawnEchoPulse(state, kind);
    state.bat.isChargingPulse = false;
    state.bat.pulseChargeTime = 0;
    state.bat.pulseCooldown = PULSE_COOLDOWN;
  }

  updateEcholocation(state, dt);

  let moveX = input.moveX;
  let moveY = input.moveY;
  const mag = Math.hypot(moveX, moveY);
  const isMoving = mag > 0;

  state.bat.isMoving = isMoving;
  const flapFps = isMoving ? BAT_MOVE_FLAP_FPS : BAT_IDLE_FLAP_FPS;
  state.bat.wingPhase = (state.bat.wingPhase + flapFps * dt) % 4;

  if (isMoving) {
    moveX /= mag;
    moveY /= mag;
    state.bat.facingX = moveX;
    state.bat.facingY = moveY;

    const targetX = state.bat.x + moveX * state.bat.speed * dt;
    const targetY = state.bat.y + moveY * state.bat.speed * dt;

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

  // Check exit reached
  const distToExit = Math.hypot(
    state.bat.x - state.level.exit.x,
    state.bat.y - state.level.exit.y,
  );
  if (distToExit < state.bat.radius + TILE_SIZE * 0.35) {
    state.totalTime += state.levelTime;
    state.totalPulses += state.pulsesUsed;
    state.screen = 'level_complete';
    state.events.push('level_complete');
    return;
  }

  if (state.monster) {
    updateMonster(state.level, state.monster, dt);

    const distToMonster = Math.hypot(
      state.bat.x - state.monster.x,
      state.bat.y - state.monster.y,
    );
    if (distToMonster < state.bat.radius + state.monster.radius) {
      state.screen = 'dead';
      state.deathTimer = DEATH_SCREEN_TIME;
      state.redFlashTimer = RED_FLASH_TIME;
      state.monster.revealTimer = DEATH_SCREEN_TIME;
      state.bat.isChargingPulse = false;
      state.bat.pulseChargeTime = 0;
      state.events.push('caught');
    }
  }
}
