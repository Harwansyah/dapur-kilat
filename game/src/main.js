// Dapur Kilat — boot + game loop. A fixed 1/60 s step keeps the rules
// identical every run; rendering follows the world. With ?shot=<name> the
// game stages one scripted scene, paints it twice and stops, so a
// screenshot is a real render of the game's own code.

import { FIELD } from './config.js';
import { createInput } from './input.js';
import { draw } from './render.js';
import { createStagedWorld } from './shots.js';
import { createWorld, newGame, step } from './world.js';
import { ensureAudio, isMuted, toggleMute } from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusLine = document.getElementById('status');

const params = new URLSearchParams(window.location.search);
const shotName = params.get('shot');
const seed = Number(params.get('seed') || '1') || 1;

function loadBest() {
  try {
    return Number(window.localStorage.getItem('dapur-kilat-best') || '0') || 0;
  } catch { return 0; }
}
function saveBest(best) {
  try { window.localStorage.setItem('dapur-kilat-best', String(best)); } catch { /* private mode */ }
}

if (shotName) {
  // Staging mode: build the scene, paint twice, signal readiness.
  const world = createStagedWorld(shotName, seed);
  world.best = loadBest();
  draw(ctx, world);
  draw(ctx, world);
  statusLine.textContent = 'Dapur Kilat — shot ' + shotName + ' (seed ' + seed + ')';
  window.__shotReady = true;
} else {
  const world = createWorld(1234);
  world.best = loadBest();
  const input = createInput(canvas, world);

  // Losing the tab mid-service should not cost the day: auto-pause.
  window.addEventListener('blur', () => {
    if (world.state === 'play') world.state = 'pause';
  });

  const STEP = 1 / 60;
  let acc = 0;
  let last = performance.now();

  function frame(now) {
    requestAnimationFrame(frame);
    const elapsed = Math.min(0.25, (now - last) / 1000);
    last = now;

    // One-frame state keys.
    if (input.mute) toggleMute();
    if (input.confirm && world.state === 'title') {
      ensureAudio();
      newGame(world, (Date.now() % 100000) + 7);
    } else if (input.confirm && (world.state === 'over' || world.state === 'done')) {
      newGame(world, (Date.now() % 100000) + 7);
    }
    if (input.restart && (world.state === 'over' || world.state === 'done' || world.state === 'pause')) {
      newGame(world, (Date.now() % 100000) + 7);
    }
    if (input.pause && world.state === 'play') world.state = 'pause';
    else if (input.pause && world.state === 'pause') world.state = 'play';

    acc += elapsed;
    let guard = 0;
    while (acc >= STEP && guard++ < 5) {
      step(world, input, STEP);
      acc -= STEP;
    }
    if (guard >= 5) acc = 0;
    input.clearEdges();

    if (world.state === 'over' || world.state === 'done') saveBest(world.best);
    draw(ctx, world);
    statusLine.textContent =
      world.state === 'title' ? 'Dapur Kilat — press SPACE to start'
      : world.state === 'play' ? 'Score ' + world.orders.score + '  •  Coins ' + world.orders.coins + '  •  Served ' + world.orders.served + (isMuted() ? '  •  Muted' : '')
      : world.state === 'pause' ? 'Paused'
      : 'Score ' + world.orders.score + '  •  Best ' + world.best;
  }

  requestAnimationFrame(frame);
}
