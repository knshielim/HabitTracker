/**
 * Delight layer: check-off sounds (synthesised with Web Audio — no audio assets),
 * confetti bursts and haptics. Everything respects user settings and reduced motion.
 */
let ctx: AudioContext | null = null;
function audio(): AudioContext | null {
  try {
    const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AC) return null;
    ctx ??= new AC();
    if (ctx.state === 'suspended') void ctx.resume();
    return ctx;
  } catch {
    return null;
  }
}

function tone(freq: number, start: number, dur: number, gain = 0.08, type: OscillatorType = 'sine') {
  const a = audio();
  if (!a) return;
  const o = a.createOscillator();
  const g = a.createGain();
  o.type = type;
  o.frequency.value = freq;
  const t0 = a.currentTime + start;
  g.gain.setValueAtTime(0, t0);
  g.gain.linearRampToValueAtTime(gain, t0 + 0.01);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  o.connect(g).connect(a.destination);
  o.start(t0);
  o.stop(t0 + dur + 0.02);
}

export const sounds = {
  check() {
    tone(660, 0, 0.12, 0.07, 'triangle');
    tone(990, 0.07, 0.18, 0.06, 'sine');
  },
  uncheck() {
    tone(440, 0, 0.1, 0.05, 'sine');
  },
  celebrate() {
    [523, 659, 784, 1047].forEach((f, i) => tone(f, i * 0.09, 0.3, 0.06, 'triangle'));
  },
  tick() {
    tone(1200, 0, 0.04, 0.03, 'square');
  },
};

export function prefersReducedMotion() {
  return typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
}

export async function confetti(kind: 'small' | 'big' = 'small', origin?: { x: number; y: number }) {
  if (prefersReducedMotion()) return;
  const { default: c } = await import('canvas-confetti');
  const colors = ['#7b6cff', '#22c55e', '#f59e0b', '#ec4899', '#0ea5e9'];
  if (kind === 'small') {
    void c({ particleCount: 40, spread: 60, startVelocity: 28, scalar: 0.8, ticks: 120, origin: origin ?? { y: 0.6 }, colors, disableForReducedMotion: true });
  } else {
    const end = Date.now() + 900;
    const frame = () => {
      void c({ particleCount: 6, angle: 60, spread: 70, origin: { x: 0 }, colors, disableForReducedMotion: true });
      void c({ particleCount: 6, angle: 120, spread: 70, origin: { x: 1 }, colors, disableForReducedMotion: true });
      if (Date.now() < end) requestAnimationFrame(frame);
    };
    frame();
  }
}

export function haptic(ms = 12) {
  try {
    navigator.vibrate?.(ms);
  } catch {
    /* unsupported */
  }
}
