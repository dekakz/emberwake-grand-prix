// ember-trail.js — THE mechanic. Drifting lays a burning ember trail along your racing line.
// Crossing your own fresh trail boosts you; a rival crossing it spins exactly once, then that
// stretch of fire is spent. Defence and attack are the same painted line.

export function createEmberTrail() {
  return { embers: [] }; // {x, y, owner, born, spent}
}

const EMBER_LIFE = 6.5;      // seconds a laid ember stays dangerous
const EMBER_SPACING = 15;    // world units between dropped embers
const EMBER_RADIUS = 21;

export function layEmberWhileDrifting(trail, kart, now) {
  const last = kart.lastEmberAt;
  if (last && Math.hypot(kart.x - last.x, kart.y - last.y) < EMBER_SPACING) return;
  kart.lastEmberAt = { x: kart.x, y: kart.y };
  trail.embers.push({ x: kart.x, y: kart.y, owner: kart.id, born: now, spent: false, seed: Math.random() * 6.28 });
  if (trail.embers.length > 900) trail.embers.splice(0, trail.embers.length - 900);
}

// Returns 'boost' | 'spin' | null for this kart this tick, consuming what it crosses.
export function crossEmberTrail(trail, kart, now) {
  if (kart.spinTimer > 0 || kart.starTimer > 0) return null;
  let result = null;
  for (const e of trail.embers) {
    if (e.spent || now - e.born > EMBER_LIFE || now - e.born < 0.35) continue;
    if (Math.hypot(kart.x - e.x, kart.y - e.y) > EMBER_RADIUS) continue;
    if (e.owner === kart.id) {
      if (now - (kart.lastEmberBoostAt ?? -9) > 1.6) result = 'boost';
      e.spent = true;
    } else if (kart.shieldTimer > 0) {
      e.spent = true; // shield eats the fire, no spin
    } else {
      e.spent = true;
      // Spend the whole nearby stretch so one crossing spins exactly once, never twice.
      for (const o of trail.embers) if (Math.hypot(o.x - e.x, o.y - e.y) < 90) o.spent = true;
      return 'spin';
    }
  }
  return result;
}

export function pruneEmberTrail(trail, now) {
  trail.embers = trail.embers.filter(e => now - e.born < EMBER_LIFE + 1.2);
}

export function emberGlow(e, now) {
  const age = now - e.born;
  const fade = e.spent ? 0.25 : Math.max(0, 1 - age / EMBER_LIFE);
  return fade * (0.75 + 0.25 * Math.sin(now * 9 + e.seed * 7));
}
