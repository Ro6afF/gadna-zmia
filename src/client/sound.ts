// Lightweight procedural sound effects generated with the Web Audio API.
// No audio files or runtime dependencies are needed.

const MUTE_KEY = 'slither_muted';

export class SoundManager {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private muted = localStorage.getItem(MUTE_KEY) === '1';
  private lastEatAt = 0;

  // Continuous boost hum
  private boostOsc: OscillatorNode | null = null;
  private boostGain: GainNode | null = null;

  /** Browsers only allow audio after a user gesture, so call this from a click/key handler. */
  unlock(): void {
    if (!this.ctx) {
      this.ctx = new AudioContext();
      this.master = this.ctx.createGain();
      this.master.gain.value = this.muted ? 0 : 0.5;
      this.master.connect(this.ctx.destination);
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
  }

  isMuted(): boolean {
    return this.muted;
  }

  toggleMute(): boolean {
    this.muted = !this.muted;
    localStorage.setItem(MUTE_KEY, this.muted ? '1' : '0');
    if (this.ctx && this.master) {
      this.master.gain.setTargetAtTime(this.muted ? 0 : 0.5, this.ctx.currentTime, 0.02);
    }
    return this.muted;
  }

  /** Short rising "pop" when food is eaten. Throttled so many pellets don't become noise. */
  playEat(): void {
    if (!this.ctx || !this.master) return;
    const nowMs = performance.now();
    if (nowMs - this.lastEatAt < 70) return;
    this.lastEatAt = nowMs;

    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    const base = 520 + Math.random() * 180;
    osc.frequency.setValueAtTime(base, t);
    osc.frequency.exponentialRampToValueAtTime(base * 1.8, t + 0.07);
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.exponentialRampToValueAtTime(0.18, t + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.1);
    osc.connect(gain).connect(this.master);
    osc.start(t);
    osc.stop(t + 0.12);
  }

  /** Two quick ascending notes when you eliminate another snake. */
  playKill(): void {
    if (!this.ctx || !this.master) return;
    const t = this.ctx.currentTime;
    [660, 990].forEach((freq, i) => {
      const start = t + i * 0.09;
      const osc = this.ctx!.createOscillator();
      const gain = this.ctx!.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, start);
      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.exponentialRampToValueAtTime(0.25, start + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.18);
      osc.connect(gain).connect(this.master!);
      osc.start(start);
      osc.stop(start + 0.2);
    });
  }

  /** Low falling tone when you die. */
  playDeath(): void {
    if (!this.ctx || !this.master) return;
    this.setBoosting(false);
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(220, t);
    osc.frequency.exponentialRampToValueAtTime(40, t + 0.7);
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.exponentialRampToValueAtTime(0.25, t + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.8);
    osc.connect(gain).connect(this.master);
    osc.start(t);
    osc.stop(t + 0.85);
  }

  /** Quiet "whoosh" hum that plays while boosting. */
  setBoosting(on: boolean): void {
    if (!this.ctx || !this.master) return;
    const t = this.ctx.currentTime;

    if (on && !this.boostOsc) {
      this.boostOsc = this.ctx.createOscillator();
      this.boostGain = this.ctx.createGain();
      this.boostOsc.type = 'sawtooth';
      this.boostOsc.frequency.setValueAtTime(90, t);
      this.boostOsc.frequency.linearRampToValueAtTime(140, t + 0.3);
      this.boostGain.gain.setValueAtTime(0.0001, t);
      this.boostGain.gain.exponentialRampToValueAtTime(0.05, t + 0.1);
      this.boostOsc.connect(this.boostGain).connect(this.master);
      this.boostOsc.start(t);
    } else if (!on && this.boostOsc && this.boostGain) {
      const osc = this.boostOsc;
      this.boostGain.gain.setTargetAtTime(0.0001, t, 0.05);
      osc.stop(t + 0.3);
      this.boostOsc = null;
      this.boostGain = null;
    }
  }
}
