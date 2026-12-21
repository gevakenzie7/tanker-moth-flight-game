// The archipelago: 12 airfields on seeded islands, joined by 36 named routes.
// Terrain height is a pure function of position, so every load is identical.
import { AIRFIELD_COUNT, ROUTE_COUNT } from './config.js';

const NAMES = [
  'MOTH HARBOR', 'KESTREL FLATS', 'BRINE COVE', 'TALLOW FIELD',
  'GULL REACH', 'EMBER STRIP', 'SALT PAN', 'HERON MARSH',
  'COPPER BAY', 'FENWICK', 'LOW LANTERN', 'ASH QUAY',
];

// Airfields sit on a loose ring with seeded jitter; each is an island peak.
export const AIRFIELDS = NAMES.map((name, i) => {
  const a = (i / AIRFIELD_COUNT) * Math.PI * 2;
  const ring = 5200 + Math.sin(i * 12.9898) * 900;
  return {
    id: i,
    name,
    code: 'RWY ' + String(i + 1).padStart(2, '0'),
    x: Math.cos(a) * ring,
    z: Math.sin(a) * ring,
    heading: (i * 47) % 360,
    elevation: 18 + (i % 4) * 7,
  };
});

// 36 routes: every airfield flies three legs a day, to three different fields.
export const ROUTES = Array.from({ length: ROUTE_COUNT }, (_, i) => {
  const from = AIRFIELDS[i % AIRFIELD_COUNT];
  let toIndex = (i * 5 + 3 + Math.floor(i / AIRFIELD_COUNT) * 4) % AIRFIELD_COUNT;
  if (toIndex === from.id) toIndex = (toIndex + 1) % AIRFIELD_COUNT;
  const to = AIRFIELDS[toIndex];
  const distance = Math.round(Math.hypot(to.x - from.x, to.z - from.z));
  return { id: i, from, to, distance, name: from.name + ' -> ' + to.name };
});

function islandHeight(x, z) {
  let h = -26;
  for (const field of AIRFIELDS) {
    const d2 = (x - field.x) ** 2 + (z - field.z) ** 2;
    h += 110 * Math.exp(-d2 / (2 * 1700 ** 2));
    h += 150 * Math.exp(-d2 / (2 * 760 ** 2));
  }
  // Ridges between islands so a low route has something to climb over.
  h += 26 * Math.sin(x * 0.00042 + 1.7) * Math.cos(z * 0.00038 - 0.6);
  h += 13 * Math.sin((x + z) * 0.0011);
  h += 9 * Math.sin(x * 0.004) * Math.sin(z * 0.0034);
  return h;
}

export function terrainHeight(x, z) {
  let h = islandHeight(x, z);
  // Flatten a pad around each runway so landings are possible everywhere.
  for (const field of AIRFIELDS) {
    const d = Math.hypot(x - field.x, z - field.z);
    if (d < 520) {
      const t = Math.max(0, (d - 300) / 220);
      h = field.elevation + (h - field.elevation) * t * t;
    }
  }
  return h;
}

// Colour is information: altitude bands plus patchwork fields on low land.
export function terrainColour(x, z, h) {
  if (h < 2) return '#2c6e6a';
  if (h < 12) return '#d9c491';
  if (h < 70) {
    const cell = Math.abs(Math.floor(x / 340) * 7 + Math.floor(z / 340) * 13) % 4;
    return ['#7fa653', '#93b25e', '#6d9a4e', '#a8b866'][cell];
  }
  if (h < 235) return '#4e7d46';
  if (h < 320) return '#7d7461';
  return '#e8e4d8';
}

export function routeForSortie(sortieIndex) {
  return ROUTES[sortieIndex % ROUTE_COUNT];
}

export function dayForSortie(sortieIndex) {
  return Math.floor(sortieIndex / ROUTE_COUNT) + 1;
}
