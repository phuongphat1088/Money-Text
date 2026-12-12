// Lightweight procedural UI sound effects using Web Audio API (0 bytes of audio assets)

const SFX_STORAGE_KEY = 'moneytext_pro_sfx_enabled';

let audioCtx: AudioContext | null = null;
let sfxEnabled = loadSfxPreference();
let lastTickAt = 0;

function loadSfxPreference(): boolean {
  try {
    const raw = window.localStorage.getItem(SFX_STORAGE_KEY);
    if (raw === '0' || raw === 'false') return false;
  } catch {
    // Ignore storage errors
  }
  return true;
}

export function isSfxEnabled(): boolean {
  return sfxEnabled;
}

export function setSfxEnabled(enabled: boolean): void {
  sfxEnabled = enabled;
  try {
    window.localStorage.setItem(SFX_STORAGE_KEY, enabled ? '1' : '0');
  } catch {
    // Ignore storage errors
  }
}

function getAudioContext(): AudioContext | null {
  if (!sfxEnabled || typeof window === 'undefined') return null;
  const Ctx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext })
      .webkitAudioContext;
  if (!Ctx) return null;

  if (!audioCtx) {
    audioCtx = new Ctx();
  }
  if (audioCtx.state === 'suspended') {
    void audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

function playTone(opts: {
  freqStart: number;
  freqEnd?: number;
  duration: number;
  gain: number;
  type?: OscillatorType;
  delay?: number;
}): void {
  const ctx = getAudioContext();
  if (!ctx) return;

  const now = ctx.currentTime + (opts.delay ?? 0);
  const osc = ctx.createOscillator();
  const amp = ctx.createGain();

  osc.type = opts.type ?? 'sine';
  osc.frequency.setValueAtTime(opts.freqStart, now);
  if (opts.freqEnd && opts.freqEnd !== opts.freqStart) {
    osc.frequency.exponentialRampToValueAtTime(
      Math.max(20, opts.freqEnd),
      now + opts.duration
    );
  }

  amp.gain.setValueAtTime(0.0001, now);
  amp.gain.linearRampToValueAtTime(opts.gain, now + Math.min(0.006, opts.duration * 0.25));
  amp.gain.exponentialRampToValueAtTime(0.0001, now + opts.duration);

  osc.connect(amp);
  amp.connect(ctx.destination);

  osc.start(now);
  osc.stop(now + opts.duration + 0.01);
}

/** Subtle tactile keystroke tick when typing numbers */
export function playKeyTick(): void {
  const nowMs = performance.now();
  if (nowMs - lastTickAt < 35) return;
  lastTickAt = nowMs;

  const jitter = 0.94 + Math.random() * 0.12;
  playTone({
    freqStart: 780 * jitter,
    freqEnd: 320 * jitter,
    duration: 0.022,
    gain: 0.035,
    type: 'triangle',
  });
}

/** Soft mechanical click when changing options, presets, or tabs */
export function playOptionClick(): void {
  playTone({
    freqStart: 540,
    freqEnd: 720,
    duration: 0.032,
    gain: 0.035,
    type: 'sine',
  });
}

/** Crisp two-note confirmation chime when copying result */
export function playCopySuccess(): void {
  playTone({
    freqStart: 659.25, // E5
    duration: 0.075,
    gain: 0.055,
    type: 'triangle',
    delay: 0,
  });
  playTone({
    freqStart: 987.77, // B5
    duration: 0.12,
    gain: 0.05,
    type: 'sine',
    delay: 0.055,
  });
}

/** Warm confirmation tone when saving or converting */
export function playSaveSuccess(): void {
  playTone({
    freqStart: 523.25, // C5
    duration: 0.065,
    gain: 0.045,
    type: 'sine',
    delay: 0,
  });
  playTone({
    freqStart: 783.99, // G5
    duration: 0.1,
    gain: 0.045,
    type: 'triangle',
    delay: 0.05,
  });
}

/** Gentle downward pop when clearing input or closing modal */
export function playClearPop(): void {
  playTone({
    freqStart: 380,
    freqEnd: 190,
    duration: 0.048,
    gain: 0.04,
    type: 'sine',
  });
}

/** Subtle upward pop when opening modal or toggling sound on */
export function playModalOpen(): void {
  playTone({
    freqStart: 420,
    freqEnd: 640,
    duration: 0.055,
    gain: 0.04,
    type: 'sine',
  });
}
