import { fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it } from 'vitest';
import {
  BUILTIN_MUSIC_TRACKS,
  VinylPlayerProvider,
  VinylPlayerWidget,
} from '@/audio';

describe('VinylPlayerWidget (Royalty-free procedural audio)', () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it('provides 5 unique copyright-free tracks with non-empty chords and melodies', () => {
    expect(BUILTIN_MUSIC_TRACKS.length).toBeGreaterThanOrEqual(5);
    const ids = new Set(BUILTIN_MUSIC_TRACKS.map((t) => t.id));
    expect(ids.size).toBe(BUILTIN_MUSIC_TRACKS.length);
    for (const track of BUILTIN_MUSIC_TRACKS) {
      expect(track.chords.length).toBeGreaterThanOrEqual(4);
      expect(track.melody.length).toBeGreaterThanOrEqual(16);
      expect(track.bpm).toBeGreaterThan(40);
    }
  });

  it('opens turntable popover, switches tracks, toggles mute and Vinyl FX cleanly in jsdom', () => {
    render(
      <VinylPlayerProvider>
        <VinylPlayerWidget />
      </VinylPlayerProvider>,
    );

    const launcher = screen.getByRole('button', { name: 'Mở máy phát nhạc đĩa than' });
    fireEvent.click(launcher);

    expect(screen.getByRole('region', { name: 'Máy phát đĩa than nền' })).toBeInTheDocument();
    expect(screen.getByTestId('vinyl-disc')).toHaveAttribute('data-playing', 'false');

    // Select another track
    fireEvent.click(screen.getByRole('button', { name: /Chiều Pastel/i }));
    expect(screen.getByTestId('vinyl-disc')).toHaveAttribute('data-playing', 'true');

    // Pause cleanly
    fireEvent.click(screen.getByRole('button', { name: 'Tạm dừng nhạc' }));
    expect(screen.getByTestId('vinyl-disc')).toHaveAttribute('data-playing', 'false');

    // Toggle Vinyl FX crackle
    const vinylFxBtn = screen.getByRole('button', { name: 'Vinyl FX' });
    expect(vinylFxBtn).toHaveAttribute('aria-pressed', 'true');
    fireEvent.click(vinylFxBtn);
    expect(vinylFxBtn).toHaveAttribute('aria-pressed', 'false');

    // Collapse back to disc button
    fireEvent.click(screen.getByRole('button', { name: 'Thu gọn máy phát nhạc' }));
    expect(screen.queryByRole('region', { name: 'Máy phát đĩa than nền' })).not.toBeInTheDocument();
  });
});
