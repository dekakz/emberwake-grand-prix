// render-karts-effects.js — the eight distinct karts (colour, helmet, number, name),
// drift sparks in three tiers, boost flames, ember trail glow, shells, slicks, confetti.

import { emberGlow } from './ember-trail.js';

export function drawEmberTrail(ctx, state) {
  for (const e of state.trail.embers) {
    const glow = emberGlow(e, state.time);
    if (glow <= 0.02) continue;
    ctx.globalAlpha = glow * 0.55;
    ctx.fillStyle = '#ff6a1f';
    ctx.beginPath(); ctx.arc(e.x, e.y, 23, 0, 6.29); ctx.fill();
    ctx.globalAlpha = glow;
    ctx.fillStyle = '#ffb347';
    ctx.beginPath(); ctx.arc(e.x, e.y, 11, 0, 6.29); ctx.fill();
    ctx.fillStyle = '#fff3c9';
    ctx.beginPath(); ctx.arc(e.x, e.y, 3.6, 0, 6.29); ctx.fill();
  }
  ctx.globalAlpha = 1;
}

export function drawSlicksAndShells(ctx, state) {
  for (const s of state.slicks) {
    ctx.fillStyle = 'rgba(20,24,60,0.85)';
    ctx.beginPath(); ctx.ellipse(s.x, s.y, 24, 16, s.born, 0, 6.29); ctx.fill();
    ctx.fillStyle = 'rgba(120,160,255,0.5)';
    ctx.beginPath(); ctx.ellipse(s.x - 6, s.y - 4, 9, 5, s.born, 0, 6.29); ctx.fill();
  }
  for (const shell of state.shells) {
    ctx.save(); ctx.translate(shell.x, shell.y); ctx.rotate(shell.angle);
    ctx.fillStyle = 'rgba(255,120,40,0.45)';
    ctx.beginPath(); ctx.moveTo(-30, 0); ctx.lineTo(-8, -7); ctx.lineTo(-8, 7); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#ff5a3c'; ctx.beginPath(); ctx.arc(0, 0, 11, 0, 6.29); ctx.fill();
    ctx.fillStyle = '#ffe97a'; ctx.beginPath(); ctx.arc(3, -3, 4.5, 0, 6.29); ctx.fill();
    ctx.restore();
  }
}

export function drawKart(ctx, kart, state, showName) {
  ctx.save();
  ctx.translate(kart.x, kart.y);

  // Ground shadow first (unrotated offset reads as height).
  ctx.fillStyle = 'rgba(0,0,0,0.38)';
  ctx.beginPath(); ctx.ellipse(5, 8, 25, 15, kart.angle, 0, 6.29); ctx.fill();

  ctx.rotate(kart.angle);

  // Boost flames / star trail behind the exhausts.
  if (kart.boostTimer > 0 || kart.starTimer > 0) {
    const flick = 26 + Math.sin(state.time * 34 + kart.id) * 9;
    for (const side of [-8, 8]) {
      const g = ctx.createLinearGradient(-20, side, -20 - flick, side);
      g.addColorStop(0, kart.starTimer > 0 ? '#fff3c9' : '#ffe97a');
      g.addColorStop(0.45, '#ff8a2c'); g.addColorStop(1, 'rgba(255,60,20,0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.moveTo(-19, side - 5); ctx.lineTo(-20 - flick, side); ctx.lineTo(-19, side + 5);
      ctx.closePath(); ctx.fill();
    }
  }

  // Wheels.
  ctx.fillStyle = '#17171f';
  for (const [wx, wy] of [[13, -16], [13, 16], [-14, -16], [-14, 16]]) {
    ctx.beginPath(); ctx.roundRect(wx - 8, wy - 5, 16, 10, 4); ctx.fill();
    ctx.fillStyle = '#3d3d4d'; ctx.beginPath(); ctx.arc(wx, wy, 3, 0, 6.29); ctx.fill();
    ctx.fillStyle = '#17171f';
  }

  // Body: tapered nose, wide hips, spoiler.
  ctx.fillStyle = kart.colour;
  ctx.beginPath();
  ctx.moveTo(27, 0);
  ctx.quadraticCurveTo(24, -13, 8, -14);
  ctx.lineTo(-16, -15); ctx.quadraticCurveTo(-23, -8, -23, 0);
  ctx.quadraticCurveTo(-23, 8, -16, 15);
  ctx.lineTo(8, 14); ctx.quadraticCurveTo(24, 13, 27, 0);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(0,0,0,0.4)'; ctx.lineWidth = 1.6; ctx.stroke();
  // Racing stripe + nose highlight.
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  ctx.beginPath(); ctx.roundRect(6, -3.5, 19, 7, 3); ctx.fill();
  ctx.fillStyle = 'rgba(0,0,0,0.22)';
  ctx.beginPath(); ctx.roundRect(-23, -16, 7, 32, 3); ctx.fill(); // spoiler
  ctx.fillStyle = kart.colour;
  ctx.beginPath(); ctx.roundRect(-25, -17, 5, 34, 2); ctx.fill();

  // Cockpit and driver helmet with stripe.
  ctx.fillStyle = '#22222e';
  ctx.beginPath(); ctx.ellipse(-3, 0, 12, 10, 0, 0, 6.29); ctx.fill();
  ctx.fillStyle = kart.helmet;
  ctx.beginPath(); ctx.arc(-4, 0, 8.5, 0, 6.29); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  ctx.beginPath(); ctx.roundRect(-12, -2.2, 16, 4.4, 2); ctx.fill();
  ctx.fillStyle = '#1c2a3a'; // visor
  ctx.beginPath(); ctx.ellipse(1.5, 0, 4, 6, 0, -1.2, 1.2); ctx.fill();

  // Number roundel.
  ctx.fillStyle = '#f5f2e8'; ctx.beginPath(); ctx.arc(13, 0, 6.5, 0, 6.29); ctx.fill();
  ctx.fillStyle = '#1c1c26'; ctx.font = 'bold 10px system-ui, sans-serif';
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(String(kart.id + 1), 13, 0.5);

  // Drift sparks: blue, then orange, then violet as the charge climbs.
  if (kart.drifting) {
    const tier = kart.driftCharge > 1.05 ? '#c77dff' : kart.driftCharge > 0.55 ? '#ff9a2c' : '#4cc9f0';
    ctx.fillStyle = tier;
    for (let i = 0; i < 7; i++) {
      const a = Math.PI + (Math.sin(state.time * 40 + i * 2.4 + kart.id) * 0.7);
      const d = 20 + ((state.time * 130 + i * 17) % 26);
      ctx.globalAlpha = 1 - d / 55;
      ctx.beginPath(); ctx.arc(Math.cos(a) * d - 6, Math.sin(a) * d * 0.7, 2.6, 0, 6.29); ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  // Shield bubble / star halo / hit flash.
  if (kart.shieldTimer > 0) {
    ctx.strokeStyle = 'rgba(46,196,182,0.9)'; ctx.lineWidth = 3;
    ctx.fillStyle = 'rgba(46,196,182,0.16)';
    ctx.beginPath(); ctx.arc(0, 0, 31 + Math.sin(state.time * 5) * 2, 0, 6.29); ctx.fill(); ctx.stroke();
  }
  if (kart.starTimer > 0) {
    ctx.strokeStyle = 'rgba(255,233,122,0.95)'; ctx.lineWidth = 3.5;
    ctx.beginPath(); ctx.arc(0, 0, 33, state.time * 4, state.time * 4 + 4.4); ctx.stroke();
  }
  if (kart.flashTimer > 0) {
    ctx.fillStyle = 'rgba(255,255,255,0.55)';
    ctx.beginPath(); ctx.arc(0, 0, 27, 0, 6.29); ctx.fill();
  }
  ctx.restore();

  // Spin stars orbiting a spun kart — the hit reads instantly.
  if (kart.spinTimer > 0) {
    ctx.fillStyle = '#ffe97a'; ctx.font = 'bold 17px system-ui, sans-serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    for (let i = 0; i < 3; i++) {
      const a = state.time * 7 + i * 2.09;
      ctx.fillText('★', kart.x + Math.cos(a) * 24, kart.y - 22 + Math.sin(a) * 7);
    }
  }

  if (showName) {
    ctx.font = 'bold 12px system-ui, sans-serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    const w = ctx.measureText(kart.name).width + 12;
    ctx.fillStyle = kart.id === 0 ? 'rgba(122,44,10,0.88)' : 'rgba(10,10,22,0.72)';
    ctx.beginPath(); ctx.roundRect(kart.x - w / 2, kart.y - 46, w, 17, 8); ctx.fill();
    ctx.fillStyle = kart.id === 0 ? '#ffe97a' : '#f5f2e8';
    ctx.fillText(kart.name, kart.x, kart.y - 37);
  }
}

export function drawParticles(ctx, particles) {
  for (const p of particles) {
    ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
    ctx.fillStyle = p.colour;
    if (p.shape === 'rect') {
      ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.rot);
      ctx.fillRect(-p.size / 2, -p.size / 4, p.size, p.size / 2);
      ctx.restore();
    } else {
      ctx.beginPath(); ctx.arc(p.x, p.y, p.size, 0, 6.29); ctx.fill();
    }
  }
  ctx.globalAlpha = 1;
}
