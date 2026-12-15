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

export const coinSound = () => {
  tone(987.77, 0, 0.08, 'sine', 0.11);
  tone(1318.51, 0.07, 0.22, 'sine', 0.12);
};

export const critSound = () => {
  tone(440, 0, 0.07, 'sawtooth', 0.16, 180);
  tone(880, 0.04, 0.12, 'triangle', 0.15, 1480);
  tone(1174.66, 0.12, 0.22, 'sine', 0.14);
};

export const levelUpSound = () => {
  [523.25, 659.25, 783.99, 1046.5, 1318.5].forEach((f, i) =>
    tone(f, i * 0.09, 0.32, 'triangle', 0.15)
  );
};

export const achievementSound = () => {
  [659.25, 830.61, 987.77, 1318.51].forEach((f, i) =>
    tone(f, i * 0.08, 0.26, 'sine', 0.13)
  );
};

export const chestSound = () => {
  tone(392, 0, 0.12, 'triangle', 0.12, 587);
  tone(587.33, 0.12, 0.14, 'triangle', 0.13, 880);
  [783.99, 987.77, 1174.66, 1567.98].forEach((f, i) =>
    tone(f, 0.24 + i * 0.07, 0.3, 'sine', 0.12)
  );
};

export const buildSound = () => {
  tone(240, 0, 0.09, 'triangle', 0.14, 340);
  tone(480, 0.09, 0.16, 'sine', 0.12, 640);
};

export const petSound = () => {
  tone(740, 0, 0.08, 'sine', 0.1, 980);
  tone(980, 0.08, 0.12, 'sine', 0.09, 1180);
};
