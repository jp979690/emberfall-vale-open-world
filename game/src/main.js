// Emberfall Vale — an original open-world courier game.
// Cross one big valley on foot or by ember cart, follow the lantern road
// between seven landmarks, and finish the guild's delivery route.
import { WORLD, LANDMARKS, ROAD, RIVER, LAKE, QUESTS, generateWorld, inLake } from './world.js';
import { paintTerrain, drawTree, drawHouse, drawLandmark, drawCart, drawPerson } from './render.js';

const canvas = document.getElementById('game');
const g = canvas.getContext('2d');
const params = new URLSearchParams(location.search);
const shot = params.get('shot');

const world = generateWorld();
const terrain = paintTerrain(world);

const state = {
  time: 0, dayT: 0.32, // 0 dawn … 0.5 noon … 1 midnight-ish cycle position
  quest: 0, coins: 24, shards: 0, delivered: 0, finished: false,
  toast: '', toastUntil: 0, showMap: false, started: !!shot,
  waypoint: null, particles: [],
};
const player = {
  x: 700, y: 2040, phase: 0, moving: false, cloak: '#b5523c',
  lantern: true, inCart: null, face: 1,
};
const keys = {};
let camX = player.x, camY = player.y;

const landmark = id => LANDMARKS.find(l => l.id === id);
const questTarget = () => (state.quest < QUESTS.length ? landmark(QUESTS[state.quest].to) : null);

// ---- deterministic scenes for screenshots (real gameplay states) ----
if (shot === 'town') {
  player.x = 806; player.y = 2132; state.dayT = 0.30; state.quest = 0;
  state.toast = 'Mira the Baker: “Fresh ember buns! Take one for the road, courier.”';
  state.toastUntil = 1e9;
} else if (shot === 'route') {
  const cart = world.carts[0];
  cart.x = 1660; cart.y = 2036; cart.angle = -0.18;
  player.inCart = cart; player.x = cart.x; player.y = cart.y;
  state.dayT = 0.44; state.quest = 1; state.coins = 64; state.shards = 5; state.delivered = 1;
  state.waypoint = { x: 1830, y: 1630 };
} else if (shot === 'lake') {
  player.x = 1922; player.y = 1646; state.dayT = 0.62; state.quest = 2;
  state.coins = 118; state.shards = 11; state.delivered = 2;
} else if (shot === 'map') {
  player.x = 1660; player.y = 2036; state.dayT = 0.36; state.quest = 1;
  state.coins = 64; state.shards = 5; state.delivered = 1; state.showMap = true;
}
camX = player.x; camY = player.y;

// ---- tiny WebAudio chimes (created on first input, never required) ----
let audio = null;
function chime(notes) {
  try {
    audio = audio || new (window.AudioContext || window.webkitAudioContext)();
    notes.forEach((f, i) => {
      const o = audio.createOscillator(), v = audio.createGain();
      o.type = 'sine'; o.frequency.value = f;
      v.gain.setValueAtTime(0.12, audio.currentTime + i * 0.09);
      v.gain.exponentialRampToValueAtTime(0.001, audio.currentTime + i * 0.09 + 0.5);
      o.connect(v).connect(audio.destination);
      o.start(audio.currentTime + i * 0.09); o.stop(audio.currentTime + i * 0.09 + 0.55);
    });
  } catch { /* sound is decoration only */ }
}
function toast(text, secs = 4.5) {
  state.toast = text; state.toastUntil = state.time + secs;
}

// ---- input ----
addEventListener('keydown', e => {
  keys[e.key.toLowerCase()] = true;
  state.started = true;
  if (e.key.toLowerCase() === 'm') state.showMap = !state.showMap;
  if (e.key === 'Escape') state.showMap = false;
  if (e.key.toLowerCase() === 'e') toggleCart();
  if (e.key.toLowerCase() === 'f') talk();
  if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(e.key.toLowerCase()))
    e.preventDefault();
});
addEventListener('keyup', e => { keys[e.key.toLowerCase()] = false; });
canvas.addEventListener('pointerdown', e => {
  state.started = true;
  const r = canvas.getBoundingClientRect();
  const mx = (e.clientX - r.left) * (canvas.width / r.width);
  const my = (e.clientY - r.top) * (canvas.height / r.height);
  const mm = minimapRect();
  if (state.showMap) { // click the big map to set a waypoint
    const m = bigMapRect();
    state.waypoint = {
      x: (mx - m.x) / m.w * WORLD.w, y: (my - m.y) / m.h * WORLD.h,
    };
    state.showMap = false;
  } else if (mx > mm.x && mx < mm.x + mm.w && my > mm.y && my < mm.y + mm.h) {
    state.waypoint = {
      x: (mx - mm.x) / mm.w * WORLD.w, y: (my - mm.y) / mm.h * WORLD.h,
    };
  } else { // click the world: walk / drive there
    state.waypoint = { x: camX + (mx - canvas.width / 2), y: camY + (my - canvas.height / 2) };
  }
  chime([660]);
});

function toggleCart() {
  if (player.inCart) {
    player.x = player.inCart.x + 46; player.y = player.inCart.y + 30;
    toast('You hop down from the ember cart. The road is yours on foot.');
    player.inCart = null; chime([440, 330]);
    return;
  }
  const near = world.carts.find(c => Math.hypot(c.x - player.x, c.y - player.y) < 95);
  if (near) {
    player.inCart = near;
    toast('Aboard the ember cart! Hold Shift to hurry — E to hop down.');
    chime([523, 659, 784]);
  }
}
function talk() {
  const npc = world.npcs.find(n => Math.hypot(n.x - player.x, n.y - player.y) < 110);
  if (npc) { toast(`${npc.name}: “${npc.line}”`, 5.5); chime([587, 740]); }
}

// ---- simulation ----
function step(dt) {
  state.time += dt;
  if (!shot) state.dayT = (state.dayT + dt / 240) % 1; // a full day in 4 minutes

  let dx = (keys.d || keys.arrowright ? 1 : 0) - (keys.a || keys.arrowleft ? 1 : 0);
  let dy = (keys.s || keys.arrowdown ? 1 : 0) - (keys.w || keys.arrowup ? 1 : 0);
  if ((dx || dy) && state.waypoint) state.waypoint = null;
  if (!dx && !dy && state.waypoint) {
    const wx = state.waypoint.x - player.x, wy = state.waypoint.y - player.y;
    const d = Math.hypot(wx, wy);
    if (d < 26) { state.waypoint = null; toast('Waypoint reached.'); }
    else { dx = wx / d; dy = wy / d; }
  }
  const len = Math.hypot(dx, dy) || 1;
  const hurry = keys.shift ? 1.55 : 1;
  const speed = (player.inCart ? 430 : 215) * hurry;
  player.moving = !!(dx || dy);
  if (player.moving) {
    let nx = player.x + (dx / len) * speed * dt;
    let ny = player.y + (dy / len) * speed * dt;
    nx = Math.max(50, Math.min(WORLD.w - 50, nx));
    ny = Math.max(60, Math.min(WORLD.h - 50, ny));
    // The lake is for boats: wade the shore, never cross the deep.
    if (!inLake(nx, ny) || inLake(player.x, player.y)) { player.x = nx; player.y = ny; }
    else if (!inLake(nx, player.y)) player.x = nx;
    else if (!inLake(player.x, ny)) player.y = ny;
    player.phase += dt * (player.inCart ? 4 : 11) * hurry;
    if (dx) player.face = Math.sign(dx);
    if (player.inCart) {
      player.inCart.x = player.x; player.inCart.y = player.y;
      const target = Math.atan2(dy, dx);
      let turn = target - player.inCart.angle;
      while (turn > Math.PI) turn -= Math.PI * 2;
      while (turn < -Math.PI) turn += Math.PI * 2;
      player.inCart.angle += turn * Math.min(1, dt * 5);
      if (Math.random() < 0.5) state.particles.push({
        x: player.x - Math.cos(player.inCart.angle) * 46, y: player.y + 14,
        vx: (Math.random() - 0.5) * 30, vy: -14 - Math.random() * 22,
        life: 0.7, c: 'rgba(214,190,150,0.55)', r: 5 + Math.random() * 7,
      });
    }
  }

  // NPCs amble around their home landmark.
  for (const n of world.npcs) {
    n.wait -= dt;
    if (n.wait <= 0) {
      n.tx = n.homeX + (Math.random() - 0.5) * 420;
      n.ty = n.homeY + (Math.random() - 0.5) * 300;
      n.wait = 3 + Math.random() * 5;
    }
    const d = Math.hypot(n.tx - n.x, n.ty - n.y);
    n.moving = d > 8;
    if (n.moving) {
      n.x += (n.tx - n.x) / d * 46 * dt; n.y += (n.ty - n.y) / d * 46 * dt;
      n.phase += dt * 8;
    }
  }

  // Ember shards.
  for (const s of world.shards) {
    if (!s.taken && Math.hypot(s.x - player.x, s.y - player.y) < 44) {
      s.taken = true; state.shards++; state.coins += 3;
      toast(`Ember shard collected — ${state.shards} in your satchel. (+3 coins)`, 2.6);
      chime([880, 1174]);
      for (let i = 0; i < 14; i++) state.particles.push({
        x: s.x, y: s.y, vx: (Math.random() - 0.5) * 160, vy: -40 - Math.random() * 90,
        life: 0.8, c: 'rgba(255,180,84,0.9)', r: 3 + Math.random() * 3,
      });
    }
  }

  // Deliveries: reach the quest landmark to complete the task.
  const target = questTarget();
  if (target && Math.hypot(target.x - player.x, target.y - player.y) < 150) {
    const q = QUESTS[state.quest];
    state.delivered++; state.coins += 40; state.quest++;
    chime([523, 659, 784, 1046]);
    for (let i = 0; i < 42; i++) state.particles.push({
      x: target.x + (Math.random() - 0.5) * 160, y: target.y - 40,
      vx: (Math.random() - 0.5) * 90, vy: -60 - Math.random() * 130,
      life: 1.3, c: ['#ffd97a', '#ff9d5c', '#8fd18b', '#5ec8e6'][i % 4], r: 3.5,
    });
    if (state.quest >= QUESTS.length) {
      state.finished = true;
      toast(`Route complete! Every lantern in Emberfall Vale is lit. ` +
        `Final purse: ${state.coins} coins, ${state.shards} shards. ` +
        `Keep exploring — the valley is yours.`, 9);
    } else {
      toast(`Delivered: ${q.title} at ${target.name}. +40 coins. ` +
        `Next task — ${QUESTS[state.quest].text}`, 6);
    }
  }

  state.particles = state.particles.filter(p => (p.life -= dt) > 0);
  for (const p of state.particles) { p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 60 * dt; }

  camX += (player.x - camX) * Math.min(1, dt * 4.5);
  camY += (player.y - camY) * Math.min(1, dt * 4.5);
}

// ---- drawing ----
const minimapRect = () => ({ x: canvas.width - 316, y: 40, w: 298, h: 215 });
const bigMapRect = () => {
  const w = Math.min(canvas.width - 160, 1020,
    (canvas.height - 200) * WORLD.w / WORLD.h), h = w * WORLD.h / WORLD.w;
  return { x: (canvas.width - w) / 2, y: (canvas.height - h) / 2 + 22, w, h };
};
const nightAmount = () => {
  const t = state.dayT;
  return t < 0.55 ? 0 : Math.min(1, (t - 0.55) / 0.2) * (t > 0.92 ? (1 - t) / 0.08 : 1);
};

function drawMap(r, big) {
  const sx = r.w / WORLD.w, sy = r.h / WORLD.h;
  g.save();
  g.fillStyle = 'rgba(244,232,200,0.96)';
  g.beginPath(); g.roundRect(r.x - 8, r.y - 8, r.w + 16, r.h + 16, 14); g.fill();
  g.strokeStyle = '#8a6a3a'; g.lineWidth = 3; g.stroke();
  g.beginPath(); g.roundRect(r.x, r.y, r.w, r.h, 8); g.clip();
  const grad = g.createLinearGradient(r.x, r.y, r.x + r.w, r.y + r.h);
  grad.addColorStop(0, '#b7cfa0'); grad.addColorStop(1, '#d9cf9e');
  g.fillStyle = grad; g.fillRect(r.x, r.y, r.w, r.h);
  g.fillStyle = 'rgba(255,255,255,0.65)';
  g.beginPath();
  g.ellipse(r.x + 820 * sx, r.y + 60 * sy, 1150 * sx, 520 * sy, 0, 0, Math.PI * 2);
  g.fill();
  g.fillStyle = '#63b6d9';
  g.beginPath(); g.ellipse(r.x + LAKE.x * sx, r.y + LAKE.y * sy, LAKE.rx * sx, LAKE.ry * sy, 0, 0, Math.PI * 2); g.fill();
  const path = (pts, width, style, dash) => {
    g.strokeStyle = style; g.lineWidth = width; g.lineJoin = 'round'; g.setLineDash(dash || []);
    g.beginPath(); g.moveTo(r.x + pts[0][0] * sx, r.y + pts[0][1] * sy);
    for (const [x, y] of pts.slice(1)) g.lineTo(r.x + x * sx, r.y + y * sy);
    g.stroke(); g.setLineDash([]);
  };
  path(RIVER, big ? 7 : 4, '#63b6d9');
  path(ROAD, big ? 9 : 5, '#e3cd96');
  path(ROAD, big ? 3.4 : 2.2, '#b5523c', [7, 6]); // the courier route
  if (state.waypoint) {
    g.strokeStyle = '#7a4a8c'; g.lineWidth = 2.4; g.setLineDash([4, 5]);
    g.beginPath();
    g.moveTo(r.x + player.x * sx, r.y + player.y * sy);
    g.lineTo(r.x + state.waypoint.x * sx, r.y + state.waypoint.y * sy); g.stroke();
    g.setLineDash([]);
    g.fillStyle = '#7a4a8c';
    g.beginPath(); g.arc(r.x + state.waypoint.x * sx, r.y + state.waypoint.y * sy, big ? 7 : 5, 0, Math.PI * 2); g.fill();
  }
  const target = questTarget();
  for (const l of LANDMARKS) {
    const lx = r.x + l.x * sx, ly = r.y + l.y * sy;
    if (target && l.id === target.id) {
      g.strokeStyle = '#ffb454'; g.lineWidth = 3;
      g.beginPath(); g.arc(lx, ly, (big ? 17 : 12) + Math.sin(state.time * 4) * 3, 0, Math.PI * 2); g.stroke();
    }
    g.fillStyle = l.color;
    g.beginPath(); g.arc(lx, ly, big ? 9 : 6.5, 0, Math.PI * 2); g.fill();
    g.strokeStyle = '#5d4630'; g.lineWidth = 2; g.stroke();
    if (big) {
      g.font = '700 19px Georgia, serif'; g.textAlign = 'center';
      g.fillStyle = '#43331f';
      g.fillText(`${l.icon} ${l.name}`, lx, ly - 16);
    }
  }
  // the courier
  g.fillStyle = '#b5523c';
  g.beginPath(); g.arc(r.x + player.x * sx, r.y + player.y * sy, big ? 8 : 6, 0, Math.PI * 2); g.fill();
  g.strokeStyle = '#fff6e0'; g.lineWidth = 2.5; g.stroke();
  g.restore();
  g.font = '700 15px Georgia, serif'; g.textAlign = 'left'; g.fillStyle = '#43331f';
  g.fillText(big ? '🗺️ Emberfall Vale — click to set a waypoint · M / Esc to close'
                 : '🗺️ Emberfall Vale', r.x, r.y - 14);
}

function panel(x, y, w, h) {
  g.fillStyle = 'rgba(38,30,22,0.78)';
  g.beginPath(); g.roundRect(x, y, w, h, 14); g.fill();
  g.strokeStyle = 'rgba(255,217,122,0.5)'; g.lineWidth = 1.6; g.stroke();
}

function draw() {
  const W = canvas.width, H = canvas.height;
  const vx = Math.max(0, Math.min(WORLD.w - W, camX - W / 2));
  const vy = Math.max(0, Math.min(WORLD.h - H, camY - H / 2));
  const night = nightAmount();

  g.drawImage(terrain, vx, vy, W, H, 0, 0, W, H);
  g.save(); g.translate(-vx, -vy);

  // shards and road lanterns
  for (const s of world.shards) {
    if (s.taken || s.x < vx - 60 || s.x > vx + W + 60 || s.y < vy - 60 || s.y > vy + H + 60) continue;
    const bobY = Math.sin(state.time * 3 + s.phase) * 5;
    const glow = g.createRadialGradient(s.x, s.y + bobY, 2, s.x, s.y + bobY, 34);
    glow.addColorStop(0, 'rgba(255,180,84,0.85)'); glow.addColorStop(1, 'rgba(255,180,84,0)');
    g.fillStyle = glow; g.beginPath(); g.arc(s.x, s.y + bobY, 34, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#ffb454';
    g.beginPath(); g.moveTo(s.x, s.y - 13 + bobY); g.lineTo(s.x + 8, s.y + bobY);
    g.lineTo(s.x, s.y + 13 + bobY); g.lineTo(s.x - 8, s.y + bobY); g.closePath(); g.fill();
  }
  for (const lamp of world.lamps) {
    if (lamp.x < vx - 80 || lamp.x > vx + W + 80 || lamp.y < vy - 80 || lamp.y > vy + H + 80) continue;
    g.fillStyle = '#5d3d28'; g.fillRect(lamp.x - 2.5, lamp.y - 30, 5, 34);
    const glow = g.createRadialGradient(lamp.x, lamp.y - 36, 2, lamp.x, lamp.y - 36, 52 + night * 40);
    glow.addColorStop(0, `rgba(255,200,100,${0.35 + night * 0.55})`);
    glow.addColorStop(1, 'rgba(255,200,100,0)');
    g.fillStyle = glow; g.beginPath(); g.arc(lamp.x, lamp.y - 36, 52 + night * 40, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#ffd97a'; g.beginPath(); g.arc(lamp.x, lamp.y - 36, 6, 0, Math.PI * 2); g.fill();
  }

  // y-sorted world objects so the courier walks behind roofs and canopies
  const drawables = [];
  for (const t of world.trees)
    if (t.x > vx - 90 && t.x < vx + W + 90 && t.y > vy - 130 && t.y < vy + H + 60)
      drawables.push({ y: t.y, fn: () => drawTree(g, t) });
  for (const h of world.houses)
    if (h.x > vx - 140 && h.x < vx + W + 140 && h.y > vy - 140 && h.y < vy + H + 80)
      drawables.push({ y: h.y + h.h / 2, fn: () => drawHouse(g, h, night) });
  for (const l of LANDMARKS)
    if (l.x > vx - 320 && l.x < vx + W + 320 && l.y > vy - 360 && l.y < vy + H + 220)
      drawables.push({ y: l.y + 18, fn: () => drawLandmark(g, l, state.time, night) });
  for (const c of world.carts)
    drawables.push({ y: c.y + 16, fn: () => drawCart(g, c, state.time, player.inCart === c) });
  for (const n of world.npcs)
    drawables.push({ y: n.y + 14, fn: () => drawPerson(g, { ...n, lantern: night > 0.4 }, state.time) });
  if (!player.inCart)
    drawables.push({ y: player.y + 14, fn: () => drawPerson(g, player, state.time) });
  else
    drawables.push({ y: player.y + 17, fn: () => drawPerson(g,
      { ...player, y: player.y - 16, moving: false }, state.time) });
  drawables.sort((a, b) => a.y - b.y).forEach(d => d.fn());

  if (state.waypoint) {
    const w = state.waypoint, pulse = 1 + Math.sin(state.time * 5) * 0.18;
    g.strokeStyle = '#7a4a8c'; g.lineWidth = 3.4;
    g.beginPath(); g.arc(w.x, w.y, 20 * pulse, 0, Math.PI * 2); g.stroke();
    g.fillStyle = '#7a4a8c';
    g.beginPath(); g.moveTo(w.x, w.y - 34); g.lineTo(w.x + 22, w.y - 25); g.lineTo(w.x, w.y - 16);
    g.closePath(); g.fill();
    g.fillRect(w.x - 2, w.y - 34, 4, 36);
  }
  for (const p of state.particles) {
    g.globalAlpha = Math.max(0, Math.min(1, p.life));
    g.fillStyle = p.c; g.beginPath(); g.arc(p.x, p.y, p.r, 0, Math.PI * 2); g.fill();
  }
  g.globalAlpha = 1;
  g.restore();

  // dusk / night tint with a warm pool of lantern light around the courier
  if (night > 0.02) {
    g.fillStyle = `rgba(24,28,64,${night * 0.42})`; g.fillRect(0, 0, W, H);
    const px = player.x - vx, py = player.y - vy;
    const glow = g.createRadialGradient(px, py, 30, px, py, 330);
    glow.addColorStop(0, `rgba(255,190,90,${night * 0.30})`); glow.addColorStop(1, 'rgba(255,190,90,0)');
    g.fillStyle = glow; g.fillRect(0, 0, W, H);
  } else if (state.dayT > 0.48 && state.dayT < 0.62) {
    g.fillStyle = 'rgba(255,150,80,0.13)'; g.fillRect(0, 0, W, H); // golden hour
  }

  // ---- HUD ----
  panel(18, 18, 342, 96);
  g.textAlign = 'left'; g.fillStyle = '#ffd97a';
  g.font = '700 27px Georgia, serif';
  g.fillText('🏮 Emberfall Vale', 36, 54);
  const clock = ['🌅 Dawn', '☀️ Morning', '☀️ Midday', '🌇 Golden hour', '🌙 Night', '🌙 Deep night']
    [Math.min(5, (state.dayT * 6) | 0)];
  g.font = '600 18px Georgia, serif'; g.fillStyle = '#ffe9c4';
  g.fillText(`🪙 ${state.coins}   🔶 ${state.shards} shards   ${clock}`, 36, 88);

  // task card
  const target = questTarget();
  panel(18, H - 158, 470, 140);
  g.fillStyle = '#ffd97a'; g.font = '700 20px Georgia, serif';
  if (target) {
    const q = QUESTS[state.quest];
    const dist = Math.round(Math.hypot(target.x - player.x, target.y - player.y) / 10);
    g.fillText(`📜 Task ${state.quest + 1}/${QUESTS.length}: ${q.title}`, 36, H - 122);
    g.fillStyle = '#fff3da'; g.font = '18px Georgia, serif';
    wrapText(q.text, 36, H - 92, 434, 24);
    g.fillStyle = '#ffc98a'; g.font = '700 18px Georgia, serif';
    g.fillText(`${target.icon} ${target.name} — ${dist} m ${player.inCart ? 'by cart' : 'on foot'}`,
      36, H - 34);
  } else {
    g.fillText('📜 Route complete — every lantern lit!', 36, H - 122);
    g.fillStyle = '#fff3da'; g.font = '18px Georgia, serif';
    wrapText(`The valley glows because of you. Purse: ${state.coins} coins, ` +
      `${state.shards} ember shards. Explore freely, courier.`, 36, H - 92, 434, 24);
  }

  // objective arrow at the screen edge
  if (target) {
    const tx = target.x - vx, ty = target.y - vy;
    if (tx < 40 || tx > W - 40 || ty < 40 || ty > H - 40) {
      const cx = W / 2, cy = H / 2, a = Math.atan2(ty - cy, tx - cx);
      const ex = Math.max(56, Math.min(W - 56, cx + Math.cos(a) * (W / 2 - 70)));
      const ey = Math.max(56, Math.min(H - 56, cy + Math.sin(a) * (H / 2 - 70)));
      g.save(); g.translate(ex, ey); g.rotate(a);
      g.fillStyle = '#ffb454';
      g.beginPath(); g.moveTo(22, 0); g.lineTo(-12, -13); g.lineTo(-6, 0); g.lineTo(-12, 13);
      g.closePath(); g.fill(); g.restore();
      g.font = '700 16px Georgia, serif'; g.textAlign = 'center'; g.fillStyle = '#ffe9c4';
      g.fillText(target.icon, ex, ey - 24);
    } else {
      const pulse = 1 + Math.sin(state.time * 4) * 0.15;
      g.strokeStyle = '#ffb454'; g.lineWidth = 4;
      g.beginPath(); g.arc(tx, ty - 30, 66 * pulse, 0, Math.PI * 2); g.stroke();
    }
  }

  drawMap(minimapRect(), false);

  // controls hint
  g.font = '600 16px Georgia, serif'; g.textAlign = 'center';
  const hint = 'WASD / arrows move · Shift hurry · E ride cart · F talk · M map · click to travel';
  const hw = g.measureText(hint).width;
  panel(W / 2 - hw / 2 - 18, H - 46, hw + 36, 34);
  g.fillStyle = '#ffe9c4'; g.fillText(hint, W / 2, H - 24);

  if (state.toast && state.time < state.toastUntil) {
    g.font = '600 19px Georgia, serif';
    const tw = Math.min(W - 160, g.measureText(state.toast).width + 44);
    panel(W / 2 - tw / 2, 128, tw, 48);
    g.fillStyle = '#fff3da'; g.textAlign = 'center';
    g.fillText(state.toast, W / 2, 159, tw - 30);
  }

  if (!state.started) {
    g.fillStyle = 'rgba(30,24,18,0.55)'; g.fillRect(0, 0, W, H);
    panel(W / 2 - 380, H / 2 - 170, 760, 340);
    g.textAlign = 'center'; g.fillStyle = '#ffd97a';
    g.font = '700 52px Georgia, serif';
    g.fillText('🏮 Emberfall Vale', W / 2, H / 2 - 96);
    g.fillStyle = '#fff3da'; g.font = '21px Georgia, serif';
    wrapText('You are the Lantern Guild’s courier. Cross the whole valley — ' +
      'on foot or by ember cart — and light every landmark along the road: ' +
      'windmills, a crystal lake, a pine tower, a snow shrine, sun ruins ' +
      'and the Harbor of Bells.', W / 2 - 330, H / 2 - 52, 660, 30, true);
    g.fillStyle = '#ffc98a'; g.font = '700 22px Georgia, serif';
    g.fillText('Press any key or click to begin the route', W / 2, H / 2 + 128);
  }

  if (state.showMap) {
    g.fillStyle = 'rgba(30,24,18,0.62)'; g.fillRect(0, 0, W, H);
    const r = bigMapRect();
    g.font = '700 30px Georgia, serif'; g.textAlign = 'center'; g.fillStyle = '#ffd97a';
    g.fillText('The Lantern Road — seven landmarks, one valley', W / 2, r.y - 34);
    drawMap(r, true);
    if (target) {
      g.font = '600 19px Georgia, serif'; g.fillStyle = '#ffe9c4';
      g.fillText(`Next delivery: ${target.icon} ${target.name} — ${target.blurb}`,
        W / 2, r.y + r.h + 44, W - 90);
    }
  }
}

function wrapText(text, x, y, maxW, lineH, center = false) {
  const words = text.split(' ');
  let line = '', yy = y;
  for (const word of words) {
    if (g.measureText(line + word).width > maxW && line) {
      g.fillText(line.trim(), center ? x + maxW / 2 : x, yy);
      line = ''; yy += lineH;
    }
    line += word + ' ';
  }
  if (line.trim()) g.fillText(line.trim(), center ? x + maxW / 2 : x, yy);
  return yy;
}

function resize() {
  canvas.width = Math.min(1600, Math.max(960, innerWidth));
  canvas.height = Math.min(1000, Math.max(600, innerHeight));
  if (shot) { canvas.width = 1280; canvas.height = 800; }
}
addEventListener('resize', resize);
resize();

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  if (!shot) step(dt); else { state.time += dt; }
  draw();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
