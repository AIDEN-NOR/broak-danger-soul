// Procedural Web Audio API sound effects (zero external audio files required)

class SoundEngine {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.musicVol = 0.7;
    this.sfxVol = 0.85;
    this.bgmTheme = null;
    this.bgmTimer = null;
    this.bgmStep = 0;
    this.bgmAudio = {};
    this.activeTrack = null;
    this.mp3Missing = new Set();
    this.bundledThemes = new Set();
  }

  setPaused(on) {
    this.paused=on;
    if(this.ctx && this.ctx.state!=='closed')
      (on?this.ctx.suspend():this.ctx.resume()).catch(()=>{});
    if(this.activeTrack){
      if(on)this.activeTrack.pause();
      else if(!this.muted)this.activeTrack.play().catch(()=>{});
    }
  }

  init() {
    if(this.paused)return;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume();
    }
    if (!this.bgmTimer) this.startBgmLoop();
  }

  setBgmTheme(theme) {
    if (this.bgmTheme === theme) return;
    this.bgmTheme = theme;
    this.bgmStep = 0;
    this.switchMp3Track(theme);
  }

  switchMp3Track(theme) {
    if (this.activeTrack) {
      try { this.activeTrack.pause(); } catch {}
      this.activeTrack = null;
    }
    // No bundled MP3s yet. Use the existing procedural score without network probes.
    if (!this.bundledThemes.has(theme) || this.paused || this.muted || this.mp3Missing.has(theme)) return;
    let el = this.bgmAudio[theme];
    if (!el) {
      el = new Audio(`./assets/audio/bgm_${theme}.mp3`);
      el.loop = true;
      el.preload = 'auto';
      el.addEventListener('error', () => {
        this.mp3Missing.add(theme);
        if (this.activeTrack === el) this.activeTrack = null;
      });
      this.bgmAudio[theme] = el;
    }
    el.volume = Math.max(0, Math.min(1, (this.musicVol ?? 0.7) * 0.48));
    this.activeTrack = el;
    el.play().catch(() => {
      if (this.activeTrack === el) this.activeTrack = null;
    });
  }

  startBgmLoop() {
    if (this.bgmTimer) return;
    const scales = {
      overworld: [220, 261.6, 293.7, 329.6, 392.0, 329.6, 293.7, 246.9],
      dungeon:   [130.8, 138.6, 155.6, 130.8, 116.5, 130.8, 146.8, 110.0],
      boss:      [146.8, 174.6, 220.0, 164.8, 146.8, 233.1, 220.0, 138.6],
      sky:       [392.0, 493.9, 587.3, 659.3, 784.0, 659.3, 587.3, 493.9]
    };
    this.bgmTimer = setInterval(() => {
      if (this.activeTrack && !this.activeTrack.paused) {
        this.activeTrack.volume = this.muted ? 0 : Math.max(0, Math.min(1, (this.musicVol ?? 0.7) * 0.48));
        return;
      }
      if (this.muted || !this.ctx || this.ctx.state !== 'running' || !this.bgmTheme) return;
      const notes = scales[this.bgmTheme] || scales.overworld;
      const freq = notes[this.bgmStep % notes.length];
      const isBoss = this.bgmTheme === 'boss';
      const isSky = this.bgmTheme === 'sky';
      const isDungeon = this.bgmTheme === 'dungeon';
      // Soft melodic layer
      const mv = this.musicVol ?? 0.7;
      if (mv > 0.01) {
        this.playTone(freq, freq * 1.002, isBoss ? 0.42 : 0.95, isBoss ? 'sawtooth' : isSky ? 'sine' : 'triangle', (isBoss ? 0.032 : 0.026) * mv, true);
        if (this.bgmStep % 4 === 0) {
          const bass = freq * 0.5;
          this.playTone(bass, bass, 1.5, isDungeon ? 'sawtooth' : 'sine', 0.028 * mv, true);
        }
      }
      this.bgmStep += 1;
    }, 620);
  }

  toggleMute() {
    this.muted = !this.muted;
    if (this.activeTrack) {
      if (this.muted) this.activeTrack.pause();
      else if(!this.paused)this.activeTrack.play().catch(() => {});
    }
    return this.muted;
  }

  playTone(freqStart, freqEnd, duration, type = 'sine', volume = 0.14, isMusic = false) {
    if (this.muted || !this.ctx) return;
    const scaledVol = volume * (isMusic ? 1.0 : (this.sfxVol ?? 0.85));
    if (scaledVol <= 0.0005) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freqStart, now);
    osc.frequency.exponentialRampToValueAtTime(Math.max(20, freqEnd), now + duration);

    gain.gain.setValueAtTime(scaledVol, now);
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

  // ===== v0.28 Ambient & Action SFX =====
  playFootstep(surface = 'grass') {
    const freqMap = { grass: 420, snow: 720, stone: 1350, hell: 960 };
    const volMap = { grass: 0.032, snow: 0.038, stone: 0.045, hell: 0.042 };
    this.playNoise(0.055, (volMap[surface] || 0.032) * (this.sfxVol ?? 0.85), freqMap[surface] || 500);
    if (surface === 'stone' || surface === 'hell') {
      this.playTone(130 + Math.random() * 45, 70, 0.045, 'triangle', 0.025);
    }
  }

  playDragonRoar() {
    this.playTone(95, 36, 1.05, 'sawtooth', 0.22);
    this.playTone(185, 72, 0.85, 'triangle', 0.14);
    this.playNoise(0.95, 0.20, 480);
  }

  playHellCrackle() {
    this.playNoise(0.11, 0.035 * (this.sfxVol ?? 0.85), 1900 + Math.random() * 900);
  }

  playPotionDrink() {
    this.playTone(320, 580, 0.12, 'sine', 0.09);
    setTimeout(() => this.playTone(460, 740, 0.14, 'sine', 0.09), 95);
    setTimeout(() => this.playTone(620, 920, 0.16, 'triangle', 0.08), 185);
  }

  playCoinClink() {
    this.playTone(1480, 1520, 0.09, 'sine', 0.08);
    setTimeout(() => this.playTone(1980, 2040, 0.12, 'sine', 0.07), 65);
  }

  playDialogueChime(pitch = 1.0) {
    this.playTone(340 * pitch, 420 * pitch, 0.08, 'triangle', 0.06);
  }

  playThunder() {
    this.playNoise(0.95, 0.14 * (this.sfxVol ?? 0.85), 240);
    this.playTone(68, 28, 1.15, 'sawtooth', 0.09);
  }
}

export const sound = new SoundEngine();
