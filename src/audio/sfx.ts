import { GameEvent } from '../game/types';

export class SoundEffects {
  private ctx: AudioContext | null = null;

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') {
      return null;
    }
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext })
          .webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
    return this.ctx;
  }

  unlock(): void {
    const ctx = this.ensureContext();
    if (ctx && ctx.state === 'suspended') {
      void ctx.resume();
    }
  }

  private async playTone(
    freqStart: number,
    freqEnd: number,
    duration: number,
    type: OscillatorType,
    gainPeak: number,
  ): Promise<void> {
    const ctx = this.ensureContext();
    if (!ctx) {
      return;
    }

    if (ctx.state === 'suspended') {
      try {
        await ctx.resume();
      } catch {
        return;
      }
    }

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freqStart, now);
    osc.frequency.exponentialRampToValueAtTime(
      Math.max(20, freqEnd),
      now + duration,
    );

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(gainPeak, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration);
  }

  playEvents(events: GameEvent[], muted: boolean): void {
    if (events.length === 0) {
      return;
    }
    if (muted) {
      events.length = 0;
      return;
    }

    for (const event of events) {
      switch (event) {
        case 'soft_pulse':
          void this.playTone(960, 520, 0.14, 'sine', 0.1);
          break;
        case 'loud_pulse':
          void this.playTone(1240, 260, 0.34, 'triangle', 0.18);
          break;
        case 'caught':
          void this.playTone(180, 65, 0.28, 'sawtooth', 0.18);
          break;
        case 'level_complete':
          void this.playTone(520, 1040, 0.25, 'square', 0.1);
          break;
      }
    }
    events.length = 0;
  }
}

