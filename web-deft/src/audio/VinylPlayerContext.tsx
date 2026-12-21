import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { BUILTIN_MUSIC_TRACKS, DEFAULT_TRACK_ID, type MusicTrack } from './tracks';
import { ProceduralSynthEngine } from './synthEngine';

interface LocalAudioTrack {
  id: 'local-file';
  title: string;
  mood: string;
  url: string;
  accentHex: string;
}

interface VinylPlayerContextValue {
  tracks: readonly MusicTrack[];
  activeTrackId: string;
  activeTrack: MusicTrack;
  localTrack: LocalAudioTrack | null;
  isPlayingLocal: boolean;
  isPlaying: boolean;
  volume: number;
  muted: boolean;
  crackleEnabled: boolean;
  panelOpen: boolean;
  setPanelOpen: (open: boolean) => void;
  togglePlay: () => void;
  selectTrack: (trackId: string, autoPlay?: boolean) => void;
  nextTrack: () => void;
  prevTrack: () => void;
  setVolume: (vol: number) => void;
  toggleMute: () => void;
  setCrackleEnabled: (enabled: boolean) => void;
  loadLocalFile: (file: File) => void;
  clearLocalFile: () => void;
}

const VinylPlayerContext = createContext<VinylPlayerContextValue | undefined>(undefined);

const AUDIO_PREF_KEY = 'deft.ui.vinyl_player_v1';

interface StoredAudioPrefs {
  trackId?: string;
  volume?: number;
  crackleEnabled?: boolean;
}

function loadPrefs(): StoredAudioPrefs {
  try {
    const raw = window.localStorage.getItem(AUDIO_PREF_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? (parsed as StoredAudioPrefs) : {};
  } catch {
    return {};
  }
}

function savePrefs(prefs: StoredAudioPrefs): void {
  try {
    window.localStorage.setItem(AUDIO_PREF_KEY, JSON.stringify(prefs));
  } catch {
    // Ignore storage errors
  }
}

export const VinylPlayerProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const initialPrefs = useMemo(() => loadPrefs(), []);
  const synthRef = useRef<ProceduralSynthEngine | null>(null);
  const localAudioRef = useRef<HTMLAudioElement | null>(null);

  const [activeTrackId, setActiveTrackId] = useState<string>(() => {
    const saved = initialPrefs.trackId;
    if (saved && BUILTIN_MUSIC_TRACKS.some((t) => t.id === saved)) return saved;
    return DEFAULT_TRACK_ID;
  });
  const [localTrack, setLocalTrack] = useState<LocalAudioTrack | null>(null);
  const [isPlayingLocal, setIsPlayingLocal] = useState<boolean>(false);
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [volume, setVolumeState] = useState<number>(() =>
    typeof initialPrefs.volume === 'number'
      ? Math.max(0, Math.min(1, initialPrefs.volume))
      : 0.45,
  );
  const [muted, setMuted] = useState<boolean>(false);
  const [crackleEnabled, setCrackleEnabledState] = useState<boolean>(() =>
    typeof initialPrefs.crackleEnabled === 'boolean' ? initialPrefs.crackleEnabled : true,
  );
  const [panelOpen, setPanelOpen] = useState<boolean>(false);

  const getSynth = useCallback(() => {
    if (!synthRef.current) {
      const engine = new ProceduralSynthEngine();
      engine.setVolume(volume);
      engine.setMuted(muted);
      engine.setCrackleEnabled(crackleEnabled);
      synthRef.current = engine;
    }
    return synthRef.current;
  }, [volume, muted, crackleEnabled]);

  useEffect(() => {
    savePrefs({ trackId: activeTrackId, volume, crackleEnabled });
  }, [activeTrackId, volume, crackleEnabled]);

  useEffect(() => {
    return () => {
      synthRef.current?.dispose();
      synthRef.current = null;
      if (localAudioRef.current) {
        localAudioRef.current.pause();
        localAudioRef.current = null;
      }
    };
  }, []);

  const localUrlRef = useRef<string | null>(null);
  useEffect(() => {
    return () => {
      if (localUrlRef.current) {
        URL.revokeObjectURL(localUrlRef.current);
        localUrlRef.current = null;
      }
    };
  }, []);

  const activeTrack = useMemo(
    () =>
      BUILTIN_MUSIC_TRACKS.find((t) => t.id === activeTrackId) ?? BUILTIN_MUSIC_TRACKS[0],
    [activeTrackId],
  );

  const stopAll = useCallback(() => {
    synthRef.current?.stop();
    if (localAudioRef.current) {
      localAudioRef.current.pause();
    }
  }, []);

  const playBuiltin = useCallback(
    (track: MusicTrack) => {
      if (localAudioRef.current) localAudioRef.current.pause();
      setIsPlayingLocal(false);
      const synth = getSynth();
      synth.setVolume(volume);
      synth.setMuted(muted);
      synth.setCrackleEnabled(crackleEnabled);
      synth.start(track);
      setIsPlaying(true);
    },
    [getSynth, volume, muted, crackleEnabled],
  );

  const togglePlay = useCallback(() => {
    if (isPlaying) {
      stopAll();
      setIsPlaying(false);
      return;
    }
    if (isPlayingLocal && localTrack && localAudioRef.current) {
      localAudioRef.current.volume = muted ? 0 : volume;
      void localAudioRef.current.play().catch(() => {});
      setIsPlaying(true);
      return;
    }
    playBuiltin(activeTrack);
  }, [isPlaying, isPlayingLocal, localTrack, muted, volume, stopAll, playBuiltin, activeTrack]);

  const selectTrack = useCallback(
    (trackId: string, autoPlay: boolean = true) => {
      if (trackId === 'local-file' && localTrack && localAudioRef.current) {
        synthRef.current?.stop();
        setIsPlayingLocal(true);
        if (autoPlay) {
          localAudioRef.current.volume = muted ? 0 : volume;
          void localAudioRef.current.play().catch(() => {});
          setIsPlaying(true);
        }
        return;
      }
      const next = BUILTIN_MUSIC_TRACKS.find((t) => t.id === trackId);
      if (!next) return;
      setActiveTrackId(next.id);
      setIsPlayingLocal(false);
      if (autoPlay || isPlaying) {
        playBuiltin(next);
      }
    },
    [localTrack, muted, volume, isPlaying, playBuiltin],
  );

  const nextTrack = useCallback(() => {
    const idx = BUILTIN_MUSIC_TRACKS.findIndex((t) => t.id === activeTrackId);
    const next = BUILTIN_MUSIC_TRACKS[(idx + 1) % BUILTIN_MUSIC_TRACKS.length];
    setActiveTrackId(next.id);
    setIsPlayingLocal(false);
    if (isPlaying) playBuiltin(next);
  }, [activeTrackId, isPlaying, playBuiltin]);

  const prevTrack = useCallback(() => {
    const idx = BUILTIN_MUSIC_TRACKS.findIndex((t) => t.id === activeTrackId);
    const prev =
      BUILTIN_MUSIC_TRACKS[
        (idx - 1 + BUILTIN_MUSIC_TRACKS.length) % BUILTIN_MUSIC_TRACKS.length
      ];
    setActiveTrackId(prev.id);
    setIsPlayingLocal(false);
    if (isPlaying) playBuiltin(prev);
  }, [activeTrackId, isPlaying, playBuiltin]);

  const setVolume = useCallback((vol: number) => {
    const clamped = Math.max(0, Math.min(1, vol));
    setVolumeState(clamped);
    if (clamped > 0) setMuted(false);
    synthRef.current?.setVolume(clamped);
    if (localAudioRef.current) localAudioRef.current.volume = clamped;
  }, []);

  const toggleMute = useCallback(() => {
    setMuted((prev) => {
      const next = !prev;
      synthRef.current?.setMuted(next);
      if (localAudioRef.current) localAudioRef.current.volume = next ? 0 : volume;
      return next;
    });
  }, [volume]);

  const setCrackleEnabled = useCallback((enabled: boolean) => {
    setCrackleEnabledState(enabled);
    synthRef.current?.setCrackleEnabled(enabled);
  }, []);

  const loadLocalFile = useCallback(
    (file: File) => {
      if (!file.type.startsWith('audio/')) return;
      if (localUrlRef.current) URL.revokeObjectURL(localUrlRef.current);
      const url = URL.createObjectURL(file);
      localUrlRef.current = url;

      if (!localAudioRef.current) {
        localAudioRef.current = new Audio();
        localAudioRef.current.loop = true;
      }
      localAudioRef.current.src = url;
      localAudioRef.current.volume = muted ? 0 : volume;

      synthRef.current?.stop();
      const title = file.name.replace(/\.[^/.]+$/, '').slice(0, 36);
      setLocalTrack({
        id: 'local-file',
        title,
        mood: 'Nhạc từ máy của bạn',
        url,
        accentHex: '#6366F1',
      });
      setIsPlayingLocal(true);
      void localAudioRef.current.play().catch(() => {});
      setIsPlaying(true);
    },
    [muted, volume],
  );

  const clearLocalFile = useCallback(() => {
    if (localAudioRef.current) {
      localAudioRef.current.pause();
      localAudioRef.current.src = '';
    }
    if (localUrlRef.current) {
      URL.revokeObjectURL(localUrlRef.current);
      localUrlRef.current = null;
    }
    setLocalTrack(null);
    if (isPlayingLocal) {
      setIsPlayingLocal(false);
      setIsPlaying(false);
    }
  }, [isPlayingLocal]);

  return (
    <VinylPlayerContext.Provider
      value={{
        tracks: BUILTIN_MUSIC_TRACKS,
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
      }}
    >
      {children}
    </VinylPlayerContext.Provider>
  );
};

export function useVinylPlayer(): VinylPlayerContextValue {
  const ctx = useContext(VinylPlayerContext);
  if (!ctx) throw new Error('useVinylPlayer must be used within VinylPlayerProvider');
  return ctx;
}
