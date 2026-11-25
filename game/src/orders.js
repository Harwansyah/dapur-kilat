// Order board: the queue of tickets, their countdowns, and the money.
// An order is { id, dish, timeLeft, timeMax, price }. Serving the oldest
// ticket for a dish pays its price plus a speed tip; letting one expire
// costs a strike. Three strikes end the day in failure.

import { DISH_IDS, RECIPES, TUNING } from './config.js';

let nextOrderId = 1;

export function createOrder(rng, rush) {
  const dish = rng.pick(DISH_IDS);
  const recipe = RECIPES[dish];
  // Rush orders are a little more generous on the clock so the wave is
  // survivable; the pressure comes from the count, not the timer.
  const timeMax = recipe.time * (rush ? 1.1 : 1);
  return {
    id: nextOrderId++,
    dish,
    name: recipe.name,
    components: recipe.components,
    timeLeft: timeMax,
    timeMax,
    price: recipe.price,
  };
}

export function createOrderState() {
  return {
    list: [],
    coins: 0,
    score: 0,
    combo: 0,
    bestCombo: 0,
    strikes: 0,
    served: 0,
    expired: 0,
    lastServeAt: -999,
  };
}

// Advance every ticket's clock. Returns the orders that just expired.
export function tickOrders(state, dt) {
  const expired = [];
  for (const order of state.list) order.timeLeft -= dt;
  state.list = state.list.filter((order) => {
    if (order.timeLeft <= 0) {
      expired.push(order);
      return false;
    }
    return true;
  });
  state.expired += expired.length;
  state.strikes += expired.length;
  return expired;
}

// Serve a finished dish. Pays the oldest open ticket for that dish.
// Returns { order, earned, tip } or null when no ticket wants the dish.
export function serveDish(state, dishId, now) {
  const idx = state.list.findIndex((order) => order.dish === dishId);
  if (idx === -1) return null;
  const order = state.list[idx];
  state.list.splice(idx, 1);
  const speed = Math.max(0, order.timeLeft / order.timeMax);
  const tip = Math.round(order.price * TUNING.tipRate * speed);
  if (now - state.lastServeAt <= TUNING.comboWindow) state.combo += 1;
  else state.combo = 1;
  state.bestCombo = Math.max(state.bestCombo, state.combo);
  state.lastServeAt = now;
  const comboBonus = (state.combo - 1) * TUNING.comboBonus;
  const earned = order.price + tip + comboBonus;
  state.coins += earned;
  state.score += earned;
  state.served += 1;
  return { order, earned, tip, comboBonus };
}

// Does some open ticket want this dish right now?
export function wantsDish(state, dishId) {
  return state.list.some((order) => order.dish === dishId);
}

// Which dish does this plate complete, if any? The plate must hold exactly
// the recipe's components (order does not matter).
export function plateMakesDish(plateItems) {
  for (const dishId of DISH_IDS) {
    const want = RECIPES[dishId].components;
    if (want.length !== plateItems.length) continue;
    const have = [...plateItems].sort().join('|');
    const need = [...want].sort().join('|');
    if (have === need) return dishId;
  }
  return null;
}

// Is this item a component of any recipe (i.e. worth putting on a plate)?
export function isComponent(itemId) {
  return DISH_IDS.some((dishId) => RECIPES[dishId].components.includes(itemId));
}

// Fraction of the day's patience left on the most urgent ticket (0..1).
export function mostUrgentFraction(state) {
  if (state.list.length === 0) return 1;
  let worst = 1;
  for (const order of state.list) worst = Math.min(worst, order.timeLeft / order.timeMax);
  return worst;
}
