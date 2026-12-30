const SOUND_MUTED_KEY = 'holy_vibe_sound_muted_v1';

let sharedCtx: AudioContext | null = null;
let cachedMuted: boolean | null = null;

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const AudioCtx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AudioCtx) return null;
  try {
    if (!sharedCtx) {
      sharedCtx = new AudioCtx();
    }
    if (sharedCtx.state === 'suspended') {
      void sharedCtx.resume().catch(() => {});
    }
    return sharedCtx;
  } catch {
    return null;
  }
}

export function isSoundMuted(): boolean {
  if (cachedMuted !== null) return cachedMuted;
  try {
    cachedMuted = window.localStorage.getItem(SOUND_MUTED_KEY) === 'true';
  } catch {
    cachedMuted = false;
  }
  return cachedMuted;
}

export function setSoundMuted(muted: boolean): void {
  cachedMuted = muted;
  try {
    window.localStorage.setItem(SOUND_MUTED_KEY, String(muted));
  } catch {
    // Ignore storage failures
  }
}

function playTone(
  ctx: AudioContext,
  frequency: number,
  startOffsetSec: number,
  durationSec: number,
  options: {
    type?: OscillatorType;
    peakGain?: number;
    endFrequency?: number;
    lowpassHz?: number;
  } = {},
): void {
  const { type = 'sine', peakGain = 0.08, endFrequency, lowpassHz } = options;
  const now = ctx.currentTime + startOffsetSec;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();

  osc.type = type;
  osc.frequency.setValueAtTime(frequency, now);
  if (endFrequency !== undefined) {
    osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFrequency), now + durationSec);
  }

  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.linearRampToValueAtTime(peakGain, now + Math.min(0.03, durationSec * 0.25));
  gain.gain.exponentialRampToValueAtTime(0.0001, now + durationSec);

  if (lowpassHz) {
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(lowpassHz, now);
    osc.connect(filter);
    filter.connect(gain);
  } else {
    osc.connect(gain);
  }

  gain.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + durationSec + 0.04);
}

/** Uplifting C5-E5-G5 major chord arpeggio for correct answers. */
export function playCorrectChime(mutedOverride?: boolean): void {
  if (mutedOverride ?? isSoundMuted()) return;
  const ctx = getAudioContext();
  if (!ctx) return;

  playTone(ctx, 523.25, 0, 0.28, { type: 'triangle', peakGain: 0.09, lowpassHz: 2400 });
  playTone(ctx, 659.25, 0.075, 0.3, { type: 'triangle', peakGain: 0.085, lowpassHz: 2600 });
  playTone(ctx, 783.99, 0.15, 0.42, { type: 'sine', peakGain: 0.1 });
  playTone(ctx, 1046.5, 0.21, 0.48, { type: 'sine', peakGain: 0.05 });
}

/** Soft muted low thud for wrong answers or timer expiry. */
export function playWrongThud(mutedOverride?: boolean): void {
  if (mutedOverride ?? isSoundMuted()) return;
  const ctx = getAudioContext();
  if (!ctx) return;

  playTone(ctx, 210, 0, 0.22, {
    type: 'triangle',
    peakGain: 0.09,
    endFrequency: 118,
    lowpassHz: 620,
  });
  playTone(ctx, 165, 0.06, 0.26, {
    type: 'sine',
    peakGain: 0.06,
    endFrequency: 105,
  });
}

/** Celebratory ascending fanfare for streaks, badges, and victory podium. */
export function playVictoryFanfare(mutedOverride?: boolean): void {
  if (mutedOverride ?? isSoundMuted()) return;
  const ctx = getAudioContext();
  if (!ctx) return;

  playTone(ctx, 523.25, 0, 0.25, { type: 'triangle', peakGain: 0.09, lowpassHz: 2800 });
  playTone(ctx, 659.25, 0.11, 0.26, { type: 'triangle', peakGain: 0.09, lowpassHz: 2800 });
  playTone(ctx, 783.99, 0.22, 0.32, { type: 'triangle', peakGain: 0.095, lowpassHz: 3000 });
  playTone(ctx, 1046.5, 0.34, 0.85, { type: 'sine', peakGain: 0.11 });
  playTone(ctx, 783.99, 0.34, 0.78, { type: 'sine', peakGain: 0.055 });
  playTone(ctx, 659.25, 0.34, 0.72, { type: 'sine', peakGain: 0.05 });
}

/** Gentle harmonic prayer bell tone for "I Prayed" and completed sessions. */
export function playPrayerBell(mutedOverride?: boolean): void {
  if (mutedOverride ?? isSoundMuted()) return;
  const ctx = getAudioContext();
  if (!ctx) return;

  // Warm bell partials centered around D5 / A5
  playTone(ctx, 587.33, 0, 1.35, { type: 'sine', peakGain: 0.075 });
  playTone(ctx, 880.0, 0.01, 1.05, { type: 'sine', peakGain: 0.04 });
  playTone(ctx, 1174.66, 0.02, 0.75, { type: 'sine', peakGain: 0.022 });
}

/** Subtle warm pulse chime for squad encouragement nudges. */
export function playNudgeChime(mutedOverride?: boolean): void {
  if (mutedOverride ?? isSoundMuted()) return;
  const ctx = getAudioContext();
  if (!ctx) return;

  playTone(ctx, 440, 0, 0.18, { type: 'sine', peakGain: 0.065 });
  playTone(ctx, 659.25, 0.08, 0.32, { type: 'sine', peakGain: 0.075 });
}

export type AmbientSoundscape = 'pad' | 'rain' | 'breeze' | 'silence';

/**
 * Serene Web Audio ambient soundscape synthesizer for the Guided Prayer Room.
 * Supports Warm Sanctuary Pad, Gentle Rain, Breeze & Chimes, and Silence.
 * Uses only synthesized oscillators & noise buffers (zero external audio files, 100% offline).
 */
export class AmbientPrayerAudio {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private oscillators: OscillatorNode[] = [];
  private noiseSource: AudioBufferSourceNode | null = null;
  private lfoOsc: OscillatorNode | null = null;
  private chordTimer: number | null = null;
  private chimeTimer: number | null = null;
  private chordIndex = 0;
  private running = false;
  private muted = false;
  private volume = 0.7; // 0..1
  private soundscape: AmbientSoundscape = 'pad';

  // Alternating serene open voicings: Fmaj7 -> Cmaj7 -> Am9 -> G6sus
  private readonly chords: number[][] = [
    [174.61, 220.0, 261.63, 329.63], // Fmaj7
    [130.81, 196.0, 246.94, 329.63], // Cmaj7
    [110.0, 164.81, 246.94, 261.63], // Am9
    [146.83, 196.0, 246.94, 329.63], // G6/D
  ];

  private readonly chimes: number[] = [523.25, 587.33, 659.25, 783.99, 880.0];

  private targetGain(): number {
    if (this.muted || this.soundscape === 'silence') return 0.0001;
    const base = this.soundscape === 'pad' ? 0.068 : this.soundscape === 'rain' ? 0.14 : 0.1;
    return Math.max(0.0001, base * Math.max(0, Math.min(1, this.volume)));
  }

  public start(muted = false, soundscape: AmbientSoundscape = this.soundscape): void {
    this.muted = muted;
    if (this.running && this.soundscape === soundscape) {
      this.applyMasterGain(0.5);
      return;
    }

    if (this.running) {
      this.stopSourcesOnly();
    }

    this.soundscape = soundscape;
    if (soundscape === 'silence') {
      this.running = true;
      return;
    }

    const ctx = getAudioContext();
    if (!ctx) return;
    this.ctx = ctx;

    const master = ctx.createGain();
    master.gain.setValueAtTime(0.0001, ctx.currentTime);
    master.connect(ctx.destination);
    this.masterGain = master;
    this.running = true;

    if (soundscape === 'pad') {
      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(520, ctx.currentTime);
      filter.Q.setValueAtTime(0.7, ctx.currentTime);
      filter.connect(master);
      this.playChordVoice(this.chords[this.chordIndex], filter);

      this.chordTimer = window.setInterval(() => {
        if (!this.running || !this.ctx || this.soundscape !== 'pad') return;
        this.chordIndex = (this.chordIndex + 1) % this.chords.length;
        this.transitionToChord(this.chords[this.chordIndex], filter);
      }, 9000);
    } else if (soundscape === 'rain') {
      this.startFilteredNoise(ctx, master, 'lowpass', 950, 0.45, 0.18);
    } else if (soundscape === 'breeze') {
      this.startFilteredNoise(ctx, master, 'bandpass', 420, 1.8, 0.11);
      // Occasional soft pentatonic wind-chime shimmer
      const playChime = () => {
        if (!this.running || !this.ctx || this.muted || this.soundscape !== 'breeze') return;
        const freq = this.chimes[Math.floor(Math.random() * this.chimes.length)];
        playTone(this.ctx, freq, 0, 2.2, { type: 'sine', peakGain: 0.032 * this.volume });
      };
      playChime();
      this.chimeTimer = window.setInterval(playChime, 5200);
    }

    this.applyMasterGain(1.8);
  }

  private startFilteredNoise(
    ctx: AudioContext,
    destination: AudioNode,
    filterType: BiquadFilterType,
    cutoffHz: number,
    qValue: number,
    lfoRateHz: number
  ): void {
    const bufferSize = ctx.sampleRate * 3;
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    // Pink-ish weighted noise for warm, non-harsh rain/wind character
    let b0 = 0;
    let b1 = 0;
    let b2 = 0;
    for (let i = 0; i < bufferSize; i += 1) {
      const white = Math.random() * 2 - 1;
      b0 = 0.997 * b0 + white * 0.029;
      b1 = 0.985 * b1 + white * 0.032;
      b2 = 0.950 * b2 + white * 0.048;
      data[i] = (b0 + b1 + b2 + white * 0.045) * 0.6;
    }

    const source = ctx.createBufferSource();
    source.buffer = buffer;
    source.loop = true;

    const filter = ctx.createBiquadFilter();
    filter.type = filterType;
    filter.frequency.setValueAtTime(cutoffHz, ctx.currentTime);
    filter.Q.setValueAtTime(qValue, ctx.currentTime);

    const lfo = ctx.createOscillator();
    const lfoGain = ctx.createGain();
    lfo.frequency.setValueAtTime(lfoRateHz, ctx.currentTime);
    lfoGain.gain.setValueAtTime(cutoffHz * 0.25, ctx.currentTime);
    lfo.connect(lfoGain);
    lfoGain.connect(filter.frequency);
    lfo.start();

    source.connect(filter);
    filter.connect(destination);
    source.start();

    this.noiseSource = source;
    this.lfoOsc = lfo;
  }

  private playChordVoice(notes: number[], destination: AudioNode): void {
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    const nextOscs: OscillatorNode[] = [];

    notes.forEach((freq, idx) => {
      if (!this.ctx) return;
      const osc = this.ctx.createOscillator();
      const voiceGain = this.ctx.createGain();
      osc.type = idx % 2 === 0 ? 'sine' : 'triangle';
      osc.frequency.setValueAtTime(freq, now);
      osc.detune.setValueAtTime((idx - 1.5) * 3.5, now);

      voiceGain.gain.setValueAtTime(0.0001, now);
      voiceGain.gain.linearRampToValueAtTime(idx === 0 ? 0.34 : 0.22, now + 2.5);

      osc.connect(voiceGain);
      voiceGain.connect(destination);
      osc.start(now);
      nextOscs.push(osc);
    });

    this.oscillators = nextOscs;
  }

  private transitionToChord(nextNotes: number[], destination: AudioNode): void {
    if (!this.ctx) return;
    const oldOscs = this.oscillators;
    const now = this.ctx.currentTime;

    oldOscs.forEach((osc) => {
      try {
        osc.stop(now + 3.2);
      } catch {
        // Already stopped
      }
    });

    this.playChordVoice(nextNotes, destination);
  }

  private applyMasterGain(rampSec: number): void {
    if (!this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;
    try {
      this.masterGain.gain.cancelScheduledValues(now);
      this.masterGain.gain.setValueAtTime(Math.max(0.0001, this.masterGain.gain.value), now);
      this.masterGain.gain.linearRampToValueAtTime(this.targetGain(), now + rampSec);
    } catch {
      // Ignore teardown races
    }
  }

  public setSoundscape(soundscape: AmbientSoundscape): void {
    if (this.soundscape === soundscape) return;
    if (this.running) {
      this.start(this.muted, soundscape);
    } else {
      this.soundscape = soundscape;
    }
  }

  public setVolume(volume: number): void {
    this.volume = Math.max(0, Math.min(1, volume));
    this.applyMasterGain(0.2);
  }

  public setMuted(muted: boolean): void {
    this.muted = muted;
    this.applyMasterGain(0.45);
  }

  private stopSourcesOnly(): void {
    if (this.chordTimer !== null) {
      window.clearInterval(this.chordTimer);
      this.chordTimer = null;
    }
    if (this.chimeTimer !== null) {
      window.clearInterval(this.chimeTimer);
      this.chimeTimer = null;
    }

    const ctx = this.ctx;
    const master = this.masterGain;
    const oscs = this.oscillators;
    const noise = this.noiseSource;
    const lfo = this.lfoOsc;
    this.oscillators = [];
    this.noiseSource = null;
    this.lfoOsc = null;
    this.masterGain = null;

    if (ctx && master) {
      const now = ctx.currentTime;
      try {
        master.gain.cancelScheduledValues(now);
        master.gain.setValueAtTime(Math.max(0.0001, master.gain.value), now);
        master.gain.linearRampToValueAtTime(0.0001, now + 0.35);
      } catch {
        // Ignore teardown race
      }
      oscs.forEach((osc) => {
        try {
          osc.stop(now + 0.45);
        } catch {
          // Ignore already stopped
        }
      });
      if (noise) {
        try {
          noise.stop(now + 0.45);
        } catch {
          // Ignore already stopped
        }
      }
      if (lfo) {
        try {
          lfo.stop(now + 0.45);
        } catch {
          // Ignore already stopped
        }
      }
    }
  }

  public stop(): void {
    this.running = false;
    this.stopSourcesOnly();
  }
}
