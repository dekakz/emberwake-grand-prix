// racing-line-checkpoints.js — turns control points into a sampled racing line, answers
// "where am I on the loop" for laps/positions, and lays out grid, item rows and boost pads.

export const SAMPLES = 720;

function catmullRom(p0, p1, p2, p3, t) {
  const t2 = t * t, t3 = t2 * t;
  return [
    0.5 * ((2 * p1[0]) + (-p0[0] + p2[0]) * t + (2 * p0[0] - 5 * p1[0] + 4 * p2[0] - p3[0]) * t2 + (-p0[0] + 3 * p1[0] - 3 * p2[0] + p3[0]) * t3),
    0.5 * ((2 * p1[1]) + (-p0[1] + p2[1]) * t + (2 * p0[1] - 5 * p1[1] + 4 * p2[1] - p3[1]) * t2 + (-p0[1] + 3 * p1[1] - 3 * p2[1] + p3[1]) * t3),
  ];
}

export function buildRacingLine(track) {
  const pts = track.points, n = pts.length, line = [];
  for (let i = 0; i < SAMPLES; i++) {
    const f = (i / SAMPLES) * n, seg = Math.floor(f) % n, t = f - Math.floor(f);
    const [x, y] = catmullRom(pts[(seg - 1 + n) % n], pts[seg], pts[(seg + 1) % n], pts[(seg + 2) % n], t);
    line.push({ x, y, angle: 0, curve: 0 });
  }
  for (let i = 0; i < SAMPLES; i++) {
    const a = line[(i - 2 + SAMPLES) % SAMPLES], b = line[(i + 2) % SAMPLES];
    line[i].angle = Math.atan2(b.y - a.y, b.x - a.x);
    const c = line[(i + 14) % SAMPLES];
    let d = Math.atan2(c.y - line[i].y, c.x - line[i].x) - line[i].angle;
    while (d > Math.PI) d -= Math.PI * 2;
    while (d < -Math.PI) d += Math.PI * 2;
    line[i].curve = d; // signed bend ahead: AI drifts and brakes by this
  }
  return line;
}

export function pointAtProgress(line, progress, lateral = 0) {
  const f = ((progress % 1) + 1) % 1 * SAMPLES;
  const i = Math.floor(f) % SAMPLES, j = (i + 1) % SAMPLES, t = f - Math.floor(f);
  const x = line[i].x + (line[j].x - line[i].x) * t;
  const y = line[i].y + (line[j].y - line[i].y) * t;
  const angle = line[i].angle;
  return { x: x + Math.cos(angle + Math.PI / 2) * lateral, y: y + Math.sin(angle + Math.PI / 2) * lateral, angle, index: i, curve: line[i].curve };
}

// Nearest sample near a kart's last known index (cheap window search, wraps around).
export function locateOnTrack(line, kart) {
  let best = kart.sampleIndex ?? 0, bestD = Infinity;
  for (let k = -70; k <= 90; k++) {
    const i = ((kart.sampleIndex ?? 0) + k + SAMPLES * 2) % SAMPLES;
    const dx = kart.x - line[i].x, dy = kart.y - line[i].y, d = dx * dx + dy * dy;
    if (d < bestD) { bestD = d; best = i; }
  }
  const prev = kart.sampleIndex ?? best;
  let delta = best - prev;
  if (delta > SAMPLES / 2) delta -= SAMPLES;
  if (delta < -SAMPLES / 2) delta += SAMPLES;
  kart.sampleIndex = best;
  kart.progressSamples = (kart.progressSamples ?? best) + delta;
  kart.distanceToLine = Math.sqrt(bestD);
  const p = line[best];
  kart.lateral = (kart.x - p.x) * Math.cos(p.angle + Math.PI / 2) + (kart.y - p.y) * Math.sin(p.angle + Math.PI / 2);
  return kart;
}

export function raceProgress(kart) {
  return (kart.progressSamples ?? 0) / SAMPLES; // laps + fraction, the one ranking number
}

export function gridSlot(line, slot) {
  // Two columns behind the finish line (progress 0), staggered like a real grid.
  const row = Math.floor(slot / 2), col = slot % 2 === 0 ? -26 : 26;
  return pointAtProgress(line, 1 - (row * 0.011 + 0.012), col);
}

export function itemBoxRows(line, track) {
  const rows = [];
  for (const at of [0.16, 0.38, 0.60, 0.82]) {
    for (const lateral of [-34, 0, 34]) {
      const p = pointAtProgress(line, at, lateral);
      rows.push({ x: p.x, y: p.y, angle: p.angle, active: true, respawnAt: 0, spin: Math.random() * 6 });
    }
  }
  // One brave row sits on the shortcut chord itself.
  const a = pointAtProgress(line, track.shortcut.from), b = pointAtProgress(line, track.shortcut.to);
  rows.push({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, angle: Math.atan2(b.y - a.y, b.x - a.x), active: true, respawnAt: 0, spin: 1 });
  return rows;
}

export function boostPads(line) {
  return [0.07, 0.29, 0.51, 0.73, 0.93].map(at => {
    const p = pointAtProgress(line, at, 0);
    return { x: p.x, y: p.y, angle: p.angle };
  });
}

export function shortcutChord(line, track) {
  const a = pointAtProgress(line, track.shortcut.from);
  const b = pointAtProgress(line, track.shortcut.to);
  const mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2;
  // Bow the chord slightly so it reads as a cut track, not a ruler line.
  const dx = b.x - a.x, dy = b.y - a.y, len = Math.hypot(dx, dy) || 1;
  return { a, b, mid: { x: mx - dy / len * 26, y: my + dx / len * 26 } };
}

export function distanceToShortcut(chord, x, y) {
  let best = Infinity;
  for (let t = 0; t <= 1.001; t += 0.05) {
    const qx = (1 - t) * (1 - t) * chord.a.x + 2 * (1 - t) * t * chord.mid.x + t * t * chord.b.x;
    const qy = (1 - t) * (1 - t) * chord.a.y + 2 * (1 - t) * t * chord.mid.y + t * t * chord.b.y;
    best = Math.min(best, Math.hypot(x - qx, y - qy));
  }
  return best;
}
