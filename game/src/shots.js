// shots.js — the four frozen scenes the screenshots are taken from.
//
// Each shot is a real render of the game's own code: the shot builder puts
// a live match into a fixed state (positions, health, a move mid-swing, a
// projectile in flight), steps it a set number of ticks so the physics
// settles exactly, and hands it back. Open game/index.html?shot=N in a
// desktop browser and the scene freezes at that fixed step — the same pixels
// every time, so the cover and the other screenshots are reproducible.
//
//   1 — the cover: both fighters mid-exchange, Bram's ember flying.
//   2 — Sera's round kick landing, sparks flying, Bram's health low.
//   3 — Bram's special: the ember leaves his fist as Sera blocks.
//   4 — the K.O.: Bram down, Sera's fist raised, the banner up.

import { ARENA, makeMatch, startMove, stepMatch } from './engine.js';

/** Step a match forward `ticks` times, holding `keysP1`/`keysP2` down. */
function settle(match, ticks, keysP1 = new Set(), keysP2 = new Set()) {
  for (let i = 0; i < ticks; i++) stepMatch(match, keysP1, keysP2);
  return match;
}

/** Build shot N (1-4) and return its frozen match. */
export function buildShot(n) {
  const match = makeMatch();
  match.phase = 'fight';
  match.phaseTick = 50;
  match.message = '';
  match.messageSub = '';
  if (n === 1) {
    // The cover: mid-exchange at centre ring, ember in the air.
    match.p1.x = 560;
    match.p1.facing = 1;
    match.p2.x = 720;
    match.p2.facing = -1;
    match.p1.health = 82;
    match.p2.health = 74;
    match.p1.meter = 62;
    match.p2.meter = 45;
    match.timer = 47;
    startMove(match.p1, 'special');
    match.projectiles.push({
      x: 640,
      y: match.p1.y - 84,
      vx: 520,
      owner: match.p1,
      life: 90,
    });
    settle(match, 6);
    startMove(match.p2, 'jab');
    settle(match, 3);
    // A fresh ember mid-flight for the cover: the first one already
    // connected, this one is still crossing the ring.
    match.projectiles.push({
      x: 640,
      y: match.p1.y - 84,
      vx: 520,
      owner: match.p1,
      life: 90,
    });
  } else if (n === 2) {
    // Sera's round kick connects: sparks, shake, Bram reeling.
    match.p1.x = 620;
    match.p1.facing = 1;
    match.p1.health = 24;
    match.p1.meter = 30;
    match.p2.x = 540;
    match.p2.facing = 1;
    match.p2.health = 68;
    match.p2.meter = 80;
    match.timer = 32;
    match.round = 2;
    match.p1.roundsWon = 0;
    match.p2.roundsWon = 1;
    startMove(match.p2, 'kick');
    settle(match, 12);
    // The kick lands on this tick: freeze right at the impact.
    match.p1.flash = 8;
    match.shake = 8;
  } else if (n === 3) {
    // Bram's special against Sera's block: shield arc and embers.
    match.p1.x = 480;
    match.p1.facing = 1;
    match.p1.health = 55;
    match.p1.meter = 100;
    match.p2.x = 700;
    match.p2.facing = -1;
    match.p2.health = 61;
    match.p2.meter = 58;
    match.p2.state = 'block';
    match.p2.blockFlash = 10;
    match.timer = 41;
    startMove(match.p1, 'special');
    match.projectiles.push({
      x: 600,
      y: match.p1.y - 84,
      vx: 520,
      owner: match.p1,
      life: 90,
    });
    // Hold Sera's block down so the ember chips her guard, not her body.
    settle(match, 14, new Set(), new Set(['ArrowDown']));
    // A second ember still in flight, about to meet the guard.
    match.projectiles.push({
      x: 620,
      y: match.p1.y - 84,
      vx: 520,
      owner: match.p1,
      life: 90,
    });
  } else {
    // The K.O.: round 2 decided, Bram down, Sera celebrating.
    match.round = 2;
    match.p2.roundsWon = 1;
    match.p1.x = 560;
    match.p1.facing = 1;
    match.p1.health = 0;
    match.p1.state = 'down';
    match.p1.y = ARENA.groundY;
    match.p2.x = 700;
    match.p2.facing = -1;
    match.p2.health = 43;
    match.p2.state = 'win';
    match.p2.meter = 20;
    match.phase = 'roundEnd';
    match.phaseTick = 60;
    match.roundWinner = match.p2;
    match.message = 'K.O. — MATCH!';
    match.messageSub = 'SERA takes the duel';
    match.timer = 18;
  }
  return match;
}
