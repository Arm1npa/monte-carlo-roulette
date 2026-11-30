export interface AudioSettings {
  /** 0..100 integer */
  musicVolume: number;
  /** 0..100 integer */
  sfxVolume: number;
  musicMuted: boolean;
  sfxMuted: boolean;
}

export const AUDIO_SETTINGS_STORAGE_KEY = 'monte_carlo_roulette_audio_settings_v1';

export const DEFAULT_AUDIO_SETTINGS: Readonly<AudioSettings> = {
  musicVolume: 45,
  sfxVolume: 80,
  musicMuted: false,
  sfxMuted: false,
};

export function clampVolume(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.max(0, Math.min(100, Math.round(value)));
}

/**
 * Converts a 0..100 slider value + mute flag into a smooth perceptual linear gain [0..1].
 */
export function getEffectiveGain(volume: number, muted: boolean): number {
  if (muted) return 0;
  const clamped = clampVolume(volume);
  if (clamped <= 0) return 0;
  return Math.pow(clamped / 100, 1.35);
}

export function parseStoredAudioSettings(raw: string | null): AudioSettings {
  if (!raw) return { ...DEFAULT_AUDIO_SETTINGS };
  try {
    const parsed = JSON.parse(raw) as Partial<Record<keyof AudioSettings, unknown>>;
    if (!parsed || typeof parsed !== 'object') {
      return { ...DEFAULT_AUDIO_SETTINGS };
    }
    return {
      musicVolume:
        typeof parsed.musicVolume === 'number'
          ? clampVolume(parsed.musicVolume)
          : DEFAULT_AUDIO_SETTINGS.musicVolume,
      sfxVolume:
        typeof parsed.sfxVolume === 'number'
          ? clampVolume(parsed.sfxVolume)
          : DEFAULT_AUDIO_SETTINGS.sfxVolume,
      musicMuted:
        typeof parsed.musicMuted === 'boolean'
          ? parsed.musicMuted
          : DEFAULT_AUDIO_SETTINGS.musicMuted,
      sfxMuted:
        typeof parsed.sfxMuted === 'boolean'
          ? parsed.sfxMuted
          : DEFAULT_AUDIO_SETTINGS.sfxMuted,
    };
  } catch {
    return { ...DEFAULT_AUDIO_SETTINGS };
  }
}

export function loadAudioSettings(
  storage?: Pick<Storage, 'getItem'> | null
): AudioSettings {
  const target =
    storage !== undefined
      ? storage
      : typeof window !== 'undefined'
      ? window.localStorage
      : null;
  if (!target) return { ...DEFAULT_AUDIO_SETTINGS };
  try {
    return parseStoredAudioSettings(target.getItem(AUDIO_SETTINGS_STORAGE_KEY));
  } catch {
    return { ...DEFAULT_AUDIO_SETTINGS };
  }
}

export function saveAudioSettings(
  settings: AudioSettings,
  storage?: Pick<Storage, 'setItem'> | null
): void {
  const target =
    storage !== undefined
      ? storage
      : typeof window !== 'undefined'
      ? window.localStorage
      : null;
  if (!target) return;
  const sanitized: AudioSettings = {
    musicVolume: clampVolume(settings.musicVolume),
    sfxVolume: clampVolume(settings.sfxVolume),
    musicMuted: Boolean(settings.musicMuted),
    sfxMuted: Boolean(settings.sfxMuted),
  };
  try {
    target.setItem(AUDIO_SETTINGS_STORAGE_KEY, JSON.stringify(sanitized));
  } catch {
    // Ignore storage quota / private mode failures cleanly
  }
}
