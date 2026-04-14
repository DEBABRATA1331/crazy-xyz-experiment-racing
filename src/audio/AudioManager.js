// ─────────────────────────────────────────────────────────
//  AudioManager  –  Web Audio API synth engine (no files)
//  Generates procedural engine hum, beeps, and fanfares
// ─────────────────────────────────────────────────────────

export class AudioManager {
  constructor() {
    this._ctx = null;
    this._engineNode = null;
    this._engineGain = null;
    this._muted = false;
  }

  _getCtx() {
    if (!this._ctx) this._ctx = new (window.AudioContext || window.webkitAudioContext)();
    return this._ctx;
  }

  /** Start engine hum that tracks car speed */
  startEngine() {
    const ctx = this._getCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.value = 80;
    gain.gain.value = 0.06;
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    this._engineNode = osc;
    this._engineGain = gain;
  }

  /** @param {number} speed 0–1 normalised */
  updateEngine(speed) {
    if (!this._engineNode || this._muted) return;
    const freq = 60 + speed * 280;
    this._engineNode.frequency.setTargetAtTime(freq, this._getCtx().currentTime, 0.05);
    this._engineGain.gain.setTargetAtTime(0.04 + speed * 0.08, this._getCtx().currentTime, 0.05);
  }

  stopEngine() {
    this._engineNode?.stop();
    this._engineNode = null;
  }

  /** Quick synthesised beep */
  beep(freq = 440, duration = 0.1, type = 'sine', vol = 0.3) {
    if (this._muted) return;
    const ctx = this._getCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.value = freq;
    gain.gain.setValueAtTime(vol, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + duration + 0.05);
  }

  lapComplete() {
    // Ascending arpeggio
    [523, 659, 784, 1047].forEach((f, i) =>
      setTimeout(() => this.beep(f, 0.18, 'square', 0.25), i * 100)
    );
  }

  countdownBeep(last = false) {
    this.beep(last ? 880 : 440, 0.2, 'sine', 0.4);
  }

  abilityActivate() {
    this.beep(1400, 0.06, 'square', 0.15);
    setTimeout(() => this.beep(1800, 0.1, 'square', 0.1), 70);
  }

  raceFinish() {
    const melody = [523, 659, 784, 523, 659, 1047];
    melody.forEach((f, i) => setTimeout(() => this.beep(f, 0.22, 'square', 0.3), i * 130));
  }

  boostSound() {
    this.beep(600, 0.08, 'sawtooth', 0.12);
  }

  toggleMute() {
    this._muted = !this._muted;
    if (this._engineGain) {
      this._engineGain.gain.setTargetAtTime(
        this._muted ? 0 : 0.06,
        this._getCtx().currentTime,
        0.1
      );
    }
    return this._muted;
  }

  get muted() { return this._muted; }
}
