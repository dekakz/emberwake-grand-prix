// kart-physics-drift.js — arcade kart feel: drift with intent (hold Space through a corner,
// sparks climb blue -> orange -> violet), release for a boost, and lay ember fire while sliding.

import { locateOnTrack, distanceToShortcut } from './racing-line-checkpoints.js';
import { layEmberWhileDrifting, crossEmberTrail } from './ember-trail.js';
import { spinKartExactlyOnce } from './items-comeback.js';

export const TOP_SPEED = 335;
export const BOOST_SPEED = 470;

export function createKart(id, racer, slot) {
  return {
    id, name: racer.name, colour: racer.colour, helmet: racer.helmet, skill: racer.skill,
    x: slot.x, y: slot.y, angle: slot.angle, vx: 0, vy: 0, speed: 0,
    sampleIndex: null, progressSamples: null, distanceToLine: 0, lateral: 0,
    lap: 1, position: id + 1, finished: false, finishTime: null, lapStart: 0, bestLap: null,
    item: null, itemFlash: 0, driftDir: 0, driftCharge: 0, drifting: false,
    boostTimer: 0, spinTimer: 0, spinCause: '', shieldTimer: 0, starTimer: 0,
    slowTimer: 0, magnetTimer: 0, flashTimer: 0, offTrack: false, lastEmberAt: null,
    lastEmberBoostAt: -9, aiItemTimer: 2 + Math.random() * 4, wobble: Math.random() * 6.28,
  };
}

function angleDelta(a, b) {
  let d = a - b;
  while (d > Math.PI) d -= Math.PI * 2;
  while (d < -Math.PI) d += Math.PI * 2;
  return d;
}

// control: {throttle -1..1, steer -1..1, drift bool}
export function stepKart(state, kart, control, dt) {
  const now = state.time;
  for (const key of ['boostTimer', 'shieldTimer', 'starTimer', 'slowTimer', 'magnetTimer', 'flashTimer', 'itemFlash'])
    kart[key] = Math.max(0, kart[key] - dt);

  if (kart.spinTimer > 0) {
    kart.spinTimer -= dt;
    kart.angle += dt * 11;
    kart.vx *= Math.pow(0.12, dt); kart.vy *= Math.pow(0.12, dt);
    kart.x += kart.vx * dt; kart.y += kart.vy * dt;
    kart.speed = Math.hypot(kart.vx, kart.vy);
    kart.drifting = false; kart.driftCharge = 0;
    locateOnTrack(state.line, kart);
    return;
  }

  locateOnTrack(state.line, kart);
  const onShortcut = distanceToShortcut(state.chord, kart.x, kart.y) < 46;
  kart.offTrack = kart.distanceToLine > state.track.width / 2 && !onShortcut;

  const boosting = kart.boostTimer > 0 || kart.starTimer > 0;
  let top = boosting ? BOOST_SPEED : TOP_SPEED * kart.skill;
  if (kart.offTrack && !boosting) top *= 0.52;               // rough ground bites
  if (kart.slowTimer > 0) top *= 0.62;                        // magnet bell drag
  if (kart.magnetTimer > 0) top *= 1.22;                      // ...and its pull

  const forward = Math.cos(kart.angle) * kart.vx + Math.sin(kart.angle) * kart.vy;
  kart.speed = forward;

  // Drift: starts only with steering intent at speed, charges through the slide.
  const wantDrift = control.drift && Math.abs(control.steer) > 0.25 && forward > 150;
  if (wantDrift && !kart.drifting) { kart.drifting = true; kart.driftDir = Math.sign(control.steer); kart.driftCharge = 0; }
  if (kart.drifting) {
    if (!control.drift || forward < 90) {
      // Release: charged drift pays out as boost, tiered by spark colour reached.
      if (kart.driftCharge > 0.55) kart.boostTimer = Math.max(kart.boostTimer, 0.55 + kart.driftCharge * 0.75);
      kart.drifting = false; kart.driftCharge = 0; kart.driftDir = 0;
    } else {
      kart.driftCharge = Math.min(1.6, kart.driftCharge + dt * 0.85);
      layEmberWhileDrifting(state.trail, kart, now); // the fire paints the racing line
    }
  }

  const steerRate = kart.drifting ? 2.55 : 2.05;
  const gripSteer = control.steer * steerRate * Math.min(1, Math.abs(forward) / 130) * (forward < 0 ? -1 : 1);
  kart.angle += (kart.drifting ? kart.driftDir * 1.55 + gripSteer * 0.55 : gripSteer) * dt;

  const accel = control.throttle > 0 ? 300 : control.throttle < 0 ? (forward > 20 ? -420 : -190) : 0;
  let vx = kart.vx + Math.cos(kart.angle) * accel * dt;
  let vy = kart.vy + Math.sin(kart.angle) * accel * dt;

  // Grip: kill lateral slide unless drifting (then keep some, that is the slide).
  const fx = Math.cos(kart.angle), fy = Math.sin(kart.angle);
  const fwd = fx * vx + fy * vy;
  const latX = vx - fx * fwd, latY = vy - fy * fwd;
  const grip = Math.pow(kart.drifting ? 0.55 : 0.0001, dt);
  vx = fx * fwd + latX * grip;
  vy = fy * fwd + latY * grip;

  // Drag toward top speed; boost holds its speed hard.
  const drag = boosting ? 0.25 : 0.85;
  const sp = Math.hypot(vx, vy);
  if (sp > top) { const k = Math.max(top, sp - drag * 260 * dt) / sp; vx *= k; vy *= k; }
  else if (control.throttle === 0) { vx *= Math.pow(0.4, dt); vy *= Math.pow(0.4, dt); }

  kart.vx = vx; kart.vy = vy;
  kart.x += vx * dt; kart.y += vy * dt;
  kart.speed = Math.cos(kart.angle) * vx + Math.sin(kart.angle) * vy;

  // Ember trail consequences: own fire boosts, rival fire spins exactly once.
  const crossed = crossEmberTrail(state.trail, kart, now);
  if (crossed === 'boost') {
    kart.boostTimer = Math.max(kart.boostTimer, 0.9);
    kart.lastEmberBoostAt = now;
    if (kart.id === 0) state.events.push({ type: 'emberBoost', kart });
  } else if (crossed === 'spin') {
    if (spinKartExactlyOnce(kart, 'ember trail')) state.events.push({ type: 'spin', kart, cause: 'ember trail' });
  }
}

export function bumpKartsApart(karts) {
  for (let i = 0; i < karts.length; i++) for (let j = i + 1; j < karts.length; j++) {
    const a = karts[i], b = karts[j];
    const dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy);
    if (d > 0.01 && d < 34) {
      const push = (34 - d) / 2, ux = dx / d, uy = dy / d;
      a.x -= ux * push; a.y -= uy * push; b.x += ux * push; b.y += uy * push;
      const star = a.starTimer > 0 ? a : b.starTimer > 0 ? b : null;
      if (star) {
        const victim = star === a ? b : a;
        if (spinKartExactlyOnce(victim, 'star lantern')) victim.starHit = true;
      }
    }
  }
}

export { angleDelta };
