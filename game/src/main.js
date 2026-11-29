// main.js — the game loop: keys in, ticks out, frames on the canvas.
//
// The loop runs on requestAnimationFrame with a fixed 1/60s accumulator,
// so the fight plays the same speed on any display. Two key sets are
// tracked — one per player — and each is handed to the engine every tick.
// Sounds fire on the transitions the loop can see: a move starting, a
// health bar dropping, a round ending. A `?shot=N` query freezes one of
// the four screenshot scenes instead of playing, and the match state is
// exposed as window.__game so a play-test can read it back.

import { CONTROLS } from './fighters.js';
import { makeMatch, stepMatch, MATCH } from './engine.js';
import { drawMatch } from './render.js';
import { ensureAudio, playSound, toggleMute } from './audio.js';
import { buildShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const params = new URLSearchParams(window.location.search);
const shotParam = params.get('shot');

const keysDown = new Set();
// A tap shorter than one frame still counts: keydown records the code
// here, the next tick merges it in and clears it, so a quick jab, jump
// or special can never fall between two frames.
const pressed = new Set();
const prevHealth = { p1: MATCH.maxHealth, p2: MATCH.maxHealth };
let lastPhase = 'intro';
let match;

if (shotParam) {
  // A frozen scene for the screenshots: render once, never advance.
  const n = Math.max(1, Math.min(4, parseInt(shotParam, 10) || 1));
  match = buildShot(n);
  drawMatch(ctx, match);
  window.__game = { match, shot: n };
} else {
  match = makeMatch();
  window.__game = { match, shot: null };
  startLoop();
}

/** The live loop: fixed ticks, then one frame. */
function startLoop() {
  let last = performance.now();
  let acc = 0;
  const STEP = 1000 / 60;

  function frame(now) {
    acc += Math.min(100, now - last);
    last = now;
    while (acc >= STEP) {
      acc -= STEP;
      tick();
    }
    drawMatch(ctx, match);
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}

/** One tick: read keys, step the match, play the sounds it earned. */
function tick() {
  const held = new Set([...keysDown, ...pressed]);
  pressed.clear();
  const keysP1 = new Set([...held].filter((c) => Object.values(CONTROLS.p1).includes(c)));
  const keysP2 = new Set([...held].filter((c) => Object.values(CONTROLS.p2).includes(c)));
  // Holding an attack key repeats the move once it recovers, as in an
  // arcade cabinet; the engine's own state machine gates the timing.
  stepMatch(match, keysP1, keysP2);

  // Sounds on what changed this tick.
  if (match.p1.health < prevHealth.p1 || match.p2.health < prevHealth.p2) {
    // A hit landed: a light crack, or the K.O. sting when it ends a round.
    playSound(match.p1.health <= 0 || match.p2.health <= 0 ? 'ko' : 'jab');
  }
  prevHealth.p1 = match.p1.health;
  prevHealth.p2 = match.p2.health;
  if (match.phase !== lastPhase) {
    if (match.phase === 'fight' && lastPhase === 'intro') playSound('bell');
    if (match.phase === 'roundEnd') playSound('ko');
    if (match.phase === 'matchEnd') playSound('win');
    lastPhase = match.phase;
  }
  if (match.phase === 'matchEnd' && keysDown.has('Enter')) {
    match = makeMatch();
    window.__game.match = match;
    prevHealth.p1 = MATCH.maxHealth;
    prevHealth.p2 = MATCH.maxHealth;
    lastPhase = 'intro';
  }
}

// ---- input: two players, one keyboard, plus a few helpers ----

window.addEventListener('keydown', (e) => {
  if (e.code === 'Enter' && match.phase === 'matchEnd') keysDown.add('Enter');
  if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Space'].includes(e.code)) {
    e.preventDefault(); // the page must not scroll while fighting
  }
  if (e.repeat) return;
  ensureAudio();
  keysDown.add(e.code);
  pressed.add(e.code);
  if (e.code === 'KeyM') {
    const muted = toggleMute();
    match.messageSub = muted ? 'Sound off (M to turn back on)' : '';
  }
});

window.addEventListener('keyup', (e) => {
  keysDown.delete(e.code);
  if (e.code === 'Enter') keysDown.delete('Enter');
});

// Clicking the canvas also wakes the audio, for mouse-only visitors.
canvas.addEventListener('pointerdown', ensureAudio);
