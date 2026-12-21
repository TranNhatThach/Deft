/**
 * Copyright-free, 100% original procedural background music tracks.
 * Synthesized directly in the browser via Web Audio API — zero licensing risk,
 * zero external CDN dependencies, instant playback, works offline.
 */

export type SynthTimbre = 'musicbox' | 'rhodes' | 'harp' | 'pad';

export interface MusicTrack {
  id: string;
  title: string;
  mood: string;
  bpm: number;
  timbre: SynthTimbre;
  /** Vinyl label accent color */
  accentHex: string;
  /** Optional theme pack hint for auto-matching */
  themeHint?: string;
  /** Chord progression in MIDI note numbers (warm 7th / 9th voicings) */
  chords: readonly (readonly number[])[];
  /** Gentle repeating melody pattern (MIDI notes, null = rest) aligned per eighth-note step */
  melody: readonly (number | null)[];
  /** Default ambient vinyl crackle level (0..1) */
  crackleDefault: number;
}

export const BUILTIN_MUSIC_TRACKS: readonly MusicTrack[] = [
  {
    id: 'winter-musicbox',
    title: 'Tuyết Đêm Êm',
    mood: 'Hộp nhạc mùa đông',
    bpm: 72,
    timbre: 'musicbox',
    accentHex: '#2563EB',
    themeHint: 'winter-frost',
    // Fmaj7 - Dm7 - Bbmaj7 - C9
    chords: [
      [53, 57, 60, 64],
      [50, 53, 57, 60],
      [46, 50, 53, 57],
      [48, 52, 55, 62],
    ],
    melody: [
      72, null, 76, null, 77, null, 76, 72,
      74, null, 72, null, 69, null, null, null,
      70, null, 74, null, 77, null, 74, 70,
      72, null, 67, null, 70, null, null, null,
    ],
    crackleDefault: 0.14,
  },
  {
    id: 'cute-lofi',
    title: 'Chiều Pastel',
    mood: 'Lo-fi dịu nhẹ',
    bpm: 68,
    timbre: 'rhodes',
    accentHex: '#D6336C',
    themeHint: 'cute-pastel',
    // Cmaj7 - Am7 - Fmaj7 - G6
    chords: [
      [48, 52, 55, 59],
      [45, 48, 52, 55],
      [41, 45, 48, 52],
      [43, 47, 50, 52],
    ],
    melody: [
      76, null, null, 74, 72, null, 71, null,
      72, null, null, 69, 67, null, null, null,
      69, null, 72, null, 76, null, 74, null,
      71, null, null, 67, 69, null, null, null,
    ],
    crackleDefault: 0.22,
  },
  {
    id: 'spring-breeze',
    title: 'Trà Hoa Đào',
    mood: 'Đàn tranh / Harp nhẹ',
    bpm: 76,
    timbre: 'harp',
    accentHex: '#C83E63',
    themeHint: 'spring-blossom',
    // G - Em7 - Cmaj7 - Dadd9
    chords: [
      [55, 59, 62, 67],
      [52, 55, 59, 62],
      [48, 52, 55, 59],
      [50, 54, 57, 64],
    ],
    melody: [
      79, null, 76, 74, 71, null, 74, null,
      76, null, 74, 71, 67, null, null, null,
      72, null, 74, 76, 79, null, 76, null,
      74, null, 71, null, 69, null, null, null,
    ],
    crackleDefault: 0.1,
  },
  {
    id: 'autumn-rain',
    title: 'Sổ Tay Mùa Thu',
    mood: 'Piano điện ấm áp',
    bpm: 64,
    timbre: 'rhodes',
    accentHex: '#B45309',
    themeHint: 'autumn-study',
    // Dmaj7 - Bm7 - Gmaj7 - A7sus4
    chords: [
      [50, 54, 57, 61],
      [47, 50, 54, 57],
      [43, 47, 50, 54],
      [45, 50, 52, 55],
    ],
    melody: [
      73, null, 74, null, 78, null, 76, null,
      74, null, 71, null, 69, null, null, null,
      71, null, 74, null, 73, null, 69, null,
      67, null, 69, null, 71, null, null, null,
    ],
    crackleDefault: 0.26,
  },
  {
    id: 'deep-focus',
    title: 'Tập Trung Sâu',
    mood: 'Ambient thư giãn',
    bpm: 56,
    timbre: 'pad',
    accentHex: '#0E7468',
    themeHint: 'campus-mint',
    // Ebmaj9 - Cm9 - Abmaj9 - Bb6
    chords: [
      [51, 55, 58, 62],
      [48, 51, 55, 62],
      [44, 48, 51, 55],
      [46, 50, 53, 55],
    ],
    melody: [
      70, null, null, null, 74, null, null, null,
      75, null, null, null, 70, null, null, null,
      68, null, null, null, 72, null, null, null,
      70, null, null, null, 67, null, null, null,
    ],
    crackleDefault: 0.12,
  },
];

export const DEFAULT_TRACK_ID = BUILTIN_MUSIC_TRACKS[0].id;
