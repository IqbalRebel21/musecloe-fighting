// engine.js — the fight itself: movement, hits, rounds and the timer.
//
// One match is a small state machine. A fighter is idle, walking, jumping,
// blocking, attacking (startup / active / recovery), stunned, or down. The
// engine steps in fixed 1/60s ticks so a frozen screenshot scene replays
// exactly the same way every time (shots.js relies on that).
//
// Feel lives here on purpose: a clean hit freezes both fighters for a few
// ticks (hitstop), shakes the camera, and throws sparks; a blocked hit
// chips a little health and pushes the blocker back; a round ends on K.O.
// or on the timer, and the first to two round wins takes the match.

import { CONTROLS, FIGHTERS, MOVE_LIST } from './fighters.js';

export const ARENA = {
  width: 1280,
  height: 800,
  groundY: 660, // the ring floor, in pixels from the top
  leftWall: 70,
  rightWall: 1210,
  gravity: 2100, // pixels per second squared
};

export const MATCH = {
  maxHealth: 100,
  roundTime: 60, // seconds on the clock
  roundsToWin: 2, // best of three
  chipDamage: 1, // health lost through a block
};

/** A fresh fighter standing on the ring, facing the other side. */
export function makeFighter(def, x, facing) {
  return {
    def,
    x,
    y: ARENA.groundY,
    vx: 0,
    vy: 0,
    facing, // 1 faces right, -1 faces left
    health: MATCH.maxHealth,
    meter: 0, // 0..100, a full bar pays for the special
    state: 'idle', // idle | walk | jump | block | attack | hurt | down | win
    stateTick: 0, // ticks spent in the current state
    move: null, // the MOVE_LIST entry being performed, if any
    moveTick: 0, // ticks since the move started
    hasHit: false, // this swing already landed, so it cannot hit twice
    roundsWon: 0,
    onGround: true,
    flash: 0, // ticks the body flashes white after being hit
    blockFlash: 0, // ticks the block shield shows
  };
}

/** A fresh match: Bram on the left, Sera on the right, round 1. */
export function makeMatch() {
  return {
    phase: 'intro', // intro | fight | roundEnd | matchEnd
    phaseTick: 0,
    round: 1,
    timer: MATCH.roundTime,
    timerTick: 0, // counts ticks so the clock falls once a second
    p1: makeFighter(FIGHTERS.bram, 380, 1),
    p2: makeFighter(FIGHTERS.sera, 900, -1),
    projectiles: [], // Bram's thrown embers, live on the ring
    sparks: [], // hit sparks and dust, drawn by render.js
    shake: 0, // camera shake strength, decays every tick
    hitstop: 0, // frozen ticks left; the world waits while it runs out
    winner: null, // the fighter who took the match, if any
    roundWinner: null,
    message: 'ROUND 1',
    messageSub: 'First to two rounds takes the duel',
    slowmo: 0, // ticks of slow motion after a K.O.
  };
}

/** The fighter's front edge, where a fist or boot actually reaches. */
export function frontEdge(f) {
  return f.x + (f.facing * f.def.width) / 2;
}

/** Is the fighter busy in a way that ignores new input? */
function isBusy(f) {
  return f.state === 'attack' || f.state === 'hurt' || f.state === 'down' || f.state === 'win';
}

/** Start a move, if the fighter can act and can pay for it. */
export function startMove(f, moveKey) {
  if (isBusy(f) || !f.onGround) return false;
  const move = MOVE_LIST[moveKey];
  if (!move) return false;
  if (moveKey === 'special') {
    if (f.meter < (move.meterCost ?? 0)) return false;
    f.meter -= move.meterCost ?? 0;
  }
  f.state = 'attack';
  f.stateTick = 0;
  f.move = move;
  f.moveTick = 0;
  f.hasHit = false;
  return true;
}

/** One attack's hitbox while it is active, or null when it is not. */
export function activeHitbox(f) {
  if (f.state !== 'attack' || !f.move) return null;
  if (f.moveTick < f.move.startup || f.moveTick >= f.move.startup + f.move.active) return null;
  const front = frontEdge(f);
  const reach = f.move.reach;
  return {
    x: f.facing === 1 ? front : front - reach,
    y: f.y - f.def.height + 18,
    w: reach,
    h: 74,
    move: f.move,
  };
}

/** The body box a hitbox must overlap to land. */
export function bodyBox(f) {
  return {
    x: f.x - f.def.width / 2,
    y: f.y - f.def.height,
    w: f.def.width,
    h: f.def.height,
  };
}

function boxesOverlap(a, b) {
  return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
}

/** Land one hitbox on its victim: damage, knockback, sparks, hitstop. */
function landHit(match, attacker, victim, box) {
  const move = box.move;
  const blocking = victim.state === 'block' && victim.onGround && victim.facing === -attacker.facing;
  if (blocking) {
    victim.health = Math.max(0, victim.health - MATCH.chipDamage);
    victim.vx = attacker.facing * 140;
    victim.blockFlash = 10;
    victim.meter = Math.min(100, victim.meter + 4);
    addSparks(match, victim.x - attacker.facing * 20, victim.y - 80, '#9fd8ff', 6);
    return 'blocked';
  }
  victim.health = Math.max(0, victim.health - move.damage);
  victim.vx = attacker.facing * move.knockback;
  victim.vy = -60;
  victim.onGround = false;
  victim.state = 'hurt';
  victim.stateTick = 0;
  victim.flash = 8;
  victim.meter = Math.min(100, victim.meter + 6);
  attacker.meter = Math.min(100, attacker.meter + move.meterGain);
  match.hitstop = Math.max(match.hitstop, move.hitstop);
  match.shake = Math.max(match.shake, move.damage >= 11 ? 9 : 5);
  addSparks(match, victim.x, victim.y - 80, attacker.def.accent, 14);
  addSparks(match, victim.x, victim.y - 40, '#ffffff', 6);
  return 'hit';
}

/** A thrown ember's box, for the projectile pass. */
function projectileBox(p) {
  return { x: p.x - 14, y: p.y - 14, w: 28, h: 28, move: MOVE_LIST.jab };
}

function addSparks(match, x, y, color, count) {
  for (let i = 0; i < count; i++) {
    const a = Math.random() * Math.PI * 2;
    const speed = 120 + Math.random() * 320;
    match.sparks.push({
      x, y,
      vx: Math.cos(a) * speed,
      vy: Math.sin(a) * speed - 60,
      life: 14 + Math.floor(Math.random() * 12),
      maxLife: 26,
      color,
      size: 2 + Math.random() * 4,
    });
  }
}

/** Step one fighter for one tick, given the keys held down this tick. */
function stepFighter(match, f, other, keys, controls) {
  f.stateTick++;
  if (f.flash > 0) f.flash--;
  if (f.blockFlash > 0) f.blockFlash--;

  // Down or celebrating: nothing to do but lie there or pose.
  if (f.state === 'down' || f.state === 'win') {
    f.vx *= 0.8;
    f.x += f.vx / 60;
    return;
  }

  // Always face the opponent while standing on the ring.
  if (f.onGround && f.state !== 'attack') f.facing = other.x >= f.x ? 1 : -1;

  if (f.state === 'hurt') {
    // Stagger: the fighter slides back, then recovers on landing.
    if (f.stateTick >= 16 && f.onGround) {
      f.state = 'idle';
      f.stateTick = 0;
    }
  } else if (f.state === 'attack' && f.move) {
    f.moveTick++;
    const total = f.move.startup + f.move.active + f.move.recovery;
    // Sera's special is a lunge: she flies forward while it is active.
    if (f.move === MOVE_LIST.special && f.def.specialKind === 'lunge' &&
        f.moveTick >= f.move.startup && f.moveTick < f.move.startup + f.move.active) {
      f.vx = f.facing * f.def.specialSpeed;
    } else if (f.moveTick < f.move.startup) {
      f.vx = 0;
    }
    if (f.moveTick >= total) {
      f.state = 'idle';
      f.stateTick = 0;
      f.move = null;
      f.vx = 0;
    }
  } else {
    // Free to act: walk, jump, block, or start a move.
    const left = keys.has(controls.left);
    const right = keys.has(controls.right);
    if (keys.has(controls.block) && f.onGround) {
      f.state = 'block';
      f.vx = 0;
    } else if (keys.has(controls.jump) && f.onGround) {
      f.vy = -f.def.jumpSpeed;
      f.onGround = false;
      f.state = 'jump';
    } else if (left !== right) {
      const dir = left ? -1 : 1;
      f.vx = dir * f.def.walkSpeed;
      f.state = 'walk';
      f.facing = dir;
    } else {
      f.vx = 0;
      f.state = 'idle';
    }
    if (keys.has(controls.jab)) startMove(f, 'jab');
    else if (keys.has(controls.kick)) startMove(f, 'kick');
    else if (keys.has(controls.special)) {
      if (startMove(f, 'special') && f.def.specialKind === 'fireball') {
        // Bram throws the ember the moment the special starts.
        match.projectiles.push({
          x: frontEdge(f) + f.facing * 16,
          y: f.y - 84,
          vx: f.facing * f.def.specialSpeed,
          owner: f,
          life: 90,
        });
        addSparks(match, frontEdge(f), f.y - 84, '#ffb347', 8);
      }
    }
  }

  // Gravity and the floor.
  if (!f.onGround) {
    f.vy += ARENA.gravity / 60;
    f.state = f.state === 'hurt' ? 'hurt' : 'jump';
  }
  f.x += f.vx / 60;
  f.y += f.vy / 60;
  if (f.y >= ARENA.groundY) {
    f.y = ARENA.groundY;
    f.vy = 0;
    f.onGround = true;
    if (f.state === 'jump') {
      f.state = 'idle';
      f.stateTick = 0;
      addSparks(match, f.x, ARENA.groundY, '#8a7a66', 5);
    }
  }
  // The ring walls hold both fighters in.
  f.x = Math.max(ARENA.leftWall + f.def.width / 2, Math.min(ARENA.rightWall - f.def.width / 2, f.x));
  // Fighters cannot walk through each other.
  const minGap = (f.def.width + other.def.width) / 2 + 4;
  if (Math.abs(f.x - other.x) < minGap && Math.abs(f.y - other.y) < 90) {
    f.x = other.x + (f.x < other.x ? -minGap : minGap);
  }
}

/** Resolve every live hitbox and projectile against its victim. */
function resolveHits(match) {
  for (const [attacker, victim] of [[match.p1, match.p2], [match.p2, match.p1]]) {
    if (victim.state === 'down' || victim.state === 'win') continue;
    const box = activeHitbox(attacker);
    if (box && !attacker.hasHit && boxesOverlap(box, bodyBox(victim))) {
      attacker.hasHit = true;
      landHit(match, attacker, victim, box);
    }
  }
  for (const p of match.projectiles) {
    const victim = p.owner === match.p1 ? match.p2 : match.p1;
    if (victim.state === 'down' || victim.state === 'win') continue;
    if (boxesOverlap(projectileBox(p), bodyBox(victim))) {
      p.life = 0;
      landHit(match, p.owner, victim, { move: { ...MOVE_LIST.jab, damage: 9, knockback: 180, hitstop: 4, blockstun: 10, meterGain: 0 } });
    }
  }
  match.projectiles = match.projectiles.filter((p) => p.life > 0);
}

/** End a round: count the win, or call it a draw on a double K.O. */
function endRound(match, winner) {
  match.phase = 'roundEnd';
  match.phaseTick = 0;
  match.roundWinner = winner;
  if (winner) {
    winner.roundsWon++;
    winner.state = 'win';
    winner.stateTick = 0;
    winner.vx = 0;
    const loser = winner === match.p1 ? match.p2 : match.p1;
    loser.state = 'down';
    loser.stateTick = 0;
    loser.vx = 0;
    match.message = winner.roundsWon >= MATCH.roundsToWin ? 'K.O. — MATCH!' : 'K.O.!';
    match.messageSub = winner.roundsWon >= MATCH.roundsToWin
      ? `${winner.def.name} takes the duel`
      : `${winner.def.name} takes round ${match.round}`;
    match.slowmo = 40;
  } else {
    match.message = 'DOUBLE K.O.';
    match.messageSub = 'Nobody takes the round';
    match.p1.state = 'down';
    match.p2.state = 'down';
  }
}

/** Step the whole match one tick. `keys` is the set of codes held down. */
export function stepMatch(match, keysP1, keysP2) {
  match.phaseTick++;
  if (match.shake > 0) match.shake *= 0.88;
  if (match.slowmo > 0) {
    match.slowmo--;
    return; // the K.O. hangs in the air a beat before the banner
  }
  if (match.hitstop > 0) {
    match.hitstop--;
    return; // frozen: the hit lands before the world moves again
  }

  // Sparks always drift, even between rounds.
  for (const s of match.sparks) {
    s.x += s.vx / 60;
    s.y += s.vy / 60;
    s.vy += 500 / 60;
    s.life--;
  }
  match.sparks = match.sparks.filter((s) => s.life > 0);
  for (const p of match.projectiles) {
    p.x += p.vx / 60;
    p.life--;
    if (Math.random() < 0.6) {
      match.sparks.push({ x: p.x, y: p.y, vx: (Math.random() - 0.5) * 60, vy: -40, life: 10, maxLife: 10, color: '#ffb347', size: 3 });
    }
  }

  if (match.phase === 'intro') {
    if (match.phaseTick === 1) {
      match.message = `ROUND ${match.round}`;
      match.messageSub = match.round === 1 ? 'First to two rounds takes the duel' : 'Fight!';
    }
    if (match.phaseTick > 75) {
      match.phase = 'fight';
      match.phaseTick = 0;
      match.message = 'FIGHT!';
      match.messageSub = '';
    }
    return;
  }

  if (match.phase === 'roundEnd') {
    if (match.phaseTick > 150) {
      if (match.roundWinner && match.roundWinner.roundsWon >= MATCH.roundsToWin) {
        match.phase = 'matchEnd';
        match.phaseTick = 0;
        match.winner = match.roundWinner;
        match.message = `${match.winner.def.name} WINS`;
        match.messageSub = 'Press Enter for a rematch';
      } else {
        // Next round: fresh health, same fighters, same ring.
        match.round++;
        for (const f of [match.p1, match.p2]) {
          f.health = MATCH.maxHealth;
          f.meter = Math.max(0, f.meter - 25);
          f.state = 'idle';
          f.stateTick = 0;
          f.move = null;
          f.vx = 0;
          f.vy = 0;
          f.y = ARENA.groundY;
          f.onGround = true;
        }
        match.p1.x = 380;
        match.p1.facing = 1;
        match.p2.x = 900;
        match.p2.facing = -1;
        match.projectiles = [];
        match.timer = MATCH.roundTime;
        match.timerTick = 0;
        match.phase = 'intro';
        match.phaseTick = 0;
      }
    }
    return;
  }

  if (match.phase === 'matchEnd') return; // waiting for Enter

  // The fight itself.
  match.timerTick++;
  if (match.timerTick >= 60) {
    match.timerTick = 0;
    match.timer = Math.max(0, match.timer - 1);
  }
  stepFighter(match, match.p1, match.p2, keysP1, CONTROLS.p1);
  stepFighter(match, match.p2, match.p1, keysP2, CONTROLS.p2);
  resolveHits(match);

  const p1Dead = match.p1.health <= 0;
  const p2Dead = match.p2.health <= 0;
  if (p1Dead || p2Dead || match.timer === 0) {
    if (p1Dead && p2Dead) endRound(match, null);
    else if (p2Dead || (match.timer === 0 && match.p1.health > match.p2.health)) endRound(match, match.p1);
    else if (p1Dead || (match.timer === 0 && match.p2.health > match.p1.health)) endRound(match, match.p2);
    else endRound(match, null); // timer, even health: nobody takes it
  }
}
