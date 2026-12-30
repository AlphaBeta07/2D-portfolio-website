// Zero-404 procedural Web Audio sound synthesizer inspired by analog photography,
// tranquil valley ambience, and chunky Minecraft-style surface footsteps.

import type { SurfaceType } from './worldTerrain';

const SURFACES: SurfaceType[] = ['grass', 'dirt', 'concrete', 'wood', 'stone'];
const VARIATIONS_PER_SURFACE = 4;
const MIN_STEP_COOLDOWN_MS = 125;
const MAX_ACTIVE_STEP_VOICES = 3;

class SoundEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private footstepBus: GainNode | null = null;
  private windNode: AudioBufferSourceNode | null = null;
  private windFilter: BiquadFilterNode | null = null;
  private windGain: GainNode | null = null;
  private rustleFilter: BiquadFilterNode | null = null;
  private rustleGain: GainNode | null = null;
  private padTimer: ReturnType<typeof setInterval> | null = null;
  private started = false;
  private volume = 0.55;
  private muted = false;

  // Preloaded Minecraft-style footstep AudioBuffer banks (zero runtime allocation latency!)
  private stepBanks: Record<SurfaceType, AudioBuffer[]> = {
    grass: [],
    dirt: [],
    concrete: [],
    wood: [],
    stone: [],
  };
  private landingBanks: Partial<Record<SurfaceType, AudioBuffer>> = {};
  private lastStepTimeMs = 0;
  private lastVariationIdx = -1;
  private activeStepVoices = 0;
  private stepSources = new Set<AudioBufferSourceNode>();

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

      this.footstepBus = this.ctx.createGain();
      this.footstepBus.gain.value = 1.0;
      this.footstepBus.connect(this.masterGain);

      this.preloadFootstepBuffers(this.ctx);
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => undefined);
    }
    return this.ctx;
  }

  // Deterministic tiny PRNG for crisp reproducible variation textures
  private mulberry32(seed: number): () => number {
    let a = seed >>> 0;
    return () => {
      a |= 0;
      a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  // Pre-synthesize crunchy, chunky, Minecraft-inspired tactile footsteps per surface material
  private bakeFootstep(ctx: AudioContext, surface: SurfaceType, seed: number, heavier = false): AudioBuffer {
    const sr = ctx.sampleRate;
    const duration = surface === 'stone' ? 0.145 : surface === 'wood' ? 0.125 : 0.115;
    const len = Math.floor(sr * duration);
    const buffer = ctx.createBuffer(1, len, sr);
    const d = buffer.getChannelData(0);
    const rand = this.mulberry32(seed);

    let lp1 = 0;
    let lp2 = 0;
    let bpPrev = 0;

    for (let i = 0; i < len; i++) {
      const t = i / sr;
      const white = rand() * 2 - 1;
      // Smooth earthy noise shaping
      lp1 = lp1 + 0.18 * (white - lp1);
      lp2 = lp2 + 0.45 * (white - lp2);
      const hp = white - lp2;
      const mid = lp2 - lp1;
      const grain = mid - bpPrev * 0.45;
      bpPrev = mid;

      let sample = 0;

      if (surface === 'grass') {
        // Soft earthy turf crunch + gentle low-end thud + crisp grass-blade rustle
        const thudEnv = Math.exp(-t * (heavier ? 28 : 34));
        const thudFreq = (heavier ? 88 : 104) * Math.exp(-t * 14);
        const thud = Math.sin(2 * Math.PI * thudFreq * t) * thudEnv * 0.42;
        const rustleEnv = Math.exp(-t * 28) * Math.min(1, t / 0.008);
        const rustle = (lp2 * 0.85 + hp * 0.48) * rustleEnv;
        // Subtle second tiny blade crunch for authentic Minecraft chunkiness
        const crunch2 = t > 0.022 ? Math.exp(-(t - 0.022) * 52) * hp * 0.25 : 0;
        sample = thud + rustle * 0.92 + crunch2;
      } else if (surface === 'dirt') {
        // Muted, chunky, gritty earthy pat (signature Minecraft dirt!)
        const thudEnv = Math.exp(-t * (heavier ? 30 : 38));
        const thudFreq = (heavier ? 96 : 118) * Math.exp(-t * 18);
        const thud = Math.sin(2 * Math.PI * thudFreq * t) * thudEnv * 0.55;
        const gritEnv = Math.exp(-t * 42) * Math.min(1, t / 0.004);
        const grit = (grain * 1.15 + lp1 * 0.9) * gritEnv;
        const gravel = t > 0.018 && t < 0.065 ? Math.exp(-(t - 0.018) * 68) * hp * 0.28 : 0;
        sample = thud + grit * 0.85 + gravel;
      } else if (surface === 'wood') {
        // Hollow resonant woody thock (classic Minecraft oak planks!)
        const bodyEnv = Math.exp(-t * (heavier ? 24 : 30));
        const f1 = (heavier ? 168 : 196) * Math.exp(-t * 8);
        const f2 = (heavier ? 302 : 352) * Math.exp(-t * 12);
        const knock = Math.sin(2 * Math.PI * f1 * t) * 0.58 + Math.sin(2 * Math.PI * f2 * t) * 0.34;
        const slap = Math.exp(-t * 65) * (grain * 0.65 + hp * 0.32);
        sample = knock * bodyEnv + slap * 0.72;
      } else if (surface === 'concrete') {
        // Solid, crisp, flat urban tap
        const bodyEnv = Math.exp(-t * (heavier ? 40 : 48));
        const f = (heavier ? 140 : 175) * Math.exp(-t * 20);
        const heel = Math.sin(2 * Math.PI * f * t) * bodyEnv * 0.48;
        const tap = Math.exp(-t * 78) * (grain * 0.95 + hp * 0.55);
        sample = heel + tap * 0.9;
      } else {
        // Stone: crisp hard click + faint short echoing micro-tap tail
        const clickEnv = Math.exp(-t * (heavier ? 52 : 66));
        const body = Math.sin(2 * Math.PI * 260 * Math.exp(-t * 22) * t) * Math.exp(-t * 38) * 0.38;
        const click = (hp * 0.95 + grain * 0.85) * clickEnv;
        // Subtle 28ms stone echo double-tap
        const echoT = t - 0.028;
        const echo = echoT > 0 ? Math.exp(-echoT * 52) * (hp * 0.28 + grain * 0.22) : 0;
        sample = body + click * 0.92 + echo;
      }

      // Soft anti-click fade out at end of buffer
      const tailFade = i > len - 48 ? (len - i) / 48 : 1;
      d[i] = Math.max(-0.95, Math.min(0.95, sample * tailFade * (heavier ? 1.25 : 1.0)));
    }

    return buffer;
  }

  private preloadFootstepBuffers(ctx: AudioContext) {
    SURFACES.forEach((surface, sIdx) => {
      this.stepBanks[surface] = [];
      for (let v = 0; v < VARIATIONS_PER_SURFACE; v++) {
        this.stepBanks[surface].push(this.bakeFootstep(ctx, surface, 1000 + sIdx * 97 + v * 31, false));
      }
      this.landingBanks[surface] = this.bakeFootstep(ctx, surface, 5000 + sIdx * 113, true);
    });
  }

  public unlockAndStartAmbience() {
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain || this.started) return;
    this.started = true;

    // Gentle filtered valley wind noise loop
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

    this.windNode = ctx.createBufferSource();
    this.windNode.buffer = buffer;
    this.windNode.loop = true;

    this.windFilter = ctx.createBiquadFilter();
    this.windFilter.type = 'bandpass';
    this.windFilter.frequency.value = 340;
    this.windFilter.Q.value = 0.9;

    this.windGain = ctx.createGain();
    this.windGain.gain.value = 0.08;

    this.windNode.connect(this.windFilter);
    this.windFilter.connect(this.windGain);
    this.windGain.connect(this.masterGain);

    // Subtle high-band foliage / leaf rustle layer synchronized to WindController gusts!
    this.rustleFilter = ctx.createBiquadFilter();
    this.rustleFilter.type = 'bandpass';
    this.rustleFilter.frequency.value = 1850;
    this.rustleFilter.Q.value = 1.1;

    this.rustleGain = ctx.createGain();
    this.rustleGain.gain.value = 0.014;

    this.windNode.connect(this.rustleFilter);
    this.rustleFilter.connect(this.rustleGain);
    this.rustleGain.connect(this.masterGain);

    this.windNode.start();

    // Soft pentatonic ambient plucked chords every ~6 seconds
    const chords = [
      [220.0, 329.63, 392.0],
      [196.0, 293.66, 392.0],
      [174.61, 261.63, 329.63],
      [164.81, 246.94, 329.63],
    ];
    let chordIdx = 0;
    const playPad = () => {
      if (!this.ctx || !this.masterGain || this.muted || this.ctx.state !== 'running') return;
      const now = this.ctx.currentTime;
      const freqs = chords[chordIdx % chords.length];
      chordIdx++;
      freqs.forEach((f, i) => {
        if (!this.ctx || !this.masterGain) return;
        const osc = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        osc.type = i === 0 ? 'sine' : 'triangle';
        osc.frequency.value = f;
        g.gain.setValueAtTime(0.0001, now);
        g.gain.exponentialRampToValueAtTime(0.022 / (i + 1), now + 1.1 + i * 0.25);
        g.gain.exponentialRampToValueAtTime(0.0001, now + 5.2);
        osc.connect(g);
        g.connect(this.masterGain);
        osc.start(now + i * 0.08);
        osc.stop(now + 5.4);
      });
    };
    playPad();
    this.padTimer = setInterval(playPad, 6200);
  }

  public setVolume(vol0to100: number, muted: boolean) {
    this.volume = Math.max(0, Math.min(1, vol0to100 / 100));
    this.muted = muted;
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(muted ? 0 : this.volume, this.ctx.currentTime, 0.05);
    }
    if (muted) this.stopFootsteps();
  }

  public stopFootsteps() {
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    this.stepSources.forEach((src) => {
      try {
        src.stop(now + 0.015);
      } catch {
        // already ended
      }
    });
    this.stepSources.clear();
    this.activeStepVoices = 0;
  }

  public playFootstep(isRunning: boolean, surface: SurfaceType = 'grass', foot: 'left' | 'right' = 'left') {
    const ctx = this.ctx;
    if (!ctx || !this.footstepBus || this.muted || ctx.state !== 'running') return;

    const nowMs = performance.now();
    if (nowMs - this.lastStepTimeMs < MIN_STEP_COOLDOWN_MS) return;
    if (this.activeStepVoices >= MAX_ACTIVE_STEP_VOICES) return;
    this.lastStepTimeMs = nowMs;

    const bank = this.stepBanks[surface]?.length ? this.stepBanks[surface] : this.stepBanks.dirt;
    if (!bank.length) return;

    // Avoid repeating the exact same variation back-to-back
    let idx = Math.floor(Math.random() * bank.length);
    if (idx === this.lastVariationIdx && bank.length > 1) {
      idx = (idx + 1) % bank.length;
    }
    this.lastVariationIdx = idx;

    const src = ctx.createBufferSource();
    src.buffer = bank[idx];

    // Subtle left/right alternating signature + organic pitch variation
    const footPitch = foot === 'left' ? 0.96 : 1.04;
    const runPitch = isRunning ? 1.08 : 1.0;
    const randPitch = 0.93 + Math.random() * 0.14;
    src.playbackRate.value = footPitch * runPitch * randPitch;

    const gainNode = ctx.createGain();
    const baseGain = isRunning ? 0.56 : 0.38;
    const surfGain =
      surface === 'stone' ? 0.95 : surface === 'wood' ? 1.05 : surface === 'concrete' ? 0.9 : surface === 'grass' ? 0.88 : 1.0;
    const randVol = 0.9 + Math.random() * 0.2;
    const now = ctx.currentTime;
    gainNode.gain.setValueAtTime(0.001, now);
    gainNode.gain.linearRampToValueAtTime(baseGain * surfGain * randVol, now + 0.006);
    gainNode.gain.exponentialRampToValueAtTime(0.001, now + src.buffer.duration / src.playbackRate.value);

    // Subtle stereo panning alternating left/right feet
    if (typeof ctx.createStereoPanner === 'function') {
      const panner = ctx.createStereoPanner();
      panner.pan.value = foot === 'left' ? -0.16 : 0.16;
      src.connect(gainNode);
      gainNode.connect(panner);
      panner.connect(this.footstepBus);
    } else {
      src.connect(gainNode);
      gainNode.connect(this.footstepBus);
    }

    this.activeStepVoices++;
    this.stepSources.add(src);
    src.onended = () => {
      this.activeStepVoices = Math.max(0, this.activeStepVoices - 1);
      this.stepSources.delete(src);
      src.disconnect();
      gainNode.disconnect();
    };
    src.start(now);
  }

  public playLanding(surface: SurfaceType = 'grass', impactSpeed = 6.5) {
    const ctx = this.ctx;
    if (!ctx || !this.footstepBus || this.muted || ctx.state !== 'running') return;
    const buf = this.landingBanks[surface] ?? this.stepBanks[surface]?.[0] ?? this.stepBanks.dirt[0];
    if (!buf) return;

    const src = ctx.createBufferSource();
    src.buffer = buf;
    src.playbackRate.value = 0.82 + Math.random() * 0.08;

    const intensity = Math.max(0.35, Math.min(1.25, impactSpeed / 7.5));
    const gainNode = ctx.createGain();
    const now = ctx.currentTime;
    gainNode.gain.setValueAtTime(0.001, now);
    gainNode.gain.linearRampToValueAtTime(0.65 * intensity, now + 0.006);
    gainNode.gain.exponentialRampToValueAtTime(0.001, now + buf.duration / src.playbackRate.value);

    src.connect(gainNode);
    gainNode.connect(this.footstepBus);
    this.activeStepVoices++;
    this.stepSources.add(src);
    src.onended = () => {
      this.activeStepVoices = Math.max(0, this.activeStepVoices - 1);
      this.stepSources.delete(src);
      src.disconnect();
      gainNode.disconnect();
    };
    src.start(now);
  }

  public playShutter() {
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain || this.muted) return;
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
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain || this.muted) return;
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
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain || this.muted) return;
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
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain || this.muted) return;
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
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain || this.muted) return;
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
      // Kept gentle beneath footsteps & shutter SFX!
      this.windGain.gain.setTargetAtTime(0.055 + norm * 0.032 + g * 0.075, now, 0.25);
    }
    if (this.rustleFilter && this.rustleGain) {
      this.rustleFilter.frequency.setTargetAtTime(1600 + g * 1100, now, 0.25);
      this.rustleGain.gain.setTargetAtTime(0.008 + g * 0.036, now, 0.25);
    }
  }

  public playWindGust() {
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain || this.muted) return;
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
    if (this.padTimer) clearInterval(this.padTimer);
    this.stopFootsteps();
    try {
      this.windNode?.stop();
      this.ctx?.close();
    } catch {
      // ignore teardown errors
    }
    this.started = false;
    this.ctx = null;
  }
}

export const audioEngine = new SoundEngine();
