import React from 'react';
import { Music, Volume2, VolumeX, RotateCcw, X } from 'lucide-react';
import { AudioSettings, DEFAULT_AUDIO_SETTINGS } from '../game/audioSettings';

interface SettingsModalProps {
  settings: AudioSettings;
  onChange: (next: AudioSettings) => void;
  onTestSfx: () => void;
  onClose: () => void;
}

export const SettingsModal: React.FC<SettingsModalProps> = ({
  settings,
  onChange,
  onTestSfx,
  onClose,
}) => {
  const effectiveMusic = settings.musicMuted ? 0 : settings.musicVolume;
  const effectiveSfx = settings.sfxMuted ? 0 : settings.sfxVolume;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="settings-modal-title"
      data-testid="settings-modal"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-md rounded-lg border border-[#D4A44B]/45 bg-[#101815] p-6 text-[#F4EFE6] shadow-[0_24px_60px_rgba(0,0,0,0.85)]">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-[#E8C476]/15 pb-4">
          <div>
            <h2
              id="settings-modal-title"
              className="font-display text-xl font-bold tracking-wider text-[#FAF4E8]"
            >
              Audio Settings
            </h2>
            <p className="mt-0.5 text-xs text-[#9A958A]">
              Preferences save automatically across sessions
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Audio Settings"
            className="inline-flex h-8 w-8 items-center justify-center rounded text-[#C2BEB4] hover:bg-white/10 hover:text-[#FAF4E8] cursor-pointer focus-visible:outline-2 focus-visible:outline-[#F4D27A]"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        {/* Independent Volume Controls */}
        <div className="mt-5 flex flex-col gap-5">
          {/* Lounge Music Volume */}
          <div className="flex flex-col gap-2">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  aria-pressed={settings.musicMuted}
                  aria-label={settings.musicMuted ? 'Unmute Lounge Music' : 'Mute Lounge Music'}
                  onClick={() =>
                    onChange({ ...settings, musicMuted: !settings.musicMuted })
                  }
                  className={`inline-flex h-8 w-8 items-center justify-center rounded border transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-[#F4D27A] ${
                    settings.musicMuted || settings.musicVolume === 0
                      ? 'border-white/15 bg-[#19211E] text-[#8E9893]'
                      : 'border-[#D4A44B]/45 bg-[#1A2D24] text-[#F4D27A]'
                  }`}
                >
                  {settings.musicMuted || settings.musicVolume === 0 ? (
                    <VolumeX className="h-4 w-4" aria-hidden="true" />
                  ) : (
                    <Music className="h-4 w-4" aria-hidden="true" />
                  )}
                </button>
                <div>
                  <label
                    htmlFor="music-volume-slider"
                    className="block text-sm font-semibold text-[#FAF4E8]"
                  >
                    Lounge Music
                  </label>
                  <span className="text-[11px] text-[#9A958A]">
                    Ambient Monte Carlo piano & warm pads
                  </span>
                </div>
              </div>

              <span
                data-testid="music-volume-readout"
                className="min-w-[52px] text-right font-mono text-sm font-bold tabular-nums text-[#F4D27A]"
              >
                {settings.musicMuted ? 'Muted' : `${settings.musicVolume}%`}
              </span>
            </div>

            <input
              id="music-volume-slider"
              type="range"
              min={0}
              max={100}
              step={1}
              value={effectiveMusic}
              aria-label="Lounge Music Volume"
              onChange={(e) => {
                const nextVal = Number(e.target.value);
                onChange({
                  ...settings,
                  musicVolume: nextVal,
                  musicMuted: nextVal === 0 ? true : false,
                });
              }}
              className="h-2 w-full cursor-pointer appearance-none rounded-lg bg-[#1F2E28] accent-[#D4A44B]"
            />
          </div>

          {/* Sound Effects Volume */}
          <div className="flex flex-col gap-2 border-t border-white/8 pt-5">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  aria-pressed={settings.sfxMuted}
                  aria-label={
                    settings.sfxMuted ? 'Unmute Sound Effects' : 'Mute Sound Effects'
                  }
                  onClick={() =>
                    onChange({ ...settings, sfxMuted: !settings.sfxMuted })
                  }
                  className={`inline-flex h-8 w-8 items-center justify-center rounded border transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-[#F4D27A] ${
                    settings.sfxMuted || settings.sfxVolume === 0
                      ? 'border-white/15 bg-[#19211E] text-[#8E9893]'
                      : 'border-[#D4A44B]/45 bg-[#1A2D24] text-[#F4D27A]'
                  }`}
                >
                  {settings.sfxMuted || settings.sfxVolume === 0 ? (
                    <VolumeX className="h-4 w-4" aria-hidden="true" />
                  ) : (
                    <Volume2 className="h-4 w-4" aria-hidden="true" />
                  )}
                </button>
                <div>
                  <label
                    htmlFor="sfx-volume-slider"
                    className="block text-sm font-semibold text-[#FAF4E8]"
                  >
                    Sound Effects
                  </label>
                  <span className="text-[11px] text-[#9A958A]">
                    Chips, wheel frets, ball drop & win chimes
                  </span>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={effectiveSfx === 0}
                  onClick={onTestSfx}
                  aria-label="Test Sound Effects"
                  className="h-7 rounded border border-[#E8C476]/30 bg-[#15251E] px-2 text-[11px] font-semibold text-[#E8DEC8] hover:border-[#F4D27A] hover:text-[#FAF4E8] transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
                >
                  Test
                </button>
                <span
                  data-testid="sfx-volume-readout"
                  className="min-w-[52px] text-right font-mono text-sm font-bold tabular-nums text-[#F4D27A]"
                >
                  {settings.sfxMuted ? 'Muted' : `${settings.sfxVolume}%`}
                </span>
              </div>
            </div>

            <input
              id="sfx-volume-slider"
              type="range"
              min={0}
              max={100}
              step={1}
              value={effectiveSfx}
              aria-label="Sound Effects Volume"
              onChange={(e) => {
                const nextVal = Number(e.target.value);
                onChange({
                  ...settings,
                  sfxVolume: nextVal,
                  sfxMuted: nextVal === 0 ? true : false,
                });
              }}
              className="h-2 w-full cursor-pointer appearance-none rounded-lg bg-[#1F2E28] accent-[#D4A44B]"
            />
          </div>
        </div>

        {/* Footer Actions */}
        <div className="mt-6 flex items-center justify-between border-t border-white/10 pt-4">
          <button
            type="button"
            onClick={() => onChange({ ...DEFAULT_AUDIO_SETTINGS })}
            className="inline-flex h-9 items-center gap-1.5 rounded-md border border-white/15 bg-transparent px-3 text-xs font-medium text-[#C2BEB4] hover:border-white/35 hover:text-[#FAF4E8] transition-colors cursor-pointer whitespace-nowrap"
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Reset Defaults</span>
          </button>

          <button
            type="button"
            onClick={onClose}
            className="h-9 rounded-md bg-[#D4A44B] px-5 text-sm font-bold text-[#140E05] hover:bg-[#E4B861] transition-colors cursor-pointer whitespace-nowrap focus-visible:outline-2 focus-visible:outline-[#FAF4E8]"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
};
