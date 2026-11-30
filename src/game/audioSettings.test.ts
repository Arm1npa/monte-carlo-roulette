import test from 'node:test';
import assert from 'node:assert/strict';
import {
  AUDIO_SETTINGS_STORAGE_KEY,
  DEFAULT_AUDIO_SETTINGS,
  clampVolume,
  getEffectiveGain,
  loadAudioSettings,
  parseStoredAudioSettings,
  saveAudioSettings,
} from './audioSettings';

test('clampVolume clamps out-of-range and invalid values cleanly', () => {
  assert.equal(clampVolume(-20), 0);
  assert.equal(clampVolume(150), 100);
  assert.equal(clampVolume(42.6), 43);
  assert.equal(clampVolume(Number.NaN), 0);
  assert.equal(clampVolume(Number.POSITIVE_INFINITY), 0);
});

test('getEffectiveGain returns 0 when muted or zero and scales smoothly up to 1', () => {
  assert.equal(getEffectiveGain(80, true), 0);
  assert.equal(getEffectiveGain(0, false), 0);
  assert.equal(getEffectiveGain(100, false), 1);
  const mid = getEffectiveGain(50, false);
  assert.ok(mid > 0.3 && mid < 0.5, `Expected perceptual mid gain, got ${mid}`);
});

test('parseStoredAudioSettings handles corrupted JSON and partial payloads safely', () => {
  assert.deepEqual(parseStoredAudioSettings(null), DEFAULT_AUDIO_SETTINGS);
  assert.deepEqual(parseStoredAudioSettings('{invalid json'), DEFAULT_AUDIO_SETTINGS);
  assert.deepEqual(
    parseStoredAudioSettings(JSON.stringify({ musicVolume: 120, sfxMuted: true })),
    {
      musicVolume: 100,
      sfxVolume: DEFAULT_AUDIO_SETTINGS.sfxVolume,
      musicMuted: false,
      sfxMuted: true,
    }
  );
});

test('saveAudioSettings and loadAudioSettings persist independent music and SFX settings', () => {
  const store = new Map<string, string>();
  const mockStorage = {
    getItem: (k: string) => store.get(k) ?? null,
    setItem: (k: string, v: string) => {
      store.set(k, v);
    },
  };

  saveAudioSettings(
    { musicVolume: 72, sfxVolume: 35, musicMuted: false, sfxMuted: true },
    mockStorage
  );
  assert.ok(store.has(AUDIO_SETTINGS_STORAGE_KEY));

  const reloaded = loadAudioSettings(mockStorage);
  assert.deepEqual(reloaded, {
    musicVolume: 72,
    sfxVolume: 35,
    musicMuted: false,
    sfxMuted: true,
  });
});
