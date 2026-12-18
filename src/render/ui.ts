import {
  advanceToNextLevel,
  restartCurrentLevel,
  resumeGame,
  returnToMenu,
  setHowToPlay,
  skipReplay,
  startNewGame,
  toggleMute,
} from '../game/simulation';
import { GameState, ScreenState } from '../game/types';

export class UIOverlay {
  private readonly root: HTMLElement;
  private lastSignature = '';
  private hudTimeEl: HTMLElement | null = null;
  private hudPulsesEl: HTMLElement | null = null;

  constructor(root: HTMLElement) {
    this.root = root;
  }

  private signature(state: GameState): string {
    return `${state.screen}|${state.howToPlayOpen}|${state.muted}|${state.levelIndex}`;
  }

  sync(state: GameState): void {
    const sig = this.signature(state);
    if (sig !== this.lastSignature) {
      this.lastSignature = sig;
      this.render(state);
    }

    if (state.screen === 'playing' && this.hudTimeEl && this.hudPulsesEl) {
      this.hudTimeEl.textContent = `${state.levelTime.toFixed(1)}S`;
      this.hudPulsesEl.textContent = `${state.pulsesUsed}`;
    }
  }

  private render(state: GameState): void {
    this.root.innerHTML = '';
    this.hudTimeEl = null;
    this.hudPulsesEl = null;

    const screen: ScreenState = state.screen;

    if (screen === 'loading') {
      const hint = document.createElement('div');
      hint.className = 'skip-hint';
      hint.textContent = 'PRESS ANY KEY OR CLICK TO SKIP';
      this.root.appendChild(hint);
      return;
    }

    if (screen === 'playing') {
      const hud = document.createElement('div');
      hud.className = 'hud-bar';

      const left = document.createElement('div');
      left.innerHTML = `LVL <span class="accent">${state.levelIndex + 1}/${state.levelCount}</span>`;

      const center = document.createElement('div');
      center.innerHTML = `TIME <span class="accent" id="hud-time">0.0S</span> | PULSES <span class="accent" id="hud-pulses">0</span>`;

      const right = document.createElement('div');
      right.textContent = 'ESC:PAUSE R:RESTART';

      hud.append(left, center, right);
      this.root.appendChild(hud);

      this.hudTimeEl = center.querySelector('#hud-time');
      this.hudPulsesEl = center.querySelector('#hud-pulses');
      return;
    }

    if (screen === 'menu') {
      const panel = document.createElement('div');
      panel.className = 'panel';

      const title = document.createElement('h1');
      title.className = 'title';
      title.textContent = 'ECHO';
      panel.appendChild(title);

      if (state.howToPlayOpen) {
        const sub = document.createElement('div');
        sub.className = 'subtitle';
        sub.textContent = 'HOW TO PLAY';
        panel.appendChild(sub);

        const list = document.createElement('div');
        list.className = 'how-to-list';
        list.innerHTML = [
          '<div><span class="key">WASD / ARROWS</span> : MOVE</div>',
          '<div><span class="key">TAP SPACE</span> : SOFT PULSE (4 TILES)</div>',
          '<div><span class="key">HOLD SPACE 0.4S</span> : LOUD PULSE (14 TILES)</div>',
          '<div><span class="danger">MONSTER</span> : HUNTS LAST NOISE</div>',
          '<div><span class="key">YELLOW EXIT</span> : REACH TO ESCAPE</div>',
          '<div><span class="key">ESC / R</span> : PAUSE / RESTART</div>',
        ].join('');
        panel.appendChild(list);

        const stack = document.createElement('div');
        stack.className = 'btn-stack';
        stack.appendChild(
          this.button('BACK', 'yellow', () => setHowToPlay(state, false), state),
        );
        panel.appendChild(stack);
      } else {
        const stack = document.createElement('div');
        stack.className = 'btn-stack';
        stack.appendChild(
          this.button('PLAY', 'yellow', () => startNewGame(state), state),
        );
        stack.appendChild(
          this.button('HOW TO PLAY', '', () => setHowToPlay(state, true), state),
        );
        stack.appendChild(
          this.button(
            `MUTE: ${state.muted ? 'ON' : 'OFF'}`,
            state.muted ? 'red' : '',
            () => toggleMute(state),
            state,
          ),
        );
        panel.appendChild(stack);
      }

      this.root.appendChild(panel);
      return;
    }

    if (screen === 'replay') {
      const hud = document.createElement('div');
      hud.className = 'hud-bar';
      hud.innerHTML = `<div class="accent">REPLAY 4X</div><div></div>`;
      this.root.appendChild(hud);

      const skipBtn = this.button('SKIP', 'yellow', () => skipReplay(state), state);
      skipBtn.style.position = 'absolute';
      skipBtn.style.bottom = '14px';
      skipBtn.style.right = '14px';
      skipBtn.style.pointerEvents = 'auto';
      this.root.appendChild(skipBtn);
      return;
    }

    if (screen === 'dead') {
      const panel = document.createElement('div');
      panel.className = 'panel red-border';

      const title = document.createElement('h1');
      title.className = 'title';
      title.style.color = 'var(--red)';
      title.textContent = 'YOU DIED';
      panel.appendChild(title);

      const sub = document.createElement('div');
      sub.className = 'stat-line';
      sub.style.color = 'var(--yellow)';
      sub.textContent = 'RESTARTING...';
      panel.appendChild(sub);

      this.root.appendChild(panel);
      return;
    }

    if (screen === 'paused') {
      const panel = document.createElement('div');
      panel.className = 'panel yellow-border';

      const sub = document.createElement('h2');
      sub.className = 'subtitle';
      sub.textContent = 'PAUSED';
      panel.appendChild(sub);

      const stack = document.createElement('div');
      stack.className = 'btn-stack';
      stack.appendChild(
        this.button('RESUME (ESC)', 'yellow', () => resumeGame(state), state),
      );
      stack.appendChild(
        this.button('RESTART (R)', '', () => restartCurrentLevel(state), state),
      );
      stack.appendChild(
        this.button('MENU', 'red', () => returnToMenu(state), state),
      );
      panel.appendChild(stack);
      this.root.appendChild(panel);
      return;
    }

    if (screen === 'level_complete') {
      const panel = document.createElement('div');
      panel.className = 'panel yellow-border';

      const sub = document.createElement('h2');
      sub.className = 'subtitle';
      sub.textContent = `LEVEL ${state.levelIndex + 1} COMPLETE`;
      panel.appendChild(sub);

      const timeStat = document.createElement('div');
      timeStat.className = 'stat-line';
      timeStat.innerHTML = `TIME: <span class="stat-value">${state.levelTime.toFixed(1)}S</span>`;
      panel.appendChild(timeStat);

      const pulseStat = document.createElement('div');
      pulseStat.className = 'stat-line';
      pulseStat.innerHTML = `PULSES USED: <span class="stat-value">${state.pulsesUsed}</span>`;
      panel.appendChild(pulseStat);

      const stack = document.createElement('div');
      stack.className = 'btn-stack';
      stack.appendChild(
        this.button('NEXT', 'yellow', () => advanceToNextLevel(state), state),
      );
      stack.appendChild(
        this.button(
          'REPLAY LEVEL',
          '',
          () => restartCurrentLevel(state),
          state,
        ),
      );
      panel.appendChild(stack);
      this.root.appendChild(panel);
      return;
    }

    if (screen === 'final') {
      const panel = document.createElement('div');
      panel.className = 'panel yellow-border';

      const title = document.createElement('h1');
      title.className = 'title';
      title.textContent = 'ESCAPED';
      panel.appendChild(title);

      const timeStat = document.createElement('div');
      timeStat.className = 'stat-line';
      timeStat.innerHTML = `TOTAL TIME: <span class="stat-value">${state.totalTime.toFixed(1)}S</span>`;
      panel.appendChild(timeStat);

      const pulseStat = document.createElement('div');
      pulseStat.className = 'stat-line';
      pulseStat.innerHTML = `TOTAL PULSES: <span class="stat-value">${state.totalPulses}</span>`;
      panel.appendChild(pulseStat);

      const stack = document.createElement('div');
      stack.className = 'btn-stack';
      stack.appendChild(
        this.button('PLAY AGAIN', 'yellow', () => startNewGame(state), state),
      );
      stack.appendChild(
        this.button('MENU', '', () => returnToMenu(state), state),
      );
      panel.appendChild(stack);
      this.root.appendChild(panel);
    }
  }

  private button(
    label: string,
    variant: '' | 'yellow' | 'red',
    onClick: () => void,
    state: GameState,
  ): HTMLButtonElement {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = variant ? `pixel-btn ${variant}` : 'pixel-btn';
    btn.textContent = label;
    btn.addEventListener('click', () => {
      state.events.push('menu_click');
      onClick();
    });
    return btn;
  }
}

