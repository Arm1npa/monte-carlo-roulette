import {
  AudioSettings,
  DEFAULT_AUDIO_SETTINGS,
  getEffectiveGain,
} from './audioSettings';

/**
 * Warm Monte Carlo jazz-lounge chord voicings (Hz):
 * Fmaj9 -> Dm9 -> Gm9 -> C13
 */
const LOUNGE_CHORDS: readonly number[][] = [
  [174.61, 220.0, 261.63, 329.63, 392.0], // Fmaj9
  [146.83, 220.0, 261.63, 329.63, 349.23], // Dm9
  [196.0, 233.08, 293.66, 349.23, 440.0], // Gm9
  [130.81, 233.08, 293.66, 329.63, 440.0], // C13
];

/**
 * Procedural Web Audio API engine with independent Music & SFX gain buses.
 */
class CasinoSoundEngine {
  private ctx: AudioContext | null = null;
  private sfxBus: GainNode | null = null;
  private musicBus: GainNode | null = null;
  private settings: AudioSettings = { ...DEFAULT_AUDIO_SETTINGS };

  private musicTimerId: number | null = null;
  private chordIndex = 0;
  private hasUserGesture = false;

  public applySettings(next: AudioSettings): void {
    this.settings = { ...next };

    const sfxLevel = getEffectiveGain(next.sfxVolume, next.sfxMuted);
    const musicLevel = getEffectiveGain(next.musicVolume, next.musicMuted);

    if (this.ctx && this.sfxBus && this.musicBus) {
      const now = this.ctx.currentTime;
      this.sfxBus.gain.cancelScheduledValues(now);
      this.sfxBus.gain.setTargetAtTime(sfxLevel, now, 0.025);

      this.musicBus.gain.cancelScheduledValues(now);
      this.musicBus.gain.setTargetAtTime(musicLevel * 0.22, now, 0.06);
    }

    if (musicLevel > 0 && this.hasUserGesture) {
      this.startLoungeMusicLoop();
    } else if (musicLevel <= 0) {
      this.stopLoungeMusicLoop();
    }
  }

  public unlockAndSync(): void {
    this.hasUserGesture = true;
    const ctx = this.ensureContext();
    if (!ctx) return;
    if (getEffectiveGain(this.settings.musicVolume, this.settings.musicMuted) > 0) {
      this.startLoungeMusicLoop();
    }
  }

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();

      this.sfxBus = this.ctx.createGain();
      this.sfxBus.gain.value = getEffectiveGain(
        this.settings.sfxVolume,
        this.settings.sfxMuted
      );
      this.sfxBus.connect(this.ctx.destination);

      this.musicBus = this.ctx.createGain();
      this.musicBus.gain.value =
        getEffectiveGain(this.settings.musicVolume, this.settings.musicMuted) * 0.22;
      this.musicBus.connect(this.ctx.destination);
    }

    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  private startLoungeMusicLoop(): void {
    if (this.musicTimerId !== null || typeof window === 'undefined') return;
    const ctx = this.ensureContext();
    if (!ctx || !this.musicBus) return;

    const triggerChord = () => {
      if (!this.ctx || !this.musicBus) return;
      if (getEffectiveGain(this.settings.musicVolume, this.settings.musicMuted) <= 0) {
        this.stopLoungeMusicLoop();
        return;
      }

      const now = this.ctx.currentTime;
      const chord = LOUNGE_CHORDS[this.chordIndex % LOUNGE_CHORDS.length];
      this.chordIndex += 1;

      const filter = this.ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(920, now);
      filter.Q.setValueAtTime(0.8, now);
      filter.connect(this.musicBus);

      chord.forEach((freq, i) => {
        if (!this.ctx) return;
        const osc = this.ctx.createOscillator();
        const env = this.ctx.createGain();
        osc.type = i === 0 ? 'sine' : 'triangle';
        // Subtle warm detune chorus
        osc.frequency.setValueAtTime(freq, now);
        osc.detune.setValueAtTime((i - 2) * 3.5, now);

        const stagger = i * 0.045;
        const voicePeak = i === 0 ? 0.22 : 0.11;
        env.gain.setValueAtTime(0.0001, now + stagger);
        env.gain.linearRampToValueAtTime(voicePeak, now + stagger + 0.55);
        env.gain.exponentialRampToValueAtTime(0.0008, now + stagger + 3.95);

        osc.connect(env);
        env.connect(filter);
        osc.start(now + stagger);
        osc.stop(now + stagger + 4.05);
      });
    };

    triggerChord();
    this.musicTimerId = window.setInterval(triggerChord, 3800);
  }

  private stopLoungeMusicLoop(): void {
    if (this.musicTimerId !== null && typeof window !== 'undefined') {
      window.clearInterval(this.musicTimerId);
      this.musicTimerId = null;
    }
  }

  private getSfxTarget(): { ctx: AudioContext; bus: GainNode } | null {
    this.hasUserGesture = true;
    if (getEffectiveGain(this.settings.sfxVolume, this.settings.sfxMuted) <= 0) {
      // Still unlock ambient music on user gesture if enabled
      if (getEffectiveGain(this.settings.musicVolume, this.settings.musicMuted) > 0) {
        this.startLoungeMusicLoop();
      }
      return null;
    }
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxBus) return null;
    if (getEffectiveGain(this.settings.musicVolume, this.settings.musicMuted) > 0) {
      this.startLoungeMusicLoop();
    }
    return { ctx, bus: this.sfxBus };
  }

  /** Crisp ceramic casino chip clack with ±8% pitch variation */
  public playChipClick(): void {
    const target = this.getSfxTarget();
    if (!target) return;
    const { ctx, bus } = target;

    const now = ctx.currentTime;
    const pitchJitter = 0.92 + Math.random() * 0.16;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(1650 * pitchJitter, now);
    osc.frequency.exponentialRampToValueAtTime(520 * pitchJitter, now + 0.042);

    gain.gain.setValueAtTime(0.18, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.045);

    osc.connect(gain);
    gain.connect(bus);
    osc.start(now);
    osc.stop(now + 0.05);
  }

  /** Soft brushed felt sweep when clearing or undoing chips */
  public playChipSweep(): void {
    const target = this.getSfxTarget();
    if (!target) return;
    const { ctx, bus } = target;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(480, now);
    osc.frequency.exponentialRampToValueAtTime(210, now + 0.08);

    gain.gain.setValueAtTime(0.11, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.085);

    osc.connect(gain);
    gain.connect(bus);
    osc.start(now);
    osc.stop(now + 0.09);
  }

  /** Ivory ball crossing brass pocket fret */
  public playFretTick(intensity = 1): void {
    const target = this.getSfxTarget();
    if (!target) return;
    const { ctx, bus } = target;

    const now = ctx.currentTime;
    const pitchJitter = 0.95 + Math.random() * 0.1;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(980 * pitchJitter, now);
    osc.frequency.exponentialRampToValueAtTime(260 * pitchJitter, now + 0.022);

    gain.gain.setValueAtTime(0.07 * Math.min(1, Math.max(0.25, intensity)), now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.024);

    osc.connect(gain);
    gain.connect(bus);
    osc.start(now);
    osc.stop(now + 0.026);
  }

  /** Ball settling softly into pocket well */
  public playPocketSettle(): void {
    const target = this.getSfxTarget();
    if (!target) return;
    const { ctx, bus } = target;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(340, now);
    osc.frequency.exponentialRampToValueAtTime(115, now + 0.09);

    gain.gain.setValueAtTime(0.14, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.095);

    osc.connect(gain);
    gain.connect(bus);
    osc.start(now);
    osc.stop(now + 0.1);
  }

  /** Warm harmonic chime scaled by win size */
  public playWinChime(isBigWin: boolean): void {
    const target = this.getSfxTarget();
    if (!target) return;
    const { ctx, bus } = target;

    const now = ctx.currentTime;
    const notes = isBigWin
      ? [523.25, 659.25, 783.99, 987.77, 1046.5, 1318.5]
      : [523.25, 659.25, 783.99, 1046.5];

    notes.forEach((freq, idx) => {
      const start = now + idx * (isBigWin ? 0.075 : 0.085);
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, start);

      gain.gain.setValueAtTime(0.17, start);
      gain.gain.exponentialRampToValueAtTime(0.001, start + 0.42);

      osc.connect(gain);
      gain.connect(bus);
      osc.start(start);
      osc.stop(start + 0.44);
    });
  }
}

export const soundEngine = new CasinoSoundEngine();
