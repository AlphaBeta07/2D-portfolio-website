// Zero-404 procedural Web Audio sound synthesizer inspired by analog photography,
// tranquil valley ambience, and peaceful exploration soundtrack ("Sahyadri Horizon").

import { AmbientSoundtrack, type MusicMood } from './ambientSoundtrack';

class SoundEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private windNode: AudioBufferSourceNode | null = null;
  private windBus: GainNode | null = null;
  private windFilter: BiquadFilterNode | null = null;
  private windGain: GainNode | null = null;
  private rustleFilter: BiquadFilterNode | null = null;
  private rustleGain: GainNode | null = null;
  private soundtrack = new AmbientSoundtrack();
  private musicVolume = 0.25; // Always-on default soundtrack level (25%)
  private windActive = true;
  private started = false;
  private volume = 0.55;
  private muted = false;
  private unlockedListeners = new Set<(unlocked: boolean) => void>();
  private lastUnlockedState = false;

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AC =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AC) return null;
      this.ctx = new AC();

      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.muted ? 0 : this.volume;
      this.masterGain.connect(this.ctx.destination);

      this.ctx.onstatechange = () => this.notifyUnlocked();
    }
    return this.ctx;
  }

  private notifyUnlocked() {
    const unlocked = !!this.ctx && this.ctx.state === 'running';
    if (unlocked !== this.lastUnlockedState) {
      this.lastUnlockedState = unlocked;
      this.unlockedListeners.forEach((cb) => cb(unlocked));
    }
  }

  public subscribeUnlocked(cb: (unlocked: boolean) => void): () => void {
    this.unlockedListeners.add(cb);
    cb(!!this.ctx && this.ctx.state === 'running');
    return () => {
      this.unlockedListeners.delete(cb);
    };
  }

  public setVolume(vol0to100: number, muted: boolean) {
    this.volume = Math.max(0, Math.min(1, vol0to100 / 100));
    this.muted = muted;
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(muted ? 0 : this.volume, this.ctx.currentTime, 0.05);
    }
  }

  public tryStartAmbience() {
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;
    if (!this.started) {
      this.startGraph(ctx);
    }
    if (ctx.state === 'suspended') {
      ctx
        .resume()
        .then(() => {
          this.soundtrack.nudge();
          this.notifyUnlocked();
        })
        .catch(() => this.notifyUnlocked());
    } else {
      this.soundtrack.nudge();
    }
    this.notifyUnlocked();
  }

  public unlockAndStartAmbience() {
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;
    if (!this.started) {
      this.startGraph(ctx);
    }
    if (ctx.state === 'suspended') {
      ctx
        .resume()
        .then(() => {
          this.soundtrack.nudge();
          this.notifyUnlocked();
        })
        .catch(() => this.notifyUnlocked());
    } else {
      this.soundtrack.nudge();
    }
    this.notifyUnlocked();
  }

  private startGraph(ctx: AudioContext) {
    if (!this.masterGain || this.started) return;
    this.started = true;

    // Gentle filtered valley wind noise loop routed through windBus so 2D /simple stays peaceful
    const sampleRate = ctx.sampleRate;
    const length = sampleRate * 3;
    const buffer = ctx.createBuffer(1, length, sampleRate);
    const data = buffer.getChannelData(0);
    let last = 0;
    for (let i = 0; i < length; i++) {
      const white = Math.random() * 2 - 1;
      last = (last + 0.02 * white) / 1.02;
      data[i] = last * 2.5;
    }

    this.windBus = ctx.createGain();
    this.windBus.gain.value = this.windActive ? 1.0 : 0.0001;
    this.windBus.connect(this.masterGain);

    this.windNode = ctx.createBufferSource();
    this.windNode.buffer = buffer;
    this.windNode.loop = true;

    this.windFilter = ctx.createBiquadFilter();
    this.windFilter.type = 'bandpass';
    this.windFilter.frequency.value = 340;
    this.windFilter.Q.value = 0.9;

    this.windGain = ctx.createGain();
    this.windGain.gain.value = 0.065;

    this.windNode.connect(this.windFilter);
    this.windFilter.connect(this.windGain);
    this.windGain.connect(this.windBus);

    // Subtle high-band foliage / leaf rustle layer synchronized to WindController gusts
    this.rustleFilter = ctx.createBiquadFilter();
    this.rustleFilter.type = 'bandpass';
    this.rustleFilter.frequency.value = 1850;
    this.rustleFilter.Q.value = 1.1;

    this.rustleGain = ctx.createGain();
    this.rustleGain.gain.value = 0.012;

    this.windNode.connect(this.rustleFilter);
    this.rustleFilter.connect(this.rustleGain);
    this.rustleGain.connect(this.windBus);

    this.windNode.start();

    // Start original peaceful ambient soundtrack ("Sahyadri Horizon") with seamless fade-in
    this.soundtrack.start(ctx, this.masterGain, this.musicVolume);
  }

  public setMusicVolume(vol0to100: number) {
    this.musicVolume = Math.max(0, Math.min(1, vol0to100 / 100));
    this.soundtrack.setVolume(this.musicVolume);
  }

  public setMusicMood(mood: MusicMood) {
    this.soundtrack.setMood(mood);
  }

  public setWindActive(active: boolean) {
    this.windActive = active;
    if (this.windBus && this.ctx) {
      this.windBus.gain.setTargetAtTime(active ? 1.0 : 0.0001, this.ctx.currentTime, 0.35);
    }
  }

  public duckMusic(factor = 0.65, holdSec = 0.55) {
    this.soundtrack.duck(factor, holdSec);
  }

  public playShutter() {
    this.unlockAndStartAmbience();
    const ctx = this.ctx;
    if (!ctx || !this.masterGain || this.muted) return;
    this.duckMusic(0.62, 0.55);
    const now = ctx.currentTime;
    [0, 0.055].forEach((offset, idx) => {
      const len = Math.floor(ctx.sampleRate * 0.045);
      const buf = ctx.createBuffer(1, len, ctx.sampleRate);
      const d = buf.getChannelData(0);
      for (let i = 0; i < len; i++) {
        d[i] = (Math.random() * 2 - 1) * Math.exp(-i / (len * 0.18));
      }
      const src = ctx.createBufferSource();
      src.buffer = buf;
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.value = idx === 0 ? 1900 : 1200;
      bp.Q.value = 1.4;
      const g = ctx.createGain();
      g.gain.value = idx === 0 ? 0.42 : 0.28;
      src.connect(bp);
      bp.connect(g);
      g.connect(this.masterGain!);
      src.start(now + offset);
    });
  }

  public playPolaroidPrint() {
    this.unlockAndStartAmbience();
    const ctx = this.ctx;
    if (!ctx || !this.masterGain || this.muted) return;
    this.duckMusic(0.68, 0.75);
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(110, now);
    osc.frequency.linearRampToValueAtTime(145, now + 0.55);
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 340;
    g.gain.setValueAtTime(0.0001, now);
    g.gain.exponentialRampToValueAtTime(0.06, now + 0.08);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.65);
    osc.connect(filter);
    filter.connect(g);
    g.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.7);
  }

  public playChapterUnlock() {
    this.unlockAndStartAmbience();
    const ctx = this.ctx;
    if (!ctx || !this.masterGain || this.muted) return;
    this.duckMusic(0.5, 1.35);
    const now = ctx.currentTime;
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((f, i) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.value = f;
      g.gain.setValueAtTime(0.0001, now + i * 0.09);
      g.gain.exponentialRampToValueAtTime(0.14, now + i * 0.09 + 0.03);
      g.gain.exponentialRampToValueAtTime(0.0001, now + i * 0.09 + 0.85);
      osc.connect(g);
      g.connect(this.masterGain!);
      osc.start(now + i * 0.09);
      osc.stop(now + i * 0.09 + 0.9);
    });
  }

  public playBookOpen() {
    this.unlockAndStartAmbience();
    const ctx = this.ctx;
    if (!ctx || !this.masterGain || this.muted) return;
    this.duckMusic(0.76, 0.45);
    const now = ctx.currentTime;
    const len = Math.floor(ctx.sampleRate * 0.14);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      d[i] = (Math.random() * 2 - 1) * Math.exp(-i / (len * 0.35));
    }
    const src = ctx.createBufferSource();
    src.buffer = buf;
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 500;
    const g = ctx.createGain();
    g.gain.value = 0.25;
    src.connect(lp);
    lp.connect(g);
    g.connect(this.masterGain);
    src.start(now);
  }

  public playPageTurn() {
    this.unlockAndStartAmbience();
    const ctx = this.ctx;
    if (!ctx || !this.masterGain || this.muted) return;
    this.duckMusic(0.84, 0.3);
    const now = ctx.currentTime;
    const len = Math.floor(ctx.sampleRate * 0.18);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      const env = Math.sin((i / len) * Math.PI);
      d[i] = (Math.random() * 2 - 1) * env;
    }
    const src = ctx.createBufferSource();
    src.buffer = buf;
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(1400, now);
    bp.frequency.exponentialRampToValueAtTime(2600, now + 0.16);
    bp.Q.value = 1.6;
    const g = ctx.createGain();
    g.gain.value = 0.13;
    src.connect(bp);
    bp.connect(g);
    g.connect(this.masterGain);
    src.start(now);
  }

  public updateWindAmbience(strength: number, gust: number) {
    const ctx = this.ctx;
    if (!ctx || this.muted || ctx.state !== 'running') return;
    const now = ctx.currentTime;
    const norm = Math.max(0, Math.min(1.5, strength));
    const g = Math.max(0, Math.min(1, gust));
    if (this.windFilter && this.windGain) {
      this.windFilter.frequency.setTargetAtTime(280 + norm * 220 + g * 320, now, 0.25);
      // Kept gentle beneath camera shutter & interaction SFX
      this.windGain.gain.setTargetAtTime(0.055 + norm * 0.032 + g * 0.075, now, 0.25);
    }
    if (this.rustleFilter && this.rustleGain) {
      this.rustleFilter.frequency.setTargetAtTime(1600 + g * 1100, now, 0.25);
      this.rustleGain.gain.setTargetAtTime(0.008 + g * 0.036, now, 0.25);
    }
  }

  public playWindGust() {
    this.unlockAndStartAmbience();
    const ctx = this.ctx;
    if (!ctx || !this.masterGain || this.muted) return;
    this.duckMusic(0.78, 1.0);
    const now = ctx.currentTime;
    if (this.windFilter && this.windGain) {
      this.windFilter.frequency.cancelScheduledValues(now);
      this.windFilter.frequency.setValueAtTime(340, now);
      this.windFilter.frequency.exponentialRampToValueAtTime(980, now + 0.55);
      this.windFilter.frequency.exponentialRampToValueAtTime(340, now + 1.9);
      this.windGain.gain.cancelScheduledValues(now);
      this.windGain.gain.setValueAtTime(0.08, now);
      this.windGain.gain.linearRampToValueAtTime(0.28, now + 0.45);
      this.windGain.gain.linearRampToValueAtTime(0.08, now + 2.0);
    }
  }

  public dispose() {
    this.soundtrack.stop();
    try {
      this.windNode?.stop();
      this.windBus?.disconnect();
      this.ctx?.close();
    } catch {
      // ignore teardown errors
    }
    this.windBus = null;
    this.windNode = null;
    this.started = false;
    this.ctx = null;
    this.notifyUnlocked();
  }
}

export const audioEngine = new SoundEngine();
