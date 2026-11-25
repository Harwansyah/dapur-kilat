// Seeded RNG (mulberry32) so order spawns and staging are reproducible
// from one seed. Never uses Math.random — the same seed plays the same day.

export function mulberry32(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function makeRng(seed) {
  const next = mulberry32(seed);
  return {
    next,
    // Integer in [0, n).
    int(n) { return Math.floor(next() * n); },
    // Pick one element of an array.
    pick(arr) { return arr[Math.floor(next() * arr.length)]; },
    // Float in [min, max).
    range(min, max) { return min + next() * (max - min); },
  };
}
