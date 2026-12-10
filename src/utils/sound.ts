let audioCtx: AudioContext | null = null;

function getCtx(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  if (!audioCtx) {
    const AudioContextClass =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (AudioContextClass) {
      audioCtx = new AudioContextClass();
    }
  }
  if (audioCtx && audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

function playTone(
  freq: number,
  duration: number,
  type: OscillatorType = 'sine',
  gainPeak = 0.08,
  delay = 0
) {
  const ctx = getCtx();
  if (!ctx) return;
  const start = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, start);
  gain.gain.setValueAtTime(0.0001, start);
  gain.gain.exponentialRampToValueAtTime(gainPeak, start + 0.015);
  gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(start);
  osc.stop(start + duration + 0.02);
}

export function playSound(
  kind: 'correct' | 'wrong' | 'flip' | 'complete' | 'click',
  enabled: boolean
) {
  if (!enabled) return;
  try {
    if (kind === 'correct') {
      playTone(587.33, 0.12, 'triangle', 0.09, 0);
      playTone(880, 0.2, 'triangle', 0.09, 0.09);
    } else if (kind === 'wrong') {
      playTone(220, 0.16, 'sawtooth', 0.05, 0);
      playTone(175, 0.22, 'sawtooth', 0.05, 0.1);
    } else if (kind === 'flip') {
      playTone(420, 0.06, 'sine', 0.04, 0);
    } else if (kind === 'click') {
      playTone(520, 0.04, 'sine', 0.03, 0);
    } else if (kind === 'complete') {
      playTone(523.25, 0.14, 'triangle', 0.09, 0);
      playTone(659.25, 0.14, 'triangle', 0.09, 0.1);
      playTone(783.99, 0.14, 'triangle', 0.09, 0.2);
      playTone(1046.5, 0.35, 'triangle', 0.11, 0.3);
    }
  } catch {
    // Ignore audio errors on restricted devices
  }
}
