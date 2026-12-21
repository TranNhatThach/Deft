import type { MusicTrack, SynthTimbre } from './tracks';

function midiToFreq(midi: number): number {
  return 440 * Math.pow(2, (midi - 69) / 12);
}

/**
 * Lightweight Web Audio API Synthesizer for warm, melodious royalty-free background music.
 * Features:
 * - Soft low-pass filter + gentle stereo-like delay/echo bus for lush studio feel
 * - 4 distinct timbres (musicbox, rhodes, harp, pad)
 * - Optional subtle vinyl crackle generator (filtered noise)
 * - Clean start / stop / pause / volume control without memory leaks
 */
export class ProceduralSynthEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private dryBus: GainNode | null = null;
  private delayNode: DelayNode | null = null;
  private delayFeedback: GainNode | null = null;
  private delayFilter: BiquadFilterNode | null = null;
  private crackleGain: GainNode | null = null;
  private crackleSource: AudioBufferSourceNode | null = null;

  private timerId: number | null = null;
  private currentTrack: MusicTrack | null = null;
  private step = 0;
  private volume = 0.45;
  private muted = false;
  private crackleEnabled = true;
  private running = false;

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return null;

    if (!this.ctx) {
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.muted ? 0 : this.volume * 0.65;
      this.masterGain.connect(this.ctx.destination);

      this.dryBus = this.ctx.createGain();
      this.dryBus.gain.value = 1;
      this.dryBus.connect(this.masterGain);

      // Gentle warm echo bus (makes music box & harp sound dreamy)
      this.delayNode = this.ctx.createDelay(1.0);
      this.delayNode.delayTime.value = 0.36;
      this.delayFeedback = this.ctx.createGain();
      this.delayFeedback.gain.value = 0.28;
      this.delayFilter = this.ctx.createBiquadFilter();
      this.delayFilter.type = 'lowpass';
      this.delayFilter.frequency.value = 1650;

      const wetGain = this.ctx.createGain();
      wetGain.gain.value = 0.26;

      this.dryBus.connect(this.delayNode);
      this.delayNode.connect(this.delayFilter);
      this.delayFilter.connect(this.delayFeedback);
      this.delayFeedback.connect(this.delayNode);
      this.delayFilter.connect(wetGain);
      wetGain.connect(this.masterGain);
    }

    if (this.ctx.state === 'suspended') {
      void this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  private startCrackle(level: number) {
    this.stopCrackle();
    if (!this.crackleEnabled || !this.ctx || !this.masterGain || level <= 0) return;

    const sampleRate = this.ctx.sampleRate;
    const bufferLength = sampleRate * 2;
    const buffer = this.ctx.createBuffer(1, bufferLength, sampleRate);
    const data = buffer.getChannelData(0);

    // Warm soft vinyl hiss + occasional subtle dust pop
    let lastOut = 0;
    for (let i = 0; i < bufferLength; i++) {
      const white = Math.random() * 2 - 1;
      lastOut = (lastOut + 0.025 * white) / 1.025;
      let sample = lastOut * 0.45;
      if (Math.random() < 0.00045) {
        sample += (Math.random() * 2 - 1) * 0.35;
      }
      data[i] = sample;
    }

    const source = this.ctx.createBufferSource();
    source.buffer = buffer;
    source.loop = true;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 1400;
    filter.Q.value = 0.8;

    const gain = this.ctx.createGain();
    gain.gain.value = level * 0.12;

    source.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterGain);
    source.start();

    this.crackleSource = source;
    this.crackleGain = gain;
  }

  private stopCrackle() {
    if (this.crackleSource) {
      try {
        this.crackleSource.stop();
        this.crackleSource.disconnect();
      } catch {
        // Ignore if already stopped
      }
      this.crackleSource = null;
    }
    if (this.crackleGain) {
      this.crackleGain.disconnect();
      this.crackleGain = null;
    }
  }

  private playTone(
    midi: number,
    durationSec: number,
    peakGain: number,
    timbre: SynthTimbre,
    isChord: boolean,
  ) {
    if (!this.ctx || !this.dryBus) return;
    const now = this.ctx.currentTime;
    const freq = midiToFreq(midi);

    const osc = this.ctx.createOscillator();
    const subOsc = this.ctx.createOscillator();
    const filter = this.ctx.createBiquadFilter();
    const env = this.ctx.createGain();

    if (timbre === 'musicbox') {
      osc.type = 'sine';
      subOsc.type = 'triangle';
      subOsc.frequency.setValueAtTime(freq * 2, now);
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(isChord ? 1400 : 3400, now);
    } else if (timbre === 'rhodes') {
      osc.type = 'sine';
      subOsc.type = 'sine';
      subOsc.frequency.setValueAtTime(freq, now);
      subOsc.detune.setValueAtTime(6, now);
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(isChord ? 1100 : 2100, now);
    } else if (timbre === 'harp') {
      osc.type = 'triangle';
      subOsc.type = 'sine';
      subOsc.frequency.setValueAtTime(freq, now);
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(isChord ? 1500 : 2600, now);
    } else {
      // pad
      osc.type = 'sine';
      subOsc.type = 'triangle';
      subOsc.frequency.setValueAtTime(freq, now);
      subOsc.detune.setValueAtTime(-5, now);
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(950, now);
    }

    osc.frequency.setValueAtTime(freq, now);

    const subGain = this.ctx.createGain();
    subGain.gain.value = timbre === 'musicbox' ? 0.18 : 0.35;

    const attack = timbre === 'pad' ? 0.45 : isChord ? 0.08 : 0.015;
    const release = timbre === 'pad' ? durationSec * 0.9 : durationSec * 1.15;

    env.gain.setValueAtTime(0.0001, now);
    env.gain.linearRampToValueAtTime(peakGain, now + attack);
    env.gain.exponentialRampToValueAtTime(0.0001, now + attack + release);

    osc.connect(filter);
    subOsc.connect(subGain);
    subGain.connect(filter);
    filter.connect(env);
    env.connect(this.dryBus);

    const stopAt = now + attack + release + 0.08;
    osc.start(now);
    subOsc.start(now);
    osc.stop(stopAt);
    subOsc.stop(stopAt);
  }

  public start(track: MusicTrack): void {
    const ctx = this.ensureContext();
    if (!ctx) return;

    this.stopTimer();
    this.currentTrack = track;
    this.step = 0;
    this.running = true;

    this.startCrackle(track.crackleDefault);

    // 8th-note interval in ms
    const eighthMs = Math.round((60 / track.bpm / 2) * 1000);

    const tick = () => {
      if (!this.running || !this.currentTrack) return;
      const t = this.currentTrack;
      const melodyIdx = this.step % t.melody.length;
      const chordIdx = Math.floor(melodyIdx / 8) % t.chords.length;

      // Play warm chord every 8 eighth-notes (1 bar)
      if (melodyIdx % 8 === 0) {
        const chord = t.chords[chordIdx];
        const barSec = (eighthMs * 8) / 1000;
        chord.forEach((midi, i) => {
          window.setTimeout(() => {
            if (!this.running) return;
            this.playTone(midi, barSec * 0.95, 0.055, t.timbre, true);
          }, i * 32); // gentle arpeggiated strum
        });
      }

      // Play melody note if present
      const note = t.melody[melodyIdx];
      if (note !== null) {
        const noteSec = (eighthMs * (t.timbre === 'pad' ? 6 : 3.2)) / 1000;
        this.playTone(note, noteSec, t.timbre === 'musicbox' ? 0.1 : 0.085, t.timbre, false);
      }

      this.step += 1;
    };

    tick();
    this.timerId = window.setInterval(tick, eighthMs);
  }

  private stopTimer(): void {
    if (this.timerId !== null) {
      window.clearInterval(this.timerId);
      this.timerId = null;
    }
  }

  public stop(): void {
    this.running = false;
    this.stopTimer();
    this.stopCrackle();
  }

  public setVolume(vol: number): void {
    this.volume = Math.max(0, Math.min(1, vol));
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(
        this.muted ? 0 : this.volume * 0.65,
        this.ctx.currentTime,
        0.04,
      );
    }
  }

  public setMuted(muted: boolean): void {
    this.muted = muted;
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(
        this.muted ? 0 : this.volume * 0.65,
        this.ctx.currentTime,
        0.04,
      );
    }
  }

  public setCrackleEnabled(enabled: boolean): void {
    this.crackleEnabled = enabled;
    if (!enabled) {
      this.stopCrackle();
    } else if (this.running && this.currentTrack) {
      this.startCrackle(this.currentTrack.crackleDefault);
    }
  }

  public dispose(): void {
    this.stop();
    if (this.ctx) {
      void this.ctx.close().catch(() => {});
      this.ctx = null;
    }
  }
}
