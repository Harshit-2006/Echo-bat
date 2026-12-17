import { TEST_LEVEL } from './game/level';
import { createGameState, stepSimulation } from './game/simulation';
import { FIXED_DT } from './game/types';
import { KeyboardInput } from './input/keyboard';
import { fitCanvasToWindow } from './render/canvas';
import { renderGame } from './render/renderer';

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

const state = createGameState(TEST_LEVEL);
const keyboard = new KeyboardInput();

function handleResize(): void {
  fitCanvasToWindow(canvas, ctx, state.level.width, state.level.height);
}

handleResize();
window.addEventListener('resize', handleResize);

let lastTime = performance.now();
let accumulator = 0;

function frame(now: number): void {
  const frameDt = Math.min((now - lastTime) / 1000, 0.25);
  lastTime = now;
  accumulator += frameDt;

  const input = keyboard.getInputState();
  while (accumulator >= FIXED_DT) {
    stepSimulation(state, input, FIXED_DT);
    accumulator -= FIXED_DT;
  }

  renderGame(ctx, state);
  requestAnimationFrame(frame);
}

requestAnimationFrame(frame);

