// Dapur Kilat — all tuning in one place: field, palette, stations, recipes.
// Everything the other modules need to agree on lives here.

export const FIELD = { w: 1280, h: 720 };

// Warm warung palette: cream walls, terracotta floor, teal counters, amber accent.
export const PALETTE = {
  wall: '#f7ead7',
  wallTrim: '#e8d3ae',
  floorA: '#e9b489',
  floorB: '#dfa171',
  counter: '#2f7d6d',
  counterTop: '#f2e3c6',
  counterEdge: '#1f5c50',
  board: '#6b4423',
  boardInner: '#7d5230',
  ticket: '#fff7e0',
  ticketEdge: '#d9c48f',
  ink: '#3a2a1a',
  inkSoft: '#6d543a',
  amber: '#e8a33d',
  red: '#c0392b',
  green: '#2e8b57',
  gold: '#f4c542',
  white: '#fffdf6',
  shadow: 'rgba(58,42,26,0.25)',
};

// Stations sit along the top wall; the chef walks the floor below them.
export const STATIONS = {
  pantry: { id: 'pantry', name: 'PANTRY', x: 40, y: 140, w: 190, h: 150 },
  chop: { id: 'chop', name: 'CHOP', x: 270, y: 140, w: 190, h: 150 },
  wok: { id: 'wok', name: 'WOK', x: 500, y: 140, w: 200, h: 150 },
  plate: { id: 'plate', name: 'PLATE', x: 740, y: 140, w: 190, h: 150 },
  serve: { id: 'serve', name: 'SERVE', x: 970, y: 140, w: 270, h: 150 },
  trash: { id: 'trash', name: 'TRASH', x: 1150, y: 620, w: 90, h: 80 },
};

// Chef walks this floor rectangle (stations are above it).
export const FLOOR = { x: 30, y: 300, w: 1220, h: 380 };

// How close the chef must stand to a station to use it.
export const REACH = 110;

// One raw or prepared thing the chef can carry. prep describes how it changes:
// chop: {result, hits} — mash the chop board that many times.
// cook: {result, seconds} — leave it in the wok that long (longer burns it).
// ready: true — usable straight from the pantry.
export const ITEMS = {
  rice: { name: 'Rice', color: '#f5f0e0', cook: { result: 'cooked-rice', seconds: 6 } },
  noodles: { name: 'Noodles', color: '#f2c14e', cook: { result: 'cooked-noodles', seconds: 6 } },
  egg: { name: 'Egg', color: '#fdf6d8', cook: { result: 'fried-egg', seconds: 5 } },
  chicken: { name: 'Chicken', color: '#f2a594', chop: { result: 'chopped-chicken', hits: 5 } },
  veg: { name: 'Veg', color: '#7fb069', chop: { result: 'chopped-veg', hits: 4 } },
  tea: { name: 'Tea', color: '#c97b2d', ready: true },
  ice: { name: 'Ice', color: '#bfe3f0', ready: true },
  sugar: { name: 'Sugar', color: '#ffffff', ready: true },
  kecap: { name: 'Kecap', color: '#4a2c14', ready: true },
  sauce: { name: 'Sauce', color: '#c0392b', ready: true },
  'peanut-sauce': { name: 'Peanut', color: '#a9713d', ready: true },
  'cooked-rice': { name: 'Cooked Rice', color: '#f5f0e0', ready: true },
  'cooked-noodles': { name: 'Cooked Noodles', color: '#f2c14e', ready: true },
  'fried-egg': { name: 'Fried Egg', color: '#fdf6d8', ready: true },
  'chopped-chicken': { name: 'Chopped Chicken', color: '#f2a594', cook: { result: 'grilled-skewer', seconds: 7 } },
  'chopped-veg': { name: 'Chopped Veg', color: '#7fb069', ready: true },
  'grilled-skewer': { name: 'Skewer', color: '#8a5a2b', ready: true },
  burnt: { name: 'Burnt!', color: '#222222', ready: true },
};

// Pantry shelf order (number keys 1..9,0,- pick them).
export const PANTRY_ITEMS = [
  'rice', 'noodles', 'egg', 'chicken', 'veg',
  'tea', 'ice', 'sugar', 'kecap', 'sauce', 'peanut-sauce',
];

// A dish = the exact components that must land on the plate, in any order.
export const RECIPES = {
  'nasi-goreng': {
    name: 'Nasi Goreng', price: 18, time: 60,
    components: ['cooked-rice', 'fried-egg', 'kecap'],
  },
  'mie-goreng': {
    name: 'Mie Goreng', price: 16, time: 55,
    components: ['cooked-noodles', 'chopped-veg', 'sauce'],
  },
  'sate-ayam': {
    name: 'Sate Ayam', price: 22, time: 65,
    components: ['grilled-skewer', 'peanut-sauce'],
  },
  'es-teh': {
    name: 'Es Teh', price: 12, time: 45,
    components: ['tea', 'ice', 'sugar'],
  },
};

export const DISH_IDS = ['nasi-goreng', 'mie-goreng', 'sate-ayam', 'es-teh'];

export const TUNING = {
  chefSpeed: 270,        // px per second
  maxOrders: 4,
  spawnEvery: 14,        // seconds between new orders (outside rush)
  rushEvery: 60,         // seconds between rush waves
  rushExtraOrders: 2,    // orders a rush wave drops at once
  rushSpawnBoost: 9,     // spawn interval during the 20 s after a rush
  maxStrikes: 3,         // expired orders before game over
  dayLength: 180,        // seconds of service before the day ends
  tipRate: 0.4,          // up to 40% of price as a speed tip
  comboWindow: 20,       // seconds between serves to keep the combo alive
  comboBonus: 2,         // extra coins per combo step
  burnAfter: 4,          // seconds past done before wok food burns
};

// Picker panel geometry (drawn on the floor right of the pantry when open,
// so it never covers the chef standing at the pantry). Shared by render
// (draws it) and input (clicks it), so it lives here.
export function pickerRect() {
  return { x: 260, y: 300, w: 560, h: 150 };
}
export function pickerButtonRect(index) {
  const panel = pickerRect();
  const cols = 6;
  const bw = 84, bh = 56, gap = 8;
  const col = index % cols;
  const row = Math.floor(index / cols);
  return {
    x: panel.x + 10 + col * (bw + gap),
    y: panel.y + 34 + row * (bh + gap),
    w: bw, h: bh,
  };
}
