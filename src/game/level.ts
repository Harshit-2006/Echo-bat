import { LevelData, TILE_SIZE, TileType, Vec2 } from './types';

export const TEST_LEVEL: readonly string[] = [
  '########################',
  '#P.....#...............#',
  '#..##..#..#####..####..#',
  '#..##.....#.........#..#',
  '#......####..###....#..#',
  '####.........#.#..###..#',
  '#......###...#.#.......#',
  '#..##..#.....#....###..#',
  '#..##..#..####....#....#',
  '#.........#.......#..M.#',
  '#..#####..#..###..#....#',
  '#......#.....#....###..#',
  '#..##..####..#.........#',
  '#..##........#..#####..#',
  '#............#........E#',
  '########################',
];

export const LEVEL_2: readonly string[] = [
  '########################',
  '#P....#........#......E#',
  '#..#..#..####..#..###..#',
  '#..#........#.....#....#',
  '#..#######..####..#..###',
  '#........#........#....#',
  '####..#..#######..###..#',
  '#.....#.....#..........#',
  '#..#######..#..######..#',
  '#...........#.....#....#',
  '####..###..#####..#..###',
  '#.....#........#..#....#',
  '#..#..#..####..#..###..#',
  '#..#........#..........#',
  '#.....#........#...M...#',
  '########################',
];

export const LEVELS: readonly (readonly string[])[] = [TEST_LEVEL, LEVEL_2];

function tileCenter(col: number, row: number): Vec2 {
  return {
    x: (col + 0.5) * TILE_SIZE,
    y: (row + 0.5) * TILE_SIZE,
  };
}

export function parseLevel(rows: readonly string[]): LevelData {
  if (rows.length === 0) {
    throw new Error('Level must have at least one row.');
  }

  const height = rows.length;
  const width = Math.max(...rows.map((r) => r.length));
  const tiles: TileType[][] = [];

  let spawn: Vec2 | null = null;
  let monsterSpawn: Vec2 | null = null;
  let exit: Vec2 | null = null;

  for (let row = 0; row < height; row++) {
    const line = rows[row];
    const tileRow: TileType[] = [];

    for (let col = 0; col < width; col++) {
      const ch = col < line.length ? line[col] : '#';

      switch (ch) {
        case '#':
          tileRow.push('wall');
          break;
        case 'P':
          tileRow.push('empty');
          spawn = tileCenter(col, row);
          break;
        case 'M':
          tileRow.push('empty');
          monsterSpawn = tileCenter(col, row);
          break;
        case 'E':
          tileRow.push('exit');
          exit = tileCenter(col, row);
          break;
        case '.':
        case ' ':
          tileRow.push('empty');
          break;
        default:
          throw new Error(`Unknown level tile "${ch}" at (${col}, ${row}).`);
      }
    }

    tiles.push(tileRow);
  }

  if (!spawn) {
    throw new Error('Level is missing player spawn "P".');
  }
  if (!exit) {
    throw new Error('Level is missing exit "E".');
  }

  return {
    width,
    height,
    tiles,
    spawn,
    monsterSpawn,
    exit,
  };
}

export function isWallTile(level: LevelData, col: number, row: number): boolean {
  if (row < 0 || row >= level.height || col < 0 || col >= level.width) {
    return true;
  }
  return level.tiles[row][col] === 'wall';
}

