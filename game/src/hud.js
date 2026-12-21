// HUD: every element is live system state. The split tank bar is the game:
// orange litres are burned forever, green litres can still be delivered.
import {
  CAMPAIGN_DAYS, PALETTE, ROUTE_COUNT, SCALE_LINE, TANK_LITRES, TITLE, TOTAL_SORTIES,
} from './config.js';
import { AIRFIELDS, dayForSortie } from './world.js';
import { burnRatePerSecond, distanceToDestination, remainingLitres } from './flight.js';

function panel(ctx, x, y, w, h) {
  ctx.fillStyle = PALETTE.paper;
  ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = PALETTE.ink;
  ctx.lineWidth = 2;
  ctx.strokeRect(x, y, w, h);
}

function label(ctx, text, x, y, size, colour, align) {
  ctx.fillStyle = colour || PALETTE.ink;
  ctx.font = 'bold ' + (size || 15) + 'px system-ui, sans-serif';
  ctx.textAlign = align || 'left';
  ctx.fillText(text, x, y);
}

function drawTitle(ctx, s) {
  panel(ctx, 18, 16, 648, 74);
  label(ctx, TITLE.toUpperCase(), 34, 46, 23);
  label(ctx, SCALE_LINE, 34, 74, 17, PALETTE.burn);
}

function drawInstruments(ctx, s) {
  const hdg = ((s.heading * 180) / Math.PI + 360) % 360;
  const vs = Math.sin(s.pitch) * s.speed;
  const rows = [
    ['ALT', Math.round(s.alt) + ' m'],
    ['SPD', Math.round(s.speed * 1.94) + ' kt'],
    ['HDG', String(Math.round(hdg)).padStart(3, '0') + ' deg'],
    ['V/S', (vs >= 0 ? '+' : '') + vs.toFixed(1) + ' m/s'],
    ['THR', s.engineOn ? Math.round(s.throttle * 100) + '%' : 'CUT'],
    ['BURN', burnRatePerSecond(s).toFixed(1) + ' L/s'],
  ];
  panel(ctx, 18, 108, 196, 196);
  label(ctx, 'INSTRUMENTS', 32, 134, 14, PALETTE.muted);
  rows.forEach((row, i) => {
    const y = 162 + i * 24;
    label(ctx, row[0], 32, y, 16, PALETTE.muted);
    label(ctx, row[1], 198, y, 17, row[0] === 'BURN' ? PALETTE.burn : PALETTE.ink, 'right');
  });
}

function drawRoutePanel(ctx, s) {
  const route = s.route;
  const dist = distanceToDestination(s);
  const eta = s.speed > 5 ? Math.round(dist / s.speed) : 0;
  const burnToArrive = burnRatePerSecond(s) * eta;
  panel(ctx, 916, 16, 346, 150);
  label(ctx, 'ROUTE ' + (route.id + 1) + '/' + ROUTE_COUNT + '  -  SORTIE ' +
    (s.sortie + 1) + '/' + TOTAL_SORTIES.toLocaleString('en-US'), 932, 42, 16);
  label(ctx, route.from.name, 932, 68, 17);
  label(ctx, '-> ' + route.to.code + ' ' + route.to.name, 932, 92, 18, PALETTE.burn);
  label(ctx, Math.round(dist) + ' m to runway - ETA ' + eta + ' s', 932, 118, 15, PALETTE.muted);
  label(ctx, 'at this throttle you burn ' + Math.round(burnToArrive) +
    ' more litres', 932, 142, 15, PALETTE.muted);
}

function drawRouteMap(ctx, s) {
  const x = 1012;
  const y = 182;
  const size = 250;
  panel(ctx, x, y, size, size - 34);
  label(ctx, '36 ROUTES - 12 FIELDS', x + 14, y + 24, 13, PALETTE.muted);
  const px = (field) => x + size / 2 + field.x * 0.016;
  const py = (field) => y + 118 + field.z * 0.016;
  ctx.strokeStyle = 'rgba(67,83,74,0.5)';
  ctx.lineWidth = 1;
  for (const field of AIRFIELDS) {
    ctx.beginPath();
    ctx.moveTo(px(s.route.from), py(s.route.from));
    ctx.lineTo(px(field), py(field));
    ctx.stroke();
  }
  ctx.strokeStyle = PALETTE.burn;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(px(s.route.from), py(s.route.from));
  ctx.lineTo(px(s.route.to), py(s.route.to));
  ctx.stroke();
  for (const field of AIRFIELDS) {
    ctx.fillStyle = field.id === s.route.to.id ? PALETTE.burn : PALETTE.ink;
    ctx.beginPath();
    ctx.arc(px(field), py(field), field.id === s.route.to.id ? 6 : 4, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = PALETTE.deliver;
  ctx.beginPath();
  ctx.arc(x + size / 2 + s.x * 0.016, y + 118 + s.z * 0.016, 5, 0, Math.PI * 2);
  ctx.fill();
}

function drawTankBar(ctx, s, view) {
  const x = 316;
  const y = view.h - 96;
  const w = view.w - 632;
  const burnedFrac = s.burned / TANK_LITRES;
  panel(ctx, x - 16, y - 40, w + 32, 118);
  label(ctx, 'ONE TANK: FUEL = CARGO', x, y - 14, 16);
  label(ctx, 'glide (Space) burns 0 L/s', x + w, y - 14, 14, PALETTE.muted, 'right');
  ctx.fillStyle = PALETTE.burn;
  ctx.fillRect(x, y, w * burnedFrac, 40);
  ctx.fillStyle = PALETTE.deliver;
  ctx.fillRect(x + w * burnedFrac, y, w * (1 - burnedFrac), 40);
  ctx.strokeStyle = PALETTE.ink;
  ctx.lineWidth = 2;
  ctx.strokeRect(x, y, w, 40);
  // 100-litre ticks so the split can be read at a glance.
  ctx.strokeStyle = 'rgba(244,239,224,0.85)';
  ctx.lineWidth = 1;
  for (let litre = 100; litre < TANK_LITRES; litre += 100) {
    const tx = x + (w * litre) / TANK_LITRES;
    ctx.beginPath();
    ctx.moveTo(tx, y);
    ctx.lineTo(tx, y + 40);
    ctx.stroke();
  }
  label(ctx, 'BURNED ' + Math.round(s.burned) + ' L - GONE', x, y + 66, 18, PALETTE.burn);
  label(ctx, 'DELIVERABLE ' + Math.round(remainingLitres(s)) + ' L', x + w, y + 66, 18,
    PALETTE.deliver, 'right');
}

function drawCampaignStrip(ctx, s, view) {
  const day = dayForSortie(s.sortie);
  panel(ctx, 18, view.h - 136, 266, 118);
  label(ctx, 'CAMPAIGN DAY ' + day + '/' + CAMPAIGN_DAYS, 32, view.h - 108, 16);
  label(ctx, 'DELIVERED SO FAR', 32, view.h - 86, 13, PALETTE.muted);
  label(ctx, Math.round(s.totalDelivered).toLocaleString('en-US') + ' L', 32, view.h - 62, 20, PALETTE.deliver);
  for (let d = 1; d <= CAMPAIGN_DAYS; d++) {
    ctx.fillStyle = d < day ? PALETTE.deliver : d === day ? PALETTE.burn : 'rgba(23,33,27,0.28)';
    const row = Math.floor((d - 1) / 30);
    ctx.fillRect(32 + ((d - 1) % 30) * 8, view.h - 50 + row * 18, 5, 13);
  }
}

function drawControls(ctx, s, view) {
  panel(ctx, view.w - 284, view.h - 136, 266, 118);
  label(ctx, s.engineOn ? 'ENGINE ON - BURNING CARGO' : 'ENGINE CUT - GLIDING FREE',
    view.w - 268, view.h - 108, 15, s.engineOn ? PALETTE.burn : PALETTE.deliver);
  label(ctx, 'Space: cut / restart engine', view.w - 268, view.h - 82, 14, PALETTE.muted);
  label(ctx, 'Shift/Ctrl: throttle = burn rate', view.w - 268, view.h - 60, 14, PALETTE.muted);
  label(ctx, 'Land gentle on ' + s.route.to.code + ' to deliver', view.w - 268, view.h - 38, 14, PALETTE.muted);
}

export function drawHud(ctx, s, view) {
  drawTitle(ctx, s);
  drawInstruments(ctx, s);
  drawRoutePanel(ctx, s);
  drawRouteMap(ctx, s);
  drawCampaignStrip(ctx, s, view);
  drawControls(ctx, s, view);
  drawTankBar(ctx, s, view);
  if (s.message) {
    panel(ctx, view.w / 2 - 300, 118, 600, 52);
    label(ctx, s.message, view.w / 2, 151, 18, PALETTE.burn, 'center');
  }
  if (s.state === 'flying' && !s.message) {
    label(ctx, 'WASD/arrows fly - Shift/Ctrl throttle - Space cut engine & glide - R next sortie',
      view.w / 2, 112, 14, PALETTE.ink, 'center');
  }
}
