// Dapur Kilat — the rules. One fixed step (1/60 s) at a time, no drawing:
// the chef, the stations, what is cooking, the order board clock, rush
// waves and the day timer. Rendering lives in render.js; input in input.js.

import { FLOOR, ITEMS, PANTRY_ITEMS, REACH, RECIPES, STATIONS, TUNING } from './config.js';
import { makeRng } from './random.js';
import { sfx } from './audio.js';
import {
  createOrder, createOrderState, isComponent, plateMakesDish,
  serveDish, tickOrders, wantsDish,
} from './orders.js';

export function createWorld(seed) {
  const rng = makeRng(seed);
  return {
    seed,
    rng,
    time: 0,
    state: 'title', // title | play | pause | over | done
    chef: { x: 640, y: 520, tx: null, ty: null, pendingStation: null, hand: null, face: 1 },
    wok: null,      // { item, t, cookTime, state: 'cooking' | 'done' | 'burnt' }
    plate: [],      // component item ids on the plating station
    plateDish: null,
    pickerOpen: false,
    orders: createOrderState(),
    spawnTimer: 6,
    rushTimer: TUNING.rushEvery,
    rushLeft: 0,
    dayLeft: TUNING.dayLength,
    particles: [],
    floats: [],
    banner: null,   // { text, sub, life }
    overReason: '',
    best: 0,
  };
}

export function newGame(world, seed) {
  const fresh = createWorld(seed === undefined ? world.seed : seed);
  fresh.best = world.best;
  Object.assign(world, fresh);
  world.state = 'play';
  spawnOrderNow(world, false);
  spawnOrderNow(world, false);
  world.spawnTimer = TUNING.spawnEvery;
}

function spawnOrderNow(world, rush) {
  if (world.orders.list.length >= TUNING.maxOrders) return false;
  world.orders.list.push(createOrder(world.rng, rush));
  sfx.pop();
  return true;
}

// Distance from a point to a rectangle (0 when inside it).
function distToRect(x, y, r) {
  const dx = Math.max(r.x - x, 0, x - (r.x + r.w));
  const dy = Math.max(r.y - y, 0, y - (r.y + r.h));
  return Math.hypot(dx, dy);
}

export function nearestStation(world) {
  let bestStation = null;
  let bestDist = Infinity;
  for (const station of Object.values(STATIONS)) {
    const d = distToRect(world.chef.x, world.chef.y, station);
    if (d < bestDist) { bestDist = d; bestStation = station; }
  }
  return bestDist <= REACH ? bestStation : null;
}

export function stationAtPoint(x, y) {
  for (const station of Object.values(STATIONS)) {
    if (x >= station.x && x <= station.x + station.w && y >= station.y && y <= station.y + station.h) {
      return station;
    }
  }
  return null;
}

function addFloat(world, x, y, text, color) {
  world.floats.push({ x, y, text, color: color || '#3a2a1a', life: 1.4, maxLife: 1.4 });
}

function burst(world, x, y, color, n) {
  for (let i = 0; i < (n || 8); i++) {
    const a = world.rng.next() * Math.PI * 2;
    const sp = 40 + world.rng.next() * 90;
    world.particles.push({
      x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 40,
      life: 0.5 + world.rng.next() * 0.4, maxLife: 0.9, color, size: 3 + world.rng.next() * 4,
    });
  }
}

function pickUp(world, itemId) {
  const def = ITEMS[itemId];
  world.chef.hand = {
    id: itemId,
    chopLeft: def.chop ? def.chop.hits : 0,
    dish: false,
  };
}

// The chef uses the nearest station in reach. Every branch is one small,
// visible cause-and-effect: take, chop, cook, plate, serve, trash.
export function interact(world) {
  const chef = world.chef;
  const station = nearestStation(world);
  if (!station) return;
  const hand = chef.hand;

  if (station.id === 'pantry') {
    if (hand) { sfx.error(); addFloat(world, chef.x, chef.y - 46, 'Hands full!', '#c0392b'); return; }
    world.pickerOpen = !world.pickerOpen;
    sfx.pop();
    return;
  }
  world.pickerOpen = false;

  if (station.id === 'chop') {
    if (!hand) return;
    const def = ITEMS[hand.id];
    if (!def.chop) { sfx.error(); addFloat(world, chef.x, chef.y - 46, 'Nothing to chop', '#c0392b'); return; }
    hand.chopLeft -= 1;
    sfx.chop();
    burst(world, chef.x, chef.y - 30, '#7fb069', 6);
    if (hand.chopLeft <= 0) {
      hand.id = def.chop.result;
      hand.chopLeft = 0;
      sfx.place();
      addFloat(world, chef.x, chef.y - 46, ITEMS[hand.id].name + '!', '#2e8b57');
    }
    return;
  }

  if (station.id === 'wok') {
    if (!world.wok) {
      if (!hand) return;
      const def = ITEMS[hand.id];
      if (!def.cook) { sfx.error(); addFloat(world, chef.x, chef.y - 46, "Can't cook that", '#c0392b'); return; }
      world.wok = { item: hand.id, t: 0, cookTime: def.cook.seconds, state: 'cooking' };
      chef.hand = null;
      sfx.sizzle();
      return;
    }
    if (world.wok.state === 'cooking') {
      addFloat(world, chef.x, chef.y - 46, 'Still cooking…', '#6d543a');
      return;
    }
    if (hand) { sfx.error(); addFloat(world, chef.x, chef.y - 46, 'Hands full!', '#c0392b'); return; }
    const def = ITEMS[world.wok.item];
    if (world.wok.state === 'done') {
      pickUp(world, def.cook.result);
      world.wok = null;
      sfx.pickup();
    } else { // burnt — the chef has to carry it to the trash
      pickUp(world, 'burnt');
      world.wok = null;
      sfx.burn();
    }
    return;
  }

  if (station.id === 'plate') {
    if (world.plateDish && !hand) {
      // A finished dish is not a pantry item — set the hand directly.
      world.chef.hand = { id: world.plateDish, chopLeft: 0, dish: true };
      world.plate = [];
      world.plateDish = null;
      sfx.pickup();
      return;
    }
    if (!hand) return;
    if (!isComponent(hand.id)) {
      sfx.error();
      addFloat(world, chef.x, chef.y - 46, 'Not a plate ingredient', '#c0392b');
      return;
    }
    if (world.plate.length >= 3) {
      sfx.error();
      addFloat(world, chef.x, chef.y - 46, 'Plate is full', '#c0392b');
      return;
    }
    world.plate.push(hand.id);
    chef.hand = null;
    sfx.place();
    const dish = plateMakesDish(world.plate);
    if (dish) {
      world.plateDish = dish;
      sfx.ding();
      addFloat(world, 835, 310, RECIPES[dish].name + ' ready!', '#2e8b57');
      burst(world, 835, 200, '#f4c542', 12);
    }
    return;
  }

  if (station.id === 'serve') {
    if (!hand || !hand.dish) {
      sfx.error();
      addFloat(world, chef.x, chef.y - 46, 'Serve finished dishes only', '#c0392b');
      return;
    }
    const result = serveDish(world.orders, hand.id, world.time);
    if (!result) {
      sfx.error();
      addFloat(world, chef.x, chef.y - 46, 'No order for this dish', '#c0392b');
      return;
    }
    chef.hand = null;
    sfx.coin();
    burst(world, 1100, 200, '#f4c542', 14);
    addFloat(world, 1000, 410, '+' + result.earned + ' coins', '#b8860b');
    if (result.comboBonus > 0) {
      addFloat(world, 1000, 440, 'Combo x' + world.orders.combo + ' +' + result.comboBonus, '#c0392b');
    }
    return;
  }

  if (station.id === 'trash') {
    if (hand) {
      chef.hand = null;
      sfx.pop();
      return;
    }
    if (world.plate.length > 0 || world.plateDish) {
      world.plate = [];
      world.plateDish = null;
      sfx.pop();
      addFloat(world, chef.x, chef.y - 46, 'Plate cleared', '#6d543a');
    }
  }
}

// Pick an ingredient from the pantry picker (mouse click or number key).
export function pickIngredient(world, itemId) {
  if (!world.pickerOpen || world.chef.hand) return;
  if (!PANTRY_ITEMS.includes(itemId)) return;
  pickUp(world, itemId);
  world.pickerOpen = false;
  sfx.pickup();
}

// One fixed step of the game. input: { up, down, left, right, target,
// interact, number } — edge-triggered flags are consumed by main.js.
export function step(world, input, dt) {
  if (world.state !== 'play') return;
  world.time += dt;
  const chef = world.chef;

  // --- movement: keys steer directly; a mouse click sets a walk target.
  // Empty-handed the chef hurries a little — fetching ingredients is the
  // slow part of the job, so a free pair of hands moves 10% faster.
  const speed = TUNING.chefSpeed * (chef.hand ? 1 : 1.1);
  let mx = 0, my = 0;
  if (input.left) mx -= 1;
  if (input.right) mx += 1;
  if (input.up) my -= 1;
  if (input.down) my += 1;
  if (mx !== 0 || my !== 0) {
    chef.tx = null; chef.ty = null; chef.pendingStation = null;
    const len = Math.hypot(mx, my);
    chef.x += (mx / len) * speed * dt;
    chef.y += (my / len) * speed * dt;
    chef.face = mx < 0 ? -1 : mx > 0 ? 1 : chef.face;
  } else if (chef.tx !== null && chef.ty !== null) {
    const dx = chef.tx - chef.x;
    const dy = chef.ty - chef.y;
    const dist = Math.hypot(dx, dy);
    const stepLen = speed * dt;
    if (dist <= stepLen) {
      chef.x = chef.tx; chef.y = chef.ty;
      chef.tx = null; chef.ty = null;
      if (chef.pendingStation) {
        const wanted = chef.pendingStation;
        chef.pendingStation = null;
        if (nearestStation(world) && nearestStation(world).id === wanted) interact(world);
      }
    } else {
      chef.x += (dx / dist) * stepLen;
      chef.y += (dy / dist) * stepLen;
      chef.face = dx < 0 ? -1 : 1;
    }
  }
  chef.x = Math.max(FLOOR.x + 24, Math.min(FLOOR.x + FLOOR.w - 24, chef.x));
  chef.y = Math.max(FLOOR.y + 24, Math.min(FLOOR.y + FLOOR.h - 24, chef.y));

  if (input.interact) interact(world);
  if (input.number) {
    const idx = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '0', '-'].indexOf(input.number);
    if (idx >= 0 && idx < PANTRY_ITEMS.length) pickIngredient(world, PANTRY_ITEMS[idx]);
  }

  // --- wok cooking clock.
  if (world.wok) {
    world.wok.t += dt;
    if (world.wok.state === 'cooking' && world.wok.t >= world.wok.cookTime) {
      world.wok.state = 'done';
      sfx.ding();
      addFloat(world, 600, 310, 'Ready!', '#2e8b57');
    } else if (world.wok.state === 'done' && world.wok.t >= world.wok.cookTime + TUNING.burnAfter) {
      world.wok.state = 'burnt';
      sfx.burn();
      addFloat(world, 600, 310, 'Burnt!', '#c0392b');
      burst(world, 600, 200, '#555555', 10);
    }
  }

  // --- order board clock.
  const expired = tickOrders(world.orders, dt);
  for (const order of expired) {
    addFloat(world, 640, 330, order.name + ' expired!', '#c0392b');
    sfx.error();
  }
  // One warning when the most urgent ticket drops under 10 seconds.
  const urgent = urgentOrder(world);
  if (urgent && urgent.timeLeft <= 10 && world.warnedFor !== urgent.id) {
    world.warnedFor = urgent.id;
    addFloat(world, 640, 310, 'Hurry — ' + urgent.name + ' almost out of time!', '#c0392b');
    sfx.error();
  }
  if (!urgent) world.warnedFor = null;
  if (world.orders.strikes >= TUNING.maxStrikes) {
    world.state = 'over';
    world.overReason = 'Too many orders expired — the lunch crowd walked out.';
    world.best = Math.max(world.best, world.orders.score);
    return;
  }

  // --- new orders and rush waves.
  world.spawnTimer -= dt;
  if (world.spawnTimer <= 0) {
    spawnOrderNow(world, world.rushLeft > 0);
    world.spawnTimer = world.rushLeft > 0 ? TUNING.rushSpawnBoost : TUNING.spawnEvery;
  }
  world.rushLeft = Math.max(0, world.rushLeft - dt);
  world.rushTimer -= dt;
  if (world.rushTimer <= 0) {
    world.rushTimer = TUNING.rushEvery;
    world.rushLeft = 20;
    world.banner = { text: 'RUSH HOUR!', sub: 'Orders are coming in fast — keep the line moving!', life: 3 };
    sfx.rush();
    spawnOrderNow(world, true);
    spawnOrderNow(world, true);
  }

  // --- day clock.
  world.dayLeft -= dt;
  if (world.dayLeft <= 0) {
    world.state = 'done';
    world.best = Math.max(world.best, world.orders.score);
    return;
  }

  // --- particles, floats, banner.
  for (const p of world.particles) {
    p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 220 * dt; p.life -= dt;
  }
  world.particles = world.particles.filter((p) => p.life > 0);
  for (const f of world.floats) { f.y -= 34 * dt; f.life -= dt; }
  world.floats = world.floats.filter((f) => f.life > 0);
  if (world.banner) {
    world.banner.life -= dt;
    if (world.banner.life <= 0) world.banner = null;
  }
}

// The most urgent open ticket, for the "hurry" prompt.
export function urgentOrder(world) {
  let worst = null;
  for (const order of world.orders.list) {
    if (!worst || order.timeLeft < worst.timeLeft) worst = order;
  }
  return worst;
}

export { wantsDish };
