import { InputState } from '../game/types';

const PREVENT_DEFAULT_KEYS = new Set([
  'ArrowUp',
  'ArrowDown',
  'ArrowLeft',
  'ArrowRight',
  'Space',
]);

export class KeyboardInput {
  private readonly pressed = new Set<string>();
  private debugToggleQueued = false;
  private pauseQueued = false;
  private restartQueued = false;
  private skipQueued = false;

  private readonly onKeyDown = (e: KeyboardEvent): void => {
    if (PREVENT_DEFAULT_KEYS.has(e.code)) {
      e.preventDefault();
    }
    if (!e.repeat) {
      this.skipQueued = true;
      if (e.code === 'Backquote') {
        this.debugToggleQueued = true;
      } else if (e.code === 'Escape') {
        this.pauseQueued = true;
      } else if (e.code === 'KeyR') {
        this.restartQueued = true;
      }
    }
    this.pressed.add(e.code);
  };

  private readonly onKeyUp = (e: KeyboardEvent): void => {
    this.pressed.delete(e.code);
  };

  private readonly onPointerDown = (): void => {
    this.skipQueued = true;
  };

  private readonly onBlur = (): void => {
    this.pressed.clear();
  };

  constructor() {
    window.addEventListener('keydown', this.onKeyDown);
    window.addEventListener('keyup', this.onKeyUp);
    window.addEventListener('pointerdown', this.onPointerDown);
    window.addEventListener('blur', this.onBlur);
  }

  getInputState(): InputState {
    const left = this.pressed.has('KeyA') || this.pressed.has('ArrowLeft');
    const right = this.pressed.has('KeyD') || this.pressed.has('ArrowRight');
    const up = this.pressed.has('KeyW') || this.pressed.has('ArrowUp');
    const down = this.pressed.has('KeyS') || this.pressed.has('ArrowDown');

    const toggleDebug = this.debugToggleQueued;
    const pausePressed = this.pauseQueued;
    const restartPressed = this.restartQueued;
    const skipPressed = this.skipQueued;

    this.debugToggleQueued = false;
    this.pauseQueued = false;
    this.restartQueued = false;
    this.skipQueued = false;

    return {
      moveX: (right ? 1 : 0) - (left ? 1 : 0),
      moveY: (down ? 1 : 0) - (up ? 1 : 0),
      pulseHeld: this.pressed.has('Space'),
      toggleDebug,
      pausePressed,
      restartPressed,
      skipPressed,
    };
  }

  destroy(): void {
    window.removeEventListener('keydown', this.onKeyDown);
    window.removeEventListener('keyup', this.onKeyUp);
    window.removeEventListener('pointerdown', this.onPointerDown);
    window.removeEventListener('blur', this.onBlur);
  }
}
