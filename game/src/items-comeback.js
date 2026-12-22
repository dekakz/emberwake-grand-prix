// items-comeback.js — six items, weighted by race position so trailing racers draw the
// strong comeback tools and the leader mostly draws defence. Every hit spins exactly once.

export const ITEMS = {
  comet:  { name: 'COMET SHELL',  icon: '☄', colour: '#ff5a3c', blurb: 'homes to the kart ahead, spins it once' },
  shield: { name: 'TIDE SHIELD',  icon: '◉', colour: '#2ec4b6', blurb: 'blocks one hit or ember crossing' },
  spark:  { name: 'SPARK BOOST',  icon: '⚡', colour: '#ffcf3f', blurb: 'instant boost flames' },
  ink:    { name: 'INK SLICK',    icon: '●', colour: '#4361ee', blurb: 'dropped hazard behind you' },
  bell:   { name: 'MAGNET BELL',  icon: '♪', colour: '#f15bb5', blurb: 'drags you toward the leader, slows them' },
  star:   { name: 'STAR LANTERN', icon: '★', colour: '#ffe97a', blurb: 'brief invincible speed' },
};

// position 1..8 -> weighted table. Back of the pack gets comets, bells and stars.
const TABLES = [
  [['ink', 4], ['shield', 4], ['spark', 2]],
  [['ink', 3], ['shield', 3], ['comet', 2], ['spark', 2]],
  [['comet', 3], ['spark', 3], ['shield', 2], ['ink', 2]],
  [['comet', 3], ['spark', 3], ['bell', 2], ['shield', 2]],
  [['comet', 3], ['bell', 3], ['spark', 2], ['star', 1]],
  [['bell', 3], ['comet', 3], ['star', 2], ['spark', 2]],
  [['star', 3], ['bell', 3], ['comet', 2], ['spark', 2]],
  [['star', 4], ['bell', 3], ['comet', 2], ['spark', 2]],
];

export function rollComebackItem(position, rng = Math.random) {
  const table = TABLES[Math.min(7, Math.max(0, position - 1))];
  let total = 0;
  for (const [, w] of table) total += w;
  let roll = rng() * total;
  for (const [id, w] of table) { roll -= w; if (roll <= 0) return id; }
  return table[0][0];
}

export function spinKartExactlyOnce(kart, cause) {
  if (kart.spinTimer > 0 || kart.starTimer > 0) return false;
  if (kart.shieldTimer > 0) { kart.shieldTimer = 0; kart.flashTimer = 0.4; return false; }
  kart.spinTimer = 1.15;
  kart.spinCause = cause;
  kart.speed *= 0.25;
  return true;
}

export function fireCometShell(state, fromKart) {
  // Target: the kart directly ahead in the standings, else straight ahead.
  const ahead = state.karts.filter(k => k.id !== fromKart.id && !k.finished)
    .sort((a, b) => a.position - b.position)
    .find(k => k.position < fromKart.position);
  state.shells.push({
    x: fromKart.x + Math.cos(fromKart.angle) * 30,
    y: fromKart.y + Math.sin(fromKart.angle) * 30,
    angle: fromKart.angle, speed: 560, owner: fromKart.id,
    targetId: ahead ? ahead.id : null, born: state.time,
  });
}

export function stepCometShells(state, dt, onHit) {
  for (const shell of state.shells) {
    const target = state.karts.find(k => k.id === shell.targetId);
    if (target) {
      const want = Math.atan2(target.y - shell.y, target.x - shell.x);
      let d = want - shell.angle;
      while (d > Math.PI) d -= Math.PI * 2;
      while (d < -Math.PI) d += Math.PI * 2;
      shell.angle += Math.max(-3.4 * dt, Math.min(3.4 * dt, d));
    }
    shell.x += Math.cos(shell.angle) * shell.speed * dt;
    shell.y += Math.sin(shell.angle) * shell.speed * dt;
    for (const kart of state.karts) {
      if (kart.id === shell.owner || kart.finished) continue;
      if (Math.hypot(kart.x - shell.x, kart.y - shell.y) < 26) {
        shell.dead = true;
        onHit(kart, 'comet shell');
        break;
      }
    }
    if (state.time - shell.born > 7) shell.dead = true;
  }
  state.shells = state.shells.filter(s => !s.dead);
}

export function dropInkSlick(state, fromKart) {
  state.slicks.push({
    x: fromKart.x - Math.cos(fromKart.angle) * 34,
    y: fromKart.y - Math.sin(fromKart.angle) * 34,
    owner: fromKart.id, born: state.time,
  });
}

export function useItem(state, kart, sound) {
  const id = kart.item;
  if (!id || kart.finished) return;
  kart.item = null;
  if (id === 'comet') { fireCometShell(state, kart); sound?.itemUse(); }
  else if (id === 'shield') { kart.shieldTimer = 9; sound?.itemUse(); }
  else if (id === 'spark') { kart.boostTimer = Math.max(kart.boostTimer, 1.5); sound?.boost(); }
  else if (id === 'ink') { dropInkSlick(state, kart); sound?.itemUse(); }
  else if (id === 'star') { kart.starTimer = 4.2; kart.boostTimer = Math.max(kart.boostTimer, 4.2); sound?.star(); }
  else if (id === 'bell') {
    const leader = state.karts.find(k => k.position === 1 && k.id !== kart.id);
    kart.magnetTimer = 3.2;
    if (leader) leader.slowTimer = Math.max(leader.slowTimer, 2.4);
    sound?.bell();
  }
  kart.itemFlash = 0.6;
}
