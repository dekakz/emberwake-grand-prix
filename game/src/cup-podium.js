// cup-podium.js — scored finish: podium steps for the top three, all eight times,
// cup points, championship table across the four circuits, trophy and confetti.

import { CUP_POINTS, TRACKS } from './track-definitions.js';
import { formatRaceTime } from './hud-lap-position.js';
import { drawKart } from './render-karts-effects.js';

export function awardCupPoints(state) {
  const order = [...state.karts].sort((a, b) => a.position - b.position);
  order.forEach((kart, i) => { state.cupPoints[kart.id] += CUP_POINTS[i]; kart.racePoints = CUP_POINTS[i]; });
  return order;
}

export function drawPodium(ctx, state, W, H) {
  // Dusk backdrop with festival bunting.
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, '#241445'); g.addColorStop(0.6, '#3a1e52'); g.addColorStop(1, '#17102e');
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  const bunt = ['#ff5a3c', '#ffcf3f', '#2ec4b6', '#f15bb5', '#4361ee'];
  for (let row = 0; row < 2; row++) {
    ctx.strokeStyle = 'rgba(245,242,232,0.5)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(-10, 26 + row * 44);
    ctx.quadraticCurveTo(W / 2, 86 + row * 44, W + 10, 26 + row * 44); ctx.stroke();
    for (let i = 0; i < 22; i++) {
      const t = i / 21, x = t * W;
      const y = (1 - t) * (1 - t) * (26 + row * 44) + 2 * (1 - t) * t * (86 + row * 44) + t * t * (26 + row * 44);
      ctx.fillStyle = bunt[(i + row * 2) % bunt.length];
      ctx.beginPath(); ctx.moveTo(x - 13, y); ctx.lineTo(x + 13, y); ctx.lineTo(x, y + 30); ctx.closePath(); ctx.fill();
    }
  }

  const order = [...state.karts].sort((a, b) => a.position - b.position);
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillStyle = '#ffe97a'; ctx.font = '900 46px system-ui, sans-serif';
  ctx.fillText(state.cupComplete ? '🏆 EMBERWAKE CUP CHAMPION 🏆' : `${state.track.name.toUpperCase()} — FINISH`, W / 2, 128);

  // Podium steps with the top three karts parked on them.
  const baseY = H - 120, cx = W * 0.34;
  const steps = [
    { kart: order[1], x: cx - 190, h: 92, label: '2' },
    { kart: order[0], x: cx, h: 142, label: '1' },
    { kart: order[2], x: cx + 190, h: 62, label: '3' },
  ];
  for (const step of steps) {
    if (!step.kart) continue;
    ctx.fillStyle = step.label === '1' ? '#c9922e' : step.label === '2' ? '#9aa3b2' : '#a86a3c';
    ctx.beginPath(); ctx.roundRect(step.x - 82, baseY - step.h, 164, step.h, 8); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.25)';
    ctx.fillRect(step.x - 82, baseY - step.h, 164, 10);
    ctx.fillStyle = '#1c1428'; ctx.font = '900 52px system-ui, sans-serif';
    ctx.fillText(step.label, step.x, baseY - step.h / 2 + 8);
    const ghost = { ...step.kart, x: step.x, y: baseY - step.h - 34, angle: -0.12, drifting: false, spinTimer: 0, boostTimer: 0, starTimer: 0, shieldTimer: 0, flashTimer: 0 };
    ctx.save(); ctx.translate(step.x, baseY - step.h - 34); ctx.scale(1.7, 1.7); ctx.translate(-step.x, -(baseY - step.h - 34));
    drawKart(ctx, ghost, state, false);
    ctx.restore();
    ctx.fillStyle = step.kart.id === 0 ? '#ffe97a' : '#f5f2e8';
    ctx.font = '900 22px system-ui, sans-serif';
    ctx.fillText(step.kart.name, step.x, baseY - step.h - 96);
    ctx.fillStyle = 'rgba(245,242,232,0.85)'; ctx.font = 'bold 17px system-ui, sans-serif';
    ctx.fillText(formatRaceTime(step.kart.finishTime), step.x, baseY - step.h - 70);
  }
  // Trophy above the winner.
  drawTrophy(ctx, cx, baseY - 142 - 168);

  // Full results table: all eight, times, points, cup total.
  const tx = W * 0.62, ty = 178, tw = W * 0.345, rowH = 44;
  ctx.fillStyle = 'rgba(12,10,26,0.82)';
  ctx.beginPath(); ctx.roundRect(tx, ty, tw, rowH * 8 + 54, 14); ctx.fill();
  ctx.strokeStyle = 'rgba(255,179,71,0.6)'; ctx.lineWidth = 2; ctx.stroke();
  ctx.fillStyle = '#ffb347'; ctx.font = '900 19px system-ui, sans-serif'; ctx.textAlign = 'left';
  ctx.fillText('RESULTS', tx + 20, ty + 27);
  ctx.textAlign = 'right';
  ctx.fillText('TIME', tx + tw - 128, ty + 27);
  ctx.fillText('PTS', tx + tw - 66, ty + 27);
  ctx.fillText('CUP', tx + tw - 18, ty + 27);
  order.forEach((kart, i) => {
    const ry = ty + 54 + i * rowH + rowH / 2;
    if (kart.id === 0) { ctx.fillStyle = 'rgba(255,207,63,0.2)'; ctx.fillRect(tx + 8, ry - rowH / 2 + 3, tw - 16, rowH - 6); }
    ctx.fillStyle = kart.colour;
    ctx.beginPath(); ctx.roundRect(tx + 18, ry - 11, 22, 22, 6); ctx.fill();
    ctx.textAlign = 'left';
    ctx.fillStyle = kart.id === 0 ? '#ffe97a' : '#f5f2e8'; ctx.font = '900 20px system-ui, sans-serif';
    ctx.fillText(`${i + 1}. ${kart.name}`, tx + 52, ry);
    ctx.textAlign = 'right'; ctx.font = 'bold 18px system-ui, sans-serif';
    ctx.fillText(formatRaceTime(kart.finishTime), tx + tw - 128, ry);
    ctx.fillStyle = '#8be9c9';
    ctx.fillText(`+${kart.racePoints ?? CUP_POINTS[i]}`, tx + tw - 66, ry);
    ctx.fillStyle = '#ffe97a';
    ctx.fillText(String(state.cupPoints[kart.id]), tx + tw - 18, ry);
  });

  ctx.textAlign = 'center';
  ctx.fillStyle = '#f5f2e8'; ctx.font = '900 21px system-ui, sans-serif';
  const next = state.cupComplete
    ? 'ENTER — new cup · 1-4 — single race'
    : `ENTER — next circuit: ${TRACKS[(state.trackIndex + 1) % TRACKS.length].name}`;
  ctx.fillText(next, W / 2, H - 52);
  ctx.fillStyle = 'rgba(245,242,232,0.7)'; ctx.font = 'bold 15px system-ui, sans-serif';
  ctx.fillText(`Circuit ${state.trackIndex + 1} of 4 · your drift-fire trail boosts you and spins rivals`, W / 2, H - 24);
}

function drawTrophy(ctx, x, y) {
  ctx.save(); ctx.translate(x, y);
  ctx.fillStyle = '#ffcf3f';
  ctx.beginPath();
  ctx.moveTo(-30, -34); ctx.lineTo(30, -34); ctx.lineTo(24, 8);
  ctx.quadraticCurveTo(18, 30, 0, 30); ctx.quadraticCurveTo(-18, 30, -24, 8);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = '#c9922e'; ctx.lineWidth = 6;
  ctx.beginPath(); ctx.arc(-36, -16, 15, 1.2, 4.4); ctx.stroke();
  ctx.beginPath(); ctx.arc(36, -16, 15, -1.2, 1.9); ctx.stroke();
  ctx.fillStyle = '#c9922e';
  ctx.fillRect(-6, 30, 12, 16);
  ctx.beginPath(); ctx.roundRect(-24, 46, 48, 10, 3); ctx.fill();
  ctx.fillStyle = '#fff3c9'; ctx.font = '900 26px system-ui, sans-serif';
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText('★', 0, -6);
  ctx.restore();
}
