// Emberfall Vale — all drawing: terrain, landmarks, courier, cart, HUD, maps.
import { WORLD, LANDMARKS, ROAD, RIVER, LAKE, BRIDGE, mulberry } from './world.js';

const TAU = Math.PI * 2;

// ---------- static terrain, painted once onto an offscreen canvas ----------
export function paintTerrain(w) {
  const c = document.createElement('canvas');
  c.width = WORLD.w; c.height = WORLD.h;
  const g = c.getContext('2d');
  const rnd = mulberry(777);

  const grad = g.createLinearGradient(0, 0, WORLD.w, WORLD.h);
  grad.addColorStop(0, '#9db98a'); grad.addColorStop(0.35, '#7fae6d');
  grad.addColorStop(0.7, '#8fbf74'); grad.addColorStop(1, '#c9bd8a');
  g.fillStyle = grad; g.fillRect(0, 0, WORLD.w, WORLD.h);

  // Meadow patches and wheat fields.
  for (let i = 0; i < 240; i++) {
    g.fillStyle = ['rgba(255,255,220,0.07)', 'rgba(60,120,60,0.10)', 'rgba(240,210,130,0.10)'][(rnd() * 3) | 0];
    g.beginPath();
    g.ellipse(rnd() * WORLD.w, rnd() * WORLD.h, 90 + rnd() * 300, 50 + rnd() * 160, rnd() * 3, 0, TAU);
    g.fill();
  }
  g.save();
  g.translate(1380, 2140); g.rotate(-0.12);
  for (let i = -4; i < 5; i++) {
    g.fillStyle = i % 2 ? '#e6c96a' : '#dcb954';
    g.fillRect(-430, i * 52, 860, 50);
  }
  g.restore();

  // Snow in the north, sand toward the harbor.
  const snow = g.createLinearGradient(0, 0, 0, 640);
  snow.addColorStop(0, 'rgba(240,248,255,0.95)'); snow.addColorStop(1, 'rgba(240,248,255,0)');
  g.fillStyle = snow; g.fillRect(0, 0, 2100, 640);
  const sand = g.createRadialGradient(3300, 2300, 60, 3300, 2300, 900);
  sand.addColorStop(0, 'rgba(238,214,160,0.9)'); sand.addColorStop(1, 'rgba(238,214,160,0)');
  g.fillStyle = sand; g.fillRect(2300, 1300, 1300, 1300);

  // Frost peaks and mesas.
  for (const p of w.peaks) {
    g.fillStyle = '#8fa3b8';
    g.beginPath(); g.moveTo(p.x - p.s, p.y + p.s * 0.55); g.lineTo(p.x, p.y - p.s);
    g.lineTo(p.x + p.s, p.y + p.s * 0.55); g.closePath(); g.fill();
    g.fillStyle = '#ffffff';
    g.beginPath(); g.moveTo(p.x - p.s * 0.34, p.y - p.s * 0.42); g.lineTo(p.x, p.y - p.s);
    g.lineTo(p.x + p.s * 0.34, p.y - p.s * 0.42); g.lineTo(p.x + p.s * 0.12, p.y - p.s * 0.3);
    g.lineTo(p.x - p.s * 0.1, p.y - p.s * 0.36); g.closePath(); g.fill();
  }
  for (const m of w.mesas) {
    g.fillStyle = '#c08552';
    g.beginPath(); g.ellipse(m.x, m.y, m.s, m.s * 0.42, 0, 0, TAU); g.fill();
    g.fillStyle = '#d69a63';
    g.beginPath(); g.ellipse(m.x, m.y - m.s * 0.16, m.s * 0.78, m.s * 0.3, 0, 0, TAU); g.fill();
  }

  // The lantern road: a wide sandy ribbon with a dashed courier route.
  const strokePath = (path, width, style, dash) => {
    g.strokeStyle = style; g.lineWidth = width; g.lineJoin = 'round'; g.lineCap = 'round';
    g.setLineDash(dash || []);
    g.beginPath(); g.moveTo(path[0][0], path[0][1]);
    for (let i = 1; i < path.length; i++) {
      const [x, y] = path[i], [px, py] = path[i - 1];
      g.quadraticCurveTo(px, py, (px + x) / 2, (py + y) / 2);
    }
    g.lineTo(path[path.length - 1][0], path[path.length - 1][1]); g.stroke();
    g.setLineDash([]);
  };
  strokePath(ROAD, 46, '#cbb27f');
  strokePath(ROAD, 36, '#dec493');
  strokePath(ROAD, 4, 'rgba(255,244,214,0.85)', [2, 26]);

  // River and lake.
  strokePath(RIVER, 74, '#4f9fc4');
  strokePath(RIVER, 56, '#63b6d9');
  strokePath(RIVER, 10, 'rgba(255,255,255,0.35)', [30, 46]);
  const lakeGrad = g.createRadialGradient(LAKE.x - 120, LAKE.y - 90, 60, LAKE.x, LAKE.y, LAKE.rx);
  lakeGrad.addColorStop(0, '#8fd8ef'); lakeGrad.addColorStop(0.7, '#55b4d8'); lakeGrad.addColorStop(1, '#3f97c2');
  g.fillStyle = '#e8d9a8';
  g.beginPath(); g.ellipse(LAKE.x, LAKE.y, LAKE.rx + 22, LAKE.ry + 18, 0, 0, TAU); g.fill();
  g.fillStyle = lakeGrad;
  g.beginPath(); g.ellipse(LAKE.x, LAKE.y, LAKE.rx, LAKE.ry, 0, 0, TAU); g.fill();
  g.strokeStyle = 'rgba(255,255,255,0.5)'; g.lineWidth = 3;
  for (let i = 0; i < 9; i++) {
    g.beginPath();
    g.ellipse(LAKE.x + (rnd() - 0.5) * 520, LAKE.y + (rnd() - 0.5) * 340,
      40 + rnd() * 90, 10 + rnd() * 18, 0, 0.3, Math.PI - 0.3);
    g.stroke();
  }

  // Wooden bridge where the road crosses the river.
  g.save(); g.translate(BRIDGE.x, BRIDGE.y); g.rotate(BRIDGE.angle);
  g.fillStyle = '#8a5f3d'; g.fillRect(-95, -30, 190, 60);
  g.fillStyle = '#a3744a';
  for (let x = -90; x < 90; x += 18) g.fillRect(x, -30, 13, 60);
  g.fillStyle = '#6f4a2e'; g.fillRect(-95, -38, 190, 8); g.fillRect(-95, 30, 190, 8);
  g.restore();

  // Flowers, rocks, trees (sorted later with entities by y at runtime for trees).
  for (const f of w.flowers) {
    g.fillStyle = f.c; g.beginPath(); g.arc(f.x, f.y, f.s, 0, TAU); g.fill();
  }
  for (const r of w.rocks) {
    g.fillStyle = 'rgba(0,0,0,0.15)';
    g.beginPath(); g.ellipse(r.x + 4, r.y + 6, 16 * r.s, 7 * r.s, 0, 0, TAU); g.fill();
    g.fillStyle = '#9aa0a3';
    g.beginPath(); g.ellipse(r.x, r.y, 15 * r.s, 11 * r.s, r.r, 0, TAU); g.fill();
    g.fillStyle = '#b7bcbe';
    g.beginPath(); g.ellipse(r.x - 4 * r.s, r.y - 4 * r.s, 8 * r.s, 5 * r.s, r.r, 0, TAU); g.fill();
  }
  return c;
}

export function drawTree(g, t) {
  g.fillStyle = 'rgba(0,0,0,0.18)';
  g.beginPath(); g.ellipse(t.x + 6, t.y + 8, 22 * t.s, 8 * t.s, 0, 0, TAU); g.fill();
  g.fillStyle = '#6b4630'; g.fillRect(t.x - 3 * t.s, t.y - 8 * t.s, 6 * t.s, 14 * t.s);
  if (t.pine) {
    const greens = ['#2e6b45', '#35794e', '#2a5f3e'];
    for (let i = 0; i < 3; i++) {
      g.fillStyle = greens[i];
      const wdt = (30 - i * 7) * t.s, top = t.y - (34 + i * 20) * t.s;
      g.beginPath(); g.moveTo(t.x - wdt, top + 30 * t.s); g.lineTo(t.x, top);
      g.lineTo(t.x + wdt, top + 30 * t.s); g.closePath(); g.fill();
    }
  } else {
    const greens = ['#4d8f4a', '#5da354', '#6cb45e'];
    for (let i = 0; i < 3; i++) {
      g.fillStyle = greens[i];
      g.beginPath();
      g.arc(t.x + (i - 1) * 13 * t.s, t.y - (26 + (i % 2) * 12) * t.s, (20 - i * 2) * t.s, 0, TAU);
      g.fill();
    }
    if (t.hue > 0.82) { // a few ember-blossom trees
      g.fillStyle = '#ffb37a';
      for (let i = 0; i < 7; i++) {
        g.beginPath();
        g.arc(t.x + Math.sin(i * 2.4) * 20 * t.s, t.y - (30 + Math.cos(i * 1.7) * 14) * t.s, 4 * t.s, 0, TAU);
        g.fill();
      }
    }
  }
}

export function drawHouse(g, h, night) {
  g.fillStyle = 'rgba(0,0,0,0.2)';
  g.fillRect(h.x - h.w / 2 + 5, h.y - h.h / 2 + 8, h.w, h.h);
  g.fillStyle = '#f3e5cf'; g.fillRect(h.x - h.w / 2, h.y - h.h / 2, h.w, h.h);
  g.fillStyle = h.roof;
  g.beginPath();
  g.moveTo(h.x - h.w / 2 - 7, h.y - h.h / 2 + 4); g.lineTo(h.x, h.y - h.h / 2 - h.h * 0.55);
  g.lineTo(h.x + h.w / 2 + 7, h.y - h.h / 2 + 4); g.closePath(); g.fill();
  g.fillStyle = '#6b4630'; g.fillRect(h.x - 7, h.y + h.h / 2 - 22, 14, 22);
  g.fillStyle = night > 0.35 ? '#ffd97a' : '#9fc6d8';
  g.fillRect(h.x - h.w / 2 + 8, h.y - 4, 12, 12);
  g.fillRect(h.x + h.w / 2 - 20, h.y - 4, 12, 12);
}

// Landmark structures: tower, windmills, ruins, shrine, harbor, dock, oak.
export function drawLandmark(g, l, time, night) {
  const { x, y } = l;
  g.fillStyle = 'rgba(0,0,0,0.18)';
  g.beginPath(); g.ellipse(x + 8, y + 14, 62, 18, 0, 0, TAU); g.fill();
  if (l.id === 'town') { // the ember oak
    g.fillStyle = '#5d3d28'; g.fillRect(x - 9, y - 46, 18, 60);
    for (const [dx, dy, r, c] of [[0, -96, 62, '#e07b39'], [-46, -70, 42, '#ef8f45'],
        [46, -72, 44, '#d96f33'], [0, -58, 48, '#f2a154']]) {
      g.fillStyle = c; g.beginPath(); g.arc(x + dx, y + dy, r, 0, TAU); g.fill();
    }
    g.fillStyle = '#ffd97a';
    for (let i = 0; i < 10; i++) {
      const a = i * 2.39 + Math.sin(time + i) * 0.05;
      g.beginPath(); g.arc(x + Math.cos(a) * 52, y - 82 + Math.sin(a) * 34, 4.5, 0, TAU); g.fill();
    }
  } else if (l.id === 'windmill') {
    for (const [dx, s] of [[-120, 0.8], [0, 1.1], [130, 0.9]]) {
      g.fillStyle = '#efe3cc';
      g.beginPath(); g.moveTo(x + dx - 22 * s, y + 30); g.lineTo(x + dx - 13 * s, y - 78 * s);
      g.lineTo(x + dx + 13 * s, y - 78 * s); g.lineTo(x + dx + 22 * s, y + 30); g.closePath(); g.fill();
      g.fillStyle = '#b5523c';
      g.beginPath(); g.moveTo(x + dx - 18 * s, y - 76 * s); g.lineTo(x + dx, y - 104 * s);
      g.lineTo(x + dx + 18 * s, y - 76 * s); g.closePath(); g.fill();
      g.save(); g.translate(x + dx, y - 72 * s); g.rotate(time * 0.35 + dx);
      g.fillStyle = 'rgba(255,250,235,0.92)';
      for (let i = 0; i < 4; i++) { g.rotate(Math.PI / 2); g.fillRect(-5 * s, -64 * s, 12 * s, 62 * s); }
      g.restore();
    }
  } else if (l.id === 'tower') {
    g.fillStyle = '#b9b0a0'; g.fillRect(x - 30, y - 170, 60, 185);
    g.fillStyle = '#a29885';
    for (let i = 0; i < 6; i++) g.fillRect(x - 30, y - 150 + i * 30, 60, 5);
    g.fillStyle = '#7a4a3a';
    g.beginPath(); g.moveTo(x - 44, y - 168); g.lineTo(x, y - 232); g.lineTo(x + 44, y - 168);
    g.closePath(); g.fill();
    g.fillStyle = night > 0.3 ? '#ffd97a' : '#5d7d8c';
    g.fillRect(x - 9, y - 150, 18, 26); g.fillRect(x - 9, y - 96, 18, 26);
    g.fillStyle = '#3f6d8e';
    g.beginPath(); g.moveTo(x, y - 232); g.lineTo(x + 40, y - 220 + Math.sin(time * 3) * 3);
    g.lineTo(x, y - 208); g.closePath(); g.fill();
  } else if (l.id === 'lake') { // dock + lantern posts
    g.fillStyle = '#8a5f3d'; g.fillRect(x - 30, y + 30, 190, 26);
    g.fillStyle = '#a3744a';
    for (let i = 0; i < 9; i++) g.fillRect(x - 26 + i * 21, y + 30, 16, 26);
    for (const dx of [-14, 70, 146]) {
      g.fillStyle = '#5d3d28'; g.fillRect(x + dx, y - 6, 5, 40);
      g.fillStyle = '#ffd97a'; g.beginPath(); g.arc(x + dx + 2, y - 12, 8, 0, TAU); g.fill();
    }
    g.fillStyle = '#7a4a3a'; // little boat
    g.beginPath(); g.moveTo(x + 190, y + 96); g.lineTo(x + 268, y + 96);
    g.lineTo(x + 248, y + 122); g.lineTo(x + 206, y + 122); g.closePath(); g.fill();
    g.fillStyle = '#fff6e0';
    g.beginPath(); g.moveTo(x + 228, y + 92); g.lineTo(x + 228, y + 34); g.lineTo(x + 262, y + 92);
    g.closePath(); g.fill();
  } else if (l.id === 'ruins') {
    g.fillStyle = '#e8d9b8';
    for (const [dx, h] of [[-110, 92], [-58, 140], [0, 168], [58, 128], [112, 78]])
      g.fillRect(x + dx - 13, y - h, 26, h + 14);
    g.fillRect(x - 130, y - 186, 260, 24);
    g.fillStyle = '#d9c69c'; g.fillRect(x - 150, y + 8, 300, 16);
    const glow = g.createRadialGradient(x, y - 110, 10, x, y - 110, 190);
    glow.addColorStop(0, 'rgba(255,190,90,0.5)'); glow.addColorStop(1, 'rgba(255,190,90,0)');
    g.fillStyle = glow; g.beginPath(); g.arc(x, y - 110, 190, 0, TAU); g.fill();
    g.fillStyle = '#ffb454'; g.beginPath(); g.arc(x, y - 118, 17, 0, TAU); g.fill();
  } else if (l.id === 'shrine') {
    g.fillStyle = '#eef4fa'; g.fillRect(x - 66, y - 66, 132, 80);
    g.fillStyle = '#5d7d9c';
    g.beginPath(); g.moveTo(x - 84, y - 62); g.lineTo(x, y - 128); g.lineTo(x + 84, y - 62);
    g.closePath(); g.fill();
    g.fillStyle = '#ffffff';
    g.beginPath(); g.moveTo(x - 84, y - 62); g.lineTo(x, y - 128); g.lineTo(x + 84, y - 62);
    g.lineTo(x + 60, y - 62); g.lineTo(x, y - 108); g.lineTo(x - 60, y - 62); g.closePath(); g.fill();
    g.strokeStyle = '#8a6a3a'; g.lineWidth = 7;
    g.beginPath(); g.moveTo(x + 96, y + 14); g.lineTo(x + 96, y - 74); g.stroke();
    g.fillStyle = '#c9a24a';
    g.beginPath(); g.arc(x + 96, y - 52, 19, Math.PI, 0); g.lineTo(x + 118, y - 30);
    g.lineTo(x + 74, y - 30); g.closePath(); g.fill();
  } else if (l.id === 'harbor') {
    g.fillStyle = '#8a5f3d'; g.fillRect(x - 190, y + 56, 330, 30);
    g.fillStyle = '#a3744a';
    for (let i = 0; i < 15; i++) g.fillRect(x - 186 + i * 22, y + 56, 17, 30);
    for (const [dx, dy, sail] of [[-120, 130, '#fff6e0'], [30, 156, '#ffd9a8'], [150, 118, '#cfe8ff']]) {
      g.fillStyle = '#6f4a2e';
      g.beginPath(); g.moveTo(x + dx - 44, y + dy); g.lineTo(x + dx + 44, y + dy);
      g.lineTo(x + dx + 28, y + dy + 24); g.lineTo(x + dx - 28, y + dy + 24); g.closePath(); g.fill();
      g.strokeStyle = '#5d3d28'; g.lineWidth = 4;
      g.beginPath(); g.moveTo(x + dx, y + dy); g.lineTo(x + dx, y + dy - 86); g.stroke();
      g.fillStyle = sail;
      g.beginPath(); g.moveTo(x + dx + 3, y + dy - 84); g.lineTo(x + dx + 3, y + dy - 8);
      g.lineTo(x + dx + 42, y + dy - 8); g.closePath(); g.fill();
    }
    // bell arch
    g.fillStyle = '#7a4a3a'; g.fillRect(x - 58, y - 96, 12, 110); g.fillRect(x + 46, y - 96, 12, 110);
    g.fillRect(x - 66, y - 108, 132, 14);
    g.fillStyle = '#c9a24a';
    g.beginPath(); g.arc(x, y - 74, 17, Math.PI, 0); g.lineTo(x + 20, y - 54);
    g.lineTo(x - 20, y - 54); g.closePath(); g.fill();
  }
  // Name plate
  g.font = '700 21px Georgia, serif'; g.textAlign = 'center';
  const label = `${l.icon} ${l.name}`;
  const tw = g.measureText(label).width;
  g.fillStyle = 'rgba(38,30,22,0.72)';
  g.beginPath(); g.roundRect(x - tw / 2 - 14, y + 30, tw + 28, 32, 16); g.fill();
  g.fillStyle = '#ffe9c4'; g.fillText(label, x, y + 53);
}

export function drawCart(g, cart, time, occupied) {
  g.save(); g.translate(cart.x, cart.y); g.rotate(cart.angle);
  g.fillStyle = 'rgba(0,0,0,0.22)';
  g.beginPath(); g.ellipse(4, 16, 52, 16, 0, 0, TAU); g.fill();
  for (const [wx, wy] of [[-30, 16], [30, 16]]) {
    g.fillStyle = '#4a3423'; g.beginPath(); g.arc(wx, wy, 13, 0, TAU); g.fill();
    g.strokeStyle = '#c9a24a'; g.lineWidth = 3;
    g.beginPath(); g.arc(wx, wy, 7, 0, TAU); g.stroke();
  }
  g.fillStyle = '#8a5f3d'; g.beginPath(); g.roundRect(-52, -20, 104, 38, 12); g.fill();
  g.fillStyle = '#a3744a'; g.beginPath(); g.roundRect(-52, -20, 104, 14, 7); g.fill();
  g.fillStyle = '#b5523c'; // canopy
  g.beginPath(); g.arc(2, -14, 40, Math.PI, 0); g.closePath(); g.fill();
  g.fillStyle = '#c96f4a';
  g.beginPath(); g.arc(2, -14, 40, Math.PI, Math.PI * 1.5); g.lineTo(2, -14); g.closePath(); g.fill();
  // ember lantern at the prow, always lit
  const flick = 1 + Math.sin(time * 7) * 0.12;
  const glow = g.createRadialGradient(58, -8, 2, 58, -8, 46 * flick);
  glow.addColorStop(0, 'rgba(255,190,90,0.85)'); glow.addColorStop(1, 'rgba(255,190,90,0)');
  g.fillStyle = glow; g.beginPath(); g.arc(58, -8, 46 * flick, 0, TAU); g.fill();
  g.fillStyle = '#ffd97a'; g.beginPath(); g.arc(58, -8, 7, 0, TAU); g.fill();
  if (!occupied) {
    g.fillStyle = '#ffe9c4'; g.font = '700 15px Georgia, serif'; g.textAlign = 'center';
    g.fillText('ember cart', 0, 44);
  }
  g.restore();
}

export function drawPerson(g, p, time) {
  const bob = p.moving ? Math.abs(Math.sin(p.phase)) * 4 : Math.sin(time * 2 + p.phase) * 1.2;
  g.fillStyle = 'rgba(0,0,0,0.25)';
  g.beginPath(); g.ellipse(p.x, p.y + 16, 15, 6, 0, 0, TAU); g.fill();
  const swing = p.moving ? Math.sin(p.phase) * 8 : 0;
  g.strokeStyle = '#4a3a30'; g.lineWidth = 6; g.lineCap = 'round';
  g.beginPath(); g.moveTo(p.x - 5, p.y + 4); g.lineTo(p.x - 5 + swing, p.y + 16); g.stroke();
  g.beginPath(); g.moveTo(p.x + 5, p.y + 4); g.lineTo(p.x + 5 - swing, p.y + 16); g.stroke();
  // cloak
  g.fillStyle = p.cloak;
  g.beginPath();
  g.moveTo(p.x - 13, p.y + 8 - bob); g.quadraticCurveTo(p.x - 15, p.y - 22 - bob, p.x, p.y - 26 - bob);
  g.quadraticCurveTo(p.x + 15, p.y - 22 - bob, p.x + 13, p.y + 8 - bob);
  g.quadraticCurveTo(p.x, p.y + 13 - bob, p.x - 13, p.y + 8 - bob); g.fill();
  g.fillStyle = 'rgba(255,255,255,0.16)';
  g.beginPath(); g.ellipse(p.x - 5, p.y - 12 - bob, 5, 13, 0.25, 0, TAU); g.fill();
  // head + hood
  g.fillStyle = '#f2c79b'; g.beginPath(); g.arc(p.x, p.y - 32 - bob, 10, 0, TAU); g.fill();
  g.fillStyle = p.cloak;
  g.beginPath(); g.arc(p.x, p.y - 35 - bob, 11.5, Math.PI * 0.95, Math.PI * 2.05); g.fill();
  g.fillRect(p.x - 11.5, p.y - 36 - bob, 23, 4);
  if (p.lantern) {
    const lx = p.x + 17, ly = p.y - 8 - bob + Math.sin(time * 3) * 2;
    const glow = g.createRadialGradient(lx, ly, 2, lx, ly, 54);
    glow.addColorStop(0, 'rgba(255,190,90,0.8)'); glow.addColorStop(1, 'rgba(255,190,90,0)');
    g.fillStyle = glow; g.beginPath(); g.arc(lx, ly, 54, 0, TAU); g.fill();
    g.strokeStyle = '#5d3d28'; g.lineWidth = 2.5;
    g.beginPath(); g.moveTo(p.x + 10, p.y - 14 - bob); g.lineTo(lx, ly - 8); g.stroke();
    g.fillStyle = '#ffd97a'; g.beginPath(); g.arc(lx, ly, 6.5, 0, TAU); g.fill();
    g.strokeStyle = '#8a6a3a'; g.strokeRect(lx - 6, ly - 8, 12, 16);
  }
  if (p.name) {
    g.font = '600 14px Georgia, serif'; g.textAlign = 'center';
    g.fillStyle = 'rgba(38,30,22,0.65)';
    const tw = g.measureText(p.name).width;
    g.beginPath(); g.roundRect(p.x - tw / 2 - 8, p.y - 66 - bob, tw + 16, 21, 10); g.fill();
    g.fillStyle = '#ffe9c4'; g.fillText(p.name, p.x, p.y - 51 - bob);
  }
}
