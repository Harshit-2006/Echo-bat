const BAT_SPRITE_SIZE = 16;

const PALETTE: Record<string, string> = {
  w: '#5b6b99',
  W: '#8ea2d6',
  b: '#c9d6ff',
  B: '#eef4ff',
  e: '#4deeea',
};

// Top-down 16x16 pixel bat facing +X (right), 4-frame wing flap cycle
const BAT_FRAMES_RAW: readonly (readonly string[])[] = [
  // Frame 0: wings wide
  [
    '....WW..........',
    '...WwwW.........',
    '..WwwwwW........',
    '..WwwwwwW.......',
    '...WwwwwW.......',
    '....WwwwW.BB....',
    '....WbbbbbBBe...',
    '..bbbbbbbbbbB...',
    '..bbbbbbbbbbB...',
    '....WbbbbbBBe...',
    '....WwwwW.BB....',
    '...WwwwwW.......',
    '..WwwwwwW.......',
    '..WwwwwW........',
    '...WwwW.........',
    '....WW..........',
  ],
  // Frame 1: wings sweeping back
  [
    '................',
    '..WW............',
    '.WwwW...........',
    '.WwwwW..........',
    '..WwwwW.........',
    '...WwwwW..BB....',
    '....WbbbbbBBe...',
    '..bbbbbbbbbbB...',
    '..bbbbbbbbbbB...',
    '....WbbbbbBBe...',
    '...WwwwW..BB....',
    '..WwwwW.........',
    '.WwwwW..........',
    '.WwwW...........',
    '..WW............',
    '................',
  ],
  // Frame 2: wings tucked
  [
    '................',
    '................',
    '................',
    '..WW............',
    '.WwwW...........',
    '..WwwwW...BB....',
    '...WWbbbbbBBe...',
    '..bbbbbbbbbbB...',
    '..bbbbbbbbbbB...',
    '...WWbbbbbBBe...',
    '..WwwwW...BB....',
    '.WwwW...........',
    '..WW............',
    '................',
    '................',
    '................',
  ],
  // Frame 3: wings opening forward
  [
    '................',
    '.....WW.........',
    '....WwwW........',
    '...WwwwwW.......',
    '....WwwwwW......',
    '.....WwwwWBB....',
    '....WbbbbbBBe...',
    '..bbbbbbbbbbB...',
    '..bbbbbbbbbbB...',
    '....WbbbbbBBe...',
    '.....WwwwWBB....',
    '....WwwwwW......',
    '...WwwwwW.......',
    '....WwwW........',
    '.....WW.........',
    '................',
  ],
];

function rasterizeFrame(rows: readonly string[]): HTMLCanvasElement {
  const offscreen = document.createElement('canvas');
  offscreen.width = BAT_SPRITE_SIZE;
  offscreen.height = BAT_SPRITE_SIZE;

  const offCtx = offscreen.getContext('2d');
  if (!offCtx) {
    throw new Error('Failed to create offscreen 2D context for bat sprite.');
  }
  offCtx.imageSmoothingEnabled = false;

  for (let y = 0; y < BAT_SPRITE_SIZE; y++) {
    const row = rows[y];
    for (let x = 0; x < BAT_SPRITE_SIZE; x++) {
      const key = row[x];
      const color = PALETTE[key];
      if (color) {
        offCtx.fillStyle = color;
        offCtx.fillRect(x, y, 1, 1);
      }
    }
  }

  return offscreen;
}

let cachedFrames: HTMLCanvasElement[] | null = null;

export function getBatSpriteFrames(): readonly HTMLCanvasElement[] {
  if (!cachedFrames) {
    cachedFrames = BAT_FRAMES_RAW.map(rasterizeFrame);
  }
  return cachedFrames;
}

