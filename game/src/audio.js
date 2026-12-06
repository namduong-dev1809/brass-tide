// audio.js: all sound is synthesised with Web Audio, so the game ships no audio files.
let ac = null;
let master = null;

/** Create the audio context. Browsers only allow it after a click or key, so main.js calls this on first input. */
export function initAudio() {
  if (ac) return;
  try {
    ac = new (window.AudioContext || window.webkitAudioContext)();
    master = ac.createGain();
    master.gain.value = 0.35;
    master.connect(ac.destination);
  } catch {
    ac = null;
  }
}

function tone(freq, start, dur, { type = 'sine', gain = 0.3, glide = 0 } = {}) {
  if (!ac) return;
  const t0 = ac.currentTime + start;
  const osc = ac.createOscillator();
  const g = ac.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (glide) osc.frequency.exponentialRampToValueAtTime(freq * glide, t0 + dur);
  g.gain.setValueAtTime(0.0001, t0);
  g.gain.exponentialRampToValueAtTime(gain, t0 + 0.01);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(g).connect(master);
  osc.start(t0);
  osc.stop(t0 + dur + 0.05);
}

export function playFootstep() {
  tone(90 + Math.random() * 30, 0, 0.07, { type: 'triangle', gain: 0.18, glide: 0.6 });
}

export function playDialogueTick() {
  tone(520 + Math.random() * 80, 0, 0.04, { type: 'square', gain: 0.05 });
}

/** A brass bell: a fundamental plus inharmonic partials. `pitch` 1..3 picks the note, so levers sound distinct. */
export function playBrassChime(pitch = 1) {
  const base = [0, 196, 262, 233][pitch] ?? 220;
  [1, 2.01, 2.76, 4.1].forEach((m, i) => tone(base * m, 0, 1.8 - i * 0.3, { gain: 0.22 / (i + 1) }));
}

export function playPuzzleSolved() {
  [392, 494, 587, 784].forEach((f, i) => tone(f, i * 0.12, 0.9, { type: 'triangle', gain: 0.2 }));
  tone(98, 0.5, 2.4, { gain: 0.3 });
}
