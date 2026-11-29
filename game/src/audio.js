// Synthesized sound: every effect is built from oscillators and filtered
// noise, so the game ships no audio files and makes no network request.
// A tiny bassline loop keeps the fight tense. Audio starts on first gesture.

export class SoundBank {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.musicTimer = null;
    this.musicOn = false;
    this.step = 0;
  }

  unlock() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') this.ctx.resume();
      return;
    }
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      this.ctx = new AC();
      this.master = this.ctx.createGain();
      this.master.gain.value = 0.35;
      this.master.connect(this.ctx.destination);
    } catch (err) {
      this.ctx = null;
    }
  }

  _tone(freq, dur, type, vol, slideTo) {
    if (!this.ctx) return;
    const t0 = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t0 + dur);
    g.gain.setValueAtTime(vol, t0);
    g.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    osc.connect(g);
    g.connect(this.master);
    osc.start(t0);
    osc.stop(t0 + dur + 0.02);
  }

  _noise(dur, vol, cutoff) {
    if (!this.ctx) return;
    const t0 = this.ctx.currentTime;
    const len = Math.max(1, Math.floor(this.ctx.sampleRate * dur));
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = cutoff;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(vol, t0);
    g.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    src.connect(filter);
    filter.connect(g);
    g.connect(this.master);
    src.start(t0);
  }

  swing() { this._noise(0.09, 0.25, 2400); }
  hit() { this._noise(0.12, 0.6, 900); this._tone(140, 0.12, 'sine', 0.7, 55); }
  heavyHit() { this._noise(0.2, 0.8, 700); this._tone(110, 0.22, 'sine', 0.9, 40); }
  block() { this._tone(880, 0.07, 'square', 0.18, 660); this._noise(0.05, 0.2, 4000); }
  jump() { this._tone(280, 0.12, 'sine', 0.2, 520); }
  special() { this._tone(520, 0.3, 'sawtooth', 0.25, 1400); this._noise(0.25, 0.3, 3000); }
  ko() {
    this._noise(0.5, 0.9, 500);
    this._tone(90, 0.5, 'sine', 0.9, 30);
    this._tone(180, 0.4, 'triangle', 0.4, 60);
  }
  bell() { this._tone(1240, 0.5, 'sine', 0.4, 1230); this._tone(1860, 0.4, 'sine', 0.2, 1850); }
  round() { this._tone(660, 0.12, 'square', 0.25, 660); this._tone(880, 0.18, 'square', 0.25, 880); }

  startMusic() {
    if (!this.ctx || this.musicOn) return;
    this.musicOn = true;
    // Driving minor-key bassline: A1 C2 E2 G1, one note per 140ms tick.
    const bass = [55, 65.41, 82.41, 49];
    this.musicTimer = window.setInterval(() => {
      if (!this.ctx) return;
      const note = bass[this.step % bass.length];
      this._tone(note, 0.16, 'triangle', 0.22, note);
      if (this.step % 8 === 4) this._tone(note * 2, 0.1, 'square', 0.06, note * 2);
      this.step++;
    }, 140);
  }

  stopMusic() {
    if (this.musicTimer) window.clearInterval(this.musicTimer);
    this.musicTimer = null;
    this.musicOn = false;
  }
}
