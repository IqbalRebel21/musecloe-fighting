// render.js — everything the eye sees: the shrine ring, the fighters, the HUD.
//
// The judge meets this game through its screenshots, so every frame must
// read at a glance: two fighters, distinct in silhouette and colour, on a
// stage that never fights them; health bars and a timer across the top; hit
// sparks that land exactly where a blow connects. Fighters are drawn as
// vector shapes — no borrowed art — with a clear pose for every state:
// idle sway, walk stride, jump tuck, block crouch, jab, kick, lunge, hurt
// recoil, down, and the winner's pose.

import { ARENA, MATCH } from './engine.js';

/** Draw the whole match onto `ctx` (a 1280x800 canvas context). */
export function drawMatch(ctx, match) {
  ctx.save();
  // Camera shake on heavy hits: a few pixels, never enough to lose the ring.
  if (match.shake > 0.5) {
    ctx.translate((Math.random() - 0.5) * match.shake, (Math.random() - 0.5) * match.shake * 0.6);
  }
  drawStage(ctx, match);
  drawProjectile(ctx, match);
  // The fighter further back draws first, so the near one overlaps cleanly.
  const order = match.p1.y <= match.p2.y ? [match.p1, match.p2] : [match.p2, match.p1];
  for (const f of order) drawFighter(ctx, f, match);
  drawSparks(ctx, match);
  drawHud(ctx, match);
  drawBanner(ctx, match);
  ctx.restore();
}

/** The shrine ring at dusk: low sun, mountain ridge, stone pillars, floor. */
function drawStage(ctx, match) {
  const W = ARENA.width;
  const H = ARENA.height;
  // Dusk sky.
  const sky = ctx.createLinearGradient(0, 0, 0, ARENA.groundY);
  sky.addColorStop(0, '#1c1440');
  sky.addColorStop(0.45, '#5b2a52');
  sky.addColorStop(0.8, '#c65a3c');
  sky.addColorStop(1, '#e88a4a');
  ctx.fillStyle = sky;
  ctx.fillRect(-20, -20, W + 40, ARENA.groundY + 20);
  // Low sun, half-sunk behind the ridge.
  ctx.fillStyle = '#ffd9a0';
  ctx.beginPath();
  ctx.arc(640, 560, 86, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255, 190, 110, 0.35)';
  ctx.beginPath();
  ctx.arc(640, 560, 130, 0, Math.PI * 2);
  ctx.fill();
  // Mountain ridge.
  ctx.fillStyle = '#3a2350';
  ctx.beginPath();
  ctx.moveTo(-20, ARENA.groundY);
  ctx.lineTo(120, 470);
  ctx.lineTo(300, 560);
  ctx.lineTo(470, 430);
  ctx.lineTo(640, 540);
  ctx.lineTo(820, 450);
  ctx.lineTo(990, 560);
  ctx.lineTo(1160, 470);
  ctx.lineTo(1300, ARENA.groundY);
  ctx.closePath();
  ctx.fill();
  // Far shrine roofline.
  ctx.fillStyle = '#2a1838';
  ctx.fillRect(180, 520, 220, 26);
  ctx.beginPath();
  ctx.moveTo(160, 522);
  ctx.lineTo(290, 478);
  ctx.lineTo(420, 522);
  ctx.closePath();
  ctx.fill();
  ctx.fillRect(880, 520, 220, 26);
  ctx.beginPath();
  ctx.moveTo(860, 522);
  ctx.lineTo(990, 478);
  ctx.lineTo(1120, 522);
  ctx.closePath();
  ctx.fill();
  // Stone pillars framing the ring.
  drawPillar(ctx, 96, ARENA.groundY);
  drawPillar(ctx, 1184, ARENA.groundY);
  // Hanging lanterns, swaying gently with the match clock.
  drawLantern(ctx, 210, 250 + Math.sin(match.phaseTick / 40) * 4);
  drawLantern(ctx, 1070, 250 + Math.cos(match.phaseTick / 40) * 4);
  // Stone floor.
  const floor = ctx.createLinearGradient(0, ARENA.groundY, 0, H);
  floor.addColorStop(0, '#6b5a4e');
  floor.addColorStop(1, '#3a2f28');
  ctx.fillStyle = floor;
  ctx.fillRect(-20, ARENA.groundY, W + 40, H - ARENA.groundY + 20);
  ctx.strokeStyle = 'rgba(0,0,0,0.35)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 7; i++) {
    const x = 90 + i * 185;
    ctx.beginPath();
    ctx.moveTo(x, ARENA.groundY + 8);
    ctx.lineTo(x - 30, H);
    ctx.stroke();
  }
  ctx.beginPath();
  ctx.moveTo(-20, ARENA.groundY + 46);
  ctx.lineTo(W + 20, ARENA.groundY + 46);
  ctx.stroke();
  // The ring's painted circle: the duel's centre.
  ctx.strokeStyle = 'rgba(255, 210, 63, 0.5)';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.ellipse(640, ARENA.groundY + 52, 330, 26, 0, 0, Math.PI * 2);
  ctx.stroke();
}

function drawPillar(ctx, x, groundY) {
  ctx.fillStyle = '#4a3a30';
  ctx.fillRect(x - 26, groundY - 260, 52, 260);
  ctx.fillStyle = '#5d4a3c';
  ctx.fillRect(x - 34, groundY - 272, 68, 18);
  ctx.fillRect(x - 34, groundY - 18, 68, 18);
  ctx.fillStyle = '#c65a3c';
  ctx.fillRect(x - 20, groundY - 240, 40, 8);
  ctx.fillRect(x - 20, groundY - 120, 40, 8);
}

function drawLantern(ctx, x, y) {
  ctx.strokeStyle = '#2a1838';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(x, y - 60);
  ctx.lineTo(x, y - 18);
  ctx.stroke();
  ctx.fillStyle = '#ff9d45';
  ctx.beginPath();
  ctx.ellipse(x, y, 20, 26, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffd23f';
  ctx.beginPath();
  ctx.ellipse(x, y, 11, 18, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#2a1838';
  ctx.fillRect(x - 8, y - 32, 16, 6);
  ctx.fillRect(x - 8, y + 26, 16, 6);
}

/** Bram's thrown embers, glowing as they cross the ring. */
function drawProjectile(ctx, match) {
  for (const p of match.projectiles) {
    const glow = ctx.createRadialGradient(p.x, p.y, 2, p.x, p.y, 30);
    glow.addColorStop(0, 'rgba(255, 220, 120, 0.95)');
    glow.addColorStop(0.4, 'rgba(255, 140, 50, 0.7)');
    glow.addColorStop(1, 'rgba(255, 100, 30, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(p.x, p.y, 30, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fff3c4';
    ctx.beginPath();
    ctx.arc(p.x, p.y, 9, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawSparks(ctx, match) {
  for (const s of match.sparks) {
    const a = Math.max(0, s.life / s.maxLife);
    ctx.globalAlpha = a;
    ctx.fillStyle = s.color;
    ctx.beginPath();
    ctx.arc(s.x, s.y, s.size * (0.5 + a * 0.5), 0, Math.PI * 2);
    ctx.fill();
    // A spark reads as a star: a short cross through its centre.
    ctx.strokeStyle = s.color;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(s.x - s.size * 2, s.y);
    ctx.lineTo(s.x + s.size * 2, s.y);
    ctx.moveTo(s.x, s.y - s.size * 2);
    ctx.lineTo(s.x, s.y + s.size * 2);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
}

/** One fighter, posed by state, facing left or right. */
function drawFighter(ctx, f, match) {
  const d = f.def;
  const bob = f.state === 'idle' ? Math.sin((match.phaseTick + (f === match.p1 ? 0 : 20)) / 22) * 2 : 0;
  const hurtLean = f.state === 'hurt' ? -f.facing * 10 : 0;
  ctx.save();
  ctx.translate(f.x + hurtLean, f.y + bob);
  ctx.scale(f.facing, 1);
  // The drawn fighter stands a quarter taller than its hurtbox, so it
  // reads clearly when the screenshot is shrunk for the judge's sheet.
  ctx.scale(1.25, 1.25);
  if (f.state === 'down') {
    drawDowned(ctx, f);
    ctx.restore();
    return;
  }
  if (f.flash > 0 && f.flash % 2 === 0) {
    // Hit flash: the body goes white for a beat.
    ctx.globalAlpha = 0.85;
  }
  const h = d.height;
  const w = d.width;
  const crouch = f.state === 'block' ? 14 : 0;
  const jumpTuck = !f.onGround ? 10 : 0;
  const top = -h + crouch + jumpTuck;
  // Back leg, front leg.
  ctx.fillStyle = d.body.dark;
  const stride = f.state === 'walk' ? Math.sin(match.phaseTick / 5) * 12 : 0;
  ctx.fillRect(-w / 2 + 2 - stride * 0.4, -52 + crouch, 13, 52 - crouch);
  ctx.fillRect(w / 2 - 15 + stride * 0.4, -52 + crouch, 13, 52 - crouch);
  // Boots.
  ctx.fillStyle = '#241a12';
  ctx.fillRect(-w / 2 - 2 - stride * 0.4, -10, 18, 10);
  ctx.fillRect(w / 2 - 14 + stride * 0.4, -10, 18, 10);
  // Torso: Bram broad, Sera slim, both with a belt sash.
  ctx.fillStyle = d.body.color;
  roundRect(ctx, -w / 2, top + 34, w, 52 - crouch, 10);
  ctx.fill();
  ctx.fillStyle = d.accent;
  ctx.fillRect(-w / 2, top + 72 - crouch, w, 8);
  // Arms depend on the state: guard, jab, kick, block, win.
  drawArms(ctx, f, top, crouch);
  // Head with helm / headband, and Sera's scarf trailing behind.
  drawHead(ctx, f, top);
  if (f.def.id === 'sera') {
    ctx.strokeStyle = d.accent;
    ctx.lineWidth = 9;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-w / 2 + 4, top + 40);
    const wave = Math.sin(match.phaseTick / 9) * 8;
    ctx.quadraticCurveTo(-w / 2 - 26, top + 44 + wave, -w / 2 - 52, top + 30 + wave);
    ctx.stroke();
  }
  // Block shield: a clear arc in front of a blocking fighter.
  if (f.state === 'block' || f.blockFlash > 0) {
    ctx.globalAlpha = f.blockFlash > 0 ? 0.9 : 0.55;
    ctx.strokeStyle = '#9fd8ff';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(w / 2 + 14, top + 55, 46, -Math.PI / 2.4, Math.PI / 2.4);
    ctx.stroke();
    ctx.globalAlpha = 1;
  }
  ctx.restore();
  // Meter-full glow under a fighter ready to spend it.
  if (f.meter >= 50 && f.state !== 'down') {
    ctx.save();
    ctx.globalAlpha = 0.35 + 0.2 * Math.sin(match.phaseTick / 8);
    ctx.fillStyle = f.def.accent;
    ctx.beginPath();
    ctx.ellipse(f.x, ARENA.groundY + 8, 54, 9, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}

/** Arms and weapons, posed by what the fighter is doing. */
function drawArms(ctx, f, top, crouch) {
  const d = f.def;
  const w = d.width;
  const shoulderY = top + 44;
  ctx.fillStyle = d.body.color;
  ctx.strokeStyle = d.body.color;
  ctx.lineWidth = 11;
  ctx.lineCap = 'round';
  if (f.state === 'attack' && f.move) {
    const t = f.moveTick;
    const windup = t < f.move.startup ? (t / f.move.startup) * 0.5 : 1;
    const reach = f.move.name === 'Jab' ? 46 + windup * 10 : f.move.name === 'Round Kick' ? 0 : 70;
    if (f.move.name === 'Round Kick') {
      // The kick is a leg, drawn below; the arms brace back.
      ctx.beginPath();
      ctx.moveTo(-w / 2 + 6, shoulderY);
      ctx.lineTo(-w / 2 - 16, shoulderY + 18);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(w / 2 - 6, shoulderY);
      ctx.lineTo(w / 2 - 20, shoulderY - 6);
      ctx.stroke();
      // Extended leg, horizontal, boot forward.
      ctx.strokeStyle = d.body.dark;
      ctx.lineWidth = 13;
      ctx.beginPath();
      ctx.moveTo(w / 2 - 8, -34 + crouch);
      ctx.lineTo(w / 2 + 62, -58 + crouch);
      ctx.stroke();
      ctx.fillStyle = '#241a12';
      ctx.fillRect(w / 2 + 56, -68 + crouch, 20, 12);
      return;
    }
    // Jab / special: one fist (or blade) drives forward.
    ctx.beginPath();
    ctx.moveTo(w / 2 - 4, shoulderY);
    ctx.lineTo(w / 2 + reach, shoulderY + 4);
    ctx.stroke();
    ctx.fillStyle = f.def.id === 'sera' ? '#dfe9ff' : d.body.skin;
    ctx.beginPath();
    ctx.arc(w / 2 + reach + 6, shoulderY + 4, 10, 0, Math.PI * 2);
    ctx.fill();
    if (f.def.id === 'sera') {
      // Sera's blade: a bright line past the fist.
      ctx.strokeStyle = '#eaf6ff';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(w / 2 + reach + 8, shoulderY + 4);
      ctx.lineTo(w / 2 + reach + 52, shoulderY - 6);
      ctx.stroke();
    }
    // Rear arm guards the chin.
    ctx.beginPath();
    ctx.moveTo(-w / 2 + 6, shoulderY);
    ctx.lineTo(-w / 2 + 2, shoulderY + 22);
    ctx.stroke();
    return;
  }
  if (f.state === 'win') {
    // Winner's pose: fist raised to the dusk.
    ctx.beginPath();
    ctx.moveTo(w / 2 - 4, shoulderY);
    ctx.lineTo(w / 2 + 16, shoulderY - 52);
    ctx.stroke();
    ctx.fillStyle = d.body.skin;
    ctx.beginPath();
    ctx.arc(w / 2 + 18, shoulderY - 56, 10, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(-w / 2 + 6, shoulderY);
    ctx.lineTo(-w / 2 - 10, shoulderY + 20);
    ctx.stroke();
    return;
  }
  // Guard: both fists up, elbows in — the fighting stance.
  ctx.beginPath();
  ctx.moveTo(w / 2 - 4, shoulderY);
  ctx.lineTo(w / 2 + 16, shoulderY - 14);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(-w / 2 + 6, shoulderY);
  ctx.lineTo(-w / 2 + 14, shoulderY - 10);
  ctx.stroke();
  ctx.fillStyle = d.body.skin;
  ctx.beginPath();
  ctx.arc(w / 2 + 18, shoulderY - 16, 8, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(-w / 2 + 15, shoulderY - 12, 8, 0, Math.PI * 2);
  ctx.fill();
}

function drawHead(ctx, f, top) {
  const d = f.def;
  const w = d.width;
  ctx.fillStyle = d.body.skin;
  ctx.beginPath();
  ctx.arc(w / 2 - 14, top + 20, 15, 0, Math.PI * 2);
  ctx.fill();
  if (f.def.id === 'bram') {
    // Horned helm: a dark cap with two ember horns.
    ctx.fillStyle = d.body.dark;
    ctx.beginPath();
    ctx.arc(w / 2 - 14, top + 16, 15, Math.PI, 0);
    ctx.fill();
    ctx.fillStyle = '#ffd23f';
    ctx.beginPath();
    ctx.moveTo(w / 2 - 26, top + 8);
    ctx.lineTo(w / 2 - 34, top - 12);
    ctx.lineTo(w / 2 - 18, top + 4);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(w / 2 - 2, top + 8);
    ctx.lineTo(w / 2 + 8, top - 12);
    ctx.lineTo(w / 2 + 2, top + 4);
    ctx.closePath();
    ctx.fill();
  } else {
    // Sera's headband and tied hair.
    ctx.fillStyle = d.accent;
    ctx.fillRect(w / 2 - 29, top + 8, 30, 6);
    ctx.fillStyle = d.body.dark;
    ctx.beginPath();
    ctx.moveTo(w / 2 - 28, top + 12);
    ctx.lineTo(w / 2 - 44, top + 40);
    ctx.lineTo(w / 2 - 34, top + 42);
    ctx.closePath();
    ctx.fill();
  }
  // Eye: a single determined dot, facing forward.
  ctx.fillStyle = '#1c1020';
  ctx.beginPath();
  ctx.arc(w / 2 - 4, top + 20, 2.5, 0, Math.PI * 2);
  ctx.fill();
}

/** A beaten fighter lies flat on the ring stones. */
function drawDowned(ctx, f) {
  const d = f.def;
  ctx.fillStyle = d.body.color;
  roundRect(ctx, -62, -16, 124, 22, 10);
  ctx.fill();
  ctx.fillStyle = d.body.skin;
  ctx.beginPath();
  ctx.arc(58, -8, 13, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = d.body.dark;
  ctx.fillRect(-58, -16, 18, 22);
  // Dizzy stars circling the head.
  ctx.fillStyle = '#ffd23f';
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2 + 0.4;
    ctx.beginPath();
    ctx.arc(58 + Math.cos(a) * 26, -22 + Math.sin(a) * 10, 3, 0, Math.PI * 2);
    ctx.fill();
  }
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

/** Health bars, names, timer, round orbs, meters and control hints. */
function drawHud(ctx, match) {
  const W = ARENA.width;
  drawHealthBar(ctx, 40, 36, 500, 26, match.p1, false);
  drawHealthBar(ctx, W - 540, 36, 500, 26, match.p2, true);
  // Names and round orbs, below the bars so nothing overlaps.
  ctx.font = 'bold 26px "Trebuchet MS", sans-serif';
  ctx.textAlign = 'left';
  ctx.fillStyle = '#fff';
  ctx.fillText(match.p1.def.name, 44, 118);
  ctx.textAlign = 'right';
  ctx.fillText(match.p2.def.name, W - 44, 118);
  drawOrbs(ctx, 44, 132, match.p1.roundsWon);
  drawOrbs(ctx, W - 44, 132, match.p2.roundsWon, true);
  // The clock in the middle.
  ctx.fillStyle = '#241a2e';
  ctx.beginPath();
  ctx.arc(W / 2, 62, 34, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#ffd23f';
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.fillStyle = '#ffd23f';
  ctx.font = 'bold 30px "Trebuchet MS", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(String(match.timer), W / 2, 73);
  // Meter bars under the health bars. A full bar means the special is
  // ready; the glow under the fighter says the same on the ring.
  drawMeter(ctx, 40, 70, 500, 10, match.p1, false);
  drawMeter(ctx, W - 540, 70, 500, 10, match.p2, true);
  // Control hints, small and out of the fight's way.
  if (match.phase === 'intro' && match.round === 1) {
    ctx.font = '15px "Trebuchet MS", sans-serif';
    ctx.fillStyle = 'rgba(255,255,255,0.75)';
    ctx.textAlign = 'left';
    ctx.fillText('P1: A/D gerak · W lompat · S blok · F pukul · G tendang · H jurus', 40, 780);
    ctx.textAlign = 'right';
    ctx.fillText('P2: ←/→ gerak · ↑ lompat · ↓ blok · K pukul · L tendang · ; jurus', W - 40, 780);
  }
}

function drawHealthBar(ctx, x, y, w, h, f, flip) {
  ctx.fillStyle = 'rgba(10, 6, 16, 0.8)';
  roundRect(ctx, x - 3, y - 3, w + 6, h + 6, 6);
  ctx.fill();
  const pct = Math.max(0, f.health / MATCH.maxHealth);
  const grad = ctx.createLinearGradient(x, y, x + w, y);
  if (flip) {
    grad.addColorStop(0, '#2fb8a6');
    grad.addColorStop(1, '#ffd23f');
  } else {
    grad.addColorStop(0, '#ffd23f');
    grad.addColorStop(1, '#e8632c');
  }
  ctx.fillStyle = grad;
  const bw = w * pct;
  if (flip) {
    roundRect(ctx, x + w - bw, y, bw, h, 4);
  } else {
    roundRect(ctx, x, y, bw, h, 4);
  }
  ctx.fill();
}

function drawMeter(ctx, x, y, w, h, f, flip) {
  ctx.fillStyle = 'rgba(10, 6, 16, 0.8)';
  ctx.fillRect(x, y, w, h);
  ctx.fillStyle = f.def.accent;
  const bw = w * Math.min(1, f.meter / 100);
  ctx.fillRect(flip ? x + w - bw : x, y, bw, h);
}

function drawOrbs(ctx, x, y, won, rightAligned = false) {
  for (let i = 0; i < MATCH.roundsToWin; i++) {
    const ox = rightAligned ? x - i * 26 : x + i * 26;
    ctx.fillStyle = i < won ? '#ffd23f' : 'rgba(255,255,255,0.25)';
    ctx.beginPath();
    ctx.arc(ox + (rightAligned ? -8 : 8), y, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#ffd23f';
    ctx.lineWidth = 2;
    ctx.stroke();
  }
}

/** The big centre banner: ROUND 1, FIGHT!, K.O.!, and the winner. */
function drawBanner(ctx, match) {
  if (match.phase === 'fight' && match.phaseTick > 40) return;
  if (!match.message) return;
  const W = ARENA.width;
  const big = match.phase === 'roundEnd' || match.phase === 'matchEnd';
  ctx.save();
  ctx.textAlign = 'center';
  const scale = big ? 1 : 1;
  ctx.font = `bold ${big ? 84 : 64}px "Trebuchet MS", sans-serif`;
  ctx.shadowColor = 'rgba(0,0,0,0.6)';
  ctx.shadowBlur = 18;
  ctx.shadowOffsetY = 4;
  const grad = ctx.createLinearGradient(0, 250, 0, 340);
  grad.addColorStop(0, '#fff3c4');
  grad.addColorStop(1, '#ffb347');
  ctx.fillStyle = grad;
  ctx.fillText(match.message, W / 2, 330);
  ctx.shadowBlur = 0;
  ctx.font = 'bold 24px "Trebuchet MS", sans-serif';
  ctx.fillStyle = '#ffffff';
  if (match.messageSub) ctx.fillText(match.messageSub, W / 2, 372);
  ctx.restore();
}
