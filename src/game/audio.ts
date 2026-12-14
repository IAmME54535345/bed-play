import type { BlockKind, ItemSlotKind, MapThemeId } from './types';

export type MusicTrackMode = 'none' | 'title' | 'battle' | 'intense';

export interface MusicStepEvent {
  step: number;
  bassMidi: number | null;
  leadMidi: number | null;
  chordMidis: number[];
  kick: boolean;
  snare: boolean;
  hat: boolean;
}

export interface MusicPatternSpec {
  mode: Exclude<MusicTrackMode, 'none'>;
  bpm: number;
  stepsPerBar: number;
  stepSubdivision: number; // steps per beat (2 = 8th notes, 4 = 16th notes)
  totalSteps: number;
  leadWave: OscillatorType;
  bassWave: OscillatorType;
  padWave: OscillatorType;
  events: MusicStepEvent[];
}

export function midiToFreq(midi: number): number {
  return 440 * Math.pow(2, (midi - 69) / 12);
}

const THEME_SEMITONE_SHIFT: Record<MapThemeId, number> = {
  skyforge: 0,
  frostspire: 2,
  sunstone: -2,
  void_citadel: -4,
  obsidian_caldera: -5,
};

export function getThemeSemitoneShift(theme: MapThemeId): number {
  return THEME_SEMITONE_SHIFT[theme] ?? 0;
}

// Title / Lobby: "Skyforge Prelude" — 96 BPM, 32 eighth-note steps (4 bars of 4/4)
// Progression: Fmaj7 -> G6 -> Am7 -> Em7
const TITLE_CHORDS: number[][] = [
  [53, 57, 60, 64], // Fmaj7
  [55, 59, 62, 64], // G6
  [57, 60, 64, 67], // Am7
  [52, 55, 59, 62], // Em7
];
const TITLE_BASS: Array<number | null> = [
  41, null, null, null, 41, null, 48, null,
  43, null, null, null, 43, null, 50, null,
  45, null, null, null, 45, null, 52, null,
  40, null, null, null, 43, null, 47, null,
];
const TITLE_LEAD: Array<number | null> = [
  69, null, 72, null, 76, null, 72, null,
  71, null, 74, null, 79, null, 74, null,
  72, null, 76, null, 81, null, 79, null,
  76, null, 74, null, 71, null, 67, null,
];

// Battle: "Arena Clash" — 126 BPM, 32 eighth-note steps (4 bars of 4/4)
// Progression: Am -> F -> C -> G
const BATTLE_CHORDS: number[][] = [
  [57, 60, 64], // Am
  [53, 57, 60], // F
  [60, 64, 67], // C
  [55, 59, 62], // G
];
const BATTLE_BASS: Array<number | null> = [
  45, null, 45, 57, 45, null, 45, 52,
  41, null, 41, 53, 41, null, 41, 48,
  48, null, 48, 60, 48, null, 48, 55,
  43, null, 43, 55, 43, null, 47, 50,
];
const BATTLE_LEAD: Array<number | null> = [
  69, null, 72, 76, null, 74, 72, null,
  69, 72, 77, null, 76, null, 72, null,
  72, null, 76, 79, null, 76, 74, 72,
  74, null, 71, 67, null, 71, 74, null,
];

// Intense / Sudden Death: "Final Rush" — 138 BPM, 32 eighth-note steps
// Progression: Am -> Dm -> F -> E7
const INTENSE_CHORDS: number[][] = [
  [57, 60, 64], // Am
  [50, 53, 57], // Dm
  [53, 57, 60], // F
  [52, 56, 59], // E
];
const INTENSE_BASS: Array<number | null> = [
  45, 57, 45, 57, 45, 57, 45, 52,
  38, 50, 38, 50, 38, 50, 38, 45,
  41, 53, 41, 53, 41, 53, 41, 48,
  40, 52, 40, 52, 44, 56, 47, 59,
];
const INTENSE_LEAD: Array<number | null> = [
  81, 79, 76, 81, 84, null, 81, 79,
  77, 76, 74, 77, 81, null, 77, 74,
  77, 81, 84, 81, 77, 76, 77, 81,
  80, 76, 74, 76, 80, 83, 88, null,
];

export function buildMusicPattern(
  mode: Exclude<MusicTrackMode, 'none'>,
  theme: MapThemeId = 'skyforge',
): MusicPatternSpec {
  const shift = mode === 'title' ? 0 : getThemeSemitoneShift(theme);
  const totalSteps = 32;
  const events: MusicStepEvent[] = [];

  for (let step = 0; step < totalSteps; step++) {
    const barIdx = Math.floor(step / 8);
    const barStep = step % 8;

    if (mode === 'title') {
      const chord = barStep === 0 ? TITLE_CHORDS[barIdx].map((m) => m + shift) : [];
      const bass = TITLE_BASS[step];
      const lead = TITLE_LEAD[step];
      events.push({
        step,
        bassMidi: bass !== null ? bass + shift : null,
        leadMidi: lead !== null ? lead + shift : null,
        chordMidis: chord,
        kick: false,
        snare: false,
        hat: barStep === 2 || barStep === 6,
      });
    } else if (mode === 'battle') {
      const chord =
        barStep === 0 || barStep === 3 || barStep === 6
          ? BATTLE_CHORDS[barIdx].map((m) => m + shift)
          : [];
      const bass = BATTLE_BASS[step];
      const lead = BATTLE_LEAD[step];
      events.push({
        step,
        bassMidi: bass !== null ? bass + shift : null,
        leadMidi: lead !== null ? lead + shift : null,
        chordMidis: chord,
        kick: barStep === 0 || barStep === 4,
        snare: barStep === 2 || barStep === 6,
        hat: barStep % 2 === 1,
      });
    } else {
      const chord = barStep % 2 === 0 ? INTENSE_CHORDS[barIdx].map((m) => m + shift) : [];
      const bass = INTENSE_BASS[step];
      const lead = INTENSE_LEAD[step];
      events.push({
        step,
        bassMidi: bass !== null ? bass + shift : null,
        leadMidi: lead !== null ? lead + shift : null,
        chordMidis: chord,
        kick: barStep === 0 || barStep === 3 || barStep === 4 || barStep === 6,
        snare: barStep === 2 || barStep === 6,
        hat: true,
      });
    }
  }

  if (mode === 'title') {
    return {
      mode,
      bpm: 96,
      stepsPerBar: 8,
      stepSubdivision: 2,
      totalSteps,
      leadWave: 'sine',
      bassWave: 'triangle',
      padWave: 'triangle',
      events,
    };
  }

  if (mode === 'battle') {
    return {
      mode,
      bpm: 126,
      stepsPerBar: 8,
      stepSubdivision: 2,
      totalSteps,
      leadWave: 'triangle',
      bassWave: 'sawtooth',
      padWave: 'triangle',
      events,
    };
  }

  return {
    mode,
    bpm: 138,
    stepsPerBar: 8,
    stepSubdivision: 2,
    totalSteps,
    leadWave: 'square',
    bassWave: 'sawtooth',
    padWave: 'triangle',
    events,
  };
}

export function computeEffectiveChannelGain(
  masterVolume: number,
  channelVolume: number,
  muted: boolean,
  channelEnabled = true,
): number {
  if (muted || !channelEnabled) return 0;
  const m = Number.isFinite(masterVolume) ? Math.max(0, Math.min(1, masterVolume)) : 0.85;
  const c = Number.isFinite(channelVolume) ? Math.max(0, Math.min(1, channelVolume)) : 0.85;
  return m * c;
}

export class SoundEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private sfxGain: GainNode | null = null;
  private musicGain: GainNode | null = null;
  private musicFilter: BiquadFilterNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;
  private ambientGain: GainNode | null = null;
  private ambientSrc: AudioBufferSourceNode | null = null;
  private ambientActive = false;

  private musicMode: MusicTrackMode = 'none';
  private musicTheme: MapThemeId = 'skyforge';
  private musicDucked = false;
  private musicPattern: MusicPatternSpec | null = null;
  private musicTimerId: ReturnType<typeof setInterval> | null = null;
  private musicStepIdx = 0;
  private nextMusicNoteTime = 0;

  public muted = false;
  public masterVolume = 0.85;
  public sfxVolume = 0.85;
  public musicVolume = 0.55;
  public musicEnabled = true;

  public isContextUnlocked(): boolean {
    return Boolean(this.ctx && this.ctx.state === 'running');
  }

  public getMusicMode(): MusicTrackMode {
    return this.musicMode;
  }

  public unlock(): boolean {
    if (typeof window === 'undefined') return false;
    const ctx = this.ensureContext(true);
    if (!ctx) return false;
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
    this.syncChannelGains();
    this.syncAmbientState();
    this.syncMusicScheduler();
    return true;
  }

  private ensureContext(allowWhenMuted = false): AudioContext | null {
    if ((!allowWhenMuted && this.muted) || typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext })
          .webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();

      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.muted ? 0 : this.masterVolume;
      this.masterGain.connect(this.ctx.destination);

      const sfxComp = this.ctx.createDynamicsCompressor();
      sfxComp.threshold.value = -16;
      sfxComp.knee.value = 18;
      sfxComp.ratio.value = 6;
      this.sfxGain = this.ctx.createGain();
      this.sfxGain.gain.value = this.sfxVolume;
      sfxComp.connect(this.sfxGain);
      this.sfxGain.connect(this.masterGain);

      this.musicFilter = this.ctx.createBiquadFilter();
      this.musicFilter.type = 'lowpass';
      this.musicFilter.frequency.value = this.musicDucked ? 760 : 5200;
      this.musicFilter.Q.value = 0.7;

      this.musicGain = this.ctx.createGain();
      this.musicGain.gain.value = this.computeMusicNodeGain();
      this.musicFilter.connect(this.musicGain);
      this.musicGain.connect(this.masterGain);

      // Shared 1.5s white noise buffer (zero allocation during gameplay)
      const len = Math.floor(this.ctx.sampleRate * 1.5);
      const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < len; i++) {
        data[i] = Math.random() * 2 - 1;
      }
      this.noiseBuffer = buf;
    }

    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    this.syncChannelGains();
    return this.ctx;
  }

  private computeMusicNodeGain(): number {
    if (this.muted || !this.musicEnabled || this.musicMode === 'none') return 0;
    const duckFactor = this.musicDucked ? 0.5 : 1.0;
    return this.musicVolume * 0.42 * duckFactor;
  }

  private syncChannelGains(): void {
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    if (this.masterGain) {
      this.masterGain.gain.setTargetAtTime(
        this.muted ? 0 : this.masterVolume,
        now,
        0.025,
      );
    }
    if (this.sfxGain) {
      this.sfxGain.gain.setTargetAtTime(this.sfxVolume, now, 0.025);
    }
    if (this.musicGain) {
      this.musicGain.gain.setTargetAtTime(this.computeMusicNodeGain(), now, 0.08);
    }
    if (this.musicFilter) {
      this.musicFilter.frequency.setTargetAtTime(
        this.musicDucked ? 760 : 5200,
        now,
        0.12,
      );
    }
  }

  private getDest(): AudioNode | null {
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain) return null;
    return this.sfxGain;
  }

  public setVolume(volume: number): void {
    const clamped = Number.isFinite(volume) ? Math.max(0, Math.min(1, volume)) : 0.85;
    this.masterVolume = clamped;
    this.syncChannelGains();
  }

  public setSfxVolume(volume: number): void {
    const clamped = Number.isFinite(volume) ? Math.max(0, Math.min(1, volume)) : 0.85;
    this.sfxVolume = clamped;
    this.syncChannelGains();
  }

  public setMusicVolume(volume: number): void {
    const clamped = Number.isFinite(volume) ? Math.max(0, Math.min(1, volume)) : 0.55;
    this.musicVolume = clamped;
    this.syncChannelGains();
  }

  public setMusicEnabled(enabled: boolean): void {
    this.musicEnabled = Boolean(enabled);
    this.syncChannelGains();
    this.syncMusicScheduler();
  }

  public setMusicDucked(ducked: boolean): void {
    if (this.musicDucked === ducked) return;
    this.musicDucked = ducked;
    this.syncChannelGains();
  }

  public setMusicMode(mode: MusicTrackMode, theme: MapThemeId = this.musicTheme): void {
    const changed = this.musicMode !== mode || this.musicTheme !== theme;
    this.musicMode = mode;
    this.musicTheme = theme;
    if (mode === 'none') {
      this.musicPattern = null;
    } else if (changed || !this.musicPattern) {
      this.musicPattern = buildMusicPattern(mode, theme);
      this.musicStepIdx = 0;
      if (this.ctx) {
        this.nextMusicNoteTime = this.ctx.currentTime + 0.05;
      }
    }
    this.syncChannelGains();
    this.syncMusicScheduler();
  }

  public setMuted(muted: boolean): void {
    this.muted = muted;
    this.syncChannelGains();
    this.syncAmbientState();
    this.syncMusicScheduler();
  }

  public setAmbientActive(active: boolean): void {
    this.ambientActive = active;
    this.syncAmbientState();
  }

  private syncAmbientState(): void {
    if (!this.ctx || !this.sfxGain || !this.noiseBuffer) {
      if (!this.ambientActive || this.muted) return;
      return;
    }
    const shouldPlay = this.ambientActive && !this.muted;
    if (shouldPlay && !this.ambientSrc) {
      const src = this.ctx.createBufferSource();
      src.buffer = this.noiseBuffer;
      src.loop = true;

      const filter = this.ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.value = 340;
      filter.Q.value = 1.6;

      const gain = this.ctx.createGain();
      gain.gain.setValueAtTime(0.0001, this.ctx.currentTime);
      gain.gain.linearRampToValueAtTime(0.022, this.ctx.currentTime + 0.8);

      src.connect(filter);
      filter.connect(gain);
      gain.connect(this.sfxGain);
      src.start();
      this.ambientSrc = src;
      this.ambientGain = gain;
    } else if (this.ambientGain) {
      this.ambientGain.gain.setTargetAtTime(
        shouldPlay ? 0.022 : 0.0001,
        this.ctx.currentTime,
        0.18,
      );
    }
  }

  private syncMusicScheduler(): void {
    const shouldRun =
      typeof window !== 'undefined' &&
      !this.muted &&
      this.musicEnabled &&
      this.musicMode !== 'none' &&
      this.musicPattern !== null &&
      this.ctx !== null;

    if (!shouldRun) {
      if (this.musicTimerId !== null) {
        clearInterval(this.musicTimerId);
        this.musicTimerId = null;
      }
      return;
    }

    if (this.musicTimerId === null && this.ctx) {
      this.nextMusicNoteTime = Math.max(this.nextMusicNoteTime, this.ctx.currentTime + 0.04);
      this.musicTimerId = setInterval(() => {
        this.pumpMusicScheduler();
      }, 45);
      this.pumpMusicScheduler();
    }
  }

  private pumpMusicScheduler(): void {
    if (
      !this.ctx ||
      !this.musicFilter ||
      !this.musicPattern ||
      this.muted ||
      !this.musicEnabled ||
      this.musicMode === 'none' ||
      this.ctx.state !== 'running'
    ) {
      return;
    }

    const pattern = this.musicPattern;
    const stepDuration = 60 / pattern.bpm / pattern.stepSubdivision;
    const lookahead = 0.14;

    if (this.nextMusicNoteTime < this.ctx.currentTime - 0.3) {
      this.nextMusicNoteTime = this.ctx.currentTime + 0.03;
    }

    while (this.nextMusicNoteTime < this.ctx.currentTime + lookahead) {
      const ev = pattern.events[this.musicStepIdx % pattern.totalSteps];
      this.scheduleMusicEvent(ev, pattern, this.nextMusicNoteTime, stepDuration);
      this.nextMusicNoteTime += stepDuration;
      this.musicStepIdx = (this.musicStepIdx + 1) % pattern.totalSteps;
    }
  }

  private scheduleMusicEvent(
    ev: MusicStepEvent,
    pattern: MusicPatternSpec,
    atTime: number,
    stepDur: number,
  ): void {
    const ctx = this.ctx;
    const dest = this.musicFilter;
    if (!ctx || !dest) return;

    // 1. Chord Pad / Stabs
    if (ev.chordMidis.length > 0) {
      const padDur = pattern.mode === 'title' ? stepDur * 7.6 : stepDur * 1.9;
      const padVol = pattern.mode === 'title' ? 0.095 : 0.065;
      for (const midi of ev.chordMidis) {
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = pattern.padWave;
        osc.frequency.setValueAtTime(midiToFreq(midi), atTime);
        g.gain.setValueAtTime(0.0005, atTime);
        g.gain.linearRampToValueAtTime(padVol, atTime + (pattern.mode === 'title' ? 0.16 : 0.02));
        g.gain.exponentialRampToValueAtTime(0.0005, atTime + padDur);
        osc.connect(g);
        g.connect(dest);
        osc.start(atTime);
        osc.stop(atTime + padDur + 0.03);
      }
    }

    // 2. Bassline
    if (ev.bassMidi !== null) {
      const bassDur = stepDur * (pattern.mode === 'title' ? 3.2 : 0.88);
      const osc = ctx.createOscillator();
      const filter = ctx.createBiquadFilter();
      const g = ctx.createGain();
      osc.type = pattern.bassWave;
      osc.frequency.setValueAtTime(midiToFreq(ev.bassMidi), atTime);
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(pattern.mode === 'title' ? 380 : 620, atTime);
      g.gain.setValueAtTime(0.0005, atTime);
      g.gain.linearRampToValueAtTime(pattern.mode === 'title' ? 0.18 : 0.22, atTime + 0.014);
      g.gain.exponentialRampToValueAtTime(0.0005, atTime + bassDur);
      osc.connect(filter);
      filter.connect(g);
      g.connect(dest);
      osc.start(atTime);
      osc.stop(atTime + bassDur + 0.03);
    }

    // 3. Lead Melody / Pluck
    if (ev.leadMidi !== null) {
      const leadDur = stepDur * (pattern.mode === 'title' ? 2.2 : 1.45);
      const leadVol = pattern.mode === 'title' ? 0.13 : pattern.mode === 'intense' ? 0.12 : 0.14;
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = pattern.leadWave;
      osc.frequency.setValueAtTime(midiToFreq(ev.leadMidi), atTime);
      g.gain.setValueAtTime(0.0005, atTime);
      g.gain.linearRampToValueAtTime(leadVol, atTime + 0.015);
      g.gain.exponentialRampToValueAtTime(0.0005, atTime + leadDur);
      osc.connect(g);
      g.connect(dest);
      osc.start(atTime);
      osc.stop(atTime + leadDur + 0.03);
    }

    // 4. Percussion (Kick, Snare, Soft Hat)
    if (ev.kick) {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(128, atTime);
      osc.frequency.exponentialRampToValueAtTime(42, atTime + 0.12);
      g.gain.setValueAtTime(0.001, atTime);
      g.gain.linearRampToValueAtTime(0.28, atTime + 0.008);
      g.gain.exponentialRampToValueAtTime(0.0005, atTime + 0.14);
      osc.connect(g);
      g.connect(dest);
      osc.start(atTime);
      osc.stop(atTime + 0.16);
    }

    if (ev.snare && this.noiseBuffer) {
      const src = ctx.createBufferSource();
      src.buffer = this.noiseBuffer;
      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(1800, atTime);
      filter.Q.value = 0.9;
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.001, atTime);
      g.gain.linearRampToValueAtTime(0.11, atTime + 0.006);
      g.gain.exponentialRampToValueAtTime(0.0005, atTime + 0.11);
      src.connect(filter);
      filter.connect(g);
      g.connect(dest);
      src.start(atTime, (ev.step * 0.17) % 0.8);
      src.stop(atTime + 0.13);
    }

    if (ev.hat && this.noiseBuffer) {
      const src = ctx.createBufferSource();
      src.buffer = this.noiseBuffer;
      const filter = ctx.createBiquadFilter();
      filter.type = 'highpass';
      filter.frequency.setValueAtTime(5200, atTime);
      const g = ctx.createGain();
      const hatVol = pattern.mode === 'title' ? 0.025 : 0.055;
      g.gain.setValueAtTime(0.0005, atTime);
      g.gain.linearRampToValueAtTime(hatVol, atTime + 0.004);
      g.gain.exponentialRampToValueAtTime(0.0005, atTime + 0.055);
      src.connect(filter);
      filter.connect(g);
      g.connect(dest);
      src.start(atTime, (ev.step * 0.23) % 0.8);
      src.stop(atTime + 0.07);
    }
  }

  public destroy(): void {
    if (this.musicTimerId !== null) {
      clearInterval(this.musicTimerId);
      this.musicTimerId = null;
    }
    try {
      this.ambientSrc?.stop();
      this.ambientSrc?.disconnect();
    } catch {
      // Ignore already-stopped source
    }
    this.ambientSrc = null;
    this.ambientGain = null;
    this.musicPattern = null;
    this.ctx?.close().catch(() => {});
    this.ctx = null;
  }

  private playTone(
    freq: number,
    endFreq: number,
    duration: number,
    type: OscillatorType,
    volume: number,
    variance = 0.08,
    delay = 0,
  ): void {
    const ctx = this.ensureContext();
    const dest = this.getDest();
    if (!ctx || !dest) return;
    const now = ctx.currentTime + delay;
    const jitter = 1 + (Math.random() * 2 - 1) * variance;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(Math.max(35, freq * jitter), now);
    osc.frequency.exponentialRampToValueAtTime(
      Math.max(35, endFreq * jitter),
      now + duration,
    );

    gain.gain.setValueAtTime(0.0005, now);
    gain.gain.linearRampToValueAtTime(volume, now + Math.min(0.012, duration * 0.2));
    gain.gain.exponentialRampToValueAtTime(0.0005, now + duration);

    osc.connect(gain);
    gain.connect(dest);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  private playNoise(
    duration: number,
    filterType: BiquadFilterType,
    freqStart: number,
    freqEnd: number,
    volume: number,
    q = 1.0,
    delay = 0,
  ): void {
    const ctx = this.ensureContext();
    const dest = this.getDest();
    if (!ctx || !dest || !this.noiseBuffer) return;

    const now = ctx.currentTime + delay;
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    src.loop = true;

    const filter = ctx.createBiquadFilter();
    filter.type = filterType;
    filter.Q.value = q;
    filter.frequency.setValueAtTime(Math.max(40, freqStart), now);
    filter.frequency.exponentialRampToValueAtTime(Math.max(40, freqEnd), now + duration);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0005, now);
    gain.gain.linearRampToValueAtTime(volume, now + Math.min(0.015, duration * 0.25));
    gain.gain.exponentialRampToValueAtTime(0.0005, now + duration);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(dest);
    src.start(now, Math.random() * 0.8);
    src.stop(now + duration + 0.02);
  }

  playUiClick(): void {
    this.playTone(540, 720, 0.04, 'triangle', 0.045, 0.03);
  }

  playMatchStart(): void {
    this.playTone(392, 392, 0.14, 'triangle', 0.11, 0, 0);
    this.playTone(523, 523, 0.14, 'triangle', 0.12, 0, 0.09);
    this.playTone(659, 784, 0.28, 'sine', 0.14, 0, 0.18);
  }

  playRespawn(): void {
    this.playTone(440, 660, 0.13, 'sine', 0.09, 0.02, 0);
    this.playTone(660, 880, 0.18, 'triangle', 0.085, 0.02, 0.08);
  }

  playSuddenDeath(): void {
    this.playTone(220, 185, 0.28, 'sawtooth', 0.15, 0.01, 0);
    this.playTone(440, 392, 0.34, 'square', 0.1, 0.01, 0.12);
    this.playNoise(0.28, 'bandpass', 1100, 380, 0.12, 0.9, 0.05);
  }

  playTimerWarning(): void {
    this.playTone(880, 784, 0.075, 'sine', 0.07, 0);
  }

  playHotbarClick(): void {
    this.playTone(720, 560, 0.032, 'triangle', 0.035, 0.04);
  }

  playFootstep(surface: BlockKind | 'air' = 'stone', sprinting = false): void {
    const vol = sprinting ? 0.065 : 0.045;
    if (surface === 'wool') {
      this.playNoise(0.06, 'lowpass', 580, 260, vol * 0.85, 0.8);
      this.playTone(135, 78, 0.05, 'sine', vol * 0.5, 0.1);
    } else if (surface === 'grass' || surface === 'snow_block') {
      this.playNoise(0.065, 'bandpass', 1600, 900, vol * 0.9, 1.3);
      this.playTone(170, 95, 0.045, 'triangle', vol * 0.4, 0.1);
    } else if (surface === 'wood' || surface === 'oak_log' || surface === 'ladder') {
      this.playTone(230, 115, 0.055, 'triangle', vol * 0.85, 0.08);
      this.playNoise(0.04, 'bandpass', 950, 500, vol * 0.55, 1.4);
    } else {
      // stone, stone_bricks, quartz, bedrock, endstone, obsidian
      this.playNoise(0.05, 'bandpass', 2100, 1100, vol * 0.85, 1.5);
      this.playTone(195, 105, 0.045, 'square', vol * 0.28, 0.09);
    }
  }

  playJump(): void {
    this.playNoise(0.09, 'bandpass', 520, 1200, 0.05, 1.1);
    this.playTone(210, 390, 0.09, 'sine', 0.055, 0.06);
  }

  playLand(impactSpeed = 8): void {
    const weight = Math.min(1.6, Math.max(0.5, impactSpeed / 10));
    this.playTone(125 * weight, 42, 0.11, 'sine', 0.09 * weight, 0.08);
    this.playNoise(0.08, 'lowpass', 900, 240, 0.075 * weight, 0.9);
  }

  playSwing(): void {
    this.playNoise(0.085, 'bandpass', 1400, 520, 0.075, 1.2);
    this.playTone(340, 145, 0.085, 'triangle', 0.055, 0.09);
  }

  playHit(isCrit = false, isBlocked = false): void {
    if (isBlocked) {
      // Metallic 1.8 sword parry clang
      this.playTone(860, 420, 0.12, 'triangle', 0.13, 0.05);
      this.playTone(1290, 680, 0.09, 'sine', 0.08, 0.05);
      this.playNoise(0.06, 'highpass', 1900, 900, 0.06, 1.2);
      return;
    }
    this.playTone(185, 68, 0.12, 'sawtooth', 0.14, 0.07);
    this.playNoise(0.075, 'bandpass', 1500, 420, 0.12, 0.9);
    if (isCrit) {
      this.playTone(620, 980, 0.09, 'triangle', 0.1, 0.05);
      this.playNoise(0.09, 'highpass', 2400, 1200, 0.08, 1.1, 0.02);
    }
  }

  playHurt(): void {
    this.playTone(165, 65, 0.14, 'sawtooth', 0.16, 0.08);
    this.playTone(115, 52, 0.16, 'triangle', 0.14, 0.06);
    this.playNoise(0.09, 'lowpass', 1100, 280, 0.12, 0.8);
  }

  playBowDraw(): void {
    this.playTone(170, 260, 0.11, 'triangle', 0.045, 0.05);
    this.playNoise(0.08, 'bandpass', 900, 1600, 0.035, 2.0);
  }

  playBowRelease(charge = 0.8): void {
    const p = 0.75 + Math.max(0, Math.min(1, charge)) * 0.45;
    this.playTone(260 * p, 95, 0.14, 'triangle', 0.12, 0.05);
    this.playNoise(0.11, 'bandpass', 2600 * p, 850, 0.11, 1.5);
  }

  playArrowHit(): void {
    // Classic Hypixel/Minecraft bow-hit confirmation chime
    this.playTone(1180, 1480, 0.16, 'sine', 0.12, 0.02);
  }

  playBlockPlace(kind: BlockKind = 'wool'): void {
    if (kind === 'wool' || kind === 'clay') {
      this.playNoise(0.055, 'lowpass', 720, 320, 0.07, 1.0);
      this.playTone(240, 340, 0.055, 'triangle', 0.05, 0.08);
    } else if (kind === 'glass') {
      this.playTone(1040, 1420, 0.07, 'sine', 0.075, 0.05);
    } else if (kind === 'wood' || kind === 'ladder') {
      this.playTone(260, 390, 0.06, 'triangle', 0.07, 0.07);
    } else {
      // stone / endstone / obsidian
      this.playTone(190, 270, 0.065, 'square', 0.055, 0.06);
      this.playNoise(0.05, 'bandpass', 1400, 680, 0.065, 1.2);
    }
  }

  playMineTick(kind: BlockKind = 'wool'): void {
    if (kind === 'wool' || kind === 'clay') {
      this.playNoise(0.045, 'lowpass', 620, 260, 0.045, 0.9);
    } else if (kind === 'wood' || kind === 'ladder') {
      this.playTone(210, 125, 0.045, 'triangle', 0.045, 0.1);
    } else {
      this.playNoise(0.045, 'bandpass', 1900, 950, 0.055, 1.5);
      this.playTone(320, 210, 0.035, 'square', 0.025, 0.12);
    }
  }

  playBlockBreak(kind: BlockKind = 'wool'): void {
    if (kind === 'glass') {
      this.playNoise(0.16, 'highpass', 2800, 1200, 0.12, 1.2);
      this.playTone(1320, 820, 0.12, 'sine', 0.08, 0.08);
      this.playTone(1640, 1100, 0.1, 'triangle', 0.06, 0.08, 0.03);
      return;
    }
    this.playTone(200, 82, 0.12, 'triangle', 0.1, 0.08);
    this.playNoise(0.12, 'bandpass', 1400, 420, 0.1, 0.9);
  }

  playPickup(tier: 'iron' | 'gold' | 'diamond' | 'emerald'): void {
    if (tier === 'emerald') {
      this.playTone(880, 1175, 0.09, 'sine', 0.08, 0.03);
      this.playTone(1318, 1568, 0.11, 'sine', 0.075, 0.03, 0.055);
    } else if (tier === 'diamond') {
      this.playTone(740, 988, 0.09, 'sine', 0.08, 0.03);
      this.playTone(1108, 1318, 0.1, 'triangle', 0.065, 0.03, 0.05);
    } else if (tier === 'gold') {
      this.playTone(620, 830, 0.085, 'sine', 0.075, 0.05);
    } else {
      this.playTone(510, 680, 0.07, 'sine', 0.065, 0.06);
    }
  }

  playVillagerTalk(): void {
    // Classic nasal Minecraft villager "Hrmmm"
    const ctx = this.ensureContext();
    const dest = this.getDest();
    if (!ctx || !dest) return;
    const now = ctx.currentTime;
    const pitchJitter = 1 + (Math.random() * 2 - 1) * 0.08;

    const osc = ctx.createOscillator();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(148 * pitchJitter, now);
    osc.frequency.linearRampToValueAtTime(168 * pitchJitter, now + 0.08);
    osc.frequency.linearRampToValueAtTime(132 * pitchJitter, now + 0.24);

    const formant = ctx.createBiquadFilter();
    formant.type = 'bandpass';
    formant.frequency.setValueAtTime(520, now);
    formant.Q.value = 3.2;

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.14, now + 0.03);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.26);

    osc.connect(formant);
    formant.connect(gain);
    gain.connect(dest);
    osc.start(now);
    osc.stop(now + 0.28);
  }

  playPurchase(): void {
    this.playTone(587, 880, 0.1, 'triangle', 0.11, 0.02);
    this.playTone(880, 1175, 0.14, 'sine', 0.1, 0.02, 0.065);
  }

  playError(): void {
    this.playTone(170, 130, 0.14, 'sawtooth', 0.08, 0.02);
  }

  playConsume(kind: ItemSlotKind): void {
    if (kind === 'golden_apple') {
      // Three crisp crunch bites + golden healing chime
      this.playNoise(0.06, 'bandpass', 1800, 800, 0.1, 1.1, 0);
      this.playNoise(0.06, 'bandpass', 1700, 750, 0.1, 1.1, 0.085);
      this.playNoise(0.065, 'bandpass', 1900, 850, 0.11, 1.1, 0.17);
      this.playTone(660, 990, 0.18, 'sine', 0.08, 0.02, 0.14);
    } else if (kind === 'magic_milk') {
      this.playTone(340, 520, 0.11, 'sine', 0.08, 0.04, 0);
      this.playTone(460, 740, 0.14, 'triangle', 0.075, 0.04, 0.09);
    } else {
      // Potion glug + sparkle
      this.playTone(310, 490, 0.08, 'sine', 0.08, 0.06, 0);
      this.playTone(430, 650, 0.09, 'sine', 0.08, 0.06, 0.07);
      this.playTone(860, 1280, 0.16, 'triangle', 0.075, 0.03, 0.14);
    }
  }

  playThrow(kind: ItemSlotKind): void {
    if (kind === 'fireball') {
      this.playNoise(0.24, 'bandpass', 950, 320, 0.15, 0.9);
      this.playTone(220, 95, 0.22, 'sawtooth', 0.11, 0.06);
    } else if (kind === 'ender_pearl') {
      this.playTone(620, 290, 0.16, 'sine', 0.11, 0.04);
      this.playNoise(0.12, 'bandpass', 2200, 900, 0.08, 1.4);
    } else if (kind === 'popup_tower') {
      for (let i = 0; i < 4; i++) {
        this.playTone(260 + i * 70, 380 + i * 80, 0.06, 'triangle', 0.08, 0.04, i * 0.045);
      }
    } else if (kind === 'golem_egg') {
      this.playTone(180, 95, 0.22, 'square', 0.11, 0.03);
      this.playTone(440, 660, 0.18, 'triangle', 0.09, 0.03, 0.06);
    } else {
      // bridge_egg
      this.playTone(480, 260, 0.11, 'triangle', 0.09, 0.06);
      this.playNoise(0.09, 'bandpass', 1800, 900, 0.07, 1.2);
    }
  }

  playPearlTeleport(): void {
    this.playTone(940, 310, 0.14, 'sine', 0.14, 0.04);
    this.playTone(420, 1280, 0.16, 'triangle', 0.11, 0.04, 0.05);
    this.playNoise(0.15, 'highpass', 1800, 600, 0.08, 1.2);
  }

  playTntFuse(): void {
    this.playNoise(0.16, 'highpass', 3200, 2100, 0.065, 1.4);
    this.playTone(760, 640, 0.08, 'sine', 0.04, 0.03);
  }

  playBedBreak(): void {
    // Thunderous Ender Dragon roar + explosion rumble
    this.playTone(145, 48, 0.55, 'sawtooth', 0.22, 0.02);
    this.playTone(215, 72, 0.5, 'square', 0.15, 0.02);
    this.playNoise(0.48, 'lowpass', 1600, 180, 0.22, 0.7);
    this.playTone(320, 110, 0.35, 'sawtooth', 0.12, 0.02, 0.12);
  }

  playExplosion(): void {
    this.playTone(135, 34, 0.38, 'sawtooth', 0.22, 0.06);
    this.playTone(88, 28, 0.42, 'sine', 0.24, 0.04);
    this.playNoise(0.38, 'lowpass', 1300, 140, 0.24, 0.6);
  }

  playTrapTriggered(): void {
    this.playTone(740, 880, 0.14, 'square', 0.13, 0.01, 0);
    this.playTone(580, 740, 0.14, 'square', 0.12, 0.01, 0.16);
    this.playTone(880, 1046, 0.2, 'sawtooth', 0.13, 0.01, 0.32);
  }

  playTierUpgrade(): void {
    this.playTone(523, 523, 0.12, 'triangle', 0.1, 0, 0);
    this.playTone(659, 659, 0.12, 'triangle', 0.1, 0, 0.09);
    this.playTone(988, 1046, 0.24, 'sine', 0.11, 0, 0.18);
  }

  playAbility(): void {
    this.playTone(390, 860, 0.18, 'sine', 0.12, 0.06);
    this.playNoise(0.16, 'bandpass', 900, 2200, 0.09, 1.1);
  }

  playVictory(): void {
    const notes = [523, 659, 784, 1046];
    notes.forEach((n, idx) => {
      this.playTone(n, n * 1.02, 0.24, 'triangle', 0.12, 0, idx * 0.11);
      this.playTone(n * 0.5, n * 0.51, 0.26, 'sine', 0.08, 0, idx * 0.11);
    });
  }

  playDefeat(): void {
    const notes = [360, 310, 260, 190];
    notes.forEach((n, idx) => {
      this.playTone(n, n * 0.96, 0.26, 'sawtooth', 0.1, 0, idx * 0.13);
    });
  }
}
