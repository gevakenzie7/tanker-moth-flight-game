// Flight model and the one irreversible rule: fuel IS cargo, in one tank.
// Every litre the engine burns is a litre that will not be delivered, and the
// BURNED counter never resets inside a sortie. Glide and you burn nothing,
// but altitude and speed are the price.
import { TANK_LITRES, TOTAL_SORTIES } from './config.js';
import { routeForSortie, terrainHeight } from './world.js';

export function newSortie(sortieIndex) {
  const route = routeForSortie(sortieIndex);
  const dx = route.to.x - route.from.x;
  const dz = route.to.z - route.from.z;
  const dist = Math.hypot(dx, dz);
  // Start airborne a third of the way out, already owing the tank some litres.
  const startX = route.from.x + dx * 0.32;
  const startZ = route.from.z + dz * 0.32;
  return {
    sortie: sortieIndex,
    route,
    x: startX,
    z: startZ,
    alt: Math.max(terrainHeight(startX, startZ), route.from.elevation) + 420,
    heading: Math.atan2(dx, -dz),
    pitch: 0,
    bank: 0,
    speed: 68, // m/s
    throttle: 0.62,
    engineOn: true,
    burned: 118, // litres already gone getting here; they are not coming back
    delivered: 0,
    totalDelivered: 0,
    state: 'flying', // flying | landed | crashed | dry
    message: '',
    time: 0,
    dist,
  };
}

export function remainingLitres(s) {
  return Math.max(0, TANK_LITRES - s.burned);
}

// Burn rate: throttle is the throttle on your own cargo. Climbing costs extra,
// a cut engine burns exactly zero.
export function burnRatePerSecond(s) {
  if (!s.engineOn || s.state !== 'flying') return 0;
  const climb = Math.max(0, Math.sin(s.pitch)) * 2.4;
  return 0.35 + s.throttle * s.throttle * 3.1 + climb;
}

export function stepFlight(s, input, dt) {
  if (s.state !== 'flying') return s;
  s.time += dt;
  s.burned = Math.min(TANK_LITRES, s.burned + burnRatePerSecond(s) * dt);
  if (remainingLitres(s) <= 0 && s.engineOn) {
    s.engineOn = false;
    s.message = 'TANK DRY - GLIDE IT IN, NOTHING LEFT TO DELIVER';
  }

  const pitchTarget = input.pitch * 0.42;
  const bankTarget = input.bank * 0.85;
  s.pitch += (pitchTarget - s.pitch) * Math.min(1, dt * 2.2);
  s.bank += (bankTarget - s.bank) * Math.min(1, dt * 2.6);
  s.heading += Math.sin(s.bank) * dt * (34 / Math.max(28, s.speed)) * 1.9;

  const thrust = s.engineOn ? s.throttle * 26 : 0;
  const gravityAlongPath = -Math.sin(s.pitch) * 9.81;
  const drag = 0.0016 * s.speed * s.speed + Math.abs(Math.sin(s.bank)) * 1.4;
  s.speed = Math.max(18, Math.min(118, s.speed + (thrust + gravityAlongPath - drag) * dt));

  const vx = Math.sin(s.heading) * Math.cos(s.pitch) * s.speed;
  const vz = -Math.cos(s.heading) * Math.cos(s.pitch) * s.speed;
  s.x += vx * dt;
  s.z += vz * dt;
  s.alt += Math.sin(s.pitch) * s.speed * dt - (s.speed < 34 ? (34 - s.speed) * 0.22 * dt : 0);

  const ground = terrainHeight(s.x, s.z);
  if (s.alt <= ground + 4) {
    s.alt = ground + 4;
    const dest = s.route.to;
    const onRunway = Math.hypot(s.x - dest.x, s.z - dest.z) < 300;
    const gentle = Math.sin(s.pitch) * s.speed > -7 && s.speed < 62;
    if (onRunway && gentle) {
      s.state = 'landed';
      s.delivered = remainingLitres(s);
      s.totalDelivered += s.delivered;
      s.message = 'DELIVERED ' + Math.round(s.delivered) + ' L - BURNED ' +
        Math.round(s.burned) + ' L OF YOUR OWN CARGO';
    } else {
      s.state = 'crashed';
      s.message = onRunway ? 'TOO FAST / TOO STEEP - CARGO LOST'
        : 'DOWN OFF-RUNWAY - ' + Math.round(remainingLitres(s)) + ' L NEVER ARRIVED';
    }
  }
  return s;
}

export function nextSortie(s) {
  const next = newSortie((s.sortie + 1) % TOTAL_SORTIES);
  next.totalDelivered = s.totalDelivered;
  return next;
}

export function distanceToDestination(s) {
  return Math.hypot(s.route.to.x - s.x, s.route.to.z - s.z);
}

export function bearingToDestination(s) {
  return Math.atan2(s.route.to.x - s.x, -(s.route.to.z - s.z));
}
