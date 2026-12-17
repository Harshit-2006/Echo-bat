import { findGridPath, worldToGrid } from './pathfinding';
import {
  LevelData,
  MONSTER_WAIT_TIME,
  MonsterState,
  NoiseEvent,
} from './types';

export function alertMonsterFromNoise(
  level: LevelData,
  monster: MonsterState,
  noise: NoiseEvent,
): void {
  const dist = Math.hypot(monster.x - noise.x, monster.y - noise.y);
  if (dist > noise.hearingRadius) {
    return;
  }

  const start = worldToGrid(monster.x, monster.y);
  const goal = worldToGrid(noise.x, noise.y);
  const path = findGridPath(level, start.col, start.row, goal.col, goal.row);

  monster.state = 'investigating';
  monster.path = path;
  monster.waitTimer = 0;
}

export function updateMonster(
  level: LevelData,
  monster: MonsterState,
  dt: number,
): void {
  if (monster.revealTimer > 0) {
    monster.revealTimer = Math.max(0, monster.revealTimer - dt);
  }

  if (monster.state === 'waiting') {
    monster.waitTimer -= dt;
    if (monster.waitTimer <= 0) {
      const start = worldToGrid(monster.x, monster.y);
      const home = worldToGrid(monster.homeX, monster.homeY);
      const path = findGridPath(
        level,
        start.col,
        start.row,
        home.col,
        home.row,
      );

      if (path.length === 0) {
        monster.state = 'idle';
      } else {
        monster.state = 'returning';
        monster.path = path;
      }
    }
    return;
  }

  if (monster.state === 'idle') {
    return;
  }

  // Follow BFS path for 'investigating' or 'returning'
  if (monster.path.length === 0) {
    if (monster.state === 'investigating') {
      monster.state = 'waiting';
      monster.waitTimer = MONSTER_WAIT_TIME;
    } else {
      monster.state = 'idle';
    }
    return;
  }

  let remainingMove = monster.speed * dt;
  while (remainingMove > 0 && monster.path.length > 0) {
    const target = monster.path[0];
    const dx = target.x - monster.x;
    const dy = target.y - monster.y;
    const dist = Math.hypot(dx, dy);

    if (dist <= remainingMove) {
      monster.x = target.x;
      monster.y = target.y;
      remainingMove -= dist;
      monster.path.shift();
    } else {
      monster.x += (dx / dist) * remainingMove;
      monster.y += (dy / dist) * remainingMove;
      remainingMove = 0;
    }
  }

  if (monster.path.length === 0) {
    if (monster.state === 'investigating') {
      monster.state = 'waiting';
      monster.waitTimer = MONSTER_WAIT_TIME;
    } else if (monster.state === 'returning') {
      monster.state = 'idle';
    }
  }
}

