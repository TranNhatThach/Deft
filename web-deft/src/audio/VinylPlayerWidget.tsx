import React, { useRef } from 'react';
import { useVinylPlayer } from './VinylPlayerContext';
import { Icon } from '@/components/Icon';
import { Badge } from '@/components/ui';

/**
 * Floating Vinyl Turntable Widget (bottom-right corner).
 * - Compact spinning vinyl record toggle button when minimized.
 * - Full mini turntable deck with animated disc + swinging tonearm when expanded.
 * - Automatically inherits DEFT ThemeSkin V2 (clean / glass / sticker / notebook).
 */
export const VinylPlayerWidget: React.FC = () => {
  const {
    tracks,
    activeTrackId,
    activeTrack,
    localTrack,
    isPlayingLocal,
    isPlaying,
    volume,
    muted,
    crackleEnabled,
    panelOpen,
    setPanelOpen,
    togglePlay,
    selectTrack,
    nextTrack,
    prevTrack,
    setVolume,
    toggleMute,
    setCrackleEnabled,
    loadLocalFile,
    clearLocalFile,
  } = useVinylPlayer();

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const currentTitle = isPlayingLocal && localTrack ? localTrack.title : activeTrack.title;
  const currentMood = isPlayingLocal && localTrack ? localTrack.mood : activeTrack.mood;
  const currentAccent = isPlayingLocal && localTrack ? localTrack.accentHex : activeTrack.accentHex;

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) loadLocalFile(file);
    e.target.value = '';
  };

  return (
    <div className="fixed right-3 bottom-[calc(5.85rem+env(safe-area-inset-bottom))] z-30 flex flex-col items-end gap-2.5 lg:right-2.5 lg:bottom-2.5">
      {/* Expanded Mini Vinyl Turntable Popover */}
      {panelOpen && (
        <section
          role="region"
          aria-label="Máy phát đĩa than nền"
          className="card-elevated w-[288px] animate-[deftFadeIn_160ms_ease-out] overflow-hidden border border-hairline bg-surface shadow-2xl sm:w-[304px]"
        >
          {/* Header */}
          <div className="flex items-center justify-between border-b border-hairline px-4 py-2.5">
            <div className="flex items-center gap-2">
              <Icon name="disc-3" size={15} className="text-brand-text" forceLucide />
              <h2 className="text-xs font-bold text-ink">Máy đĩa than</h2>
              <Badge tone="safe">Free · 0 bản quyền</Badge>
            </div>
            <button
              type="button"
              onClick={() => setPanelOpen(false)}
              aria-label="Thu gọn máy phát nhạc"
              className="flex h-7 w-7 items-center justify-center rounded-lg text-ink-muted hover:bg-subtle hover:text-ink"
            >
              <Icon name="x" size={14} forceLucide />
            </button>
          </div>

          {/* Animated Turntable Deck */}
          <div className="flex items-center gap-3.5 px-4 py-3.5">
            <div className="relative h-20 w-20 shrink-0">
              {/* Spinning Vinyl Disc */}
              <div
                data-testid="vinyl-disc"
                data-playing={isPlaying ? 'true' : 'false'}
                className={`vinyl-disc relative flex h-20 w-20 items-center justify-center rounded-full border-2 border-slate-800 bg-slate-900 shadow-md ${
                  isPlaying ? 'vinyl-spinning' : 'vinyl-paused'
                }`}
              >
                {/* Grooves */}
                <span className="absolute inset-2 rounded-full border border-white/10" aria-hidden="true" />
                <span className="absolute inset-4 rounded-full border border-white/10" aria-hidden="true" />
                {/* Specular highlight */}
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 rounded-full"
                  style={{
                    background:
                      'conic-gradient(from 40deg, transparent 0deg, rgba(255,255,255,0.16) 35deg, transparent 70deg, transparent 210deg, rgba(255,255,255,0.1) 245deg, transparent 280deg)',
                  }}
                />
                {/* Center Label */}
                <span
                  className="relative z-10 flex h-8 w-8 items-center justify-center rounded-full border border-white/40"
                  style={{ backgroundColor: currentAccent }}
                >
                  <span className="h-2.5 w-2.5 rounded-full bg-surface" />
                </span>
              </div>

              {/* Swinging Tonearm */}
              <svg
                aria-hidden="true"
                viewBox="0 0 36 52"
                className="pointer-events-none absolute -top-1 -right-1.5 z-20 h-14 w-9 transition-transform duration-300 ease-out"
                style={{
                  transformOrigin: '28px 8px',
                  transform: isPlaying ? 'rotate(24deg)' : 'rotate(2deg)',
                }}
              >
                <circle cx="28" cy="8" r="5.5" fill="#94A3B8" stroke="#334155" strokeWidth="1.5" />
                <line x1="28" y1="8" x2="21" y2="38" stroke="#CBD5E1" strokeWidth="2.8" strokeLinecap="round" />
                <rect x="16" y="36" width="8" height="10" rx="2" transform="rotate(14 20 41)" fill="#334155" />
              </svg>
            </div>

            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-bold text-ink">{currentTitle}</p>
              <p className="mt-0.5 truncate text-[11px] text-ink-muted">{currentMood}</p>

              {/* Playback Controls */}
              <div className="mt-2.5 flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={prevTrack}
                  aria-label="Bài trước"
                  className="flex h-8 w-8 items-center justify-center rounded-xl border border-hairline bg-subtle text-ink-secondary transition-colors hover:bg-brand-soft hover:text-brand-text"
                >
                  <Icon name="skip-back" size={14} forceLucide />
                </button>
                <button
                  type="button"
                  onClick={togglePlay}
                  aria-label={isPlaying ? 'Tạm dừng nhạc' : 'Phát nhạc'}
                  className="skin-btn-primary flex h-9 w-9 items-center justify-center rounded-xl bg-brand text-white shadow-xs transition-colors hover:bg-brand-hover"
                >
                  <Icon name={isPlaying ? 'pause' : 'play'} size={15} forceLucide />
                </button>
                <button
                  type="button"
                  onClick={nextTrack}
                  aria-label="Bài tiếp theo"
                  className="flex h-8 w-8 items-center justify-center rounded-xl border border-hairline bg-subtle text-ink-secondary transition-colors hover:bg-brand-soft hover:text-brand-text"
                >
                  <Icon name="skip-forward" size={14} forceLucide />
                </button>
              </div>
            </div>
          </div>

          {/* Volume + Vinyl Crackle */}
          <div className="flex items-center gap-2 border-t border-hairline bg-subtle/40 px-4 py-2.5">
            <button
              type="button"
              onClick={toggleMute}
              aria-label={muted || volume === 0 ? 'Bật tiếng' : 'Tắt tiếng'}
              className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-ink-secondary hover:bg-surface hover:text-ink"
            >
              <Icon name={muted || volume === 0 ? 'volume-x' : 'volume-2'} size={14} forceLucide />
            </button>
            <input
              type="range"
              aria-label="Âm lượng nhạc nền"
              min={0}
              max={1}
              step={0.02}
              value={muted ? 0 : volume}
              onChange={(e) => setVolume(Number(e.target.value))}
              className="h-1.5 flex-1 cursor-pointer accent-brand"
            />
            {!isPlayingLocal && (
              <button
                type="button"
                aria-pressed={crackleEnabled}
                onClick={() => setCrackleEnabled(!crackleEnabled)}
                title="Tiếng rè đĩa than nhẹ"
                className={`shrink-0 rounded-lg border px-2 py-1 text-[10px] font-semibold transition-colors ${
                  crackleEnabled
                    ? 'border-brand-border bg-brand-soft text-brand-text'
                    : 'border-hairline bg-surface text-ink-muted hover:text-ink'
                }`}
              >
                Vinyl FX
              </button>
            )}
          </div>

          {/* Track List */}
          <div className="max-h-44 space-y-1 overflow-y-auto border-t border-hairline p-2.5">
            {tracks.map((track) => {
              const active = !isPlayingLocal && track.id === activeTrackId;
              return (
                <button
                  key={track.id}
                  type="button"
                  onClick={() => selectTrack(track.id, true)}
                  className={`flex w-full items-center justify-between gap-2 rounded-xl px-2.5 py-2 text-left transition-colors ${
                    active
                      ? 'bg-brand-soft text-brand-text'
                      : 'text-ink-secondary hover:bg-subtle hover:text-ink'
                  }`}
                >
                  <span className="flex min-w-0 items-center gap-2">
                    <span
                      className="h-2.5 w-2.5 shrink-0 rounded-full"
                      style={{ backgroundColor: track.accentHex }}
                    />
                    <span className="min-w-0">
                      <span className="block truncate text-xs font-semibold">{track.title}</span>
                      <span className="block truncate text-[10px] opacity-75">{track.mood}</span>
                    </span>
                  </span>
                  {active && isPlaying && (
                    <span className="h-2 w-2 shrink-0 rounded-full bg-brand" />
                  )}
                </button>
              );
            })}

            {localTrack && (
              <div className="flex items-center justify-between gap-1 rounded-xl bg-subtle/60 px-2.5 py-1.5">
                <button
                  type="button"
                  onClick={() => selectTrack('local-file', true)}
                  className={`min-w-0 flex-1 truncate text-left text-xs font-semibold ${
                    isPlayingLocal ? 'text-brand-text' : 'text-ink'
                  }`}
                >
                  {localTrack.title}
                </button>
                <button
                  type="button"
                  onClick={clearLocalFile}
                  aria-label="Xóa tệp nhạc cục bộ"
                  className="text-ink-muted hover:text-exceeded"
                >
                  <Icon name="x" size={13} forceLucide />
                </button>
              </div>
            )}
          </div>

          {/* Optional Local Audio File Picker */}
          <div className="border-t border-hairline px-3 py-2">
            <input
              ref={fileInputRef}
              type="file"
              accept="audio/*"
              onChange={handleFileChange}
              className="hidden"
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="flex w-full items-center justify-center gap-1.5 rounded-xl border border-dashed border-hairline bg-subtle/40 px-3 py-1.5 text-[11px] font-medium text-ink-secondary transition-colors hover:border-brand-border hover:text-brand-text"
            >
              <Icon name="upload" size={13} forceLucide />
              Mở nhạc từ máy (chỉ phát cục bộ)
            </button>
          </div>
        </section>
      )}

      {/* Minimized Floating Vinyl Record Button */}
      <button
        type="button"
        onClick={() => setPanelOpen(!panelOpen)}
        aria-label={panelOpen ? 'Thu gọn máy đĩa than' : 'Mở máy phát nhạc đĩa than'}
        aria-expanded={panelOpen}
        title={isPlaying ? `Đang phát: ${currentTitle}` : 'Bật nhạc nền thư giãn'}
        className="card-elevated group relative flex h-11 w-11 items-center justify-center rounded-full border border-hairline bg-surface p-1 opacity-85 shadow-lg transition-all hover:scale-105 hover:opacity-100 active:scale-95 lg:h-10 lg:w-10"
      >
        <span
          className={`vinyl-disc relative flex h-full w-full items-center justify-center rounded-full bg-slate-900 ${
            isPlaying ? 'vinyl-spinning' : 'vinyl-paused'
          }`}
        >
          <span className="absolute inset-1.5 rounded-full border border-white/15" aria-hidden="true" />
          <span
            className="flex h-4 w-4 items-center justify-center rounded-full border border-white/50"
            style={{ backgroundColor: currentAccent }}
          >
            <span className="h-1.5 w-1.5 rounded-full bg-white" />
          </span>
        </span>
        {isPlaying && (
          <span
            aria-hidden="true"
            className="absolute -top-0.5 -right-0.5 h-3 w-3 rounded-full border-2 border-surface bg-safe"
          />
        )}
      </button>
    </div>
  );
};
