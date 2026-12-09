import type { BlockKind, ItemSlotKind } from './types';

export class SoundEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;
  private ambientGain: GainNode | null = null;
  private ambientSrc: AudioBufferSourceNode | null = null;
  private ambientActive = false;
  public muted = false;

  private ensureContext(): AudioContext | null {
    if (this.muted || typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext })
          .webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
      const comp = this.ctx.createDynamicsCompressor();
      comp.threshold.value = -16;
      comp.knee.value = 18;
      comp.ratio.value = 6;
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.muted ? 0 : 0.85;
      comp.connect(this.masterGain);
      this.masterGain.connect(this.ctx.destination);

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
    if (this.masterGain) {
      this.masterGain.gain.setTargetAtTime(this.muted ? 0 : 0.85, this.ctx.currentTime, 0.02);
    }
    return this.ctx;
  }

  private getDest(): AudioNode | null {
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return null;
    return this.masterGain;
  }

  public setMuted(muted: boolean): void {
    this.muted = muted;
    if (this.ctx && this.masterGain) {
      this.masterGain.gain.setTargetAtTime(muted ? 0 : 0.85, this.ctx.currentTime, 0.03);
    }
    this.syncAmbientState();
  }

  public setAmbientActive(active: boolean): void {
    this.ambientActive = active;
    this.syncAmbientState();
  }

  private syncAmbientState(): void {
    if (!this.ctx || !this.masterGain || !this.noiseBuffer) {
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
      gain.gain.linearRampToValueAtTime(0.024, this.ctx.currentTime + 0.8);

      src.connect(filter);
      filter.connect(gain);
      gain.connect(this.masterGain);
      src.start();
      this.ambientSrc = src;
      this.ambientGain = gain;
    } else if (this.ambientGain) {
      this.ambientGain.gain.setTargetAtTime(
        shouldPlay ? 0.024 : 0.0001,
        this.ctx.currentTime,
        0.18,
      );
    }
  }

  public destroy(): void {
    try {
      this.ambientSrc?.stop();
      this.ambientSrc?.disconnect();
    } catch {
      // Ignore already-stopped source
    }
    this.ambientSrc = null;
    this.ambientGain = null;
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

  playHotbarClick(): void {
    this.playTone(720, 560, 0.032, 'triangle', 0.035, 0.04);
  }

  playFootstep(surface: BlockKind | 'air' = 'stone', sprinting = false): void {
    const vol = sprinting ? 0.065 : 0.045;
    if (surface === 'wool') {
      this.playNoise(0.06, 'lowpass', 580, 260, vol * 0.85, 0.8);
      this.playTone(135, 78, 0.05, 'sine', vol * 0.5, 0.1);
    } else if (surface === 'grass') {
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
