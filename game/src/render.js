// Dapur Kilat — drawing only. Everything on screen is canvas 2D in the
// logical 1280x720 field: the warung kitchen, the order board, the chef,
// chunky food, timers, prompts and screens. No game rules live here.

import {
  FIELD, FLOOR, ITEMS, PALETTE, PANTRY_ITEMS, RECIPES, STATIONS, TUNING,
  pickerButtonRect, pickerRect,
} from './config.js';
import { nearestStation } from './world.js';

const FONT = '"Trebuchet MS", "Segoe UI", system-ui, sans-serif';

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function text(ctx, str, x, y, size, color, weight, align) {
  ctx.font = (weight || 'bold') + ' ' + size + 'px ' + FONT;
  ctx.fillStyle = color;
  ctx.textAlign = align || 'left';
  ctx.textBaseline = 'alphabetic';
  ctx.fillText(str, x, y);
}

// --- chunky food icons -------------------------------------------------

export function drawItem(ctx, id, x, y, s) {
  ctx.save();
  ctx.translate(x, y);
  const u = s / 40; // unit scale
  switch (id) {
    case 'rice':
      ctx.fillStyle = '#f5f0e0';
      ctx.beginPath(); ctx.ellipse(0, 0, 16 * u, 10 * u, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#fffdf6';
      ctx.beginPath(); ctx.ellipse(-3 * u, -3 * u, 9 * u, 6 * u, 0, 0, Math.PI * 2); ctx.fill();
      break;
    case 'cooked-rice':
      ctx.fillStyle = '#f5f0e0';
      ctx.beginPath(); ctx.ellipse(0, 0, 17 * u, 11 * u, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#e8873d';
      ctx.fillRect(-10 * u, -4 * u, 4 * u, 4 * u); ctx.fillRect(2 * u, -6 * u, 4 * u, 4 * u); ctx.fillRect(7 * u, 0, 4 * u, 4 * u);
      ctx.fillStyle = '#7fb069';
      ctx.fillRect(-4 * u, 2 * u, 5 * u, 3 * u);
      break;
    case 'noodles':
    case 'cooked-noodles':
      ctx.strokeStyle = '#f2c14e'; ctx.lineWidth = 4 * u; ctx.lineCap = 'round';
      ctx.beginPath();
      for (let i = 0; i < 3; i++) {
        ctx.moveTo(-14 * u, (-6 + i * 6) * u);
        ctx.bezierCurveTo(-7 * u, (-11 + i * 6) * u, 0, (-1 + i * 6) * u, 7 * u, (-6 + i * 6) * u);
        ctx.bezierCurveTo(11 * u, (-9 + i * 6) * u, 13 * u, (-3 + i * 6) * u, 15 * u, (-6 + i * 6) * u);
      }
      ctx.stroke();
      if (id === 'cooked-noodles') {
        ctx.fillStyle = '#e8873d';
        ctx.fillRect(-6 * u, -8 * u, 4 * u, 4 * u); ctx.fillRect(4 * u, 2 * u, 4 * u, 4 * u);
      }
      break;
    case 'egg':
      ctx.fillStyle = '#fdf6d8';
      ctx.beginPath(); ctx.ellipse(0, 0, 12 * u, 15 * u, 0, 0, Math.PI * 2); ctx.fill();
      break;
    case 'fried-egg':
      ctx.fillStyle = '#fffdf6';
      ctx.beginPath(); ctx.ellipse(0, 0, 17 * u, 12 * u, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#f4a623';
      ctx.beginPath(); ctx.arc(0, 0, 6 * u, 0, Math.PI * 2); ctx.fill();
      break;
    case 'chicken':
      ctx.fillStyle = '#f2a594';
      ctx.beginPath(); ctx.arc(-3 * u, -2 * u, 11 * u, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#f5f0e0'; ctx.lineWidth = 4 * u; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(6 * u, 6 * u); ctx.lineTo(14 * u, 14 * u); ctx.stroke();
      ctx.fillStyle = '#fffdf6';
      ctx.beginPath(); ctx.arc(15 * u, 15 * u, 3 * u, 0, Math.PI * 2); ctx.fill();
      break;
    case 'chopped-chicken':
      ctx.fillStyle = '#f2a594';
      ctx.fillRect(-13 * u, -8 * u, 10 * u, 10 * u);
      ctx.fillRect(3 * u, -9 * u, 10 * u, 10 * u);
      ctx.fillRect(-6 * u, 3 * u, 10 * u, 10 * u);
      break;
    case 'veg':
      ctx.fillStyle = '#7fb069';
      for (let i = 0; i < 3; i++) {
        ctx.save(); ctx.translate((-10 + i * 10) * u, (4 - i * 3) * u); ctx.rotate(-0.5 + i * 0.4);
        ctx.beginPath(); ctx.ellipse(0, 0, 8 * u, 5 * u, 0, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
      }
      break;
    case 'chopped-veg':
      ctx.fillStyle = '#5da24a';
      ctx.fillRect(-13 * u, -7 * u, 8 * u, 8 * u);
      ctx.fillRect(-2 * u, -9 * u, 8 * u, 8 * u);
      ctx.fillRect(6 * u, -4 * u, 8 * u, 8 * u);
      ctx.fillRect(-8 * u, 3 * u, 8 * u, 8 * u);
      ctx.fillRect(3 * u, 5 * u, 8 * u, 8 * u);
      break;
    case 'tea':
      ctx.fillStyle = 'rgba(201,123,45,0.9)';
      ctx.fillRect(-8 * u, -12 * u, 16 * u, 26 * u);
      ctx.fillStyle = '#e8e0d0';
      ctx.fillRect(-10 * u, -14 * u, 20 * u, 4 * u);
      ctx.strokeStyle = '#c0392b'; ctx.lineWidth = 3 * u;
      ctx.beginPath(); ctx.moveTo(4 * u, -14 * u); ctx.lineTo(8 * u, -22 * u); ctx.stroke();
      break;
    case 'ice':
      ctx.fillStyle = '#bfe3f0';
      ctx.strokeStyle = '#7fb8cc'; ctx.lineWidth = 2 * u;
      ctx.fillRect(-13 * u, -8 * u, 11 * u, 11 * u); ctx.strokeRect(-13 * u, -8 * u, 11 * u, 11 * u);
      ctx.fillRect(2 * u, -3 * u, 11 * u, 11 * u); ctx.strokeRect(2 * u, -3 * u, 11 * u, 11 * u);
      break;
    case 'sugar':
      ctx.fillStyle = '#ffffff';
      ctx.strokeStyle = '#d9d9d9'; ctx.lineWidth = 2 * u;
      ctx.fillRect(-12 * u, -6 * u, 10 * u, 10 * u); ctx.strokeRect(-12 * u, -6 * u, 10 * u, 10 * u);
      ctx.fillRect(1 * u, -8 * u, 10 * u, 10 * u); ctx.strokeRect(1 * u, -8 * u, 10 * u, 10 * u);
      break;
    case 'kecap':
      ctx.fillStyle = '#4a2c14';
      ctx.fillRect(-7 * u, -4 * u, 14 * u, 18 * u);
      ctx.fillRect(-4 * u, -14 * u, 8 * u, 11 * u);
      ctx.fillStyle = '#e8a33d';
      ctx.fillRect(-7 * u, 2 * u, 14 * u, 6 * u);
      break;
    case 'sauce':
      ctx.fillStyle = '#c0392b';
      ctx.fillRect(-7 * u, -4 * u, 14 * u, 18 * u);
      ctx.fillRect(-4 * u, -14 * u, 8 * u, 11 * u);
      ctx.fillStyle = '#fffdf6';
      ctx.fillRect(-7 * u, 2 * u, 14 * u, 5 * u);
      break;
    case 'peanut-sauce':
      ctx.fillStyle = '#a9713d';
      ctx.beginPath(); ctx.arc(0, 2 * u, 14 * u, 0, Math.PI); ctx.fill();
      ctx.fillRect(-14 * u, 0, 28 * u, 4 * u);
      ctx.fillStyle = '#8a5a2b';
      ctx.fillRect(-8 * u, -6 * u, 4 * u, 4 * u); ctx.fillRect(3 * u, -8 * u, 4 * u, 4 * u);
      break;
    case 'grilled-skewer':
      ctx.strokeStyle = '#8a5a2b'; ctx.lineWidth = 4 * u; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(-15 * u, 12 * u); ctx.lineTo(15 * u, -12 * u); ctx.stroke();
      ctx.fillStyle = '#a9713d';
      for (let i = 0; i < 3; i++) {
        ctx.beginPath(); ctx.arc((-9 + i * 9) * u, (7 - i * 7) * u, 6 * u, 0, Math.PI * 2); ctx.fill();
      }
      break;
    case 'burnt':
      ctx.fillStyle = '#222222';
      ctx.beginPath(); ctx.ellipse(0, 2 * u, 14 * u, 9 * u, 0, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = 'rgba(120,120,120,0.8)'; ctx.lineWidth = 3 * u;
      ctx.beginPath(); ctx.moveTo(0, -6 * u); ctx.quadraticCurveTo(4 * u, -14 * u, 0, -20 * u); ctx.stroke();
      break;
    default:
      ctx.fillStyle = '#999';
      ctx.beginPath(); ctx.arc(0, 0, 10 * u, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
}

// For a half-filled plate, name what is still missing for the closest
// recipe the plate items could still become (null when nothing fits).
function missingForPlate(plate) {
  let best = null;
  for (const dishId of Object.keys(RECIPES)) {
    const want = RECIPES[dishId].components;
    if (want.length < plate.length) continue;
    if (!plate.every((c) => want.includes(c))) continue;
    const missing = want.filter((c) => !plate.includes(c));
    if (!best || missing.length < best.length) best = missing;
  }
  if (!best || best.length === 0) return null;
  return best.map((id) => ITEMS[id].name).join(' + ');
}

// --- background ----------------------------------------------------------

function drawRoom(ctx) {
  // Wall + floor tiles.
  ctx.fillStyle = PALETTE.wall;
  ctx.fillRect(0, 0, FIELD.w, FIELD.h);
  ctx.fillStyle = PALETTE.floorB;
  ctx.fillRect(0, 280, FIELD.w, FIELD.h - 280);
  ctx.fillStyle = PALETTE.floorA;
  const tile = 80;
  for (let y = 280; y < FIELD.h; y += tile) {
    for (let x = ((y / tile) % 2 === 0 ? 0 : -tile / 2); x < FIELD.w; x += tile) {
      ctx.fillRect(x + 2, y + 2, tile - 4, tile - 4);
    }
  }
  ctx.fillStyle = PALETTE.wallTrim;
  ctx.fillRect(0, 276, FIELD.w, 6);
  // Wall sign.
  text(ctx, 'DAPUR KILAT', 640, 34, 26, PALETTE.inkSoft, 'bold', 'center');
  // Woven rug in the middle of the floor + potted plants in the corners,
  // so the chef is not standing in an empty room.
  ctx.fillStyle = '#b3543f';
  rr(ctx, 430, 420, 420, 190, 16); ctx.fill();
  ctx.strokeStyle = '#f2e3c6'; ctx.lineWidth = 4;
  rr(ctx, 448, 438, 384, 154, 12); ctx.stroke();
  for (const px of [80, 1150]) {
    ctx.fillStyle = '#c96f4a';
    rr(ctx, px, 330, 56, 52, 8); ctx.fill();
    ctx.fillStyle = '#5da24a';
    ctx.beginPath(); ctx.arc(px + 28, 312, 26, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(px + 12, 322, 16, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(px + 44, 322, 16, 0, Math.PI * 2); ctx.fill();
  }
}

// --- order board + HUD ---------------------------------------------------

function ticketColor(frac) {
  if (frac > 0.5) return PALETTE.green;
  if (frac > 0.25) return PALETTE.amber;
  return PALETTE.red;
}

function drawBoard(ctx, world) {
  const board = { x: 8, y: 44, w: FIELD.w - 16, h: 92 };
  ctx.fillStyle = PALETTE.board;
  rr(ctx, board.x, board.y, board.w, board.h, 12); ctx.fill();
  ctx.fillStyle = PALETTE.boardInner;
  rr(ctx, board.x + 6, board.y + 6, board.w - 12, board.h - 12, 8); ctx.fill();

  world.orders.list.forEach((order, i) => {
    const x = 20 + i * 212;
    const y = 52;
    const w = 200, h = 76;
    const frac = Math.max(0, order.timeLeft / order.timeMax);
    ctx.fillStyle = PALETTE.ticket;
    rr(ctx, x, y, w, h, 8); ctx.fill();
    ctx.strokeStyle = frac <= 0.25 ? PALETTE.red : PALETTE.ticketEdge;
    ctx.lineWidth = frac <= 0.25 ? 3 : 1.5;
    rr(ctx, x, y, w, h, 8); ctx.stroke();
    text(ctx, order.name, x + 10, y + 24, 21, PALETTE.ink, 'bold');
    // Component icons.
    order.components.forEach((comp, j) => drawItem(ctx, comp, x + 26 + j * 34, y + 44, 26));
    // Price + timer.
    ctx.fillStyle = '#b8860b';
    ctx.beginPath(); ctx.arc(x + w - 52, y + 62, 8, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#7a5c00';
    ctx.font = 'bold 11px ' + FONT; ctx.textAlign = 'center';
    ctx.fillText('C', x + w - 52, y + 66);
    text(ctx, String(order.price), x + w - 40, y + 66, 18, PALETTE.ink, 'bold');
    text(ctx, Math.ceil(order.timeLeft) + 's', x + w - 10, y + 24, 20, ticketColor(frac), 'bold', 'right');
    // Countdown bar.
    ctx.fillStyle = '#e5d9bd';
    rr(ctx, x + 10, y + h - 12, w - 20, 7, 3); ctx.fill();
    ctx.fillStyle = ticketColor(frac);
    rr(ctx, x + 10, y + h - 12, Math.max(8, (w - 20) * frac), 7, 3); ctx.fill();
  });

  // HUD: coins, score, combo, strikes, day clock.
  const hx = 890;
  ctx.fillStyle = '#f4c542';
  ctx.beginPath(); ctx.arc(hx, 90, 13, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#7a5c00';
  ctx.font = 'bold 13px ' + FONT; ctx.textAlign = 'center';
  ctx.fillText('C', hx, 95);
  text(ctx, String(world.orders.coins), hx + 20, 96, 24, '#fff7e0', 'bold');
  text(ctx, 'SCORE ' + world.orders.score, hx + 130, 96, 22, '#fff7e0', 'bold');
  if (world.orders.combo > 1) {
    text(ctx, 'COMBO x' + world.orders.combo, hx + 260, 96, 22, '#ff9d5c', 'bold');
  }
  // Strikes: three chillies — filled red ones are strikes already spent.
  for (let i = 0; i < TUNING.maxStrikes; i++) {
    ctx.fillStyle = i < world.orders.strikes ? '#ff5a4d' : 'rgba(255,247,224,0.35)';
    ctx.beginPath(); ctx.arc(1150 + i * 30, 90, 11, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = i < world.orders.strikes ? '#fff7e0' : 'rgba(255,247,224,0.6)';
    ctx.font = 'bold 13px ' + FONT; ctx.textAlign = 'center';
    ctx.fillText('✕', 1150 + i * 30, 95);
  }
  // Day progress bar along the bottom edge.
  const dayFrac = Math.max(0, Math.min(1, world.dayLeft / TUNING.dayLength));
  ctx.fillStyle = 'rgba(58,42,26,0.35)';
  ctx.fillRect(16, 700, FIELD.w - 32, 10);
  ctx.fillStyle = dayFrac > 0.25 ? PALETTE.amber : PALETTE.red;
  ctx.fillRect(16, 700, (FIELD.w - 32) * dayFrac, 10);
  text(ctx, 'DAY 1 — ' + Math.ceil(world.dayLeft) + 's left', 16, 696, 16, PALETTE.inkSoft, 'bold');
  // Ends before the trash bin (x 1150) so the bin never covers the text.
  text(ctx, 'WASD move • E use • P pause • M mute', FIELD.w - 150, 696, 16, PALETTE.ink, 'normal', 'right');
}

// --- stations ------------------------------------------------------------

function drawStationBase(ctx, station, highlight) {
  ctx.fillStyle = highlight ? '#3a9a84' : PALETTE.counter;
  rr(ctx, station.x, station.y, station.w, station.h, 10); ctx.fill();
  ctx.fillStyle = PALETTE.counterTop;
  rr(ctx, station.x + 6, station.y + 6, station.w - 12, 26, 6); ctx.fill();
  ctx.strokeStyle = PALETTE.counterEdge;
  ctx.lineWidth = 2;
  rr(ctx, station.x, station.y, station.w, station.h, 10); ctx.stroke();
  // Name sits on the bottom edge; the line above it (y + h - 32) is the
  // station's status line — the two never share a row.
  text(ctx, station.name, station.x + station.w / 2, station.y + station.h - 8, 20, '#eafaf3', 'bold', 'center');
}

// Status line: the row just above the station name.
function statusLine(ctx, station, str, color) {
  text(ctx, str, station.x + station.w / 2, station.y + station.h - 32, 15, color || '#cfe8dd', 'normal', 'center');
}

function drawStations(ctx, world) {
  const near = world.state === 'play' ? nearestStation(world) : null;
  const s = STATIONS;

  // Pantry: shelves of ingredients on the counter.
  drawStationBase(ctx, s.pantry, near === s.pantry);
  ['rice', 'noodles', 'egg', 'chicken', 'veg'].forEach((id, i) => {
    drawItem(ctx, id, s.pantry.x + 30 + i * 32, s.pantry.y + 58, 30);
  });
  statusLine(ctx, s.pantry, 'take ingredients');

  // Chop board: wooden board + knife.
  drawStationBase(ctx, s.chop, near === s.chop);
  ctx.fillStyle = '#d9b380';
  rr(ctx, s.chop.x + 30, s.chop.y + 42, 130, 56, 8); ctx.fill();
  ctx.strokeStyle = '#b08d5a'; ctx.lineWidth = 2;
  rr(ctx, s.chop.x + 30, s.chop.y + 42, 130, 56, 8); ctx.stroke();
  const hand = world.chef.hand;
  if (hand && ITEMS[hand.id] && ITEMS[hand.id].chop && hand.chopLeft > 0) {
    // Chopping progress bar inside the top of the board — never under the
    // interaction prompt bubble that floats above the chef.
    const total = ITEMS[hand.id].chop.hits;
    const frac = 1 - hand.chopLeft / total;
    ctx.fillStyle = '#e5d9bd';
    ctx.fillRect(s.chop.x + 40, s.chop.y + 48, 110, 8);
    ctx.fillStyle = PALETTE.green;
    ctx.fillRect(s.chop.x + 40, s.chop.y + 48, 110 * frac, 8);
  } else {
    statusLine(ctx, s.chop, 'mash E to chop');
  }

  // Wok: dark pan, food inside, progress bar under it, status on the line.
  drawStationBase(ctx, s.wok, near === s.wok);
  const wok = world.wok;
  ctx.fillStyle = '#2b2b2b';
  ctx.beginPath(); ctx.ellipse(s.wok.x + 100, s.wok.y + 72, 62, 26, 0, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#555'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.ellipse(s.wok.x + 100, s.wok.y + 72, 62, 26, 0, 0, Math.PI * 2); ctx.stroke();
  if (wok) {
    const frac = Math.min(1, wok.t / wok.cookTime);
    // Progress arc around the food inside the pan — no extra row, so it
    // can never collide with the status line or the prompt bubble.
    ctx.strokeStyle = wok.state === 'burnt' ? '#111' : wok.state === 'done' ? PALETTE.green : PALETTE.amber;
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(s.wok.x + 100, s.wok.y + 72, 32, -Math.PI / 2, -Math.PI / 2 + frac * Math.PI * 2);
    ctx.stroke();
    if (wok.state === 'burnt') drawItem(ctx, 'burnt', s.wok.x + 100, s.wok.y + 68, 34);
    else drawItem(ctx, wok.item, s.wok.x + 100, s.wok.y + 68, 34);
    statusLine(ctx, s.wok,
      wok.state === 'done' ? 'READY — take it out!' : wok.state === 'burnt' ? 'BURNT! Take it to trash' : 'cooking… ' + Math.ceil(wok.cookTime - wok.t) + 's',
      wok.state === 'done' ? '#b8f0c8' : wok.state === 'burnt' ? '#ff9d8a' : '#ffe9b0');
  } else {
    statusLine(ctx, s.wok, 'empty — cook here');
  }

  // Plating: white plate, components on it, finished dish.
  drawStationBase(ctx, s.plate, near === s.plate);
  ctx.fillStyle = '#fffdf6';
  ctx.beginPath(); ctx.ellipse(s.plate.x + 95, s.plate.y + 72, 62, 24, 0, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#d9c48f'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.ellipse(s.plate.x + 95, s.plate.y + 72, 62, 24, 0, 0, Math.PI * 2); ctx.stroke();
  if (world.plateDish) {
    drawItem(ctx, world.plateDish === 'es-teh' ? 'tea' : world.plateDish === 'sate-ayam' ? 'grilled-skewer' : world.plateDish === 'nasi-goreng' ? 'cooked-rice' : 'cooked-noodles',
      s.plate.x + 95, s.plate.y + 66, 40);
    statusLine(ctx, s.plate, RECIPES[world.plateDish].name + ' — take it!', '#b8f0c8');
  } else {
    world.plate.forEach((comp, i) => drawItem(ctx, comp, s.plate.x + 55 + i * 40, s.plate.y + 70, 30));
    if (world.plate.length === 0) {
      statusLine(ctx, s.plate, 'assemble dishes here');
    } else {
      // Tell the cook what is still missing for the closest recipe.
      const missing = missingForPlate(world.plate);
      statusLine(ctx, s.plate, missing ? 'needs: ' + missing : 'plate is full', '#ffe9b0');
    }
  }

  // Serve window: striped awning + opening.
  drawStationBase(ctx, s.serve, near === s.serve);
  for (let i = 0; i < 6; i++) {
    ctx.fillStyle = i % 2 === 0 ? '#c0392b' : '#fff7e0';
    ctx.fillRect(s.serve.x + 10 + i * 42, s.serve.y + 34, 42, 18);
  }
  ctx.fillStyle = '#4a2c14';
  rr(ctx, s.serve.x + 20, s.serve.y + 56, s.serve.w - 40, 44, 6); ctx.fill();
  text(ctx, 'SERVE HERE', s.serve.x + s.serve.w / 2, s.serve.y + 84, 20, '#ffe9b0', 'bold', 'center');
  statusLine(ctx, s.serve, 'deliver finished dishes');

  // Trash bin.
  const t = s.trash;
  ctx.fillStyle = near === t ? '#8a8f96' : '#6d7278';
  rr(ctx, t.x, t.y, t.w, t.h, 8); ctx.fill();
  ctx.fillStyle = '#4a4d52';
  rr(ctx, t.x - 4, t.y - 8, t.w + 8, 14, 6); ctx.fill();
  text(ctx, 'TRASH', t.x + t.w / 2, t.y + t.h - 12, 16, '#fff', 'bold', 'center');
}

// --- chef ----------------------------------------------------------------

function drawChef(ctx, world) {
  const chef = world.chef;
  const bob = world.state === 'play' ? Math.sin(world.time * 8) * 2 : 0;
  ctx.save();
  ctx.translate(chef.x, chef.y + bob * 0.3);
  // Shadow.
  ctx.fillStyle = PALETTE.shadow;
  ctx.beginPath(); ctx.ellipse(0, 20, 24, 8, 0, 0, Math.PI * 2); ctx.fill();
  // Body (white apron) + head + chef hat.
  ctx.fillStyle = '#fffdf6';
  rr(ctx, -18, -14, 36, 34, 12); ctx.fill();
  ctx.fillStyle = '#e8a33d';
  ctx.fillRect(-18, 8, 36, 6);
  ctx.fillStyle = '#f2c9a0';
  ctx.beginPath(); ctx.arc(0, -24, 15, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#fffdf6';
  ctx.beginPath(); ctx.arc(-10, -36, 9, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(0, -40, 11, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(10, -36, 9, 0, Math.PI * 2); ctx.fill();
  ctx.fillRect(-14, -38, 28, 8);
  // Eyes look the way the chef faces.
  ctx.fillStyle = '#3a2a1a';
  ctx.beginPath(); ctx.arc(chef.face * 4 - 4, -24, 2.2, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(chef.face * 4 + 5, -24, 2.2, 0, Math.PI * 2); ctx.fill();
  // Carried item floats above the hat.
  if (chef.hand) {
    const hy = -62 + Math.sin(world.time * 4) * 3;
    ctx.fillStyle = 'rgba(255,253,246,0.9)';
    ctx.beginPath(); ctx.arc(0, hy, 20, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#d9c48f'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(0, hy, 20, 0, Math.PI * 2); ctx.stroke();
    drawItem(ctx, chef.hand.id, 0, hy, 30);
    if (chef.hand.dish) {
      text(ctx, 'DISH', 0, hy - 26, 13, '#b8860b', 'bold', 'center');
    }
  }
  // Walk target marker.
  if (chef.tx !== null && chef.ty !== null) {
    ctx.strokeStyle = 'rgba(58,42,26,0.5)';
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(chef.tx - chef.x, chef.ty - chef.y, 8, 0, Math.PI * 2); ctx.stroke();
  }
  ctx.restore();
}

// --- picker, particles, floats, banner, prompts --------------------------

function drawPicker(ctx, world) {
  if (!world.pickerOpen) return;
  const panel = pickerRect();
  ctx.fillStyle = 'rgba(58,42,26,0.92)';
  rr(ctx, panel.x, panel.y, panel.w, panel.h, 12); ctx.fill();
  text(ctx, 'PANTRY — click an ingredient or press its number key', panel.x + 12, panel.y + 24, 18, '#fff7e0', 'bold');
  PANTRY_ITEMS.forEach((id, i) => {
    const b = pickerButtonRect(i);
    ctx.fillStyle = '#fff7e0';
    rr(ctx, b.x, b.y, b.w, b.h, 8); ctx.fill();
    drawItem(ctx, id, b.x + b.w / 2, b.y + 22, 26);
    text(ctx, ITEMS[id].name, b.x + b.w / 2, b.y + b.h - 6, 12, PALETTE.ink, 'bold', 'center');
    text(ctx, String(i + 1), b.x + 8, b.y + 14, 12, '#b8860b', 'bold');
  });
}

function drawParticles(ctx, world) {
  for (const p of world.particles) {
    ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
    ctx.fillStyle = p.color;
    ctx.beginPath(); ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2); ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function drawFloats(ctx, world) {
  for (const f of world.floats) {
    ctx.globalAlpha = Math.max(0, f.life / f.maxLife);
    text(ctx, f.text, f.x, f.y, 22, f.color, 'bold', 'center');
  }
  ctx.globalAlpha = 1;
}

function drawBanner(ctx, world) {
  if (!world.banner) return;
  const a = Math.min(1, world.banner.life);
  ctx.globalAlpha = a;
  // Right of centre so it never covers the chef working the left stations
  // or the potted plant on the right.
  ctx.fillStyle = 'rgba(192,57,43,0.92)';
  rr(ctx, 540, 300, 600, 110, 16); ctx.fill();
  text(ctx, world.banner.text, 840, 348, 44, '#fff7e0', 'bold', 'center');
  text(ctx, world.banner.sub, 840, 384, 20, '#ffe9b0', 'normal', 'center');
  ctx.globalAlpha = 1;
}

function drawPrompt(ctx, world) {
  if (world.state !== 'play') return;
  const near = nearestStation(world);
  if (!near) return;
  const chef = world.chef;
  let label = 'E — USE ' + near.name;
  if (near.id === 'wok' && world.wok && world.wok.state === 'done') label = 'E — TAKE IT OUT!';
  if (near.id === 'wok' && world.wok && world.wok.state === 'burnt') label = 'E — TAKE BURNT FOOD TO TRASH';
  if (near.id === 'plate' && world.plateDish) label = 'E — PICK UP ' + RECIPES[world.plateDish].name.toUpperCase();
  if (near.id === 'serve' && chef.hand && chef.hand.dish) label = 'E — SERVE IT!';
  const w = ctx.measureText(label).width;
  ctx.font = 'bold 20px ' + FONT;
  const tw = ctx.measureText(label).width;
  ctx.fillStyle = 'rgba(58,42,26,0.9)';
  rr(ctx, chef.x - tw / 2 - 12, chef.y - 96, tw + 24, 32, 16); ctx.fill();
  text(ctx, label, chef.x, chef.y - 73, 20, '#fff7e0', 'bold', 'center');
}

// --- screens ---------------------------------------------------------------

function dim(ctx, alpha) {
  ctx.fillStyle = 'rgba(40,26,12,' + alpha + ')';
  ctx.fillRect(0, 0, FIELD.w, FIELD.h);
}

function drawTitle(ctx, world) {
  dim(ctx, 0.55);
  text(ctx, 'DAPUR KILAT', 640, 220, 84, '#f4c542', 'bold', 'center');
  text(ctx, 'An Indonesian warung rush — cook, plate, serve!', 640, 268, 26, '#fff7e0', 'bold', 'center');
  const lines = [
    'Orders appear on the board — each has a countdown. Let 3 expire and the day is over.',
    'Pantry → take ingredients  •  Chop board → chop them  •  Wok → cook (don\'t burn!)',
    'Plate → assemble the recipe  •  Serve window → deliver. Fast serves earn tips and combos.',
    'Move: WASD / arrows or click  •  Use: E or Space  •  Pause: P  •  Mute: M',
  ];
  lines.forEach((line, i) => text(ctx, line, 640, 330 + i * 34, 22, '#fff7e0', 'normal', 'center'));
  if (world.best > 0) text(ctx, 'Best score: ' + world.best, 640, 500, 24, '#f4c542', 'bold', 'center');
  const pulse = 0.6 + 0.4 * Math.sin(world.time * 4);
  ctx.globalAlpha = pulse;
  text(ctx, 'Press SPACE to start the day', 640, 560, 30, '#fff7e0', 'bold', 'center');
  ctx.globalAlpha = 1;
}

function drawEndScreen(ctx, world, title, reason) {
  dim(ctx, 0.6);
  text(ctx, title, 640, 250, 64, '#f4c542', 'bold', 'center');
  text(ctx, reason, 640, 300, 24, '#fff7e0', 'normal', 'center');
  const o = world.orders;
  text(ctx, 'Score ' + o.score + '   •   Coins ' + o.coins + '   •   Served ' + o.served + '   •   Best combo x' + o.bestCombo,
    640, 370, 26, '#fff7e0', 'bold', 'center');
  text(ctx, 'Best score: ' + world.best, 640, 420, 24, '#f4c542', 'bold', 'center');
  const pulse = 0.6 + 0.4 * Math.sin(world.time * 4);
  ctx.globalAlpha = pulse;
  text(ctx, 'Press R to play again', 640, 490, 28, '#fff7e0', 'bold', 'center');
  ctx.globalAlpha = 1;
}

// --- main draw -------------------------------------------------------------

export function draw(ctx, world) {
  ctx.clearRect(0, 0, FIELD.w, FIELD.h);
  drawRoom(ctx);
  drawBoard(ctx, world);
  drawStations(ctx, world);
  drawChef(ctx, world);
  drawPicker(ctx, world);
  drawParticles(ctx, world);
  drawFloats(ctx, world);
  drawBanner(ctx, world);
  drawPrompt(ctx, world);
  if (world.state === 'title') drawTitle(ctx, world);
  if (world.state === 'pause') {
    dim(ctx, 0.5);
    text(ctx, 'PAUSED', 640, 340, 64, '#fff7e0', 'bold', 'center');
    text(ctx, 'Press P to keep cooking', 640, 390, 24, '#ffe9b0', 'normal', 'center');
  }
  if (world.state === 'over') drawEndScreen(ctx, world, 'DAY OVER', world.overReason);
  if (world.state === 'done') drawEndScreen(ctx, world, 'DAY COMPLETE!', 'You survived the lunch rush. The warung is still standing.');
}
