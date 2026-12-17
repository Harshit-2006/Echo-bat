export const TILE_SIZE = 24;
export const FIXED_DT = 1 / 60;

export const ECHO_RAY_COUNT = 360;
export const SOFT_PULSE_TILES = 4;
export const LOUD_PULSE_TILES = 14;
export const LOUD_CHARGE_TIME = 0.4;
export const PULSE_COOLDOWN = 0.5;
export const ECHO_DOT_FADE_TIME = 2.0;
export const EXIT_GLOW_TIME = 2.0;
export const MONSTER_WAIT_TIME = 2.0;
export const MONSTER_REVEAL_TIME = 1.2;
export const RED_FLASH_TIME = 0.35;
export const DEATH_SCREEN_TIME = 1.6;
export const LOADING_DURATION = 2.0;

export type TileType = 'empty' | 'wall' | 'exit';
export type PulseKind = 'soft' | 'loud';
export type ScreenState =
  | 'loading'
  | 'menu'
  | 'playing'
  | 'paused'
  | 'dead'
  | 'level_complete'
  | 'final';
export type GameEvent =
  | 'soft_pulse'
  | 'loud_pulse'
  | 'caught'
  | 'level_complete';
export type MonsterBehaviorState =
  | 'idle'
  | 'investigating'
  | 'waiting'
  | 'returning';

export interface Vec2 {
  x: number;
  y: number;
}

export interface InputState {
  moveX: number;
  moveY: number;
  pulseHeld: boolean;
  toggleDebug: boolean;
  pausePressed: boolean;
  restartPressed: boolean;
  skipPressed: boolean;
}

export interface BatState {
  x: number;
  y: number;
  radius: number;
  speed: number;
  facingX: number;
  facingY: number;
  isMoving: boolean;
  wingPhase: number;
  isChargingPulse: boolean;
  pulseChargeTime: number;
  pulseCooldown: number;
}

export interface MonsterState {
  x: number;
  y: number;
  homeX: number;
  homeY: number;
  radius: number;
  speed: number;
  state: MonsterBehaviorState;
  path: Vec2[];
  waitTimer: number;
  revealTimer: number;
}

export interface EchoRay {
  dx: number;
  dy: number;
  maxDist: number;
  hitWall: boolean;
  hitX: number;
  hitY: number;
  exitHitDist: number | null;
  exitTriggered: boolean;
  dotSpawned: boolean;
}

export interface EchoPulse {
  originX: number;
  originY: number;
  kind: PulseKind;
  pulseMaxDist: number;
  currentDist: number;
  rays: EchoRay[];
}

export interface EchoDot {
  x: number;
  y: number;
  ttl: number;
  kind: PulseKind;
}

export interface NoiseEvent {
  x: number;
  y: number;
  hearingRadius: number;
  kind: PulseKind;
}

export interface LevelData {
  width: number;
  height: number;
  tiles: TileType[][];
  spawn: Vec2;
  monsterSpawn: Vec2 | null;
  exit: Vec2;
}

export interface GameState {
  screen: ScreenState;
  loadingTimer: number;
  howToPlayOpen: boolean;
  muted: boolean;
  levelIndex: number;
  levelCount: number;
  level: LevelData;
  bat: BatState;
  monster: MonsterState | null;
  echoPulses: EchoPulse[];
  echoDots: EchoDot[];
  lastNoise: NoiseEvent | null;
  exitGlowTimer: number;
  redFlashTimer: number;
  deathTimer: number;
  debugShowMap: boolean;
  levelTime: number;
  pulsesUsed: number;
  totalTime: number;
  totalPulses: number;
  events: GameEvent[];
  elapsed: number;
}
