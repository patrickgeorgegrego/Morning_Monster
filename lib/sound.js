let ctx;
let muted = false;

export function setMuted(value) {
  muted = Boolean(value);
}

export function isMuted() {
  return muted;
}

export function unlockSound() {
  if (typeof window === 'undefined') return;
  ctx ||= new (window.AudioContext || window.webkitAudioContext)();
  if (ctx.state === 'suspended') ctx.resume();
}

function tone(freq, start, length, type = 'triangle', volume = 0.14, slideTo = null) {
  if (!ctx || muted) return;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  const t = ctx.currentTime + start;
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t + length);
  gain.gain.setValueAtTime(volume, t);
  gain.gain.exponentialRampToValueAtTime(0.001, t + length);
  osc.connect(gain).connect(ctx.destination);
  osc.start(t);
  osc.stop(t + length);
}

export const uiSound = () => tone(680, 0, 0.06, 'sine', 0.06, 920);
export const missSound = () => {
  tone(190, 0, 0.16, 'sawtooth', 0.12, 95);
  tone(130, 0.08, 0.2, 'triangle', 0.1, 70);
};
export const hitSound = () => {
  tone(320, 0, 0.08, 'sawtooth', 0.15, 110);
  [220, 160, 110].forEach((f, i) => tone(f, i * 0.07, 0.15, 'sawtooth', 0.12));
};
export const winSound = () => {
  [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => tone(f, i * 0.11, 0.35, 'triangle', 0.16));
  tone(1046.5, 0.44, 0.45, 'sine', 0.12);
};
export const alarmSound = () => {
  [880, 660, 988].forEach((f, i) => tone(f, i * 0.18, 0.17, 'square', 0.12));
};
