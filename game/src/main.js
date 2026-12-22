// main.js — EMBERWAKE GP race director: menu, countdown, eight-kart races over four
// circuits, lap/position tracking, item pickups, camera, particles and screenshot staging.
// The twist: drifting lays a burning ember trail — your own fire boosts you, rivals spin.

import { TRACKS, RACERS, TOTAL_LAPS } from './track-definitions.js';
import { buildRacingLine, gridSlot, itemBoxRows, boostPads, shortcutChord, pointAtProgress, raceProgress, SAMPLES } from './racing-line-checkpoints.js';
import { createKart, stepKart, bumpKartsApart } from './kart-physics-drift.js';
import { createEmberTrail, pruneEmberTrail, layEmberWhileDrifting } from './ember-trail.js';
import { rollComebackItem, useItem, spinKartExactlyOnce, stepCometShells, ITEMS } from './items-comeback.js';
import { aiControl } from './ai-rivals.js';
import { buildScenery, drawTerrain, drawCircuit } from './render-track-terrain.js';
import { drawKart, drawEmberTrail, drawSlicksAndShells, drawParticles } from './render-karts-effects.js';
import { drawRaceHud, drawCountdown, formatRaceTime } from './hud-lap-position.js';
import { awardCupPoints, drawPodium } from './cup-podium.js';
import { createSoundEngine } from './sound-engine.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusEl = document.getElementById('status');
const sound = createSoundEngine();
const params = new URLSearchParams(location.search);
const SHOT = params.get('shot');

let W = 1280, H = 800;
function resize() {
  const dpr = Math.min(1.5, window.devicePixelRatio || 1);
  W = window.innerWidth; H = window.innerHeight;
  canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}
window.addEventListener('resize', resize);
resize();

const state = {
  phase: 'menu', time: 0, raceTime: 0, countdown: 0, lastCountdownBeep: 9,
  trackIndex: 0, track: TRACKS[0], line: null, chord: null, scenery: null,
  karts: [], boxes: [], pads: [], shells: [], slicks: [], particles: [],
  trail: createEmberTrail(), events: [], cupPoints: RACERS.map(() => 0),
  cupMode: true, cupComplete: false, message: '', messageUntil: 0,
  camera: { x: 0, y: 0, scale: 0.7 }, kartScale: 1, shake: 0,
};

function loadTrack(index) {
  state.trackIndex = index;
  state.track = TRACKS[index];
  state.line = buildRacingLine(state.track);
  state.chord = shortcutChord(state.line, state.track);
  state.scenery = buildScenery(state.track, state.line);
  state.boxes = itemBoxRows(state.line, state.track);
  state.pads = boostPads(state.line);
  state.shells = []; state.slicks = []; state.particles = [];
  state.trail = createEmberTrail();
  state.karts = RACERS.map((racer, i) => {
    const kart = createKart(i, racer, gridSlot(state.line, i));
    kart.baseSkill = racer.skill;
    // Grid sits behind the finish line: progress starts slightly negative.
    kart.sampleIndex = Math.round(((1 - (Math.floor(i / 2) * 0.011 + 0.012)) % 1) * SAMPLES) % SAMPLES;
    kart.progressSamples = kart.sampleIndex - SAMPLES;
    kart.lapStart = 0;
    return kart;
  });
  updatePositions();
}

function updatePositions() {
  const order = [...state.karts].sort((a, b) => {
    if (a.finished && b.finished) return a.finishTime - b.finishTime;
    if (a.finished) return -1;
    if (b.finished) return 1;
    return raceProgress(b) - raceProgress(a);
  });
  order.forEach((kart, i) => { kart.position = i + 1; });
  return order;
}

function startRace(index, cupMode) {
  loadTrack(index);
  state.cupMode = cupMode;
  state.raceTime = 0;
  state.countdown = 3.4;
  state.lastCountdownBeep = 9;
  state.phase = 'countdown';
  state.kartScale = 1;
  announce(`${state.track.name}`);
}

function announce(text, seconds = 2.2) {
  state.message = text;
  state.messageUntil = state.time + seconds;
  statusEl.textContent = text;
}

function finishRace() {
  // Anyone still out gets a projected time from remaining distance at their pace.
  for (const kart of state.karts) {
    if (!kart.finished) {
      const remaining = Math.max(0, TOTAL_LAPS - raceProgress(kart));
      const pace = state.raceTime / Math.max(0.2, raceProgress(kart));
      kart.finishTime = state.raceTime + remaining * pace;
      kart.finished = true;
    }
  }
  updatePositions();
  awardCupPoints(state);
  state.cupComplete = state.cupMode && state.trackIndex === TRACKS.length - 1;
  state.phase = 'podium';
  sound.fanfare(); sound.engineOff();
  for (let i = 0; i < 220; i++) spawnConfetti();
  announce(state.karts[0].position === 1 ? 'YOU WIN!' : `Finished ${ordinal(state.karts[0].position)}`);
}

function ordinal(n) { return ['1st', '2nd', '3rd'][n - 1] ?? `${n}th`; }

function spawnConfetti() {
  const colours = ['#ff5a3c', '#ffcf3f', '#2ec4b6', '#f15bb5', '#4361ee', '#06d6a0'];
  state.particles.push({
    x: Math.random() * W, y: -20 - Math.random() * H * 0.7,
    vx: -30 + Math.random() * 60, vy: 90 + Math.random() * 130,
    size: 7 + Math.random() * 8, colour: colours[Math.floor(Math.random() * colours.length)],
    life: 5, maxLife: 5, shape: 'rect', rot: Math.random() * 6.28, screen: true,
  });
}

function burst(x, y, colour, count, speed = 130) {
  for (let i = 0; i < count; i++) {
    const a = Math.random() * 6.28, v = speed * (0.3 + Math.random());
    state.particles.push({
      x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 30,
      size: 2.5 + Math.random() * 3.5, colour, life: 0.55, maxLife: 0.55, shape: 'dot', rot: 0,
    });
  }
}

const keys = {};
window.addEventListener('keydown', e => {
  keys[e.code] = true;
  sound.unlock();
  if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) e.preventDefault();
  if (e.code === 'KeyM') announce(sound.toggleMute() ? 'Sound off' : 'Sound on', 1.2);
  if (e.code === 'KeyE' && state.phase === 'racing') useItem(state, state.karts[0], sound);
  if (e.code === 'KeyR' && state.phase !== 'menu') startRace(state.trackIndex, state.cupMode);
  if (e.code === 'Enter' || e.code === 'Space') {
    if (state.phase === 'menu') { state.cupPoints = RACERS.map(() => 0); startRace(0, true); }
    else if (state.phase === 'podium') {
      if (state.cupComplete || !state.cupMode) { state.cupPoints = RACERS.map(() => 0); startRace(0, true); }
      else startRace(state.trackIndex + 1, true);
    }
  }
  const digit = ['Digit1', 'Digit2', 'Digit3', 'Digit4'].indexOf(e.code);
  if (digit >= 0 && (state.phase === 'menu' || state.phase === 'podium')) {
    state.cupPoints = RACERS.map(() => 0);
    startRace(digit, false);
  }
});
window.addEventListener('keyup', e => { keys[e.code] = false; });
canvas.addEventListener('pointerdown', () => {
  sound.unlock();
  if (state.phase === 'menu') { state.cupPoints = RACERS.map(() => 0); startRace(0, true); }
  else if (state.phase === 'racing') useItem(state, state.karts[0], sound);
  else if (state.phase === 'podium') {
    if (state.cupComplete || !state.cupMode) { state.cupPoints = RACERS.map(() => 0); startRace(0, true); }
    else startRace(state.trackIndex + 1, true);
  }
});

function playerControl() {
  return {
    throttle: (keys.KeyW || keys.ArrowUp) ? 1 : (keys.KeyS || keys.ArrowDown) ? -1 : 0,
    steer: ((keys.KeyD || keys.ArrowRight) ? 1 : 0) - ((keys.KeyA || keys.ArrowLeft) ? 1 : 0),
    drift: !!(keys.Space || keys.ShiftLeft),
  };
}

function stepRace(dt) {
  state.raceTime += dt;
  state.events = [];

  for (const kart of state.karts) {
    const control = kart.id === 0 ? playerControl() : aiControl(state, kart, dt);
    const prevProgress = raceProgress(kart);
    stepKart(state, kart, control, dt);
    const progress = raceProgress(kart);

    // Lap crossings at whole numbers; finish at TOTAL_LAPS.
    if (Math.floor(progress) > Math.floor(prevProgress) && progress > 0) {
      const lapTime = state.raceTime - kart.lapStart;
      if (kart.lapStart > 0 && (!kart.bestLap || lapTime < kart.bestLap)) kart.bestLap = lapTime;
      kart.lapStart = state.raceTime;
      kart.lap = Math.min(TOTAL_LAPS, Math.floor(progress) + 1);
      if (kart.id === 0 && progress < TOTAL_LAPS) { announce(progress >= TOTAL_LAPS - 1 ? 'FINAL LAP!' : `LAP ${kart.lap}/${TOTAL_LAPS}`); sound.lap(); }
    }
    if (!kart.finished && progress >= TOTAL_LAPS) {
      kart.finished = true;
      kart.finishTime = state.raceTime;
      burst(kart.x, kart.y, kart.colour, 40, 200);
      if (kart.id === 0) { updatePositions(); finishRace(); return; }
    }

    // Item boxes: pickup rolls a comeback-weighted item.
    for (const box of state.boxes) {
      if (!box.active && state.time >= box.respawnAt) box.active = true;
      if (box.active && !kart.item && !kart.finished && Math.hypot(kart.x - box.x, kart.y - box.y) < 32) {
        box.active = false; box.respawnAt = state.time + 6;
        kart.item = rollComebackItem(kart.position);
        kart.itemFlash = 0.8;
        burst(box.x, box.y, '#ffe97a', 16, 120);
        if (kart.id === 0) { sound.pickup(); announce(ITEMS[kart.item].name, 1.4); }
      }
    }
    // Boost pads.
    for (const pad of state.pads) {
      if (Math.hypot(kart.x - pad.x, kart.y - pad.y) < 38 && kart.boostTimer < 0.4) {
        kart.boostTimer = 1.1;
        if (kart.id === 0) sound.boost();
      }
    }
    // Ink slicks spin exactly once (owner immune while it settles).
    for (const slick of state.slicks) {
      if (state.time - slick.born < 0.8 && slick.owner === kart.id) continue;
      if (Math.hypot(kart.x - slick.x, kart.y - slick.y) < 25) {
        slick.dead = true;
        if (spinKartExactlyOnce(kart, 'ink slick')) state.events.push({ type: 'spin', kart, cause: 'ink slick' });
      }
    }
    // Drift smoke.
    if (kart.drifting && Math.random() < 0.75) {
      state.particles.push({
        x: kart.x - Math.cos(kart.angle) * 18, y: kart.y - Math.sin(kart.angle) * 18,
        vx: -kart.vx * 0.15, vy: -kart.vy * 0.15 - 14,
        size: 6 + Math.random() * 7, colour: 'rgba(230,225,215,0.55)',
        life: 0.7, maxLife: 0.7, shape: 'dot', rot: 0,
      });
    }
  }
  state.slicks = state.slicks.filter(s => !s.dead && state.time - s.born < 25);

  stepCometShells(state, dt, (kart, cause) => {
    if (spinKartExactlyOnce(kart, cause)) state.events.push({ type: 'spin', kart, cause });
    burst(kart.x, kart.y, '#ff5a3c', 22, 170);
  });
  bumpKartsApart(state.karts);
  pruneEmberTrail(state.trail, state.time);
  updatePositions();

  for (const event of state.events) {
    if (event.type === 'spin') {
      burst(event.kart.x, event.kart.y, '#ffe97a', 18, 150);
      if (event.kart.id === 0) { announce(`Spun by ${event.cause}!`, 1.6); sound.spin(); state.shake = 0.35; }
      else if (event.cause === 'ember trail') announce(`${event.kart.name} spun on ember fire!`, 1.6);
    }
    if (event.type === 'emberBoost') { announce('EMBER BOOST!', 1.1); sound.boost(); }
  }

  const player = state.karts[0];
  sound.engine(Math.min(1, Math.abs(player.speed) / 420), player.drifting);
  if (player.drifting && Math.random() < dt * 7) sound.driftScreech();
}

function stepParticles(dt) {
  for (const p of state.particles) {
    p.life -= dt;
    p.x += p.vx * dt; p.y += p.vy * dt;
    if (p.shape === 'rect') { p.rot += dt * 4; p.vx += Math.sin(state.time * 3 + p.rot) * 22 * dt; }
    else { p.vx *= Math.pow(0.25, dt); p.vy *= Math.pow(0.25, dt); }
  }
  state.particles = state.particles.filter(p => p.life > 0);
}

function updateCamera(dt) {
  const player = state.karts[0];
  let targetScale, tx, ty;
  if (state.phase === 'menu' || state.shotCamera === 'whole') {
    targetScale = Math.min(W / 1420, H / 1080);
    tx = 0; ty = 10;
  } else if (state.shotCamera) {
    targetScale = state.shotCamera.scale; tx = state.shotCamera.x; ty = state.shotCamera.y;
  } else {
    targetScale = Math.max(0.58, Math.min(1.18, Math.min(W / 1180, H / 800)));
    tx = player.x + Math.cos(player.angle) * 90;
    ty = player.y + Math.sin(player.angle) * 90;
  }
  const k = SHOT ? 1 : Math.min(1, dt * 4.5);
  state.camera.x += (tx - state.camera.x) * k;
  state.camera.y += (ty - state.camera.y) * k;
  state.camera.scale += (targetScale - state.camera.scale) * k;
}

function render() {
  const cam = state.camera;
  ctx.save();
  if (state.shake > 0) ctx.translate((Math.random() - 0.5) * 14 * state.shake, (Math.random() - 0.5) * 14 * state.shake);
  ctx.translate(W / 2, H / 2);
  ctx.scale(cam.scale, cam.scale);
  ctx.translate(-cam.x, -cam.y);
  const view = {
    x0: cam.x - W / 2 / cam.scale - 60, y0: cam.y - H / 2 / cam.scale - 60,
    x1: cam.x + W / 2 / cam.scale + 60, y1: cam.y + H / 2 / cam.scale + 60,
  };
  drawTerrain(ctx, state, view);
  drawCircuit(ctx, state);
  drawEmberTrail(ctx, state);
  drawSlicksAndShells(ctx, state);
  drawParticles(ctx, state.particles.filter(p => !p.screen));
  const sorted = [...state.karts].sort((a, b) => a.y - b.y);
  for (const kart of sorted) {
    if (state.kartScale !== 1) {
      ctx.save(); ctx.translate(kart.x, kart.y); ctx.scale(state.kartScale, state.kartScale); ctx.translate(-kart.x, -kart.y);
      drawKart(ctx, kart, state, SHOT !== 'cover' || kart.id === 0);
      ctx.restore();
    } else drawKart(ctx, kart, state, state.phase !== 'menu');
  }
  ctx.restore();

  if (state.phase === 'menu') drawMenu();
  else if (state.phase === 'podium') {
    drawPodium(ctx, state, W, H);
    drawParticles(ctx, state.particles.filter(p => p.screen));
  } else {
    drawRaceHud(ctx, state, W, H);
    if (state.phase === 'countdown') drawCountdown(ctx, state, W, H);
    if (SHOT === 'cover') drawCoverBanner();
  }
}

function drawCoverBanner() {
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillStyle = 'rgba(12,10,26,0.82)';
  ctx.beginPath(); ctx.roundRect(W / 2 - 330, 12, 660, 64, 14); ctx.fill();
  ctx.strokeStyle = 'rgba(255,179,71,0.7)'; ctx.lineWidth = 2; ctx.stroke();
  ctx.fillStyle = '#ffe97a'; ctx.font = '900 34px system-ui, sans-serif';
  ctx.fillText('EMBERWAKE GP', W / 2, 36);
  ctx.fillStyle = '#f5f2e8'; ctx.font = 'bold 16px system-ui, sans-serif';
  ctx.fillText('drift-fire boosts you, spins rivals · 8 karts · 4 tracks · 6 items', W / 2, 62);
}

function drawMenu() {
  ctx.fillStyle = 'rgba(10,8,24,0.45)'; ctx.fillRect(0, 0, W, H);
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.font = '900 84px system-ui, sans-serif';
  ctx.lineWidth = 14; ctx.strokeStyle = 'rgba(12,10,26,0.9)';
  ctx.strokeText('EMBERWAKE GP', W / 2, H * 0.2);
  ctx.fillStyle = '#ffe97a'; ctx.fillText('EMBERWAKE GP', W / 2, H * 0.2);
  ctx.font = '900 25px system-ui, sans-serif';
  ctx.lineWidth = 7;
  const twist = 'Drifting lays a burning ember trail: your fire boosts you, rivals who cross it spin.';
  ctx.strokeText(twist, W / 2, H * 0.2 + 62);
  ctx.fillStyle = '#f5f2e8'; ctx.fillText(twist, W / 2, H * 0.2 + 62);

  const lines = [
    'ENTER / click — 4-circuit cup (3 laps each, 8 karts)',
    '1-4 — single race: Dusk Harbour · Pinewood Hollow · Salt-Flat Mirage · Lantern Rooftops',
    'WASD / arrows drive · SPACE drift (sparks = boost + ember fire) · E item · M mute · R restart',
    '6 comeback items: comet shell · tide shield · spark boost · ink slick · magnet bell · star lantern',
    'Every circuit hides a shortcut chord — find it by trying the gap.',
  ];
  ctx.font = 'bold 19px system-ui, sans-serif';
  lines.forEach((line, i) => {
    const y = H * 0.68 + i * 32;
    ctx.lineWidth = 6; ctx.strokeText(line, W / 2, y);
    ctx.fillStyle = i === 0 ? '#8be9c9' : '#f5f2e8';
    ctx.fillText(line, W / 2, y);
  });
}

// ---------- Screenshot staging: honest mid-game states of the real game ----------
function placeKart(kart, progress, lateral, opts = {}) {
  const p = pointAtProgress(state.line, progress, lateral);
  kart.x = p.x; kart.y = p.y; kart.angle = p.angle + (opts.angleOffset ?? 0);
  kart.sampleIndex = p.index;
  kart.progressSamples = progress * SAMPLES;
  kart.speed = opts.speed ?? 300;
  kart.vx = Math.cos(kart.angle) * kart.speed;
  kart.vy = Math.sin(kart.angle) * kart.speed;
  kart.lap = opts.lap ?? Math.min(TOTAL_LAPS, Math.floor(progress) + 1);
  if (opts.item) kart.item = opts.item;
  if (opts.drifting) { kart.drifting = true; kart.driftDir = opts.driftDir ?? 1; kart.driftCharge = opts.charge ?? 1.2; }
  if (opts.boost) kart.boostTimer = 1.2;
  if (opts.spin) kart.spinTimer = 0.8;
  if (opts.shield) kart.shieldTimer = 5;
  if (opts.star) { kart.starTimer = 3; kart.boostTimer = 1.2; }
  return kart;
}

function layTrailBehind(kart, progressFrom, progressTo, lateral) {
  const ghost = { ...kart, lastEmberAt: null };
  for (let p = progressFrom; p <= progressTo; p += 0.0016) {
    const point = pointAtProgress(state.line, p, lateral + Math.sin(p * 900) * 6);
    ghost.x = point.x; ghost.y = point.y;
    layEmberWhileDrifting(state.trail, ghost, state.time - (progressTo - p) * 60);
  }
}

function stageShot(name) {
  state.time = 40;
  if (name === 'cover') {
    loadTrack(0);
    state.phase = 'racing'; state.raceTime = 8.6; state.shotCamera = 'whole'; state.kartScale = 1.9;
    // Whole circuit in frame; eight karts strung out duelling toward the finish line.
    const spots = [
      [0.986, -22, { item: 'comet', drifting: true, charge: 0.9 }],
      [0.994, 26, { boost: true }],
      [0.972, 30, {}], [0.960, -34, { drifting: true, charge: 0.6, driftDir: -1 }],
      [0.948, 8, {}], [0.936, -28, { shield: true }],
      [0.924, 30, {}], [0.912, -6, {}],
    ];
    state.karts.forEach((kart, i) => placeKart(kart, spots[i][0], spots[i][1], { ...spots[i][2], lap: 1 }));
    layTrailBehind(state.karts[0], 0.938, 0.984, -22);
    layTrailBehind(state.karts[3], 0.918, 0.958, -32);
    layTrailBehind(state.karts[1], 0.952, 0.992, 26);
  } else if (name === 'drift') {
    loadTrack(1);
    state.phase = 'racing'; state.raceTime = 74.2; state.kartScale = 1.15;
    placeKart(state.karts[0], 1.345, -10, { item: 'bell', drifting: true, charge: 1.25, lap: 2 });
    placeKart(state.karts[1], 1.368, 32, { spin: true, lap: 2 });
    placeKart(state.karts[2], 1.328, 28, { boost: true, lap: 2 });
    placeKart(state.karts[3], 1.310, -32, { drifting: true, charge: 0.7, driftDir: -1, lap: 2 });
    placeKart(state.karts[4], 1.388, -18, { lap: 2 });
    placeKart(state.karts[5], 1.292, 12, { shield: true, lap: 2 });
    placeKart(state.karts[6], 1.274, -26, { lap: 2 });
    placeKart(state.karts[7], 1.256, 24, { lap: 2 });
    layTrailBehind(state.karts[0], 1.295, 1.343, -10);
    layTrailBehind(state.karts[3], 1.262, 1.308, -30);
    state.shells.push({ x: state.karts[4].x - 60, y: state.karts[4].y - 30, angle: state.karts[4].angle, speed: 560, owner: 0, targetId: 4, born: state.time });
    const p = state.karts[0];
    state.shotCamera = { x: p.x + Math.cos(p.angle) * 40, y: p.y + Math.sin(p.angle) * 40, scale: Math.min(W / 1350, H / 950) };
    announce('MIRA spun on ember fire!', 99);
  } else if (name === 'shortcut') {
    loadTrack(3);
    state.phase = 'racing'; state.raceTime = 132.7; state.kartScale = 1.2;
    const sc = state.track.shortcut;
    // Player mid-shortcut chord; rivals take the long way round on the main ribbon.
    const mid = state.chord.mid;
    placeKart(state.karts[0], sc.from + 0.06, 0, { item: 'star', lap: 3, boost: true });
    state.karts[0].x = mid.x; state.karts[0].y = mid.y;
    state.karts[0].angle = Math.atan2(state.chord.b.y - mid.y, state.chord.b.x - mid.x);
    placeKart(state.karts[1], sc.from + 0.075, -18, { lap: 3, drifting: true, charge: 0.8 });
    placeKart(state.karts[2], sc.from + 0.045, 22, { lap: 3, shield: true });
    placeKart(state.karts[3], sc.from - 0.01, -10, { lap: 3 });
    placeKart(state.karts[4], sc.from + 0.10, 14, { lap: 3, boost: true });
    placeKart(state.karts[5], sc.from - 0.035, 24, { lap: 3 });
    placeKart(state.karts[6], sc.from + 0.125, -22, { lap: 3 });
    placeKart(state.karts[7], sc.from - 0.06, 0, { lap: 3, spin: true });
    layTrailBehind(state.karts[1], sc.from + 0.02, sc.from + 0.073, -16);
    state.shotCamera = { x: mid.x, y: mid.y, scale: Math.min(W / 1450, H / 1020) };
    announce('FINAL LAP — shortcut!', 99);
  } else if (name === 'podium') {
    loadTrack(0);
    state.phase = 'podium'; state.raceTime = 168.4; state.cupMode = true; state.cupComplete = false;
    const times = [168.4, 171.2, 173.9, 176.5, 179.1, 182.8, 186.3, 190.6];
    const orderIds = [0, 2, 1, 4, 3, 6, 5, 7];
    orderIds.forEach((id, i) => {
      const kart = state.karts[id];
      kart.position = i + 1; kart.finished = true; kart.finishTime = times[i];
    });
    state.cupPoints = [15, 10, 12, 6, 8, 1, 4, 2];
    orderIds.forEach((id, i) => { state.karts[id].racePoints = [15, 12, 10, 8, 6, 4, 2, 1][i]; });
    for (let i = 0; i < 260; i++) { spawnConfetti(); const p = state.particles[i]; p.y = Math.random() * H; }
  }
  updatePositions();
  if (name === 'podium') { // keep staged order (all finished, sorted by time already)
    const times = [168.4, 171.2, 173.9, 176.5, 179.1, 182.8, 186.3, 190.6];
    const orderIds = [0, 2, 1, 4, 3, 6, 5, 7];
    orderIds.forEach((id, i) => { state.karts[id].position = i + 1; state.karts[id].finishTime = times[i]; });
  }
  updateCamera(1);
}

loadTrack(0);
if (SHOT) stageShot(SHOT);

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  if (!SHOT) {
    state.time += dt;
    state.shake = Math.max(0, state.shake - dt);
    if (state.phase === 'countdown') {
      state.countdown -= dt;
      const beep = Math.ceil(state.countdown);
      if (beep !== state.lastCountdownBeep && beep >= 0) { state.lastCountdownBeep = beep; sound.countdown(beep === 0); }
      if (state.countdown <= -0.7) state.phase = 'racing';
    } else if (state.phase === 'racing') {
      stepRace(dt);
    }
    stepParticles(dt);
    if (state.phase === 'podium' && Math.random() < dt * 6) spawnConfetti();
    updateCamera(dt);
  } else {
    state.time += dt * 0.25; // gentle glow/bob animation, staged positions hold
    stepParticles(dt * 0.6);
    if (SHOT === 'podium' && state.particles.length < 160) for (let i = 0; i < 40; i++) spawnConfetti();
  }
  render();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
