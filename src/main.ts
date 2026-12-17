import { SoundEffects } from './audio/sfx';
import { createGameState, stepSimulation } from './game/simulation';
import { FIXED_DT } from './game/types';
import { KeyboardInput } from './input/keyboard';
import { fitCanvasToWindow } from './render/canvas';
import { renderGame } from './render/renderer';
import { UIOverlay } from './render/ui';

const canvasElement = document.getElementById('game');
if (!(canvasElement instanceof HTMLCanvasElement)) {
  throw new Error('Missing #game canvas element.');
}
const canvas = canvasElement;

const context = canvas.getContext('2d');
if (!context) {
  throw new Error('Failed to acquire 2D rendering context.');
}
const ctx = context;

const overlayElement = document.getElementById('ui-overlay');
if (!(overlayElement instanceof HTMLElement)) {
  throw new Error('Missing #ui-overlay element.');
}

const state = createGameState();
const keyboard = new KeyboardInput();
const ui = new UIOverlay(overlayElement);
const sfx = new SoundEffects();

const unlockAudio = (): void => {
  sfx.unlock();
};
window.addEventListener('keydown', unlockAudio, { passive: true });
window.addEventListener('pointerdown', unlockAudio, { passive: true });

function handleResize(): void {
  fitCanvasToWindow(canvas, ctx, state.level.width, state.level.height);
}

handleResize();
window.addEventListener('resize', handleResize);

let lastTime = performance.now();
let accumulator = 0;
let lastLevelWidth = state.level.width;
let lastLevelHeight = state.level.height;

function frame(now: number): void {
  const frameDt = Math.min((now - lastTime) / 1000, 0.25);
  lastTime = now;
  accumulator += frameDt;

  while (accumulator >= FIXED_DT) {
    const input = keyboard.getInputState();
    stepSimulation(state, input, FIXED_DT);
    accumulator -= FIXED_DT;
  }

  if (
    state.level.width !== lastLevelWidth ||
    state.level.height !== lastLevelHeight
  ) {
    lastLevelWidth = state.level.width;
    lastLevelHeight = state.level.height;
    handleResize();
  }

  sfx.playEvents(state.events, state.muted);
  renderGame(ctx, state);
  ui.sync(state);
  requestAnimationFrame(frame);
}

requestAnimationFrame(frame);
