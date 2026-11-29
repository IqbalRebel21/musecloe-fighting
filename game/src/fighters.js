// fighters.js — who fights and what each move does.
//
// PYRE DUEL is an original two-player arena fighter. Two rivals meet on the
// broken ring of an old mountain shrine: BRAM, a broad ember brawler who
// fights with heavy fists and thrown fire, and SERA, a slim gale duellist
// whose blade work is fast and far-reaching. Nothing here copies a
// commercial game: the names, silhouettes, colours and moves are our own.
//
// Every move is data, so the engine (engine.js) never hard-codes a punch:
// each move names its startup frames, its active frames, its reach, its
// damage and how long the attacker must recover afterwards. Distinct reach
// and recovery is what makes the match-up learnable: the jab is fast but
// short, the kick is long but slow, and the special is a gamble that spends
// the whole meter.

/** Frames are 1/60s ticks. Damage is hit points out of 100. */
export const MOVE_LIST = {
  jab: {
    name: 'Jab',
    startup: 4, // ticks before the hitbox appears
    active: 3, // ticks the hitbox stays out
    recovery: 8, // ticks before the fighter can act again
    reach: 62, // hitbox length in pixels from the fighter's front
    damage: 6,
    knockback: 90, // pixels per second shoved into the victim
    hitstop: 3, // frozen ticks on a clean hit (feel)
    blockstun: 8, // ticks the blocker is stuck
    meterGain: 8, // meter gained on landing it
  },
  kick: {
    name: 'Round Kick',
    startup: 9,
    active: 4,
    recovery: 14,
    reach: 96,
    damage: 11,
    knockback: 210,
    hitstop: 5,
    blockstun: 12,
    meterGain: 12,
  },
  special: {
    name: 'Special',
    startup: 12,
    active: 6,
    recovery: 20,
    reach: 150,
    damage: 16,
    knockback: 320,
    hitstop: 7,
    blockstun: 16,
    meterGain: 0,
    meterCost: 50,
  },
};

/** The two fighters: silhouette, palette and the reach of their limbs. */
export const FIGHTERS = {
  bram: {
    id: 'bram',
    name: 'BRAM',
    title: 'the Ember Brawler',
    // Body: broad shoulders, horned helm, heavy boots.
    body: { color: '#e8632c', dark: '#8f2f10', light: '#ffb347', skin: '#f2c184' },
    accent: '#ffd23f', // ember glow
    width: 58, // body width in pixels
    height: 118, // standing height in pixels
    walkSpeed: 235, // pixels per second
    jumpSpeed: 640,
    // Bram's special is a thrown ember: a fireball that travels the ring.
    specialKind: 'fireball',
    specialSpeed: 520,
    taunt: 'Feel the forge!',
  },
  sera: {
    id: 'sera',
    name: 'SERA',
    title: 'the Gale Blade',
    // Body: slim, long scarf, curved blade.
    body: { color: '#2fb8a6', dark: '#0f5f56', light: '#8ef0dd', skin: '#f6d3a7' },
    accent: '#b8fff2', // gale shimmer
    width: 46,
    height: 122,
    walkSpeed: 265,
    jumpSpeed: 680,
    // Sera's special is a lunging slash: she dashes across the ring.
    specialKind: 'lunge',
    specialSpeed: 780,
    taunt: 'Wind cuts first.',
  },
};

/** Keyboard map: two players share one keyboard, one screen. */
export const CONTROLS = {
  p1: {
    left: 'KeyA',
    right: 'KeyD',
    jump: 'KeyW',
    block: 'KeyS',
    jab: 'KeyF',
    kick: 'KeyG',
    special: 'KeyH',
    label: 'P1  A/D gerak · W lompat · S blok · F pukul · G tendang · H jurus',
  },
  p2: {
    left: 'ArrowLeft',
    right: 'ArrowRight',
    jump: 'ArrowUp',
    block: 'ArrowDown',
    jab: 'KeyK',
    kick: 'KeyL',
    special: 'Semicolon',
    label: 'P2  ←/→ gerak · ↑ lompat · ↓ blok · K pukul · L tendang · ; jurus',
  },
};
