// Emberfall Vale — world data and deterministic generation.
// One big valley the courier can cross on foot or by ember cart:
// seven landmarks joined by a lantern road, a river with one bridge,
// a crystal lake, pine forests, frost peaks and a southern harbor.

export const WORLD = { w: 3600, h: 2600 };

export const LANDMARKS = [
  { id: 'town',    name: 'Emberfall Town',  x: 620,  y: 1980, icon: '🏠', color: '#ffb454',
    blurb: 'Home of the Lantern Guild. Every route begins under the ember oak.' },
  { id: 'windmill',name: 'Windmill Fields', x: 1380, y: 2140, icon: '🌾', color: '#f2d06b',
    blurb: 'Golden wheat and three slow windmills turning in the valley breeze.' },
  { id: 'lake',    name: 'Crystal Lake',    x: 1830, y: 1630, icon: '💧', color: '#5ec8e6',
    blurb: 'Water so clear the lanterns shine twice — once in the sky, once below.' },
  { id: 'tower',   name: 'Pinewatch Tower', x: 1180, y: 980,  icon: '🗼', color: '#8fd18b',
    blurb: 'Wardens watch the pine sea from a tower older than the road itself.' },
  { id: 'ruins',   name: 'Sunspire Ruins',  x: 2480, y: 760,  icon: '☀️', color: '#ff9d5c',
    blurb: 'Broken arches of the sun temple. At dawn the whole ruin glows.' },
  { id: 'shrine',  name: 'Frostpeak Shrine',x: 760,  y: 420,  icon: '❄️', color: '#cfe8ff',
    blurb: 'A quiet shrine in the snow, where couriers ring the winter bell.' },
  { id: 'harbor',  name: 'Harbor of Bells', x: 3120, y: 2060, icon: '⚓', color: '#7fd1c0',
    blurb: 'Every boat that leaves rings a bell, so the valley can hear it go.' },
];

// The lantern road: the route a courier follows from landmark to landmark.
export const ROAD = [
  [620, 1980], [980, 2060], [1380, 2140], [1700, 1960], [1830, 1780],
  [1830, 1630], [1900, 1320], [1600, 1080], [1180, 980], [940, 700],
  [760, 420], [1180, 520], [1700, 560], [2150, 640], [2480, 760],
  [2760, 1120], [2920, 1560], [3120, 2060],
];

// River running from the frost peaks down to the harbor bay.
export const RIVER = [
  [760, 300], [980, 620], [1240, 900], [1560, 1180], [1840, 1400],
  [2050, 1560], [2380, 1780], [2740, 1960], [3120, 2060], [3480, 2200],
];
export const BRIDGE = { x: 1840, y: 1400, angle: -0.62 };

export const LAKE = { x: 2160, y: 1500, rx: 430, ry: 300 };

// Deterministic RNG so every visit grows the same valley.
export function mulberry(seed) {
  let a = seed >>> 0;
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const distToSeg = (px, py, ax, ay, bx, by) => {
  const dx = bx - ax, dy = by - ay;
  const t = Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / (dx * dx + dy * dy || 1)));
  return Math.hypot(px - (ax + t * dx), py - (ay + t * dy));
};
export const distToPath = (path, x, y) => {
  let d = Infinity;
  for (let i = 0; i < path.length - 1; i++)
    d = Math.min(d, distToSeg(x, y, path[i][0], path[i][1], path[i + 1][0], path[i + 1][1]));
  return d;
};
export const inLake = (x, y) =>
  ((x - LAKE.x) / LAKE.rx) ** 2 + ((y - LAKE.y) / LAKE.ry) ** 2 < 1;

export function generateWorld(seed = 20261224) {
  const rnd = mulberry(seed);
  const trees = [], rocks = [], flowers = [], houses = [], shards = [], npcs = [], carts = [], lamps = [];

  // Pine forests: denser in the north-west, thinning toward the harbor.
  for (let i = 0; i < 2600 && trees.length < 900; i++) {
    const x = 80 + rnd() * (WORLD.w - 160), y = 80 + rnd() * (WORLD.h - 160);
    const forestBias = 1 - (x / WORLD.w) * 0.55 - (y / WORLD.h) * 0.25;
    if (rnd() > forestBias) continue;
    if (inLake(x, y) || distToPath(ROAD, x, y) < 70 || distToPath(RIVER, x, y) < 60) continue;
    if (LANDMARKS.some(l => Math.hypot(l.x - x, l.y - y) < 150)) continue;
    trees.push({ x, y, s: 0.55 + rnd() * 0.6, hue: rnd(), pine: y < 1500 || rnd() < 0.6 });
  }
  for (let i = 0; i < 260; i++) {
    const x = 60 + rnd() * (WORLD.w - 120), y = 60 + rnd() * (WORLD.h - 120);
    if (inLake(x, y) || distToPath(ROAD, x, y) < 55) continue;
    rocks.push({ x, y, s: 0.5 + rnd() * 1.3, r: rnd() * Math.PI });
  }
  const flowerColors = ['#ffd166', '#ff8fab', '#cdb4f6', '#ffffff', '#ff9770'];
  for (let i = 0; i < 700; i++) {
    const x = 40 + rnd() * (WORLD.w - 80), y = 40 + rnd() * (WORLD.h - 80);
    if (inLake(x, y)) continue;
    flowers.push({ x, y, c: flowerColors[(rnd() * flowerColors.length) | 0], s: 2 + rnd() * 3 });
  }
  // Ember shards to collect along the way — brighter near landmarks.
  for (let i = 0; i < 46; i++) {
    const near = LANDMARKS[(rnd() * LANDMARKS.length) | 0];
    const a = rnd() * Math.PI * 2, d = 120 + rnd() * 520;
    const x = Math.max(60, Math.min(WORLD.w - 60, near.x + Math.cos(a) * d));
    const y = Math.max(60, Math.min(WORLD.h - 60, near.y + Math.sin(a) * d));
    if (inLake(x, y)) continue;
    shards.push({ x, y, taken: false, phase: rnd() * Math.PI * 2 });
  }
  // Houses cluster around the town, the fields and the harbor.
  const clusters = [
    { x: 620, y: 1980, n: 16, spread: 300 }, { x: 1380, y: 2140, n: 7, spread: 240 },
    { x: 3120, y: 2060, n: 12, spread: 280 }, { x: 1180, y: 980, n: 5, spread: 200 },
  ];
  const roofs = ['#b5523c', '#8a5a44', '#c96f4a', '#7d4a3a', '#a85b3f'];
  for (const c of clusters) for (let i = 0; i < c.n; i++) {
    const a = rnd() * Math.PI * 2, d = 90 + rnd() * c.spread;
    const x = c.x + Math.cos(a) * d, y = c.y + Math.sin(a) * d * 0.72;
    if (distToPath(ROAD, x, y) < 62 || inLake(x, y)) continue;
    houses.push({ x, y, w: 54 + rnd() * 46, h: 40 + rnd() * 30,
      roof: roofs[(rnd() * roofs.length) | 0], flip: rnd() < 0.5 });
  }
  // Lantern posts light the road every stretch of the way.
  for (let i = 0; i < ROAD.length - 1; i++) {
    const [ax, ay] = ROAD[i], [bx, by] = ROAD[i + 1];
    const len = Math.hypot(bx - ax, by - ay), steps = Math.floor(len / 230);
    for (let s = 1; s <= steps; s++) {
      const t = s / (steps + 1);
      lamps.push({ x: ax + (bx - ax) * t + (rnd() - 0.5) * 30,
                   y: ay + (by - ay) * t + (rnd() - 0.5) * 30 });
    }
  }
  const folk = [
    ['Mira the Baker', 'town', 'Fresh ember buns! Take one for the road, courier.'],
    ['Old Bram', 'town', 'I walked to Frostpeak once. Once. The cart is wiser.'],
    ['Sella', 'windmill', 'The windmills turn slower when a storm is coming.'],
    ['Finn', 'lake', 'The lake lanterns light themselves at dusk. Nobody knows how.'],
    ['Warden Ilse', 'tower', 'From Pinewatch you can see the whole valley breathe.'],
    ['Brother Ansel', 'shrine', 'Ring the winter bell and the snow listens.'],
    ['Captain Rho', 'harbor', 'Every bell you hear is a boat that made it home.'],
    ['Noor', 'ruins', 'The sun temple fell, but its mornings never did.'],
  ];
  for (const [name, home, line] of folk) {
    const l = LANDMARKS.find(v => v.id === home);
    npcs.push({ name, line, homeX: l.x, homeY: l.y,
      x: l.x + (rnd() - 0.5) * 260, y: l.y + (rnd() - 0.5) * 180,
      tx: 0, ty: 0, wait: rnd() * 3, phase: rnd() * 9,
      cloak: ['#7a4a8c', '#3f6d8e', '#8c5a3a', '#4a7a52', '#93505e'][(rnd() * 5) | 0] });
  }
  // An ember cart waits at the town and at two far landmarks.
  for (const [id, ox, oy] of [['town', 92, 64], ['lake', -56, 96], ['harbor', -110, 30]]) {
    const l = LANDMARKS.find(v => v.id === id);
    carts.push({ x: l.x + ox, y: l.y + oy, angle: -0.4, home: id });
  }
  // Frost peaks along the north edge, sun-baked mesas in the south-east.
  const peaks = [], mesas = [];
  for (let i = 0; i < 26; i++)
    peaks.push({ x: 60 + rnd() * 1900, y: 30 + rnd() * 330, s: 90 + rnd() * 170 });
  for (let i = 0; i < 12; i++)
    mesas.push({ x: 2500 + rnd() * 1000, y: 1500 + rnd() * 900, s: 70 + rnd() * 130 });

  return { trees, rocks, flowers, houses, shards, npcs, carts, lamps, peaks, mesas };
}

// The courier's task chain: carry a lit lantern to every landmark.
export const QUESTS = [
  { to: 'windmill', title: 'First Light',   text: 'Carry the guild lantern to Windmill Fields.' },
  { to: 'lake',     title: 'Twin Flames',   text: 'Bring a lantern to the Crystal Lake dock.' },
  { to: 'tower',    title: 'The High Watch',text: 'Climb the pine road to Pinewatch Tower.' },
  { to: 'shrine',   title: 'Winter Bell',   text: 'Cross the snow to Frostpeak Shrine.' },
  { to: 'ruins',    title: 'Dawn Arches',   text: 'Light the Sunspire Ruins before the valley wakes.' },
  { to: 'harbor',   title: 'Last Bell',     text: 'Finish the route at the Harbor of Bells.' },
  { to: 'town',     title: 'Homecoming',    text: 'Return the lantern to Emberfall Town.' },
];
