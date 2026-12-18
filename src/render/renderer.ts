import { BEAM_TRAIL_LENGTH } from '../game/echolocation';
import {
  BatState,
  ECHO_DOT_FADE_TIME,
  EXIT_GLOW_TIME,
  GameState,
  LOADING_DURATION,
  LOUD_CHARGE_TIME,
  MONSTER_REVEAL_TIME,
  MonsterState,
  RED_FLASH_TIME,
  TILE_SIZE,
} from '../game/types';
import { getBatSpriteFrames } from './batSprite';

const BG_COLOR = '#050508';
const FLOOR_COLOR = '#070b14';
const WALL_FILL = '#13223d';
const WALL_BORDER = '#2b528c';
const EXIT_COLOR = '#ffd166';
const MONSTER_COLOR = '#ff3b5c';

const ECHO_WORD_BITMAP: readonly string[] = [
  '11110.01110.10001.01110',
  '10000.10001.10001.10001',
  '11100.10000.11111.10001',
  '10000.10001.10001.10001',
  '11110.01110.10001.01110',
];

function drawBat(ctx: CanvasRenderingContext2D, bat: BatState): void {
  const frames = getBatSpriteFrames();
  const frameIndex = Math.floor(bat.wingPhase) % frames.length;
  const sprite = frames[frameIndex];
  const angle = Math.atan2(bat.facingY, bat.facingX);

  ctx.save();
  ctx.imageSmoothingEnabled = false;
  ctx.translate(Math.round(bat.x), Math.round(bat.y));
  ctx.rotate(angle);
  ctx.drawImage(sprite, -sprite.width / 2, -sprite.height / 2);
  ctx.restore();
}

function drawChargeRing(ctx: CanvasRenderingContext2D, bat: BatState): void {
  if (!bat.isChargingPulse) {
    return;
  }

  const progress = Math.min(1, bat.pulseChargeTime / LOUD_CHARGE_TIME);
  const ready = progress >= 1;
  const cx = Math.round(bat.x);
  const cy = Math.round(bat.y);
  const radius = 12;

  ctx.save();
  ctx.lineWidth = 1.5;

  // Background track
  ctx.strokeStyle = 'rgba(77, 238, 234, 0.25)';
  ctx.beginPath();
  ctx.arc(cx, cy, radius, 0, Math.PI * 2);
  ctx.stroke();

  // Active charge arc
  ctx.strokeStyle = ready ? '#ffd166' : '#4deeea';
  ctx.beginPath();
  ctx.arc(
    cx,
    cy,
    radius,
    -Math.PI / 2,
    -Math.PI / 2 + Math.PI * 2 * progress,
  );
  ctx.stroke();
  ctx.restore();
}

function drawExitTile(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  alpha: number,
): void {
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.fillStyle = EXIT_COLOR;
  ctx.fillRect(x + 4, y + 4, TILE_SIZE - 8, TILE_SIZE - 8);
  ctx.fillStyle = BG_COLOR;
  ctx.fillRect(x + 8, y + 8, TILE_SIZE - 16, TILE_SIZE - 16);
  ctx.restore();
}

function drawMonster(
  ctx: CanvasRenderingContext2D,
  monster: MonsterState,
  alpha: number,
  glowing = false,
  elapsed = 0,
): void {
  const mx = Math.round(monster.x);
  const my = Math.round(monster.y);
  ctx.save();
  ctx.globalAlpha = alpha;
  if (glowing) {
    const pulse = 0.65 + 0.35 * Math.sin(elapsed * 16);
    ctx.shadowColor = MONSTER_COLOR;
    ctx.shadowBlur = 14 + pulse * 10;

    // Outer glow aura ring
    ctx.strokeStyle = `rgba(255, 59, 92, ${0.5 + pulse * 0.4})`;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(mx, my, 12 + pulse * 4, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.fillStyle = MONSTER_COLOR;
  ctx.fillRect(mx - 6, my - 6, 12, 12);
  ctx.fillStyle = BG_COLOR;
  ctx.fillRect(mx - 3, my - 2, 2, 2);
  ctx.fillRect(mx + 1, my - 2, 2, 2);
  ctx.restore();
}

function drawLitTiles(ctx: CanvasRenderingContext2D, state: GameState): void {
  const { level } = state;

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
        drawExitTile(ctx, x, y, 1);
      } else {
        ctx.fillStyle = FLOOR_COLOR;
        ctx.fillRect(x, y, TILE_SIZE, TILE_SIZE);
      }
    }
  }
}

function drawDebugMap(ctx: CanvasRenderingContext2D, state: GameState): void {
  drawLitTiles(ctx, state);

  for (const monster of state.monsters) {
    drawMonster(
      ctx,
      monster,
      1,
      state.screen === 'dead' && monster.revealTimer > 0,
      state.elapsed,
    );
  }
}

function renderReplay(ctx: CanvasRenderingContext2D, state: GameState): void {
  drawLitTiles(ctx, state);

  const frames = state.replayFrames;
  if (frames.length === 0) {
    return;
  }

  const currentIdx = Math.min(
    frames.length - 1,
    Math.max(0, Math.floor(state.replayCursor)),
  );

  ctx.save();

  // Bat trail (blue)
  ctx.strokeStyle = 'rgba(77, 238, 234, 0.75)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  for (let i = 0; i <= currentIdx; i++) {
    const p = frames[i].bat;
    if (i === 0) ctx.moveTo(p.x, p.y);
    else ctx.lineTo(p.x, p.y);
  }
  ctx.stroke();

  // Monster trails (red)
  const monsterCount = frames[0].monsters.length;
  for (let mIdx = 0; mIdx < monsterCount; mIdx++) {
    ctx.strokeStyle = 'rgba(255, 59, 92, 0.75)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    let started = false;
    for (let i = 0; i <= currentIdx; i++) {
      const m = frames[i].monsters[mIdx];
      if (!m) continue;
      if (!started) {
        ctx.moveTo(m.x, m.y);
        started = true;
      } else {
        ctx.lineTo(m.x, m.y);
      }
    }
    ctx.stroke();
  }

  // Recorded pulse origin markers
  for (let i = 0; i <= currentIdx; i++) {
    const pulse = frames[i].pulse;
    if (!pulse) continue;
    ctx.fillStyle = pulse.kind === 'loud' ? '#ffd166' : '#4deeea';
    ctx.fillRect(Math.round(pulse.x) - 2, Math.round(pulse.y) - 2, 4, 4);
  }

  // Expanding pulse rings
  ctx.lineWidth = 1.5;
  for (const ring of state.replayPulseRings) {
    ctx.globalAlpha = ring.alpha;
    ctx.strokeStyle = ring.kind === 'loud' ? '#ffd166' : '#4deeea';
    ctx.beginPath();
    ctx.arc(ring.x, ring.y, ring.radius, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;

  // Recorded bells
  const frame = frames[currentIdx];
  for (const bell of frame.bells) {
    ctx.fillStyle = bell.ringing ? '#ffd166' : '#4deeea';
    ctx.fillRect(Math.round(bell.x) - 3, Math.round(bell.y) - 3, 6, 6);
  }

  ctx.restore();

  for (const m of frame.monsters) {
    drawMonster(
      ctx,
      {
        x: m.x,
        y: m.y,
        radius: 8,
        speed: 0,
        state: 'idle',
        path: [],
        waitTimer: 0,
        revealTimer: 1,
      },
      1,
    );
  }

  drawBat(ctx, {
    ...state.bat,
    x: frame.bat.x,
    y: frame.bat.y,
    facingX: frame.bat.facingX,
    facingY: frame.bat.facingY,
    wingPhase: frame.bat.wingPhase,
  });
}

function drawEchoes(ctx: CanvasRenderingContext2D, state: GameState): void {
  ctx.save();

  // Traveling echo beams
  ctx.lineWidth = 1;
  for (const pulse of state.echoPulses) {
    const tailDist = Math.max(0, pulse.currentDist - BEAM_TRAIL_LENGTH);
    ctx.strokeStyle =
      pulse.kind === 'loud'
        ? 'rgba(158, 252, 255, 0.7)'
        : 'rgba(77, 238, 234, 0.55)';

    ctx.beginPath();
    for (const ray of pulse.rays) {
      const headDist = Math.min(pulse.currentDist, ray.maxDist);
      if (headDist <= tailDist) {
        continue;
      }
      ctx.moveTo(
        pulse.originX + ray.dx * tailDist,
        pulse.originY + ray.dy * tailDist,
      );
      ctx.lineTo(
        pulse.originX + ray.dx * headDist,
        pulse.originY + ray.dy * headDist,
      );
    }
    ctx.stroke();
  }

  // Wall-hit dots fading over 2s
  for (const dot of state.echoDots) {
    const alpha = Math.max(0, Math.min(1, dot.ttl / ECHO_DOT_FADE_TIME));
    ctx.globalAlpha = alpha;
    ctx.fillStyle = dot.kind === 'loud' ? '#9efcff' : '#4deeea';
    ctx.fillRect(Math.round(dot.x) - 1, Math.round(dot.y) - 1, 2, 2);
  }

  ctx.restore();
}

export function renderLoadingScreen(
  ctx: CanvasRenderingContext2D,
  widthPx: number,
  heightPx: number,
  loadingTimer: number,
): void {
  ctx.fillStyle = BG_COLOR;
  ctx.fillRect(0, 0, widthPx, heightPx);

  const progress = Math.max(0, Math.min(1, loadingTimer / LOADING_DURATION));
  const cx = widthPx / 2;
  const cy = heightPx / 2;
  const maxRadius = Math.hypot(cx, cy) * 0.72;
  const beamRadius = progress * maxRadius;

  // Echo beams radiating outward from center
  const rayCount = 72;
  ctx.save();
  ctx.strokeStyle = 'rgba(77, 238, 234, 0.45)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  for (let i = 0; i < rayCount; i++) {
    const angle = (Math.PI * 2 * i) / rayCount;
    const dx = Math.cos(angle);
    const dy = Math.sin(angle);
    const tail = Math.max(0, beamRadius - 28);
    ctx.moveTo(cx + dx * tail, cy + dy * tail);
    ctx.lineTo(cx + dx * beamRadius, cy + dy * beamRadius);
  }
  ctx.stroke();

  // Subtle frontier ring
  ctx.strokeStyle = 'rgba(255, 209, 102, 0.35)';
  ctx.beginPath();
  ctx.arc(cx, cy, beamRadius, 0, Math.PI * 2);
  ctx.stroke();

  // Pixel bitmap for "ECHO" revealed as beams pass over each pixel
  const cellSize = 8;
  const rows = ECHO_WORD_BITMAP.length;
  const cols = ECHO_WORD_BITMAP[0].length;
  const startX = Math.round(cx - (cols * cellSize) / 2);
  const startY = Math.round(cy - (rows * cellSize) / 2);

  for (let r = 0; r < rows; r++) {
    const row = ECHO_WORD_BITMAP[r];
    for (let c = 0; c < cols; c++) {
      if (row[c] !== '1') {
        continue;
      }
      const px = startX + c * cellSize;
      const py = startY + r * cellSize;
      const dist = Math.hypot(px + cellSize / 2 - cx, py + cellSize / 2 - cy);
      if (dist <= beamRadius) {
        const edgeGlow = beamRadius - dist < 18;
        ctx.fillStyle = edgeGlow ? '#ffd166' : '#4deeea';
        ctx.fillRect(px, py, cellSize - 1, cellSize - 1);
      }
    }
  }

  ctx.restore();
}

export function renderGame(
  ctx: CanvasRenderingContext2D,
  state: GameState,
): void {
  const { level, bat } = state;
  const widthPx = level.width * TILE_SIZE;
  const heightPx = level.height * TILE_SIZE;

  if (state.screen === 'loading') {
    renderLoadingScreen(ctx, widthPx, heightPx, state.loadingTimer);
    return;
  }

  ctx.fillStyle = BG_COLOR;
  ctx.fillRect(0, 0, widthPx, heightPx);

  if (state.screen === 'menu' || state.screen === 'final') {
    return;
  }

  if (state.screen === 'replay') {
    renderReplay(ctx, state);
    return;
  }

  if (state.debugShowMap) {
    drawDebugMap(ctx, state);
  } else {
    if (state.exitGlowTimer > 0) {
      const exitCol = Math.floor(level.exit.x / TILE_SIZE);
      const exitRow = Math.floor(level.exit.y / TILE_SIZE);
      const alpha = Math.max(0, Math.min(1, state.exitGlowTimer / EXIT_GLOW_TIME));
      drawExitTile(ctx, exitCol * TILE_SIZE, exitRow * TILE_SIZE, alpha);
    }

    for (const monster of state.monsters) {
      if (monster.revealTimer <= 0) {
        continue;
      }
      const isKiller = state.screen === 'dead';
      const alpha = isKiller
        ? 1
        : Math.max(0, Math.min(1, monster.revealTimer / MONSTER_REVEAL_TIME));
      drawMonster(ctx, monster, alpha, isKiller, state.elapsed);
    }
  }

  drawEchoes(ctx, state);
  drawChargeRing(ctx, bat);
  drawBat(ctx, bat);

  if (state.redFlashTimer > 0) {
    const alpha =
      0.55 * Math.max(0, Math.min(1, state.redFlashTimer / RED_FLASH_TIME));
    ctx.fillStyle = `rgba(255, 45, 75, ${alpha})`;
    ctx.fillRect(0, 0, widthPx, heightPx);
  }
}
