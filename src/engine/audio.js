// Procedural Web Audio API sound effects (zero external audio files required)

class SoundEngine {
  constructor() {
    this.ctx = null;
    this.muted = false;
  }

  init() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume();
    }
  }

  toggleMute() {
    this.muted = !this.muted;
    return this.muted;
  }

  playTone(freqStart, freqEnd, duration, type = 'sine', volume = 0.14) {
    if (this.muted || !this.ctx) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freqStart, now);
    osc.frequency.exponentialRampToValueAtTime(Math.max(20, freqEnd), now + duration);

    gain.gain.setValueAtTime(volume, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + duration);
  }

  playNoise(duration, volume = 0.12, filterFreq = 800) {
    if (this.muted || !this.ctx) return;
    const now = this.ctx.currentTime;
    const bufferSize = Math.floor(this.ctx.sampleRate * duration);
    const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    const noise = this.ctx.createBufferSource();
    noise.buffer = buffer;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(filterFreq, now);

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(volume, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(this.ctx.destination);
    noise.start(now);
  }

  playStaffHit() {
    this.playTone(210, 85, 0.12, 'triangle', 0.14);
    this.playNoise(0.08, 0.08, 1200);
  }

  playFireClaw() {
    this.playTone(320, 95, 0.25, 'sawtooth', 0.12);
    this.playNoise(0.24, 0.16, 1400);
  }

  playRiftBurst() {
    this.playTone(150, 42, 0.42, 'sawtooth', 0.18);
    this.playNoise(0.38, 0.22, 950);
  }

  playHeal() {
    this.playTone(523, 784, 0.28, 'sine', 0.11);
    setTimeout(() => this.playTone(659, 1046, 0.35, 'sine', 0.1), 90);
  }

  playArchangelWing() {
    this.playTone(440, 880, 0.3, 'triangle', 0.14);
    this.playTone(220, 110, 0.45, 'sawtooth', 0.12);
    this.playNoise(0.35, 0.15, 2200);
  }

  playDash() {
    this.playNoise(0.16, 0.12, 1800);
    this.playTone(280, 140, 0.14, 'sine', 0.07);
  }

  playHurt() {
    this.playTone(140, 60, 0.18, 'square', 0.1);
  }

  playBossRoar() {
    this.playTone(110, 48, 0.75, 'sawtooth', 0.2);
    this.playNoise(0.65, 0.18, 550);
  }

  playQuestComplete() {
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((n, i) => {
      setTimeout(() => this.playTone(n, n * 1.01, 0.3, 'triangle', 0.12), i * 110);
    });
  }
}

export const sound = new SoundEngine();
