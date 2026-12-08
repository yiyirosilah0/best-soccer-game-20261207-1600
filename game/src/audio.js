// Sunset Strikers — every sound is synthesized with WebAudio: no audio files,
// no network. Whistles, kicks, crowd cheers and a light match-day groove.

export class SoundBank {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.murmur = null;
    this.muted = false;
    this.musicTimer = null;
    this.beat = 0;
  }

  // Browsers only allow audio after a user gesture: call from the first key
  // press or click, never on page load.
  ensure() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') this.ctx.resume();
      return true;
    }
    try {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      this.ctx = new Ctx();
      this.master = this.ctx.createGain();
      this.master.gain.value = 0.5;
      this.master.connect(this.ctx.destination);
      this.startMurmur();
      this.startMusic();
      return true;
    } catch {
      return false;
    }
  }

  toggleMute() {
    this.muted = !this.muted;
    if (this.master) this.master.gain.value = this.muted ? 0 : 0.5;
    return this.muted;
  }

  // A reusable burst of filtered noise, the raw material of kicks and cheers.
  noiseBurst({ duration, frequency, type = 'bandpass', gain = 0.5, when = 0 }) {
    if (!this.ctx) return;
    const t = this.ctx.currentTime + when;
    const length = Math.max(1, Math.floor(this.ctx.sampleRate * duration));
    const buffer = this.ctx.createBuffer(1, length, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i++) data[i] = Math.random() * 2 - 1;
    const src = this.ctx.createBufferSource();
    src.buffer = buffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = type;
    filter.frequency.value = frequency;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(gain, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + duration);
    src.connect(filter).connect(g).connect(this.master);
    src.start(t);
    src.stop(t + duration);
  }

  // A short pitched thump: the boot meeting the ball.
  tone({ frequency, duration, type = 'sine', gain = 0.4, slideTo = null, when = 0 }) {
    if (!this.ctx) return;
    const t = this.ctx.currentTime + when;
    const osc = this.ctx.createOscillator();
    osc.type = type;
    osc.frequency.setValueAtTime(frequency, t);
    if (slideTo !== null) osc.frequency.exponentialRampToValueAtTime(slideTo, t + duration);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(gain, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + duration);
    osc.connect(g).connect(this.master);
    osc.start(t);
    osc.stop(t + duration + 0.02);
  }

  kick(power = 0.5) {
    this.noiseBurst({ duration: 0.09, frequency: 900, gain: 0.25 + power * 0.3 });
    this.tone({ frequency: 160, duration: 0.12, gain: 0.35 + power * 0.3, slideTo: 55 });
  }

  pass() {
    this.noiseBurst({ duration: 0.06, frequency: 1400, gain: 0.16 });
    this.tone({ frequency: 220, duration: 0.08, gain: 0.18, slideTo: 110 });
  }

  bounce() {
    this.tone({ frequency: 130, duration: 0.07, gain: 0.14, slideTo: 70 });
  }

  click() {
    this.tone({ frequency: 660, duration: 0.06, type: 'triangle', gain: 0.2 });
  }

  // Two-tone pea whistle: one blast for kick-off, three for full time.
  whistle(blasts = 1) {
    for (let i = 0; i < blasts; i++) {
      const when = i * 0.28;
      this.tone({ frequency: 2350, duration: 0.22, type: 'square', gain: 0.12, when });
      this.tone({ frequency: 2480, duration: 0.22, type: 'square', gain: 0.1, when: when + 0.02 });
    }
  }

  // The crowd erupts: a swell of noise that rises, peaks and falls away.
  cheer(intensity = 1) {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    const length = Math.floor(this.ctx.sampleRate * 1.8);
    const buffer = this.ctx.createBuffer(1, length, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / length);
    const src = this.ctx.createBufferSource();
    src.buffer = buffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 800;
    filter.Q.value = 0.6;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.001, t);
    g.gain.exponentialRampToValueAtTime(0.5 * intensity, t + 0.25);
    g.gain.exponentialRampToValueAtTime(0.001, t + 1.8);
    src.connect(filter).connect(g).connect(this.master);
    src.start(t);
    src.stop(t + 1.8);
  }

  // A short brass-ish horn for a goal, three notes stacked.
  goalHorn() {
    [220, 277, 330].forEach((freq) => {
      this.tone({ frequency: freq, duration: 0.9, type: 'sawtooth', gain: 0.09 });
      this.tone({ frequency: freq * 2, duration: 0.9, type: 'triangle', gain: 0.05 });
    });
  }

  // The crowd never goes quiet: a low looped murmur under the match.
  startMurmur() {
    const length = this.ctx.sampleRate * 2;
    const buffer = this.ctx.createBuffer(1, length, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    let last = 0;
    for (let i = 0; i < length; i++) {
      // Brown-ish noise: smooth, low, crowd-like.
      last = (last + (Math.random() * 2 - 1) * 0.02) * 0.998;
      data[i] = last * 3;
    }
    const src = this.ctx.createBufferSource();
    src.buffer = buffer;
    src.loop = true;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 420;
    const g = this.ctx.createGain();
    g.gain.value = 0.05;
    src.connect(filter).connect(g).connect(this.master);
    src.start();
    this.murmur = g;
  }

  setExcitement(level) {
    if (this.murmur) this.murmur.gain.value = 0.05 + level * 0.12;
  }

  // A light match-day groove: soft bass notes and a ticking hat, one bar
  // of eight eighth-notes, scheduled ahead so it never drifts.
  startMusic() {
    const bassNotes = [55, 0, 55, 0, 65.4, 0, 49, 0];
    const stepMs = 240;
    this.musicTimer = setInterval(() => {
      if (!this.ctx || this.muted) return;
      const note = bassNotes[this.beat % bassNotes.length];
      if (note) this.tone({ frequency: note, duration: 0.22, type: 'triangle', gain: 0.1 });
      this.noiseBurst({ duration: 0.03, frequency: 6000, type: 'highpass', gain: 0.03 });
      this.beat++;
    }, stepMs);
  }
}
