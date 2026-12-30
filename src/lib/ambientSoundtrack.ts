// Original peaceful ambient exploration soundtrack: "Sahyadri Horizon"
// Composed procedurally via Web Audio API — 100% original, zero external files,
// zero copyrighted samples, gapless look-ahead scheduling across 16-bar phrases (~2.6 min cycle).
//
// Style: Soft cinematic valley ambience inspired by open-world acoustic/felt-piano exploration
// Key:   D Major / B Minor Pentatonic (D - E - F# - A - B - C#)
// Tempo: 72 BPM (1 beat = 0.833s, 1 bar = 3.333s)

export type MusicMood = 'loading' | 'revealing' | 'world';

interface ChordDef {
  pad: number[];       // warm mid-register pad voicing (Hz)
  bass: number;        // soft pure-sine root whisper (Hz)
  arp: number[];       // felt-piano / harp notes across the bar (Hz)
}

// Note frequency helpers (A4 = 440)
const N = {
  D2: 73.42, E2: 82.41, Fs2: 92.50, G2: 98.00, A2: 110.00, B2: 123.47,
  D3: 146.83, E3: 164.81, Fs3: 185.00, G3: 196.00, A3: 220.00, B3: 246.94, Cs3: 138.59,
  D4: 293.66, E4: 329.63, Fs4: 369.99, G4: 392.00, A4: 440.00, B4: 493.88, Cs4: 277.18,
  D5: 587.33, E5: 659.25, Fs5: 739.99, G5: 783.99, A5: 880.00, B5: 987.77, Cs5: 554.37,
  D6: 1174.66,
};

// 16-bar emotional progression (53.3s harmonic cycle):
// Phrase A (bars 1-4):  Wonder & Morning Mist
// Phrase B (bars 5-8):  Discovery & Open Horizon
// Phrase C (bars 9-12): Golden Reflection
// Phrase D (bars 13-16): Calm Return & Endless Journey
const PROGRESSION: ChordDef[] = [
  // Phrase A
  { pad: [N.D3, N.A3, N.Cs4, N.E4], bass: N.D2, arp: [N.Fs4, N.A4, N.E5, N.A4] },      // Dmaj9
  { pad: [N.B2, N.Fs3, N.A3, N.D4], bass: N.B2, arp: [N.D4, N.Fs4, N.A4, N.B4] },      // Bm7
  { pad: [N.G2, N.D3, N.Fs3, N.B3], bass: N.G2, arp: [N.B4, N.A4, N.Fs4, N.D4] },      // Gmaj7
  { pad: [N.A2, N.D3, N.E3, N.A3],  bass: N.A2, arp: [N.E4, N.A4, N.Cs5, N.A4] },      // Asus4 -> A
  // Phrase B
  { pad: [N.E3, N.B3, N.D4, N.Fs4], bass: N.E2, arp: [N.G4, N.B4, N.D5, N.Fs5] },      // Em9
  { pad: [N.Fs3, N.A3, N.D4, N.Fs4], bass: N.Fs2, arp: [N.A4, N.D5, N.E5, N.D5] },     // D/F#
  { pad: [N.G2, N.D3, N.G3, N.B3],  bass: N.G2, arp: [N.Fs4, N.B4, N.D5, N.B4] },      // Gmaj9
  { pad: [N.A2, N.E3, N.A3, N.B3],  bass: N.A2, arp: [N.Cs5, N.B4, N.A4, N.E4] },      // Aadd9
  // Phrase C
  { pad: [N.B2, N.Fs3, N.A3, N.Cs4], bass: N.B2, arp: [N.D5, N.Cs5, N.A4, N.Fs4] },    // Bm9
  { pad: [N.G2, N.D3, N.A3, N.B3],  bass: N.G2, arp: [N.D4, N.A4, N.B4, N.Fs5] },      // Gadd9
  { pad: [N.D3, N.Fs3, N.A3, N.E4], bass: N.D2, arp: [N.Fs5, N.E5, N.D5, N.A4] },      // Dadd9
  { pad: [N.Fs2, N.Cs3, N.A3, N.E4], bass: N.Fs2, arp: [N.A4, N.B4, N.Cs5, N.A4] },    // F#m7
  // Phrase D
  { pad: [N.E2, N.B2, N.G3, N.D4],  bass: N.E2, arp: [N.B4, N.G4, N.D4, N.A4] },       // Em7
  { pad: [N.A2, N.D3, N.G3, N.B3],  bass: N.A2, arp: [N.G4, N.A4, N.D5, N.B4] },       // Gmaj7/A
  { pad: [N.D3, N.A3, N.Cs4, N.Fs4], bass: N.D2, arp: [N.A4, N.D5, N.E5, N.Fs5] },     // Dmaj7
  { pad: [N.A2, N.E3, N.B3, N.E4],  bass: N.A2, arp: [N.E5, N.D5, N.B4, N.A4] },       // Asus2
];

// Gentle singing melody motifs layered sparsely over phrases (null = breathing silence)
const MELODY_A: Array<number | null> = [
  N.Fs5, null, N.E5, N.D5,
  null, N.D5, N.E5, N.Fs5,
  N.A5, null, null, N.Fs5,
  N.E5, null, null, null,
];
const MELODY_B: Array<number | null> = [
  null, N.B4, N.D5, N.E5,
  N.Fs5, null, N.A5, null,
  N.G5, N.Fs5, N.D5, null,
  N.E5, null, N.Cs5, null,
];
const MELODY_C: Array<number | null> = [
  N.A5, null, N.Fs5, N.D5,
  N.E5, null, null, N.D5,
  null, null, N.Fs5, N.A5,
  N.B5, null, N.A5, null,
];
const MELODY_CYCLES = [MELODY_A, MELODY_B, MELODY_C];

const BEAT_SEC = 60 / 72;        // 0.8333s per beat at 72 BPM
const BAR_SEC = BEAT_SEC * 4;    // 3.3333s per 4/4 bar
const LOOKAHEAD_SEC = 0.45;
const SCHEDULER_MS = 140;

export class AmbientSoundtrack {
  private ctx: AudioContext | null = null;
  private musicBus: GainNode | null = null;
  private duckGain: GainNode | null = null;
  private padFilter: BiquadFilterNode | null = null;
  private padBus: GainNode | null = null;
  private pianoBus: GainNode | null = null;
  private reverbNode: ConvolverNode | null = null;
  private reverbSend: GainNode | null = null;
  private lfoOsc: OscillatorNode | null = null;

  private schedulerTimer: ReturnType<typeof setInterval> | null = null;
  private duckRestoreTimer: ReturnType<typeof setTimeout> | null = null;
  private running = false;
  private musicVolume = 0.25; // Always-on default background music level (25%)
  private mood: MusicMood = 'loading';
  private barIndex = 0;
  private nextBarTime = 0;
  private activeNodes = new Set<AudioNode>();

  public start(ctx: AudioContext, destination: AudioNode, initialVolume01: number) {
    this.musicVolume = Math.max(0, Math.min(1, initialVolume01));
    if (this.running && this.ctx === ctx) return;
    this.stop();

    this.ctx = ctx;
    this.running = true;

    // Master music gain chain: [pad/piano/reverb] -> duckGain -> musicBus -> masterGain
    this.musicBus = ctx.createGain();
    this.musicBus.gain.setValueAtTime(0.0001, ctx.currentTime);
    // Gentle cinematic fade-in over ~3.2s right through the monochrome ASCII intro
    this.musicBus.gain.exponentialRampToValueAtTime(
      Math.max(0.0001, this.musicVolume),
      ctx.currentTime + 3.2
    );

    this.duckGain = ctx.createGain();
    this.duckGain.gain.value = 1.0;

    this.duckGain.connect(this.musicBus);
    this.musicBus.connect(destination);

    // Baked lush valley hall reverb impulse (3.2s stereo soft tail, zero external audio assets!)
    this.reverbNode = ctx.createConvolver();
    this.reverbNode.buffer = this.createHallImpulse(ctx, 3.2, 2.3);
    this.reverbSend = ctx.createGain();
    this.reverbSend.gain.value = 0.44;
    this.reverbNode.connect(this.reverbSend);
    this.reverbSend.connect(this.duckGain);

    // Warm atmospheric analog pad bus with gentle breathing low-pass filter
    this.padFilter = ctx.createBiquadFilter();
    this.padFilter.type = 'lowpass';
    this.padFilter.frequency.value = this.mood === 'loading' ? 380 : 580;
    this.padFilter.Q.value = 0.65;

    this.padBus = ctx.createGain();
    this.padBus.gain.value = 0.85;
    this.padBus.connect(this.padFilter);
    this.padFilter.connect(this.duckGain);
    this.padFilter.connect(this.reverbNode);

    // Slow LFO gently breathing pad brightness so long chords stay organic & alive
    this.lfoOsc = ctx.createOscillator();
    const lfoGain = ctx.createGain();
    this.lfoOsc.type = 'sine';
    this.lfoOsc.frequency.value = 0.068;
    lfoGain.gain.value = 72;
    this.lfoOsc.connect(lfoGain);
    lfoGain.connect(this.padFilter.frequency);
    this.lfoOsc.start();

    // Gentle felt-piano & harp bus
    this.pianoBus = ctx.createGain();
    this.pianoBus.gain.value = 0.92;
    this.pianoBus.connect(this.duckGain);
    this.pianoBus.connect(this.reverbNode);

    this.barIndex = 0;
    this.nextBarTime = ctx.currentTime + 0.08;
    this.scheduleLoop();
    this.schedulerTimer = setInterval(() => this.scheduleLoop(), SCHEDULER_MS);
  }

  /**
   * Immediately kicks the scheduler after a suspended AudioContext resumes so music begins with zero delay.
   */
  public nudge() {
    this.scheduleLoop();
  }

  public setVolume(vol01: number) {
    this.musicVolume = Math.max(0, Math.min(1, vol01));
    if (!this.ctx || !this.musicBus) return;
    const target = Math.max(0.0001, this.musicVolume);
    this.musicBus.gain.setTargetAtTime(this.musicVolume === 0 ? 0.0001 : target, this.ctx.currentTime, 0.14);
  }

  /**
   * Smoothly adapts soundtrack warmth across the intro without restarting or interrupting playback.
   */
  public setMood(mood: MusicMood) {
    if (this.mood === mood) return;
    this.mood = mood;
    if (!this.ctx || !this.padFilter) return;
    const targetFreq = mood === 'loading' ? 380 : mood === 'revealing' ? 540 : 620;
    this.padFilter.frequency.setTargetAtTime(targetFreq, this.ctx.currentTime, 0.85);
  }

  /**
   * Temporarily softens background music when important SFX (shutter, chapter unlock, book) play.
   */
  public duck(factor = 0.62, holdSec = 0.55) {
    if (!this.ctx || !this.duckGain) return;
    const now = this.ctx.currentTime;
    const clamped = Math.max(0.25, Math.min(1.0, factor));
    this.duckGain.gain.cancelScheduledValues(now);
    this.duckGain.gain.setTargetAtTime(clamped, now, 0.05);

    if (this.duckRestoreTimer) clearTimeout(this.duckRestoreTimer);
    this.duckRestoreTimer = setTimeout(() => {
      if (this.ctx && this.duckGain) {
        this.duckGain.gain.setTargetAtTime(1.0, this.ctx.currentTime, 0.55);
      }
    }, holdSec * 1000);
  }

  public stop() {
    this.running = false;
    if (this.schedulerTimer) {
      clearInterval(this.schedulerTimer);
      this.schedulerTimer = null;
    }
    if (this.duckRestoreTimer) {
      clearTimeout(this.duckRestoreTimer);
      this.duckRestoreTimer = null;
    }
    try {
      this.lfoOsc?.stop();
    } catch {
      // ignore already stopped
    }
    this.lfoOsc = null;
    this.activeNodes.forEach((n) => {
      try {
        n.disconnect();
      } catch {
        // ignore
      }
    });
    this.activeNodes.clear();
    this.musicBus?.disconnect();
    this.duckGain?.disconnect();
    this.padFilter?.disconnect();
    this.padBus?.disconnect();
    this.pianoBus?.disconnect();
    this.reverbNode?.disconnect();
    this.reverbSend?.disconnect();
    this.musicBus = null;
    this.duckGain = null;
    this.padFilter = null;
    this.padBus = null;
    this.pianoBus = null;
    this.reverbNode = null;
    this.reverbSend = null;
    this.ctx = null;
  }

  private createHallImpulse(ctx: AudioContext, durationSec: number, decay: number): AudioBuffer {
    const sr = ctx.sampleRate;
    const length = Math.floor(sr * durationSec);
    const buffer = ctx.createBuffer(2, length, sr);

    for (let ch = 0; ch < 2; ch++) {
      const data = buffer.getChannelData(ch);
      let lp = 0;
      let seed = 1337 + ch * 7919;
      const rand = () => {
        seed = (seed * 16807) % 2147483647;
        return (seed - 1) / 2147483646;
      };
      for (let i = 0; i < length; i++) {
        const t = i / length;
        const env = Math.pow(1 - t, decay) * Math.min(1, i / (sr * 0.04));
        const white = rand() * 2 - 1;
        // Soft warm darkening so tail feels like misty air, never metallic
        lp = lp + 0.14 * (white - lp);
        data[i] = lp * env * 0.85;
      }
    }
    return buffer;
  }

  private scheduleLoop() {
    if (!this.running || !this.ctx || !this.padBus || !this.pianoBus) return;
    const ctx = this.ctx;
    if (ctx.state !== 'running') return;

    // Prevent burst of stacked chords if browser tab slept in background
    if (this.nextBarTime < ctx.currentTime - 0.5) {
      this.nextBarTime = ctx.currentTime + 0.08;
    }

    while (this.nextBarTime < ctx.currentTime + LOOKAHEAD_SEC) {
      this.scheduleBar(this.barIndex, this.nextBarTime);
      this.barIndex++;
      this.nextBarTime += BAR_SEC;
    }
  }

  private scheduleBar(idx: number, startTime: number) {
    const chord = PROGRESSION[idx % PROGRESSION.length];
    const cycleIdx = Math.floor(idx / PROGRESSION.length);
    const melody = MELODY_CYCLES[cycleIdx % MELODY_CYCLES.length];
    const barInPhrase = idx % PROGRESSION.length;

    // 1. Lush overlapping warm pad chord (crossfades gracefully over next bar!)
    this.schedulePadChord(chord.pad, chord.bass, startTime);

    // During monochrome loading phase, keep mostly misty pads with rare gentle notes;
    // bloom smoothly into full felt-piano arpeggios & melody during reveal and exploration!
    const isMinimal = this.mood === 'loading' && idx === 0;

    // 2. Soft felt-piano broken chord arpeggio (gentle rubato feel, lots of breathing air)
    if (!isMinimal) {
      const arpPattern = cycleIdx % 2 === 0 ? [0, 1, 2, 3] : [0, 2, 1, 3];
      arpPattern.forEach((step, pos) => {
        const freq = chord.arp[step % chord.arp.length];
        const rubato = ((idx * 17 + pos * 7) % 11 - 5) * 0.004;
        const when = startTime + pos * BEAT_SEC + (pos === 0 ? 0.06 : rubato);
        // Slightly quieter during initial loading bars for atmospheric build
        const vel = this.mood === 'loading' ? 0.11 : pos === 0 ? 0.18 : 0.135;
        this.scheduleFeltPianoNote(freq, when, BEAT_SEC * 2.6, vel);
      });
    }

    // 3. Sparse singing high-register felt-piano melody line
    if (this.mood !== 'loading') {
      const mNote = melody[barInPhrase];
      if (mNote !== null) {
        const beatOffset = barInPhrase % 2 === 0 ? 0.5 : 1.5;
        this.scheduleFeltPianoNote(mNote, startTime + beatOffset * BEAT_SEC, BEAT_SEC * 3.4, 0.19);
      }

      // 4. Delicate sunlit high-octave harmonic pluck on phrase boundaries
      if (barInPhrase % 4 === 0 || (cycleIdx % 2 === 1 && barInPhrase % 4 === 2)) {
        const sparkFreq = chord.arp[2] * 2;
        this.scheduleSparklePluck(Math.min(N.D6, sparkFreq), startTime + BEAT_SEC * 2.2, 0.055);
      }
    }
  }

  private schedulePadChord(freqs: number[], bassFreq: number, startTime: number) {
    const ctx = this.ctx;
    const bus = this.padBus;
    if (!ctx || !bus) return;

    const dur = BAR_SEC + 2.4; // generous overlap so chords flow with zero gap!

    // Whisper-soft sub root foundation
    const subOsc = ctx.createOscillator();
    const subGain = ctx.createGain();
    subOsc.type = 'sine';
    subOsc.frequency.value = bassFreq;
    subGain.gain.setValueAtTime(0.0001, startTime);
    subGain.gain.exponentialRampToValueAtTime(0.11, startTime + 1.35);
    subGain.gain.exponentialRampToValueAtTime(0.0001, startTime + dur);
    subOsc.connect(subGain);
    subGain.connect(bus);
    subOsc.start(startTime);
    subOsc.stop(startTime + dur + 0.1);

    // Stereo gently detuned warm pad voices
    freqs.forEach((freq, i) => {
      const gain = ctx.createGain();
      const peak = 0.052 / Math.sqrt(i + 1);
      gain.gain.setValueAtTime(0.0001, startTime);
      gain.gain.exponentialRampToValueAtTime(peak, startTime + 1.55 + i * 0.14);
      gain.gain.exponentialRampToValueAtTime(peak * 0.72, startTime + BAR_SEC);
      gain.gain.exponentialRampToValueAtTime(0.0001, startTime + dur);

      const detuneSpread = [-4.2, 4.2];
      detuneSpread.forEach((cents, dIdx) => {
        const osc = ctx.createOscillator();
        osc.type = i === 0 && dIdx === 0 ? 'sine' : 'triangle';
        osc.frequency.value = freq;
        osc.detune.value = cents;

        if (typeof ctx.createStereoPanner === 'function') {
          const pan = ctx.createStereoPanner();
          pan.pan.value = (dIdx === 0 ? -0.32 : 0.32) + (i - 1.5) * 0.1;
          osc.connect(pan);
          pan.connect(gain);
        } else {
          osc.connect(gain);
        }

        osc.start(startTime);
        osc.stop(startTime + dur + 0.12);
      });

      gain.connect(bus);
      this.activeNodes.add(gain);
      setTimeout(() => {
        gain.disconnect();
        this.activeNodes.delete(gain);
      }, (dur + 0.35) * 1000);
    });
  }

  private scheduleFeltPianoNote(freq: number, startTime: number, durSec: number, velocity: number) {
    const ctx = this.ctx;
    const bus = this.pianoBus;
    if (!ctx || !bus) return;

    const env = ctx.createGain();
    env.gain.setValueAtTime(0.0001, startTime);
    env.gain.linearRampToValueAtTime(velocity, startTime + 0.022);
    env.gain.exponentialRampToValueAtTime(velocity * 0.42, startTime + 0.45);
    env.gain.exponentialRampToValueAtTime(0.0001, startTime + durSec);

    // Warm felt low-pass filter closing gently across note decay
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(Math.min(2200, freq * 3.8), startTime);
    lp.frequency.exponentialRampToValueAtTime(Math.max(320, freq * 1.35), startTime + durSec * 0.85);
    lp.Q.value = 0.55;

    // Gentle piano harmonic stack (fundamental + muted 2nd & 3rd partials)
    const partials: Array<[number, number, OscillatorType]> = [
      [1, 0.85, 'sine'],
      [2, 0.22, 'triangle'],
      [3, 0.06, 'sine'],
    ];

    partials.forEach(([mult, weight, type]) => {
      const osc = ctx.createOscillator();
      const pg = ctx.createGain();
      osc.type = type;
      osc.frequency.value = freq * mult;
      osc.detune.value = (mult - 1) * 1.4;
      pg.gain.value = weight;
      osc.connect(pg);
      pg.connect(lp);
      osc.start(startTime);
      osc.stop(startTime + durSec + 0.08);
    });

    lp.connect(env);
    if (typeof ctx.createStereoPanner === 'function') {
      const pan = ctx.createStereoPanner();
      // Natural piano stereo spread: bass left, treble right
      const normPitch = Math.max(-1, Math.min(1, (Math.log2(freq / 330)) * 0.42));
      pan.pan.value = normPitch * 0.42;
      env.connect(pan);
      pan.connect(bus);
    } else {
      env.connect(bus);
    }

    this.activeNodes.add(env);
    setTimeout(() => {
      env.disconnect();
      lp.disconnect();
      this.activeNodes.delete(env);
    }, (durSec + 0.3) * 1000);
  }

  private scheduleSparklePluck(freq: number, startTime: number, velocity: number) {
    const ctx = this.ctx;
    const bus = this.pianoBus;
    if (!ctx || !bus) return;

    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.value = freq;
    g.gain.setValueAtTime(0.0001, startTime);
    g.gain.linearRampToValueAtTime(velocity, startTime + 0.015);
    g.gain.exponentialRampToValueAtTime(0.0001, startTime + 2.4);

    if (typeof ctx.createStereoPanner === 'function') {
      const pan = ctx.createStereoPanner();
      pan.pan.value = Math.sin(startTime) * 0.52;
      osc.connect(g);
      g.connect(pan);
      pan.connect(bus);
    } else {
      osc.connect(g);
      g.connect(bus);
    }

    osc.start(startTime);
    osc.stop(startTime + 2.5);
  }
}
