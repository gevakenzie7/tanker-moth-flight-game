// Chase-view renderer: projected terrain mesh, the destination runway ahead,
// and the Tanker Moth large in frame with its belly tank painted as a gauge.
import { PALETTE, TANK_LITRES } from './config.js';
import { AIRFIELDS, terrainColour, terrainHeight } from './world.js';
import { distanceToDestination, remainingLitres } from './flight.js';

const FOCAL = 760;

export function project(s, view, wx, wz, wy) {
  const fx = Math.sin(s.heading);
  const fz = -Math.cos(s.heading);
  const rx = Math.cos(s.heading);
  const rz = Math.sin(s.heading);
  const dx = wx - s.x;
  const dz = wz - s.z;
  const depth = dx * fx + dz * fz;
  const lateral = dx * rx + dz * rz;
  if (depth < 24) return null;
  return {
    x: view.w / 2 + (lateral / depth) * FOCAL,
    y: view.horizon - ((wy - (s.alt + 26)) / depth) * FOCAL + s.pitch * 260,
    depth,
  };
}

function drawTerrain(ctx, s, view) {
  ctx.fillStyle = PALETTE.sky;
  ctx.fillRect(0, 0, view.w, view.h);
  // Flat sun disc, no gradient sky: one pale colour, terrain carries the scene.
  ctx.fillStyle = '#efe3bb';
  ctx.beginPath();
  ctx.arc(view.w * 0.78, 92, 34, 0, Math.PI * 2);
  ctx.fill();

  const fx = Math.sin(s.heading);
  const fz = -Math.cos(s.heading);
  const rx = Math.cos(s.heading);
  const rz = Math.sin(s.heading);
  const rows = 44;
  const cols = 46;
  const depths = [];
  for (let i = 0; i <= rows; i++) depths.push(170 * Math.pow(1.09, i));
  const grid = [];
  for (let i = 0; i <= rows; i++) {
    const d = depths[i];
    const row = [];
    for (let j = 0; j <= cols; j++) {
      const lat = (j / cols - 0.5) * 2.5 * d;
      const wx = s.x + fx * d + rx * lat;
      const wz = s.z + fz * d + rz * lat;
      const h = terrainHeight(wx, wz);
      row.push({ wx, wz, h, p: project(s, view, wx, wz, h) });
    }
    grid.push(row);
  }
  for (let i = rows - 1; i >= 0; i--) {
    for (let j = 0; j < cols; j++) {
      const a = grid[i][j];
      const b = grid[i][j + 1];
      const c = grid[i + 1][j + 1];
      const e = grid[i + 1][j];
      if (!a.p || !b.p || !c.p || !e.p) continue;
      const midH = (a.h + b.h + c.h + e.h) / 4;
      ctx.fillStyle = terrainColour((a.wx + c.wx) / 2, (a.wz + c.wz) / 2, midH);
      ctx.beginPath();
      ctx.moveTo(a.p.x, a.p.y);
      ctx.lineTo(b.p.x, b.p.y);
      ctx.lineTo(c.p.x, c.p.y);
      ctx.lineTo(e.p.x, e.p.y);
      ctx.closePath();
      ctx.fill();
    }
  }
}

function drawRunway(ctx, s, view, field, isDestination) {
  const a = (field.heading * Math.PI) / 180;
  const ux = Math.sin(a);
  const uz = -Math.cos(a);
  const vx = Math.cos(a);
  const vz = Math.sin(a);
  const halfLen = 310;
  const halfWid = 26;
  const corner = (along, side) => project(
    s, view,
    field.x + ux * along + vx * side,
    field.z + uz * along + vz * side,
    field.elevation + 2,
  );
  const pts = [corner(-halfLen, -halfWid), corner(halfLen, -halfWid),
    corner(halfLen, halfWid), corner(-halfLen, halfWid)];
  if (pts.some((p) => !p)) return;
  ctx.fillStyle = PALETTE.runway;
  ctx.beginPath();
  pts.forEach((p, i) => (i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)));
  ctx.closePath();
  ctx.fill();
  // Centreline dashes and threshold bars, drawn in world space.
  ctx.fillStyle = '#f4efe0';
  for (let along = -halfLen + 30; along < halfLen - 20; along += 64) {
    const p1 = corner(along, -2.4);
    const p2 = corner(along + 34, 2.4);
    if (p1 && p2) ctx.fillRect(Math.min(p1.x, p2.x), Math.min(p1.y, p2.y),
      Math.max(2, Math.abs(p2.x - p1.x)), Math.max(2, Math.abs(p2.y - p1.y)));
  }
  if (isDestination) {
    // Orange threshold lights: the accent marks where the cargo must arrive.
    ctx.fillStyle = PALETTE.burn;
    for (const side of [-halfWid, halfWid]) {
      for (let along = -halfLen; along <= halfLen; along += 62) {
        const p = corner(along, side);
        if (p) {
          ctx.beginPath();
          ctx.arc(p.x, p.y, Math.max(2, 900 / p.depth), 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }
  }
}

function drawDestinationMarker(ctx, s, view) {
  const dest = s.route.to;
  const p = project(s, view, dest.x, dest.z, dest.elevation + 240);
  if (!p) return;
  const dist = Math.round(distanceToDestination(s));
  ctx.strokeStyle = PALETTE.burn;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(p.x, p.y - 20);
  ctx.lineTo(p.x + 15, p.y);
  ctx.lineTo(p.x, p.y + 20);
  ctx.lineTo(p.x - 15, p.y);
  ctx.closePath();
  ctx.stroke();
  ctx.fillStyle = PALETTE.ink;
  ctx.font = 'bold 17px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(dest.code + ' ' + dest.name + '  ' + dist + ' m', p.x, p.y - 30);
}

function drawAircraft(ctx, s, view, tick) {
  const cx = view.w / 2;
  const cy = view.h * 0.66 + Math.sin(tick * 1.7) * 3;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(-s.bank * 0.55);
  const w = 470; // wingspan on screen: the aircraft fills the lower frame
  // Wings with rib lines and orange tips.
  ctx.fillStyle = '#8a6f4d';
  ctx.beginPath();
  ctx.moveTo(-w / 2, 26);
  ctx.lineTo(-52, -14);
  ctx.lineTo(52, -14);
  ctx.lineTo(w / 2, 26);
  ctx.lineTo(w / 2 - 18, 48);
  ctx.lineTo(-w / 2 + 18, 48);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(23,33,27,0.45)';
  ctx.lineWidth = 2;
  for (let i = -5; i <= 5; i++) {
    if (!i) continue;
    ctx.beginPath();
    ctx.moveTo(i * 18, -10);
    ctx.lineTo(i * 42, 44);
    ctx.stroke();
  }
  ctx.fillStyle = PALETTE.burn;
  ctx.fillRect(-w / 2, 22, 34, 24);
  ctx.fillRect(w / 2 - 34, 22, 34, 24);
  // Twin engine nacelles and spinning propellers.
  for (const side of [-1, 1]) {
    ctx.fillStyle = '#5d4c36';
    ctx.beginPath();
    ctx.ellipse(side * 118, 22, 26, 42, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(23,33,27,0.75)';
    ctx.lineWidth = 5;
    const spin = s.engineOn ? tick * 38 : 0.6;
    for (let k = 0; k < 3; k++) {
      const a = spin + (k * Math.PI * 2) / 3;
      ctx.beginPath();
      ctx.moveTo(side * 118, -16);
      ctx.lineTo(side * 118 + Math.cos(a) * 52, -16 + Math.sin(a) * 52);
      ctx.stroke();
    }
    ctx.fillStyle = PALETTE.ink;
    ctx.beginPath();
    ctx.arc(side * 118, -16, 7, 0, Math.PI * 2);
    ctx.fill();
  }
  // Fuselage, canopy, twin tail.
  ctx.fillStyle = '#a8845c';
  ctx.beginPath();
  ctx.ellipse(0, 6, 46, 88, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#31463e';
  ctx.beginPath();
  ctx.ellipse(0, -34, 27, 34, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#8a6f4d';
  ctx.fillRect(-86, 74, 172, 18);
  ctx.fillRect(-92, 44, 16, 48);
  ctx.fillRect(76, 44, 16, 48);
  // The belly tank IS the gauge: orange burned, green still deliverable.
  const tankW = 150;
  const burnedFrac = s.burned / TANK_LITRES;
  ctx.fillStyle = PALETTE.paper;
  ctx.fillRect(-tankW / 2 - 3, 96, tankW + 6, 24);
  ctx.fillStyle = PALETTE.burn;
  ctx.fillRect(-tankW / 2, 99, tankW * burnedFrac, 18);
  ctx.fillStyle = PALETTE.deliver;
  ctx.fillRect(-tankW / 2 + tankW * burnedFrac, 99, tankW * (1 - burnedFrac), 18);
  ctx.fillStyle = PALETTE.ink;
  ctx.font = 'bold 13px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(Math.round(remainingLitres(s)) + ' L LEFT TO DELIVER', 0, 138);
  ctx.restore();
}

export function drawWorld(ctx, s, view, tick) {
  drawTerrain(ctx, s, view);
  for (const field of AIRFIELDS) {
    if (Math.hypot(field.x - s.x, field.z - s.z) < 6500) {
      drawRunway(ctx, s, view, field, field.id === s.route.to.id);
    }
  }
  drawDestinationMarker(ctx, s, view);
  drawAircraft(ctx, s, view, tick);
}
