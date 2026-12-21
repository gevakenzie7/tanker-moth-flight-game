// Entry point: input, game loop, and deterministic screenshot states (?shot=1..4)
// that place the same aircraft on real routes with real tank numbers.
import { newSortie, nextSortie, stepFlight } from './flight.js';
import { drawWorld } from './render.js';
import { drawHud } from './hud.js';
import { terrainHeight } from './world.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const view = { w: canvas.width, h: canvas.height, horizon: canvas.height * 0.42 };
const keys = new Set();
const mouse = { x: 0.5, y: 0.5, active: false };
let paused = false;
let state = newSortie(213); // day 6, route 34: mid-campaign, counters already live
state.totalDelivered = 41280;

function placeOnRoute(s, fraction, altAbove, burned, bank, pitch, throttle, engineOn) {
  const dx = s.route.to.x - s.route.from.x;
  const dz = s.route.to.z - s.route.from.z;
  s.x = s.route.from.x + dx * fraction;
  s.z = s.route.from.z + dz * fraction;
  s.alt = Math.max(terrainHeight(s.x, s.z), s.route.to.elevation) + altAbove;
  s.heading = Math.atan2(dx, -dz);
  s.burned = burned;
  s.bank = bank;
  s.pitch = pitch;
  s.throttle = throttle;
  s.engineOn = engineOn;
  s.speed = engineOn ? 74 : 58;
  return s;
}

function applyShot(n) {
  if (n === 1) {
    state = placeOnRoute(newSortie(630), 0.84, 340, 342, -0.18, 0.02, 0.62, true);
  } else if (n === 2) {
    state = placeOnRoute(newSortie(511), 0.78, 480, 196, 0.52, -0.14, 0, false);
    state.message = 'ENGINE CUT - GLIDING ON CARGO YOU REFUSE TO BURN';
  } else if (n === 3) {
    state = placeOnRoute(newSortie(1112), 0.9, 170, 511, 0.05, -0.08, 0.3, true);
  } else if (n === 4) {
    state = placeOnRoute(newSortie(1793), 0.55, 720, 88, -0.34, 0.28, 1, true);
    state.message = 'FULL THROTTLE CLIMB: 4.1 L/s OF CARGO, GONE';
  }
  state.totalDelivered = state.sortie * 431;
  draw(2.4);
}

function readInput() {
  const pitch = (keys.has('ArrowUp') || keys.has('KeyW') ? 1 : 0) -
    (keys.has('ArrowDown') || keys.has('KeyS') ? 1 : 0) +
    (mouse.active ? (0.5 - mouse.y) * 1.4 : 0);
  const bank = (keys.has('ArrowRight') || keys.has('KeyD') ? 1 : 0) -
    (keys.has('ArrowLeft') || keys.has('KeyA') ? 1 : 0) +
    (mouse.active ? (mouse.x - 0.5) * 1.8 : 0);
  return {
    pitch: Math.max(-1, Math.min(1, pitch)),
    bank: Math.max(-1, Math.min(1, bank)),
  };
}

function draw(tick) {
  drawWorld(ctx, state, view, tick);
  drawHud(ctx, state, view);
}

addEventListener('keydown', (event) => {
  keys.add(event.code);
  if (event.code === 'Space') {
    state.engineOn = !state.engineOn && state.burned < 900;
    event.preventDefault();
  }
  if (event.code === 'KeyR') state = nextSortie(state);
  if (event.code === 'KeyP') paused = !paused;
  if (event.code === 'ShiftLeft' || event.code === 'ShiftRight') {
    state.throttle = Math.min(1, state.throttle + 0.08);
  }
  if (event.code === 'ControlLeft' || event.code === 'ControlRight') {
    state.throttle = Math.max(0, state.throttle - 0.08);
  }
});
addEventListener('keyup', (event) => keys.delete(event.code));
canvas.addEventListener('pointermove', (event) => {
  const rect = canvas.getBoundingClientRect();
  mouse.x = (event.clientX - rect.left) / rect.width;
  mouse.y = (event.clientY - rect.top) / rect.height;
  mouse.active = true;
});
canvas.addEventListener('pointerleave', () => { mouse.active = false; });

const shot = Number(new URLSearchParams(location.search).get('shot') || 0);
if (shot >= 1 && shot <= 4) {
  applyShot(shot);
} else {
  let last = performance.now();
  const frame = (now) => {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    if (!paused) {
      if (keys.has('ShiftLeft') || keys.has('ShiftRight')) {
        state.throttle = Math.min(1, state.throttle + dt * 0.5);
      }
      if (keys.has('ControlLeft') || keys.has('ControlRight')) {
        state.throttle = Math.max(0, state.throttle - dt * 0.5);
      }
      stepFlight(state, readInput(), dt);
    }
    draw(now / 1000);
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
}
