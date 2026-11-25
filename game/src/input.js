// Keyboard + mouse for Dapur Kilat. Held keys steer the chef; Space/E
// uses the nearest station; number keys pick pantry ingredients; a mouse
// click walks the chef to a station (and uses it on arrival) or anywhere
// on the floor. Edge-triggered flags are read once per frame by main.js.

import { FIELD, FLOOR, PANTRY_ITEMS, pickerButtonRect, STATIONS } from './config.js';
import { ensureAudio, toggleMute } from './audio.js';
import { pickIngredient, stationAtPoint } from './world.js';

export function createInput(canvas, world) {
  const input = {
    up: false, down: false, left: false, right: false,
    interact: false, number: null,
    pause: false, confirm: false, restart: false, mute: false,
  };

  const held = new Set();

  function syncHeld() {
    input.up = held.has('ArrowUp') || held.has('KeyW');
    input.down = held.has('ArrowDown') || held.has('KeyS');
    input.left = held.has('ArrowLeft') || held.has('KeyA');
    input.right = held.has('ArrowRight') || held.has('KeyD');
  }

  function logicalPoint(event) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((event.clientX - rect.left) / rect.width) * FIELD.w,
      y: ((event.clientY - rect.top) / rect.height) * FIELD.h,
    };
  }

  window.addEventListener('keydown', (event) => {
    ensureAudio();
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(event.code)) {
      event.preventDefault();
    }
    if (event.repeat) return;
    held.add(event.code);
    syncHeld();
    if (event.code === 'Space' || event.code === 'KeyE') {
      input.interact = true;
      input.confirm = true;
    }
    if (event.code === 'Enter') input.confirm = true;
    if (event.code === 'KeyP' || event.code === 'Escape') input.pause = true;
    if (event.code === 'KeyR') input.restart = true;
    if (event.code === 'KeyM') input.mute = true;
    if (event.code.startsWith('Digit') || event.code === 'Minus') {
      const key = event.code === 'Minus' ? '-' : event.code.slice(5);
      input.number = key;
    }
  });
  window.addEventListener('keyup', (event) => {
    held.delete(event.code);
    syncHeld();
  });

  canvas.addEventListener('pointerdown', (event) => {
    ensureAudio();
    const p = logicalPoint(event);
    const chef = world.chef;

    // Pantry picker buttons eat the click first.
    if (world.pickerOpen) {
      for (let i = 0; i < PANTRY_ITEMS.length; i++) {
        const b = pickerButtonRect(i);
        if (p.x >= b.x && p.x <= b.x + b.w && p.y >= b.y && p.y <= b.y + b.h) {
          pickIngredient(world, PANTRY_ITEMS[i]);
          return;
        }
      }
    }

    const station = stationAtPoint(p.x, p.y);
    if (station && world.state === 'play') {
      // Walk to just below the counter, then use the station.
      chef.tx = Math.max(FLOOR.x + 24, Math.min(FLOOR.x + FLOOR.w - 24, station.x + station.w / 2));
      chef.ty = FLOOR.y + 30;
      chef.pendingStation = station.id;
      return;
    }
    if (world.state === 'play') {
      chef.tx = Math.max(FLOOR.x + 24, Math.min(FLOOR.x + FLOOR.w - 24, p.x));
      chef.ty = Math.max(FLOOR.y + 24, Math.min(FLOOR.y + FLOOR.h - 24, p.y));
      chef.pendingStation = null;
    }
    if (world.state !== 'play') input.confirm = true;
  });

  // Edge flags are one-frame: main.js clears them after each step.
  input.clearEdges = () => {
    input.interact = false;
    input.number = null;
    input.pause = false;
    input.confirm = false;
    input.restart = false;
    input.mute = false;
  };

  input.toggleMute = toggleMute;
  return input;
}
