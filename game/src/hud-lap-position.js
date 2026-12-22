// hud-lap-position.js — race HUD that serves the scene, never replaces it: lap counter,
// position, timer, item slot, live standings, minimap, countdown and centre messages.

import { ITEMS } from './items-comeback.js';
import { TOTAL_LAPS } from './track-definitions.js';

export function formatRaceTime(seconds) {
  if (seconds == null || !isFinite(seconds)) return '--:--.-';
  const m = Math.floor(seconds / 60), s = seconds - m * 60;
  return `${m}:${s.toFixed(1).padStart(4, '0')}`;
}

function panel(ctx, x, y, w, h, r = 12) {
  ctx.fillStyle = 'rgba(12,10,26,0.78)';
  ctx.beginPath(); ctx.roundRect(x, y, w, h, r); ctx.fill();
  ctx.strokeStyle = 'rgba(255,179,71,0.55)'; ctx.lineWidth = 1.6; ctx.stroke();
}

export function drawRaceHud(ctx, state, W, H) {
  const player = state.karts[0];
  ctx.textBaseline = 'middle';

  // Lap + position, top-left, big enough to read at thumbnail size.
  panel(ctx, 16, 14, 252, 76);
  ctx.textAlign = 'left';
  ctx.fillStyle = '#ffe97a'; ctx.font = '900 34px system-ui, sans-serif';
  ctx.fillText(`LAP ${Math.min(player.lap, TOTAL_LAPS)}/${TOTAL_LAPS}`, 30, 40);
  ctx.fillStyle = '#f5f2e8'; ctx.font = '900 30px system-ui, sans-serif';
  ctx.fillText(`POS ${player.position}/8`, 30, 72);
  ctx.fillStyle = '#ffb347'; ctx.font = 'bold 19px system-ui, sans-serif'; ctx.textAlign = 'right';
  ctx.fillText(formatRaceTime(state.raceTime), 256, 40);
  ctx.fillStyle = 'rgba(245,242,232,0.75)'; ctx.font = 'bold 13px system-ui, sans-serif';
  ctx.fillText(player.bestLap ? `BEST ${formatRaceTime(player.bestLap)}` : '', 256, 70);

  // Item slot, top-right: icon + name, flashes on pickup.
  const slotW = 196;
  panel(ctx, W - slotW - 16, 14, slotW, 76);
  if (player.item) {
    const item = ITEMS[player.item];
    ctx.fillStyle = item.colour; ctx.font = '900 40px system-ui, sans-serif'; ctx.textAlign = 'left';
    ctx.fillText(item.icon, W - slotW + 2, 52);
    ctx.fillStyle = '#f5f2e8'; ctx.font = '900 17px system-ui, sans-serif';
    ctx.fillText(item.name, W - slotW + 52, 42);
    ctx.fillStyle = 'rgba(245,242,232,0.7)'; ctx.font = 'bold 12px system-ui, sans-serif';
    ctx.fillText('press E / click', W - slotW + 52, 66);
  } else {
    ctx.fillStyle = 'rgba(245,242,232,0.55)'; ctx.font = '900 30px system-ui, sans-serif'; ctx.textAlign = 'left';
    ctx.fillText('?', W - slotW + 8, 52);
    ctx.font = 'bold 14px system-ui, sans-serif';
    ctx.fillText('NO ITEM', W - slotW + 52, 42);
    ctx.fillStyle = 'rgba(245,242,232,0.55)'; ctx.font = 'bold 12px system-ui, sans-serif';
    ctx.fillText('grab a ? box', W - slotW + 52, 66);
  }
  if (player.itemFlash > 0) {
    ctx.strokeStyle = `rgba(255,233,122,${player.itemFlash})`; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.roundRect(W - slotW - 16, 14, slotW, 76, 12); ctx.stroke();
  }

  drawStandings(ctx, state, W);
  drawMinimap(ctx, state, W, H);

  // Speed, bottom-left.
  panel(ctx, 16, H - 62, 150, 48);
  ctx.textAlign = 'left'; ctx.fillStyle = '#f5f2e8'; ctx.font = '900 26px system-ui, sans-serif';
  ctx.fillText(`${Math.round(Math.abs(player.speed) * 0.36)}`, 30, H - 38);
  ctx.fillStyle = '#ffb347'; ctx.font = 'bold 13px system-ui, sans-serif';
  ctx.fillText('km/h', 92, H - 36);

  // Drift charge meter above the speedo while sliding.
  if (player.drifting) {
    const tier = player.driftCharge > 1.05 ? '#c77dff' : player.driftCharge > 0.55 ? '#ff9a2c' : '#4cc9f0';
    panel(ctx, 16, H - 96, 150, 26, 8);
    ctx.fillStyle = tier;
    ctx.beginPath(); ctx.roundRect(22, H - 90, 138 * Math.min(1, player.driftCharge / 1.3), 14, 6); ctx.fill();
    ctx.fillStyle = '#141021'; ctx.font = '900 11px system-ui, sans-serif';
    ctx.fillText('DRIFT FIRE', 28, H - 82);
  }

  if (state.message && state.time < state.messageUntil) {
    ctx.textAlign = 'center';
    ctx.font = '900 44px system-ui, sans-serif';
    ctx.lineWidth = 8; ctx.strokeStyle = 'rgba(12,10,26,0.85)';
    ctx.strokeText(state.message, W / 2, H * 0.16);
    ctx.fillStyle = '#ffe97a';
    ctx.fillText(state.message, W / 2, H * 0.16);
  }
}

function drawStandings(ctx, state, W) {
  const x = W - 172, y = 104, rowH = 23;
  panel(ctx, x, y, 156, rowH * 8 + 12, 10);
  const order = [...state.karts].sort((a, b) => a.position - b.position);
  ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
  order.forEach((kart, i) => {
    const ry = y + 17 + i * rowH;
    if (kart.id === 0) { ctx.fillStyle = 'rgba(255,207,63,0.22)'; ctx.fillRect(x + 5, ry - 10, 146, 20); }
    ctx.fillStyle = kart.colour;
    ctx.beginPath(); ctx.roundRect(x + 11, ry - 7, 14, 14, 4); ctx.fill();
    ctx.fillStyle = kart.id === 0 ? '#ffe97a' : '#f5f2e8';
    ctx.font = '900 14px system-ui, sans-serif';
    ctx.fillText(`${kart.position}. ${kart.name}`, x + 32, ry);
    if (kart.finished) {
      ctx.textAlign = 'right'; ctx.fillStyle = '#8be9c9'; ctx.font = 'bold 12px system-ui, sans-serif';
      ctx.fillText(formatRaceTime(kart.finishTime), x + 148, ry);
      ctx.textAlign = 'left';
    }
  });
}

function drawMinimap(ctx, state, W, H) {
  const mw = 190, mh = 140, x = W - mw - 16, y = H - mh - 16;
  panel(ctx, x, y, mw, mh, 12);
  const sx = mw / 1500, sy = mh / 1150;
  const px = wx => x + mw / 2 + wx * sx, py = wy => y + mh / 2 + wy * sy;
  ctx.beginPath();
  state.line.forEach((p, i) => { if (i % 4) return; const X = px(p.x), Y = py(p.y); i === 0 ? ctx.moveTo(X, Y) : ctx.lineTo(X, Y); });
  ctx.closePath();
  ctx.strokeStyle = 'rgba(245,242,232,0.75)'; ctx.lineWidth = 5; ctx.lineJoin = 'round'; ctx.stroke();
  ctx.strokeStyle = state.track.biome.roadEdge; ctx.lineWidth = 2; ctx.stroke();
  for (const kart of [...state.karts].reverse()) {
    ctx.fillStyle = kart.colour;
    ctx.beginPath(); ctx.arc(px(kart.x), py(kart.y), kart.id === 0 ? 6 : 4.5, 0, 6.29); ctx.fill();
    ctx.strokeStyle = kart.id === 0 ? '#fff' : 'rgba(0,0,0,0.5)'; ctx.lineWidth = 1.6; ctx.stroke();
  }
}

export function drawCountdown(ctx, state, W, H) {
  const n = Math.ceil(state.countdown);
  const label = state.countdown <= 0 ? 'GO!' : String(n);
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.font = '900 120px system-ui, sans-serif';
  ctx.lineWidth = 16; ctx.strokeStyle = 'rgba(12,10,26,0.9)';
  ctx.strokeText(label, W / 2, H * 0.42);
  ctx.fillStyle = label === 'GO!' ? '#06d6a0' : '#ffe97a';
  ctx.fillText(label, W / 2, H * 0.42);
  ctx.font = '900 26px system-ui, sans-serif';
  ctx.lineWidth = 7; ctx.strokeText(`${state.track.name} — ${TOTAL_LAPS} laps · drift to lay ember fire`, W / 2, H * 0.42 + 92);
  ctx.fillStyle = '#f5f2e8';
  ctx.fillText(`${state.track.name} — ${TOTAL_LAPS} laps · drift to lay ember fire`, W / 2, H * 0.42 + 92);
}
