/**
 * Web Audio API synthesizer for cozy gingerbread village celesta chimes,
 * sugar-bell treat catches, and festive victory fanfare.
 */

type AudioContextConstructor = typeof AudioContext;

let sharedCtx: AudioContext | null = null;

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') {
    return null;
  }

  try {
    if (!sharedCtx) {
      const win = window as unknown as {
        AudioContext?: AudioContextConstructor;
        webkitAudioContext?: AudioContextConstructor;
      };
      const Ctor = win.AudioContext ?? win.webkitAudioContext;
      if (!Ctor) {
        return null;
      }
      sharedCtx = new Ctor();
    }

    const ctx = sharedCtx;
    if (ctx.state === 'suspended') {
      void ctx.resume().catch(() => {
        // Ignore resume errors when browser autoplay policy blocks audio
      });
    }

    return ctx;
  } catch {
    return null;
  }
}

interface BellNoteOptions {
  ctx: AudioContext;
  frequency: number;
  startTime: number;
  duration: number;
  volume: number;
  brightness?: number;
}

/**
 * Plays a single warm celesta / music-box note using layered sine & triangle
 * oscillators shaped through a gentle lowpass filter.
 */
function scheduleCelestaNote({
  ctx,
  frequency,
  startTime,
  duration,
  volume,
  brightness = 2800,
}: BellNoteOptions): void {
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.setValueAtTime(brightness, startTime);
  filter.frequency.exponentialRampToValueAtTime(
    Math.max(420, brightness * 0.38),
    startTime + duration
  );
  filter.connect(ctx.destination);

  // Fundamental pure sine tone for warm celesta body
  const fundamental = ctx.createOscillator();
  const fundGain = ctx.createGain();
  fundamental.type = 'sine';
  fundamental.frequency.setValueAtTime(frequency, startTime);

  fundGain.gain.setValueAtTime(0.0001, startTime);
  fundGain.gain.linearRampToValueAtTime(volume, startTime + 0.014);
  fundGain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);

  fundamental.connect(fundGain);
  fundGain.connect(filter);

  fundamental.start(startTime);
  fundamental.stop(startTime + duration + 0.03);

  // Soft octave overtone (triangle) for delicate music-box bell shimmer
  const harmonic = ctx.createOscillator();
  const harmGain = ctx.createGain();
  harmonic.type = 'triangle';
  harmonic.frequency.setValueAtTime(frequency * 2, startTime);

  harmGain.gain.setValueAtTime(0.0001, startTime);
  harmGain.gain.linearRampToValueAtTime(volume * 0.24, startTime + 0.01);
  harmGain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration * 0.55);

  harmonic.connect(harmGain);
  harmGain.connect(filter);

  harmonic.start(startTime);
  harmonic.stop(startTime + duration * 0.6 + 0.02);

  // Tiny high-sparkle chime attack
  const sparkle = ctx.createOscillator();
  const sparkleGain = ctx.createGain();
  sparkle.type = 'sine';
  sparkle.frequency.setValueAtTime(frequency * 3, startTime);

  sparkleGain.gain.setValueAtTime(0.0001, startTime);
  sparkleGain.gain.linearRampToValueAtTime(volume * 0.08, startTime + 0.008);
  sparkleGain.gain.exponentialRampToValueAtTime(0.0001, startTime + Math.min(0.18, duration * 0.28));

  sparkle.connect(sparkleGain);
  sparkleGain.connect(filter);

  sparkle.start(startTime);
  sparkle.stop(startTime + Math.min(0.22, duration * 0.32));
}

// Cozy C-major pentatonic pairs for the 5 village houses (chimeIndex 0..4)
const HOUSE_CHIMES: ReadonlyArray<{
  rise: readonly [number, number];
  hush: readonly [number, number];
}> = [
  { rise: [523.25, 783.99], hush: [523.25, 392.0] }, // 0: Bakery — C5 -> G5 / C5 -> G4
  { rise: [587.33, 880.0], hush: [587.33, 440.0] }, // 1: Cocoa Inn — D5 -> A5 / D5 -> A4
  { rise: [659.25, 1046.5], hush: [659.25, 523.25] }, // 2: Bell Tower — E5 -> C6 / E5 -> C5
  { rise: [783.99, 1174.66], hush: [783.99, 659.25] }, // 3: Candy Shop — G5 -> D6 / G5 -> E5
  { rise: [880.0, 1318.51], hush: [880.0, 783.99] }, // 4: Post Cottage — A5 -> E6 / A5 -> G5
];

/**
 * Plays a warm celesta chime for a village house.
 * Rising two-note interval when lighting up; soft descending hush when dimming.
 */
export function playHouseChime(
  chimeIndex: number,
  isLightingUp: boolean,
  muted: boolean
): void {
  if (muted) {
    return;
  }

  const ctx = getAudioContext();
  if (!ctx) {
    return;
  }

  try {
    const safeIndex = ((Math.floor(chimeIndex) % HOUSE_CHIMES.length) + HOUSE_CHIMES.length) % HOUSE_CHIMES.length;
    const notes = HOUSE_CHIMES[safeIndex];
    const now = ctx.currentTime + 0.01;

    if (isLightingUp) {
      scheduleCelestaNote({
        ctx,
        frequency: notes.rise[0],
        startTime: now,
        duration: 0.72,
        volume: 0.14,
        brightness: 3200,
      });
      scheduleCelestaNote({
        ctx,
        frequency: notes.rise[1],
        startTime: now + 0.11,
        duration: 0.95,
        volume: 0.15,
        brightness: 3800,
      });
    } else {
      scheduleCelestaNote({
        ctx,
        frequency: notes.hush[0],
        startTime: now,
        duration: 0.48,
        volume: 0.09,
        brightness: 1600,
      });
      scheduleCelestaNote({
        ctx,
        frequency: notes.hush[1],
        startTime: now + 0.11,
        duration: 0.62,
        volume: 0.08,
        brightness: 1300,
      });
    }
  } catch {
    // Never let Web Audio failures interrupt interaction
  }
}

// Ascending cozy pentatonic ladder for treat-catching combos
const COMBO_SCALE = [
  587.33, // D5
  659.25, // E5
  783.99, // G5
  880.0, // A5
  1046.5, // C6
  1174.66, // D6
  1318.51, // E6
  1567.98, // G6
  1760.0, // A6
  2093.0, // C7
];

/**
 * Bright, cozy sugar-bell sparkle chime that pitches gently upward with combo.
 */
export function playTreatCatchSound(combo: number, muted: boolean): void {
  if (muted) {
    return;
  }

  const ctx = getAudioContext();
  if (!ctx) {
    return;
  }

  try {
    const safeCombo = Math.max(0, Math.min(Math.floor(combo), COMBO_SCALE.length - 1));
    const baseFreq = COMBO_SCALE[safeCombo];
    const sparkleFreq = Math.min(baseFreq * 1.5, 2637.02); // Gentle fifth sparkle capped at E7
    const now = ctx.currentTime + 0.008;

    scheduleCelestaNote({
      ctx,
      frequency: baseFreq,
      startTime: now,
      duration: 0.42,
      volume: 0.12,
      brightness: 4200,
    });

    scheduleCelestaNote({
      ctx,
      frequency: sparkleFreq,
      startTime: now + 0.055,
      duration: 0.48,
      volume: 0.09,
      brightness: 5000,
    });
  } catch {
    // Ignore audio errors
  }
}

/**
 * Warm festive 5-note music-box arpeggio played when all 5 village houses glow.
 */
export function playVictoryFanfare(muted: boolean): void {
  if (muted) {
    return;
  }

  const ctx = getAudioContext();
  if (!ctx) {
    return;
  }

  try {
    const now = ctx.currentTime + 0.02;
    const arpeggio = [
      { freq: 523.25, offset: 0.0, duration: 0.85, vol: 0.13 }, // C5
      { freq: 659.25, offset: 0.11, duration: 0.88, vol: 0.13 }, // E5
      { freq: 783.99, offset: 0.22, duration: 0.92, vol: 0.14 }, // G5
      { freq: 987.77, offset: 0.34, duration: 0.96, vol: 0.13 }, // B5
      { freq: 1046.5, offset: 0.46, duration: 1.55, vol: 0.16 }, // C6
    ];

    // Soft warm bass pad note on C4 beneath the arpeggio
    scheduleCelestaNote({
      ctx,
      frequency: 261.63,
      startTime: now,
      duration: 1.85,
      volume: 0.08,
      brightness: 1200,
    });

    for (const note of arpeggio) {
      scheduleCelestaNote({
        ctx,
        frequency: note.freq,
        startTime: now + note.offset,
        duration: note.duration,
        volume: note.vol,
        brightness: 4000,
      });
    }

    // Extra soft golden shimmer bell on G6 at the finale
    scheduleCelestaNote({
      ctx,
      frequency: 1567.98,
      startTime: now + 0.56,
      duration: 1.25,
      volume: 0.075,
      brightness: 4800,
    });
  } catch {
    // Ignore audio errors
  }
}
