import { PianoMelody } from '../types/gift';

export interface MelodyOption {
  id: PianoMelody;
  label: string;
  description: string;
}

export const MELODY_OPTIONS: MelodyOption[] = [
  { id: 'serenade', label: 'Moonlight Serenade', description: 'Warm, tender F-major arpeggios' },
  { id: 'waltz', label: 'Golden Waltz', description: 'Soft 3/4 music-box sway' },
  { id: 'midnight', label: 'Velvet Midnight', description: 'Deep, calm late-night piano' },
];

interface MelodyConfig {
  tempoMs: number;
  stepsPerBar: number;
  filterHz: number;
  chords: number[][];
  overtoneGain: number;
}

const MELODIES: Record<PianoMelody, MelodyConfig> = {
  serenade: {
    tempoMs: 920,
    stepsPerBar: 4,
    filterHz: 1250,
    overtoneGain: 0.18,
    chords: [
      [174.61, 220.0, 261.63, 329.63, 440.0], // Fmaj7
      [146.83, 220.0, 261.63, 349.23, 392.0], // Dm9
      [116.54, 174.61, 220.0, 293.66, 349.23], // Bbmaj7
      [130.81, 196.0, 261.63, 329.63, 392.0], // C
    ],
  },
  waltz: {
    tempoMs: 680,
    stepsPerBar: 3,
    filterHz: 1550,
    overtoneGain: 0.24,
    chords: [
      [196.0, 293.66, 392.0, 493.88, 587.33], // G
      [164.81, 246.94, 329.63, 392.0, 493.88], // Em7
      [130.81, 246.94, 329.63, 392.0, 493.88], // Cmaj7
      [146.83, 220.0, 293.66, 369.99, 440.0], // D
    ],
  },
  midnight: {
    tempoMs: 1120,
    stepsPerBar: 4,
    filterHz: 960,
    overtoneGain: 0.12,
    chords: [
      [138.59, 207.65, 246.94, 329.63, 369.99], // C#m9
      [110.0, 164.81, 220.0, 277.18, 329.63], // A
      [123.47, 185.0, 246.94, 311.13, 369.99], // B
      [164.81, 207.65, 246.94, 311.13, 329.63], // Emaj7
    ],
  },
};

/**
 * Gentle romantic piano synthesizer using the Web Audio API.
 * Plays one of 3 selectable progressions with zero external audio files.
 */
class RomanticPianoPlayer {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private timer: number | null = null;
  private step = 0;
  private playing = false;
  private melody: PianoMelody = 'serenade';

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = 0.08;
      this.masterGain.connect(this.ctx.destination);
    }
    return this.ctx;
  }

  private playNote(
    freq: number,
    startTime: number,
    duration: number,
    velocity: number,
    filterHz: number,
    overtoneLevel: number
  ): void {
    if (!this.ctx || !this.masterGain) return;

    const osc = this.ctx.createOscillator();
    const overtone = this.ctx.createOscillator();
    const noteGain = this.ctx.createGain();
    const filter = this.ctx.createBiquadFilter();

    osc.type = 'triangle';
    osc.frequency.setValueAtTime(freq, startTime);

    overtone.type = 'sine';
    overtone.frequency.setValueAtTime(freq * 2, startTime);

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(filterHz, startTime);

    const overtoneGain = this.ctx.createGain();
    overtoneGain.gain.setValueAtTime(overtoneLevel, startTime);

    noteGain.gain.setValueAtTime(0.0001, startTime);
    noteGain.gain.linearRampToValueAtTime(velocity, startTime + 0.06);
    noteGain.gain.exponentialRampToValueAtTime(0.0008, startTime + duration);

    osc.connect(filter);
    overtone.connect(overtoneGain);
    overtoneGain.connect(filter);
    filter.connect(noteGain);
    noteGain.connect(this.masterGain);

    osc.start(startTime);
    overtone.start(startTime);
    osc.stop(startTime + duration + 0.05);
    overtone.stop(startTime + duration + 0.05);
  }

  public getMelody(): PianoMelody {
    return this.melody;
  }

  public isPlaying(): boolean {
    return this.playing;
  }

  public setMelody(nextMelody: PianoMelody): void {
    if (!MELODIES[nextMelody]) return;
    if (this.melody === nextMelody) return;
    this.melody = nextMelody;
    this.step = 0;
    if (this.playing) {
      if (this.timer !== null) {
        window.clearTimeout(this.timer);
        this.timer = null;
      }
      this.scheduleNextTick();
    }
  }

  private scheduleNextTick(): void {
    if (!this.playing || !this.ctx) return;
    const config = MELODIES[this.melody];
    const chordIndex = Math.floor(this.step / config.stepsPerBar) % config.chords.length;
    const noteInBar = this.step % config.stepsPerBar;
    const chord = config.chords[chordIndex];
    const now = this.ctx.currentTime + 0.04;

    if (noteInBar === 0) {
      this.playNote(chord[0], now, config.stepsPerBar === 3 ? 2.8 : 3.6, 0.36, config.filterHz, config.overtoneGain);
    }

    const noteFreq = chord[(noteInBar % (chord.length - 1)) + 1];
    this.playNote(noteFreq, now, config.stepsPerBar === 3 ? 1.9 : 2.4, 0.24, config.filterHz, config.overtoneGain);

    if (config.stepsPerBar === 4 && noteInBar === 2) {
      this.playNote(chord[4], now + 0.45, 2.6, 0.19, config.filterHz, config.overtoneGain);
    } else if (config.stepsPerBar === 3 && noteInBar === 1) {
      this.playNote(chord[4], now + 0.34, 1.8, 0.16, config.filterHz, config.overtoneGain);
    }

    this.step += 1;
    this.timer = window.setTimeout(() => this.scheduleNextTick(), config.tempoMs);
  }

  public start(melody?: PianoMelody): boolean {
    if (melody && MELODIES[melody]) {
      this.melody = melody;
    }
    const ctx = this.ensureContext();
    if (!ctx) return false;
    if (ctx.state === 'suspended') {
      void ctx.resume();
    }
    if (this.playing) return true;
    this.playing = true;
    this.scheduleNextTick();
    return true;
  }

  public stop(): void {
    this.playing = false;
    if (this.timer !== null) {
      window.clearTimeout(this.timer);
      this.timer = null;
    }
  }

  public toggle(): boolean {
    if (this.playing) {
      this.stop();
      return false;
    }
    return this.start();
  }
}

export const pianoPlayer = new RomanticPianoPlayer();
