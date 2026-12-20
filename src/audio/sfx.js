// Motor de audio retro 16-bit (Web Audio API) inspirado en Captain Tsubasa SNES

class RetroAudio {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.musicEnabled = true;
    this.musicTimer = null;
    this.musicStep = 0;
    this.currentTrack = null;
  }

  ensure() {
    if (this.muted) return null;
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      this.ctx = new AC();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  setMuted(m) {
    this.muted = m;
    if (m) this.stopMusic();
    else if (this.currentTrack && this.musicEnabled) this.startMusic(this.currentTrack);
  }

  toggleMute() {
    this.setMuted(!this.muted);
    return this.muted;
  }

  toggleMusic() {
    this.musicEnabled = !this.musicEnabled;
    if (!this.musicEnabled) {
      this.stopMusic();
    } else if (this.currentTrack && !this.muted) {
      this.startMusic(this.currentTrack);
    }
    return this.musicEnabled;
  }

  tone(freq, dur, type = 'square', gain = 0.09, slideTo = null, delay = 0) {
    const ctx = this.ensure();
    if (!ctx) return;
    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (slideTo) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), now + dur);
    }
    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(gain, now + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0008, now + dur);
    osc.connect(g);
    g.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + dur + 0.02);
  }

  noise(dur, gain = 0.08, delay = 0, highpass = 600) {
    const ctx = this.ensure();
    if (!ctx) return;
    const now = ctx.currentTime + delay;
    const bufferSize = Math.floor(ctx.sampleRate * dur);
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) data[i] = Math.random() * 2 - 1;
    const src = ctx.createBufferSource();
    src.buffer = buffer;

    const filter = ctx.createBiquadFilter();
    filter.type = 'highpass';
    filter.frequency.value = highpass;

    const g = ctx.createGain();
    g.gain.setValueAtTime(gain, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + dur);

    src.connect(filter);
    filter.connect(g);
    g.connect(ctx.destination);
    src.start(now);
  }

  playClick() {
    this.tone(660, 0.055, 'square', 0.07, 880);
  }

  playConfirm() {
    this.tone(523.25, 0.06, 'square', 0.08, null, 0);
    this.tone(783.99, 0.11, 'square', 0.08, null, 0.06);
  }

  playPass() {
    this.tone(240, 0.08, 'triangle', 0.12, 120);
    this.noise(0.04, 0.04, 0, 1200);
  }

  playKick() {
    this.tone(190, 0.12, 'sawtooth', 0.14, 60);
    this.noise(0.06, 0.08, 0, 900);
  }

  playPost() {
    this.tone(920, 0.24, 'square', 0.11, 860);
    this.tone(1380, 0.18, 'triangle', 0.09, 1290, 0.01);
  }

  playSteal() {
    this.tone(320, 0.08, 'square', 0.09, 540);
    this.noise(0.05, 0.06, 0, 1500);
  }

  playDash() {
    this.tone(360, 0.14, 'sawtooth', 0.09, 880);
    this.noise(0.11, 0.05, 0, 1800);
  }

  playWhistle(long = false) {
    const dur = long ? 0.55 : 0.22;
    this.tone(2450, dur, 'sine', 0.08, 2600);
    this.tone(2510, dur, 'triangle', 0.05, 2400);
  }

  playSpiritReady() {
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((n, i) => this.tone(n, 0.1, 'square', 0.07, null, i * 0.055));
  }

  playSuperCutIn() {
    // Efecto dramático tipo anime Captain Tsubasa
    this.tone(220, 0.18, 'sawtooth', 0.13, 880, 0);
    this.tone(440, 0.22, 'square', 0.11, 1320, 0.08);
    this.tone(880, 0.35, 'square', 0.1, 1760, 0.18);
    this.noise(0.35, 0.09, 0.05, 1100);
  }

  playSuperLaunch() {
    this.tone(140, 0.35, 'sawtooth', 0.16, 45);
    this.tone(720, 0.28, 'square', 0.12, 180, 0.02);
    this.noise(0.28, 0.12, 0, 500);
  }

  playClash() {
    this.tone(180, 0.16, 'sawtooth', 0.14, 90);
    this.tone(540, 0.14, 'square', 0.11, 240, 0.04);
    this.noise(0.16, 0.11, 0, 800);
  }

  playSave() {
    this.tone(440, 0.08, 'square', 0.1, 660, 0);
    this.tone(660, 0.16, 'square', 0.1, 990, 0.07);
    this.noise(0.08, 0.07, 0, 1200);
  }

  playGoal() {
    // Fanfarria 16-bit + rugido de grada
    const fanfare = [
      [523.25, 0.12, 0],
      [659.25, 0.12, 0.11],
      [783.99, 0.12, 0.22],
      [1046.5, 0.32, 0.34],
      [783.99, 0.12, 0.68],
      [1046.5, 0.45, 0.80],
    ];
    for (const [f, d, t] of fanfare) {
      this.tone(f, d, 'square', 0.11, null, t);
      this.tone(f / 2, d, 'triangle', 0.09, null, t);
    }
    this.noise(0.9, 0.08, 0.05, 450);
  }

  playVictory() {
    const notes = [
      [523.25, 0.14, 0],
      [587.33, 0.14, 0.14],
      [659.25, 0.14, 0.28],
      [783.99, 0.22, 0.42],
      [659.25, 0.14, 0.66],
      [783.99, 0.14, 0.80],
      [1046.5, 0.55, 0.94],
    ];
    for (const [f, d, t] of notes) {
      this.tone(f, d, 'square', 0.1, null, t);
      this.tone(f / 2, d, 'triangle', 0.08, null, t);
    }
  }

  startMusic(track = 'match') {
    this.currentTrack = track;
    if (this.muted || !this.musicEnabled) return;
    this.stopMusic(false);

    // Melodía heroica 16-bit estilo anime futbolero
    const matchMelody = [
      523.25, 0, 659.25, 783.99, 880, 783.99, 659.25, 587.33,
      523.25, 659.25, 783.99, 0, 659.25, 587.33, 523.25, 0,
      587.33, 0, 698.46, 880, 987.77, 880, 783.99, 698.46,
      783.99, 880, 987.77, 1046.5, 987.77, 783.99, 659.25, 0,
    ];
    const matchBass = [
      130.81, 130.81, 196.0, 130.81, 174.61, 174.61, 196.0, 196.0,
      130.81, 130.81, 196.0, 196.0, 146.83, 146.83, 196.0, 196.0,
      146.83, 146.83, 220.0, 146.83, 196.0, 196.0, 246.94, 196.0,
      196.0, 196.0, 246.94, 261.63, 196.0, 196.0, 130.81, 196.0,
    ];

    const menuMelody = [
      392.0, 493.88, 587.33, 0, 523.25, 587.33, 659.25, 0,
      783.99, 659.25, 587.33, 493.88, 523.25, 0, 440.0, 0,
    ];
    const menuBass = [
      196.0, 196.0, 246.94, 196.0, 130.81, 130.81, 164.81, 130.81,
      196.0, 164.81, 146.83, 123.47, 130.81, 130.81, 146.83, 146.83,
    ];

    const melody = track === 'menu' ? menuMelody : matchMelody;
    const bass = track === 'menu' ? menuBass : matchBass;
    const stepMs = track === 'menu' ? 210 : 145;

    this.musicStep = 0;
    this.musicTimer = setInterval(() => {
      if (this.muted || !this.musicEnabled) return;
      const ctx = this.ensure();
      if (!ctx || ctx.state !== 'running') return;
      const idx = this.musicStep % melody.length;
      const m = melody[idx];
      const b = bass[idx];
      if (m > 0) this.tone(m, stepMs / 1000 * 0.8, 'square', 0.032);
      if (b > 0) this.tone(b, stepMs / 1000 * 0.85, 'triangle', 0.042);
      if (track === 'match' && idx % 4 === 2) {
        this.noise(0.03, 0.015, 0, 3500);
      }
      this.musicStep++;
    }, stepMs);
  }

  stopMusic(clearTrack = true) {
    if (this.musicTimer) {
      clearInterval(this.musicTimer);
      this.musicTimer = null;
    }
    if (clearTrack) this.currentTrack = null;
  }
}

export const sfx = new RetroAudio();
