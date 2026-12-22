// ai-rivals.js — seven rivals who follow the racing line, drift the corners, grab item
// boxes, fire comeback items, sometimes brave the shortcut, and rubber-band just enough
// that the pack stays a fight instead of a parade.

import { pointAtProgress, raceProgress } from './racing-line-checkpoints.js';
import { angleDelta } from './kart-physics-drift.js';
import { useItem } from './items-comeback.js';

export function aiControl(state, kart, dt) {
  const line = state.line;
  const here = line[kart.sampleIndex ?? 0];
  const speed01 = Math.min(1, Math.abs(kart.speed) / 330);

  // Aim at a point up the racing line, offset to the kart's preferred lane; the lane
  // drifts slowly so rivals swap lines and occasionally cross your ember fire.
  kart.wobble += dt * 0.35;
  let lane = Math.sin(kart.wobble + kart.id * 1.7) * 30;

  // Shortcut bravery: near the chord entry, some rivals cut across.
  const frac = ((raceProgress(kart) % 1) + 1) % 1;
  const sc = state.track.shortcut;
  const nearEntry = Math.abs(frac - sc.from) < 0.012;
  if (nearEntry && kart.id % 3 === 1) kart.takingShortcut = true;
  if (kart.takingShortcut && Math.abs(frac - sc.to) < 0.02) kart.takingShortcut = false;

  let target;
  if (kart.takingShortcut) {
    target = state.chord.b;
  } else {
    const lookAhead = 0.012 + speed01 * 0.02;
    target = pointAtProgress(line, frac + lookAhead, lane);
    // Steer toward the nearest item box if it is just ahead and hands are empty.
    if (!kart.item) {
      for (const box of state.boxes) {
        if (!box.active) continue;
        const d = Math.hypot(box.x - kart.x, box.y - kart.y);
        const aheadDot = Math.cos(kart.angle) * (box.x - kart.x) + Math.sin(kart.angle) * (box.y - kart.y);
        if (d < 190 && aheadDot > 40) { target = box; break; }
      }
    }
  }

  const want = Math.atan2(target.y - kart.y, target.x - kart.x);
  const diff = angleDelta(want, kart.angle);
  const steer = Math.max(-1, Math.min(1, diff * 2.4));

  // Brake/drift by the bend ahead: sharp curve at speed means drift, like the player.
  const bend = Math.abs(here.curve);
  const drift = bend > 0.42 && speed01 > 0.55 && Math.abs(steer) > 0.3;
  const throttle = bend > 0.95 && speed01 > 0.92 && !drift ? 0.25 : 1;

  // Rubber-banding: far behind the player gets a whisper of pace, far ahead eases off.
  const player = state.karts[0];
  const gap = raceProgress(player) - raceProgress(kart);
  kart.skill = kart.baseSkill + Math.max(-0.035, Math.min(0.05, gap * 0.09));

  // Item use: hold briefly, then fire — shells when someone is ahead, boosts on straights.
  if (kart.item && !kart.finished) {
    kart.aiItemTimer -= dt;
    const straight = bend < 0.25;
    const goodMoment = kart.item === 'spark' || kart.item === 'star' ? straight
      : kart.item === 'comet' ? kart.position > 1
      : true;
    if (kart.aiItemTimer <= 0 && goodMoment) {
      useItem(state, kart, null);
      kart.aiItemTimer = 2.5 + Math.random() * 4;
    }
  }

  return { throttle, steer, drift };
}
