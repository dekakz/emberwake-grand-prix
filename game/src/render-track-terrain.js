// render-track-terrain.js — paints each biome and the circuit itself: glowing edges,
// red/white kerbs, checkered finish, shortcut chord, item boxes, boost pads, 80 lanterns.

import { pointAtProgress, SAMPLES } from './racing-line-checkpoints.js';
import { LANTERNS_PER_TRACK } from './track-definitions.js';

export function seededRng(seed) {
  let s = seed >>> 0;
  return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
}

export function buildScenery(track, line) {
  const rng = seededRng(track.id.length * 7919 + track.points[0][0] + 12345);
  const decor = [];
  let guard = 0;
  while (decor.length < 150 && guard++ < 4000) {
    const x = -820 + rng() * 1640, y = -620 + rng() * 1240;
    let near = Infinity;
    for (let i = 0; i < SAMPLES; i += 6) near = Math.min(near, Math.hypot(x - line[i].x, y - line[i].y));
    if (near < track.width / 2 + 46) continue;
    decor.push({ x, y, s: 0.45 + rng() * 0.75, r: rng() * 6.28, v: rng() });
  }
  const lanterns = [];
  for (let i = 0; i < LANTERNS_PER_TRACK; i++) {
    const side = i % 2 === 0 ? 1 : -1;
    const p = pointAtProgress(line, i / LANTERNS_PER_TRACK, side * (track.width / 2 + 17));
    lanterns.push({ x: p.x, y: p.y, hue: i % 3, phase: rng() * 6.28 });
  }
  return { decor, lanterns };
}

function traceLoop(ctx, line) {
  ctx.beginPath();
  ctx.moveTo(line[0].x, line[0].y);
  for (let i = 1; i < SAMPLES; i++) ctx.lineTo(line[i].x, line[i].y);
  ctx.closePath();
}

export function drawTerrain(ctx, state, view) {
  const b = state.track.biome;
  const grad = ctx.createLinearGradient(view.x0, view.y0, view.x1, view.y1);
  grad.addColorStop(0, b.ground); grad.addColorStop(1, b.ground2);
  ctx.fillStyle = grad;
  ctx.fillRect(view.x0, view.y0, view.x1 - view.x0, view.y1 - view.y0);

  // Soft biome patches under everything.
  for (const d of state.scenery.decor) {
    if (d.v < 0.72) continue;
    ctx.fillStyle = b.water;
    ctx.globalAlpha = 0.35;
    ctx.beginPath(); ctx.ellipse(d.x, d.y, 90 * d.s, 52 * d.s, d.r, 0, 6.29); ctx.fill();
    ctx.globalAlpha = 1;
  }
  for (const d of state.scenery.decor) drawDecor(ctx, b.decor, d);
}

function drawDecor(ctx, kind, d) {
  ctx.save(); ctx.translate(d.x, d.y); ctx.rotate(d.r); ctx.scale(d.s, d.s);
  if (kind === 'pine') {
    ctx.fillStyle = 'rgba(0,0,0,0.3)'; ctx.beginPath(); ctx.ellipse(6, 8, 22, 10, 0, 0, 6.29); ctx.fill();
    for (let i = 0; i < 3; i++) {
      ctx.fillStyle = ['#14532d', '#1b6b3a', '#22854a'][i];
      ctx.beginPath(); ctx.moveTo(0, -34 + i * 13); ctx.lineTo(20 - i * 4, 8 + i * 8); ctx.lineTo(-20 + i * 4, 8 + i * 8); ctx.closePath(); ctx.fill();
    }
    ctx.fillStyle = '#5a3a22'; ctx.fillRect(-3, 20, 6, 9);
  } else if (kind === 'harbour') {
    if (d.v < 0.4) { // moored boat
      ctx.fillStyle = 'rgba(0,0,0,0.35)'; ctx.beginPath(); ctx.ellipse(4, 6, 34, 13, 0, 0, 6.29); ctx.fill();
      ctx.fillStyle = ['#8a4a2c', '#a85f36', '#6e3a24'][Math.floor(d.v * 7) % 3];
      ctx.beginPath(); ctx.moveTo(-34, 0); ctx.lineTo(-18, -11); ctx.lineTo(24, -11); ctx.lineTo(38, 0); ctx.lineTo(24, 11); ctx.lineTo(-18, 11); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#e8dcc0'; ctx.beginPath(); ctx.moveTo(0, -26); ctx.lineTo(0, 0); ctx.lineTo(18, 0); ctx.closePath(); ctx.fill();
    } else { // crates and barrels on the quay
      ctx.fillStyle = 'rgba(0,0,0,0.3)'; ctx.fillRect(-14, -8, 32, 26);
      ctx.fillStyle = '#7a5636'; ctx.fillRect(-16, -14, 24, 24);
      ctx.strokeStyle = '#553a20'; ctx.lineWidth = 2; ctx.strokeRect(-16, -14, 24, 24);
      ctx.beginPath(); ctx.moveTo(-16, -14); ctx.lineTo(8, 10); ctx.moveTo(8, -14); ctx.lineTo(-16, 10); ctx.stroke();
      ctx.fillStyle = '#9a3b2c'; ctx.beginPath(); ctx.arc(16, 8, 9, 0, 6.29); ctx.fill();
      ctx.fillStyle = '#c2543e'; ctx.beginPath(); ctx.arc(16, 8, 5.5, 0, 6.29); ctx.fill();
    }
  } else if (kind === 'salt') {
    if (d.v < 0.45) { // crystal cluster
      ctx.fillStyle = 'rgba(90,60,110,0.25)'; ctx.beginPath(); ctx.ellipse(4, 8, 24, 9, 0, 0, 6.29); ctx.fill();
      for (const [ox, h, c] of [[-10, 30, '#b388d9'], [2, 44, '#d3a6f2'], [13, 24, '#9b6fc9']]) {
        ctx.fillStyle = c;
        ctx.beginPath(); ctx.moveTo(ox - 7, 8); ctx.lineTo(ox, 8 - h); ctx.lineTo(ox + 7, 8); ctx.closePath(); ctx.fill();
      }
    } else { // cracked salt pan
      ctx.strokeStyle = 'rgba(150,125,95,0.55)'; ctx.lineWidth = 1.6;
      ctx.beginPath();
      for (let i = 0; i < 6; i++) { const a = i / 6 * 6.28; ctx.moveTo(0, 0); ctx.lineTo(Math.cos(a) * 30, Math.sin(a) * 20); }
      ctx.stroke();
      ctx.beginPath(); ctx.ellipse(0, 0, 30, 20, 0, 0, 6.29); ctx.stroke();
    }
  } else { // rooftops: tiled roofs with chimneys, seen from above
    const w = 58, h = 44;
    ctx.fillStyle = 'rgba(0,0,0,0.4)'; ctx.fillRect(-w / 2 + 6, -h / 2 + 8, w, h);
    ctx.fillStyle = ['#6e3a4a', '#7d4453', '#5e3247', '#86485a'][Math.floor(d.v * 9) % 4];
    ctx.fillRect(-w / 2, -h / 2, w, h);
    ctx.strokeStyle = 'rgba(0,0,0,0.35)'; ctx.lineWidth = 2;
    for (let y = -h / 2 + 7; y < h / 2; y += 8) { ctx.beginPath(); ctx.moveTo(-w / 2, y); ctx.lineTo(w / 2, y); ctx.stroke(); }
    ctx.strokeStyle = '#e8b4c8'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(-w / 2, 0); ctx.lineTo(w / 2, 0); ctx.stroke();
    ctx.fillStyle = '#4a2c3a'; ctx.fillRect(w / 4, -h / 4, 10, 10);
    ctx.fillStyle = '#ffd97a'; ctx.fillRect(-w / 3, h / 5, 7, 7); ctx.fillRect(w / 6, -h / 3, 7, 7);
  }
  ctx.restore();
}

export function drawCircuit(ctx, state) {
  const { track, line, chord } = state, b = track.biome, w = track.width;
  ctx.lineJoin = 'round'; ctx.lineCap = 'round';

  // Shortcut chord first (under the main ribbon at both mouths): pale cut track.
  ctx.beginPath();
  ctx.moveTo(chord.a.x, chord.a.y);
  ctx.quadraticCurveTo(chord.mid.x, chord.mid.y, chord.b.x, chord.b.y);
  ctx.strokeStyle = 'rgba(0,0,0,0.35)'; ctx.lineWidth = 74; ctx.stroke();
  ctx.strokeStyle = '#c9a86a'; ctx.lineWidth = 62; ctx.stroke();
  ctx.strokeStyle = 'rgba(90,64,30,0.8)'; ctx.lineWidth = 62; ctx.setLineDash([4, 26]); ctx.stroke();
  ctx.setLineDash([]);
  ctx.strokeStyle = 'rgba(255,240,200,0.85)'; ctx.lineWidth = 3; ctx.setLineDash([16, 14]); ctx.stroke();
  ctx.setLineDash([]);

  // Glowing outer edge, then red/white kerbs, then asphalt.
  traceLoop(ctx, line);
  ctx.strokeStyle = b.roadEdge; ctx.lineWidth = w + 16; ctx.globalAlpha = 0.5; ctx.stroke(); ctx.globalAlpha = 1;
  traceLoop(ctx, line);
  ctx.strokeStyle = b.kerbA; ctx.lineWidth = w + 9; ctx.setLineDash([34, 34]); ctx.stroke();
  traceLoop(ctx, line);
  ctx.strokeStyle = b.kerbB; ctx.lineWidth = w + 9; ctx.setLineDash([34, 34]); ctx.lineDashOffset = 34; ctx.stroke();
  ctx.setLineDash([]); ctx.lineDashOffset = 0;
  traceLoop(ctx, line);
  ctx.strokeStyle = b.road; ctx.lineWidth = w; ctx.stroke();
  // Asphalt sheen + centre dashes.
  traceLoop(ctx, line);
  ctx.strokeStyle = 'rgba(255,255,255,0.06)'; ctx.lineWidth = w * 0.55; ctx.stroke();
  traceLoop(ctx, line);
  ctx.strokeStyle = 'rgba(255,255,255,0.5)'; ctx.lineWidth = 4; ctx.setLineDash([26, 30]); ctx.stroke();
  ctx.setLineDash([]);

  drawFinishLine(ctx, state);
  drawBoostPads(ctx, state);
  drawItemBoxes(ctx, state);
  drawLanterns(ctx, state);
}

function drawFinishLine(ctx, state) {
  const p = pointAtProgress(state.line, 0, 0);
  ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.angle);
  const w = state.track.width, cell = w / 8;
  for (let row = 0; row < 2; row++) for (let col = 0; col < 8; col++) {
    ctx.fillStyle = (row + col) % 2 ? '#14141c' : '#f5f2e8';
    ctx.fillRect(row * cell * 0.9 - cell * 0.9, -w / 2 + col * cell, cell * 0.9, cell);
  }
  // Gantry posts + banner shadow across the line.
  ctx.fillStyle = '#2a2a3a';
  ctx.fillRect(-7, -w / 2 - 20, 14, 20); ctx.fillRect(-7, w / 2, 14, 20);
  ctx.fillStyle = '#ffb347'; ctx.beginPath(); ctx.arc(0, -w / 2 - 12, 7, 0, 6.29); ctx.arc(0, w / 2 + 12, 7, 0, 6.29); ctx.fill();
  ctx.restore();
}

function drawBoostPads(ctx, state) {
  for (const pad of state.pads) {
    ctx.save(); ctx.translate(pad.x, pad.y); ctx.rotate(pad.angle);
    const pulse = 0.75 + 0.25 * Math.sin(state.time * 6);
    for (let i = 0; i < 3; i++) {
      ctx.fillStyle = `rgba(255,${150 + i * 30},40,${pulse - i * 0.18})`;
      ctx.beginPath();
      const x = -26 + i * 22;
      ctx.moveTo(x, -30); ctx.lineTo(x + 20, 0); ctx.lineTo(x, 30); ctx.lineTo(x + 9, 0);
      ctx.closePath(); ctx.fill();
    }
    ctx.restore();
  }
}

function drawItemBoxes(ctx, state) {
  for (const box of state.boxes) {
    if (!box.active) continue;
    const bob = Math.sin(state.time * 3.2 + box.spin) * 3;
    ctx.save(); ctx.translate(box.x, box.y + bob); ctx.rotate(Math.sin(state.time * 1.6 + box.spin) * 0.18);
    ctx.fillStyle = 'rgba(0,0,0,0.35)'; ctx.beginPath(); ctx.ellipse(3, 16 - bob, 17, 6, 0, 0, 6.29); ctx.fill();
    const g = ctx.createLinearGradient(-16, -16, 16, 16);
    g.addColorStop(0, '#ffe97a'); g.addColorStop(0.5, '#ffb347'); g.addColorStop(1, '#ff7a3c');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.roundRect(-16, -16, 32, 32, 7); ctx.fill();
    ctx.strokeStyle = '#fff3c9'; ctx.lineWidth = 2.5; ctx.stroke();
    ctx.fillStyle = '#7a2c0a'; ctx.font = 'bold 24px system-ui, sans-serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('?', 0, 1);
    ctx.restore();
  }
}

function drawLanterns(ctx, state) {
  const colours = ['#ffb347', '#ff7a6a', '#ffe97a'];
  for (const l of state.scenery.lanterns) {
    const flicker = 0.8 + 0.2 * Math.sin(state.time * 5 + l.phase);
    ctx.fillStyle = colours[l.hue];
    ctx.globalAlpha = 0.16 * flicker;
    ctx.beginPath(); ctx.arc(l.x, l.y, 17, 0, 6.29); ctx.fill();
    ctx.globalAlpha = 1;
    ctx.fillStyle = '#3a2c1c'; ctx.fillRect(l.x - 1.5, l.y, 3, 9);
    ctx.fillStyle = colours[l.hue];
    ctx.beginPath(); ctx.ellipse(l.x, l.y - 4, 5.5, 7.5, 0, 0, 6.29); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    ctx.beginPath(); ctx.ellipse(l.x, l.y - 4, 2.2, 3.4, 0, 0, 6.29); ctx.fill();
  }
}
