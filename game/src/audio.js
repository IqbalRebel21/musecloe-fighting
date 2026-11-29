// audio.js — every sound is synthesized live with WebAudio, no files.
//
// A thud for a jab, a heavier crack for a kick, a whoosh for the special,
// a bell for the round, and a low sting for the K.O. Nothing is loaded
// from disk: the game makes its own noise, so the entry stays fully offline.

let audioCtx = null;
let muted = false;

/** Create the context on the first user gesture (browsers demand one). */
export function ensureAudio() {
  if (audioCtx) {
    if (audioCtx.state === 'suspended') void audioCtx.resume();
    return;
  }
  try {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    audioCtx = new AC();
  } catch {
    audioCtx = null;
  }
}

export function toggleMute() {
  muted = !muted;
  return muted;
}

/** A short burst of filtered noise: the body of a hit. */
function noiseBurst(when, duration, filterFreq, gainValue) {
  if (!audioCtx || muted) return;
  const len = Math.max(1, Math.floor(audioCtx.sampleRate * duration));
  const buffer = audioCtx.createBuffer(1, len, audioCtx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = audioCtx.createBufferSource();
  src.buffer = buffer;
  const filter = audioCtx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = filterFreq;
  const gain = audioCtx.createGain();
  gain.gain.setValueAtTime(gainValue, when);
  gain.gain.exponentialRampToValueAtTime(0.001, when + duration);
  src.connect(filter);
  filter.connect(gain);
  gain.connect(audioCtx.destination);
  src.start(when);
}

/** A pitched tone that slides: whooshes, bells, the K.O. sting. */
function tone(when, fromFreq, toFreq, duration, type, gainValue) {
  if (!audioCtx || muted) return;
  const osc = audioCtx.createOscillator();
  osc.type = type;
  osc.frequency.setValueAtTime(fromFreq, when);
  osc.frequency.exponentialRampToValueAtTime(Math.max(20, toFreq), when + duration);
  const gain = audioCtx.createGain();
  gain.gain.setValueAtTime(gainValue, when);
  gain.gain.exponentialRampToValueAtTime(0.001, when + duration);
  osc.connect(gain);
  gain.connect(audioCtx.destination);
  osc.start(when);
  osc.stop(when + duration + 0.02);
}

/** The sound for one named game event. */
export function playSound(name) {
  if (!audioCtx || muted) return;
  const now = audioCtx.currentTime;
  switch (name) {
    case 'jab':
      noiseBurst(now, 0.07, 1800, 0.5);
      tone(now, 220, 90, 0.07, 'sine', 0.4);
      break;
    case 'kick':
      noiseBurst(now, 0.12, 900, 0.7);
      tone(now, 160, 55, 0.12, 'sine', 0.6);
      break;
    case 'special':
      tone(now, 300, 1200, 0.22, 'sawtooth', 0.25);
      noiseBurst(now, 0.22, 3200, 0.4);
      break;
    case 'block':
      tone(now, 900, 700, 0.06, 'square', 0.18);
      noiseBurst(now, 0.05, 4000, 0.25);
      break;
    case 'jump':
      tone(now, 280, 520, 0.1, 'sine', 0.12);
      break;
    case 'bell':
      tone(now, 880, 880, 0.5, 'sine', 0.3);
      tone(now, 1320, 1320, 0.4, 'sine', 0.18);
      break;
    case 'ko':
      tone(now, 320, 60, 0.7, 'sawtooth', 0.4);
      noiseBurst(now, 0.5, 500, 0.5);
      tone(now + 0.15, 660, 660, 0.4, 'sine', 0.25);
      break;
    case 'win':
      tone(now, 523, 523, 0.18, 'triangle', 0.3);
      tone(now + 0.18, 659, 659, 0.18, 'triangle', 0.3);
      tone(now + 0.36, 784, 784, 0.4, 'triangle', 0.35);
      break;
    default:
      break;
  }
}
