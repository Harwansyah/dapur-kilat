// Screenshot staging for Dapur Kilat. Each scene drives the real game
// forward with the same step() the player uses (scripted inputs), then
// nudges a few clocks so the frame reads at a glance. Same seed ⇒ same
// frame. Called once from main.js when ?shot=<name>&seed=<n> is present.

import { FLOOR, RECIPES, TUNING } from './config.js';
import { createOrder } from './orders.js';
import { createWorld, interact, newGame, pickIngredient, step } from './world.js';

const DT = 1 / 60;
const BLANK = { up: false, down: false, left: false, right: false, interact: false, number: null };

function runSteps(world, n, input) {
  for (let i = 0; i < n; i++) step(world, input || BLANK, DT);
}

// Walk the chef to a point and wait until he arrives (or gives up).
function walkTo(world, x, y) {
  world.chef.tx = x;
  world.chef.ty = y;
  world.chef.pendingStation = null;
  let guard = 0;
  while (world.chef.tx !== null && guard++ < 900) runSteps(world, 1);
}

function use(world) {
  runSteps(world, 1, { ...BLANK, interact: true });
}

function waitFor(world, pred, maxSeconds) {
  let guard = 0;
  const max = Math.round(maxSeconds * 60);
  while (!pred() && guard++ < max) runSteps(world, 1);
}

// Approach points just below each counter.
const APPROACH = {
  pantry: { x: 135, y: FLOOR.y + 30 },
  chop: { x: 365, y: FLOOR.y + 30 },
  wok: { x: 600, y: FLOOR.y + 30 },
  plate: { x: 835, y: FLOOR.y + 30 },
  serve: { x: 1105, y: FLOOR.y + 30 },
  trash: { x: 1195, y: FLOOR.y + 30 },
};

function goUse(world, station) {
  const p = APPROACH[station];
  walkTo(world, p.x, p.y);
  use(world);
}

function takeFromPantry(world, itemId) {
  goUse(world, 'pantry');
  pickIngredient(world, itemId);
}

function cookItem(world, itemId) {
  takeFromPantry(world, itemId);
  goUse(world, 'wok');
  waitFor(world, () => world.wok && world.wok.state === 'done', 12);
  goUse(world, 'wok');
}

function chopItem(world, itemId) {
  takeFromPantry(world, itemId);
  goUse(world, 'chop');
  const hits = world.chef.hand ? world.chef.hand.chopLeft : 0;
  for (let i = 0; i < hits; i++) use(world);
}

// Freeze the clocks so staging stays exactly where we put it. The day
// clock reads 150 s — a real mid-day number, not the 9999 we froze with.
function freezeClocks(world) {
  world.spawnTimer = 9999;
  world.rushTimer = 9999;
  world.dayLeft = 150;
}

function setOrderTimers(world, seconds) {
  world.orders.list.forEach((order, i) => {
    if (seconds[i] !== undefined) order.timeLeft = seconds[i];
  });
}

// Top the board up to n open tickets (newGame only starts with two).
function addOrders(world, n) {
  while (world.orders.list.length < n && world.orders.list.length < TUNING.maxOrders) {
    world.orders.list.push(createOrder(world.rng, false));
  }
}

// COVER — mid-service: 3 orders on the board, chef carrying chopped veg
// toward the plate, noodles half-cooked in the wok, a finished Nasi Goreng
// waiting on the plate, ingredients on the pantry counter.
function stageKitchen(world) {
  freezeClocks(world);
  addOrders(world, 3);
  cookItem(world, 'rice');
  goUse(world, 'plate');
  cookItem(world, 'egg');
  goUse(world, 'plate');
  takeFromPantry(world, 'kecap');
  goUse(world, 'plate'); // plate now completes Nasi Goreng
  takeFromPantry(world, 'noodles');
  goUse(world, 'wok'); // noodles cooking, ~half done
  runSteps(world, 180);
  takeFromPantry(world, 'veg');
  goUse(world, 'chop');
  const hits = world.chef.hand ? world.chef.hand.chopLeft : 0;
  for (let i = 0; i < hits; i++) use(world);
  walkTo(world, 700, 470); // chef mid-floor, chopped veg in hand
  setOrderTimers(world, [32, 48, 18]);
  // The noodles finished while the chef chopped — rewind the wok to
  // half-cooked so the frame shows cooking in progress.
  if (world.wok) { world.wok.state = 'cooking'; world.wok.t = 3; }
}

// Order board — a fresh order arriving while the chef browses the pantry.
function stageOrders(world) {
  freezeClocks(world);
  addOrders(world, 4);
  walkTo(world, 300, 430);
  goUse(world, 'pantry'); // picker open, full ingredient grid
  walkTo(world, 700, 480); // step out from behind the picker panel
  setOrderTimers(world, [8, 40, 52, 30]);
  world.floats.push({
    x: 1050, y: 480, text: 'New order!', color: '#2e8b57', life: 1.4, maxLife: 1.4,
  });
}

// Rush hour — 4 orders, one timer nearly out, chef mid-chop, banner up.
function stageRush(world) {
  freezeClocks(world);
  addOrders(world, 4);
  takeFromPantry(world, 'chicken');
  goUse(world, 'chop');
  use(world); use(world); use(world); // 2 hits left of 5 — mid-chop
  walkTo(world, 365, 330);
  world.banner = {
    text: 'RUSH HOUR!',
    sub: 'Orders are coming in fast — keep the line moving!',
    life: 3,
  };
  setOrderTimers(world, [6, 34, 44, 58]);
  world.orders.list.forEach((order, i) => {
    if (i === 0) order.timeMax = 45;
  });
}

// Serve — the moment a dish lands: coins float, gold burst, combo shows.
function stageServe(world) {
  freezeClocks(world);
  // Fix the board so the dish we serve is wanted.
  world.orders.list = [
    { id: 901, dish: 'nasi-goreng', name: 'Nasi Goreng', components: RECIPES['nasi-goreng'].components, timeLeft: 42, timeMax: 60, price: 18 },
    { id: 902, dish: 'mie-goreng', name: 'Mie Goreng', components: RECIPES['mie-goreng'].components, timeLeft: 30, timeMax: 55, price: 16 },
    { id: 903, dish: 'es-teh', name: 'Es Teh', components: RECIPES['es-teh'].components, timeLeft: 22, timeMax: 45, price: 12 },
  ];
  cookItem(world, 'rice');
  goUse(world, 'plate');
  cookItem(world, 'egg');
  goUse(world, 'plate');
  takeFromPantry(world, 'kecap');
  goUse(world, 'plate'); // Nasi Goreng complete on the plate
  goUse(world, 'plate'); // pick the finished dish up
  goUse(world, 'serve'); // serve it — coins float + gold burst
  walkTo(world, 1080, 360); // clear of the potted plant by the serve window
  // The plate-ready float from a few seconds ago is nearly faded — drop
  // it so it does not ghost behind the plate station. The serve floats
  // (+coins, combo) are fresh and stay.
  world.floats = world.floats.filter((f) => !f.text.includes('ready!'));
  // The staging took ~30 s of game clock, so the surviving tickets are
  // nearly dead — re-dress the board with fresh clocks for the frame.
  world.orders.list = [
    { id: 902, dish: 'mie-goreng', name: 'Mie Goreng', components: RECIPES['mie-goreng'].components, timeLeft: 30, timeMax: 55, price: 16 },
    { id: 903, dish: 'es-teh', name: 'Es Teh', components: RECIPES['es-teh'].components, timeLeft: 25, timeMax: 45, price: 12 },
    { id: 904, dish: 'sate-ayam', name: 'Sate Ayam', components: RECIPES['sate-ayam'].components, timeLeft: 48, timeMax: 65, price: 22 },
  ];
  // A ticket expired during the long staging — the frame should not carry
  // a strike for it.
  world.orders.strikes = 0;
  world.orders.expired = 0;
}

export function stageShot(name, world) {
  if (name === 'kitchen') stageKitchen(world);
  else if (name === 'orders') stageOrders(world);
  else if (name === 'rush') stageRush(world);
  else if (name === 'serve') stageServe(world);
  else stageKitchen(world);
  // Paint twice so every canvas state settles, exactly like the starter.
  return world;
}

export function createStagedWorld(name, seed) {
  const world = createWorld(seed);
  newGame(world, seed);
  freezeClocks(world);
  stageShot(name, world);
  return world;
}
