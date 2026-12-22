/**
 * Zero-dependency Web Audio API sound engine for WishBloom Studio.
 * Generates warm music-box chimes, soft confetti pops, candle breath puffs,
 * and an optional "Happy Birthday" melody—no external audio files required.
 */

const STORAGE_KEY = 'wishbloom-sound-enabled';

type Listener = (enabled: boolean) => void;
const listeners = new Set<Listener>();

let audioCtx: AudioContext | null = null;
let melodyTimers: number[] = [];
let melodyPlaying = false;
const melodyListeners = new Set<(playing: boolean) => void>();

function readInitialEnabled(): boolean {
  if (typeof window === 'undefined') return true;
  try {
    const stored = window.localStorage.getItem(STORAGE_KEY);
    if (stored === 'false') return false;
    return true;
  } catch {
    return true;
  }
}

let soundEnabled = readInitialEnabled();

export function isSoundEnabled(): boolean {
  return soundEnabled;
}

export function setSoundEnabled(enabled: boolean): void {
  soundEnabled = enabled;
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(STORAGE_KEY, String(enabled));
    } catch {
      // Ignore storage quota / privacy mode errors
    }
  }
  if (!enabled) {
    stopBirthdayMelody();
  }
  listeners.forEach((cb) => cb(soundEnabled));
}

export function toggleSound(): boolean {
  const next = !soundEnabled;
  setSoundEnabled(next);
  if (next) {
    playSoftChime();
  }
  return next;
}

export function subscribeSound(listener: Listener): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function isMelodyPlaying(): boolean {
  return melodyPlaying;
}

export function subscribeMelody(listener: (playing: boolean) => void): () => void {
  melodyListeners.add(listener);
  return () => {
    melodyListeners.delete(listener);
  };
}

function getContext(): AudioContext | null {
  if (!soundEnabled || typeof window === 'undefined') return null;
  const AudioCtx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext })
      .webkitAudioContext;
  if (!AudioCtx) return null;

  if (!audioCtx) {
    audioCtx = new AudioCtx();
  }
  if (audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {
      // Ignore autoplay errors if triggered outside gesture
    });
  }
  return audioCtx;
}

function playTone(
  ctx: AudioContext,
  freq: number,
  startOffset: number,
  duration: number,
  volume = 0.08,
  type: OscillatorType = 'sine'
): void {
  const now = ctx.currentTime + startOffset;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();

  osc.type = type;
  osc.frequency.setValueAtTime(freq, now);

  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.exponentialRampToValueAtTime(volume, now + 0.015);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

  osc.connect(gain);
  gain.connect(ctx.destination);

  osc.start(now);
  osc.stop(now + duration + 0.03);
}

/** Tiny delicate click/chime when copying or toggling sound on. */
export function playSoftChime(): void {
  const ctx = getContext();
  if (!ctx) return;
  playTone(ctx, 783.99, 0, 0.24, 0.055, 'sine'); // G5
  playTone(ctx, 1046.5, 0.055, 0.34, 0.045, 'sine'); // C6
}

/** Crisp celebratory confetti pop + tiny sparkling ticks. */
export function playConfettiPop(): void {
  const ctx = getContext();
  if (!ctx) return;
  const now = ctx.currentTime;

  // Soft low pop thump
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = 'triangle';
  osc.frequency.setValueAtTime(220, now);
  osc.frequency.exponentialRampToValueAtTime(52, now + 0.14);
  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.exponentialRampToValueAtTime(0.14, now + 0.01);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.18);
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + 0.2);

  // Delicate sparkle chime flecks
  const sparkleNotes = [659.25, 783.99, 1046.5, 1318.51];
  sparkleNotes.forEach((note, i) => {
    playTone(ctx, note, 0.05 + i * 0.045, 0.28, 0.038, 'sine');
  });
}

/** Warm ascending music-box arpeggio when opening a digital gift. */
export function playGiftOpen(): void {
  const ctx = getContext();
  if (!ctx) return;
  const notes = [523.25, 659.25, 783.99, 987.77, 1046.5]; // Cmaj7 -> C6
  notes.forEach((freq, idx) => {
    playTone(ctx, freq, idx * 0.065, 0.55, 0.06, 'sine');
    playTone(ctx, freq * 2, idx * 0.065, 0.28, 0.016, 'triangle');
  });
}

/** Gentle breath puff when blowing out a birthday candle. */
export function playCandleBlow(): void {
  const ctx = getContext();
  if (!ctx) return;
  const now = ctx.currentTime;
  const bufferSize = Math.floor(ctx.sampleRate * 0.26);
  const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < bufferSize; i += 1) {
    data[i] = Math.random() * 2 - 1;
  }

  const noise = ctx.createBufferSource();
  noise.buffer = buffer;

  const filter = ctx.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.setValueAtTime(1100, now);
  filter.frequency.exponentialRampToValueAtTime(420, now + 0.25);
  filter.Q.setValueAtTime(1.1, now);

  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.exponentialRampToValueAtTime(0.11, now + 0.04);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.26);

  noise.connect(filter);
  filter.connect(gain);
  gain.connect(ctx.destination);
  noise.start(now);
  noise.stop(now + 0.28);
}

/** Warm spark ping when relighting candles. */
export function playCandleRelight(): void {
  const ctx = getContext();
  if (!ctx) return;
  playTone(ctx, 587.33, 0, 0.2, 0.045, 'triangle'); // D5
  playTone(ctx, 880, 0.05, 0.26, 0.04, 'sine'); // A5
}

/** Joyful celebration chime when all 3 birthday candles are blown out. */
export function playCandleWishFanfare(): void {
  const ctx = getContext();
  if (!ctx) return;
  playCandleBlow();
  const chord = [523.25, 659.25, 783.99, 1046.5, 1318.51];
  chord.forEach((freq, idx) => {
    playTone(ctx, freq, 0.14 + idx * 0.075, 0.72, 0.055, 'sine');
  });
}

/** Whimsical chime when revealing a mystery surprise note. */
export function playSurpriseChime(): void {
  const ctx = getContext();
  if (!ctx) return;
  playTone(ctx, 698.46, 0, 0.35, 0.055, 'sine'); // F5
  playTone(ctx, 880, 0.07, 0.38, 0.055, 'sine'); // A5
  playTone(ctx, 1174.66, 0.14, 0.52, 0.05, 'sine'); // D6
}

/** Shimmering chord when saving the finished birthday card PNG. */
export function playCardSaved(): void {
  const ctx = getContext();
  if (!ctx) return;
  const notes = [392.0, 493.88, 587.33, 739.99, 880.0]; // Gmaj9
  notes.forEach((freq, idx) => {
    playTone(ctx, freq, idx * 0.055, 0.65, 0.05, 'sine');
  });
}

export function stopBirthdayMelody(): void {
  melodyTimers.forEach((id) => window.clearTimeout(id));
  melodyTimers = [];
  if (melodyPlaying) {
    melodyPlaying = false;
    melodyListeners.forEach((cb) => cb(false));
  }
}

/** Sweet music-box rendition of "Happy Birthday". */
export function playBirthdayMelody(): void {
  if (!soundEnabled) {
    setSoundEnabled(true);
  }
  stopBirthdayMelody();
  const ctx = getContext();
  if (!ctx) return;

  melodyPlaying = true;
  melodyListeners.forEach((cb) => cb(true));

  // Frequencies (Key of F major — warm and gentle for music-box feel)
  const C4 = 261.63;
  const D4 = 293.66;
  const E4 = 329.63;
  const F4 = 349.23;
  const G4 = 392.0;
  const A4 = 440.0;
  const Bb4 = 466.16;
  const C5 = 523.25;

  const beat = 0.36;
  const sequence: Array<[number, number]> = [
    [C4, 0.75], [C4, 0.25], [D4, 1], [C4, 1], [F4, 1], [E4, 2],
    [C4, 0.75], [C4, 0.25], [D4, 1], [C4, 1], [G4, 1], [F4, 2],
    [C4, 0.75], [C4, 0.25], [C5, 1], [A4, 1], [F4, 1], [E4, 1], [D4, 1.5],
    [Bb4, 0.75], [Bb4, 0.25], [A4, 1], [F4, 1], [G4, 1], [F4, 2.2],
  ];

  let elapsed = 0;
  for (const [freq, beats] of sequence) {
    const dur = beats * beat;
    // Play one octave up as a soft music box bell + gentle warm fundamental
    playTone(ctx, freq * 2, elapsed, dur * 1.15, 0.045, 'sine');
    playTone(ctx, freq, elapsed, dur * 0.9, 0.025, 'triangle');
    elapsed += dur;
  }

  const endTimer = window.setTimeout(() => {
    stopBirthdayMelody();
  }, Math.ceil(elapsed * 1000) + 120);
  melodyTimers.push(endTimer);
}
