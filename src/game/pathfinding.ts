import { isWallTile } from './level';
import { LevelData, TILE_SIZE, Vec2 } from './types';

interface GridCell {
  col: number;
  row: number;
}

const DIRS: readonly GridCell[] = [
  { col: 1, row: 0 },
  { col: -1, row: 0 },
  { col: 0, row: 1 },
  { col: 0, row: -1 },
];

export function worldToGrid(x: number, y: number): GridCell {
  return {
    col: Math.floor(x / TILE_SIZE),
    row: Math.floor(y / TILE_SIZE),
  };
}

export function gridToWorldCenter(col: number, row: number): Vec2 {
  return {
    x: (col + 0.5) * TILE_SIZE,
    y: (row + 0.5) * TILE_SIZE,
  };
}

/**
 * Finds the shortest 4-directional grid path from start to goal using BFS.
 * Returns world-space tile centers excluding the starting cell.
 */
export function findGridPath(
  level: LevelData,
  startCol: number,
  startRow: number,
  goalCol: number,
  goalRow: number,
): Vec2[] {
  if (
    isWallTile(level, startCol, startRow) ||
    isWallTile(level, goalCol, goalRow)
  ) {
    return [];
  }

  if (startCol === goalCol && startRow === goalRow) {
    return [];
  }

  const total = level.width * level.height;
  const visited = new Uint8Array(total);
  const parent = new Int32Array(total).fill(-1);

  const toIndex = (c: number, r: number): number => r * level.width + c;
  const startIdx = toIndex(startCol, startRow);
  const goalIdx = toIndex(goalCol, goalRow);

  const queue: number[] = [startIdx];
  visited[startIdx] = 1;

  let head = 0;
  let found = false;

  while (head < queue.length) {
    const currentIdx = queue[head++];
    if (currentIdx === goalIdx) {
      found = true;
      break;
    }

    const col = currentIdx % level.width;
    const row = Math.floor(currentIdx / level.width);

    for (const dir of DIRS) {
      const nextCol = col + dir.col;
      const nextRow = row + dir.row;
      if (isWallTile(level, nextCol, nextRow)) {
        continue;
      }

      const nextIdx = toIndex(nextCol, nextRow);
      if (visited[nextIdx]) {
        continue;
      }

      visited[nextIdx] = 1;
      parent[nextIdx] = currentIdx;
      queue.push(nextIdx);
    }
  }

  if (!found) {
    return [];
  }

  const path: Vec2[] = [];
  let trace = goalIdx;
  while (trace !== startIdx && trace !== -1) {
    const col = trace % level.width;
    const row = Math.floor(trace / level.width);
    path.push(gridToWorldCenter(col, row));
    trace = parent[trace];
  }

  path.reverse();
  return path;
}

