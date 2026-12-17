export const TILE_SIZE = 24;
export const FIXED_DT = 1 / 60;

export type TileType = 'empty' | 'wall' | 'exit';

export interface Vec2 {
  x: number;
  y: number;
}

export interface InputState {
  moveX: number;
  moveY: number;
}

export interface BatState {
  x: number;
  y: number;
  radius: number;
  speed: number;
  facingX: number;
  facingY: number;
}

export interface MonsterState {
  x: number;
  y: number;
  radius: number;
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
  level: LevelData;
  bat: BatState;
  monster: MonsterState | null;
  elapsed: number;
}

