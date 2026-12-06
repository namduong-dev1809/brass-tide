// painter.js: every pixel of art, drawn with canvas paths (no image files). Static scenery is painted once into cached
// layers; water, light, bells and motes are animated on top each frame. Ligne-claire: ink outlines, flat bright gouache fills.
import { CHIME_ORDER, HOTSPOTS, STAGE_W } from './worldData.js';

export const INK = '#1B2838';
export const FONT = '"Trebuchet MS","DejaVu Sans",Verdana,sans-serif';
export const SERIF = 'Georgia,"DejaVu Serif",serif';
const TAU = Math.PI * 2;
const W = STAGE_W;
const BRASS = '#D9A441';

// ---------- small helpers ----------
const layers = new Map();
function layer(key, draw) {
  if (!layers.has(key)) {
    const c = document.createElement('canvas');
    c.width = W;
    c.height = 720;
    draw(c.getContext('2d'));
    layers.set(key, c);
  }
  return layers.get(key);
}
function rnd(seed) {
  let s = seed >>> 0;
  return () => (s = (s * 1664525 + 1013904223) >>> 0) / 4294967296;
}
function grad(ctx, x0, y0, x1, y1, stops) {
  const g = ctx.createLinearGradient(x0, y0, x1, y1);
  stops.forEach(([o, c]) => g.addColorStop(o, c));
  return g;
}
function radial(ctx, x, y, r0, r1, stops) {
  const g = ctx.createRadialGradient(x, y, r0, x, y, r1);
  stops.forEach(([o, c]) => g.addColorStop(o, c));
  return g;
}
function inked(ctx, fill, lw = 2) {
  if (fill) {
    ctx.fillStyle = fill;
    ctx.fill();
  }
  ctx.strokeStyle = INK;
  ctx.lineWidth = lw;
  ctx.lineJoin = 'round';
  ctx.stroke();
}
function poly(ctx, pts, fill, lw = 2) {
  ctx.beginPath();
  pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
  ctx.closePath();
  inked(ctx, fill, lw);
}
function rrect(ctx, x, y, w, h, r, fill, lw = 2) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
  inked(ctx, fill, lw);
}
function circle(ctx, x, y, r, fill, lw = 2) {
  ctx.beginPath();
  ctx.arc(x, y, r, 0, TAU);
  inked(ctx, fill, lw);
}
function glow(ctx, x, y, r, color, a) {
  ctx.fillStyle = radial(ctx, x, y, 0, r, [[0, color.replace('A', a)], [1, color.replace('A', 0)]]);
  ctx.fillRect(x - r, y - r, r * 2, r * 2);
}
function text(ctx, str, x, y, size, color = INK, align = 'center', font = FONT) {
  ctx.font = `bold ${size}px ${font}`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillStyle = color;
  ctx.fillText(str, x, y);
}

// ---------- shared sky, sea, headland ----------
function paintSky(ctx, dusk) {
  ctx.fillStyle = grad(ctx, 0, 0, 0, 320, dusk
    ? [[0, '#3d5aa6'], [0.25, '#8274bd'], [0.5, '#f0a1b2'], [0.75, '#f9b96a'], [1, '#ffd98c']]
    : [[0, '#2f6aa6'], [0.25, '#6fa6c8'], [0.5, '#f3dca4'], [0.75, '#f8b966'], [1, '#f08d4c']]);
  ctx.fillRect(0, 0, W, 320);
  const sx = dusk ? 700 : 470;
  ctx.fillStyle = radial(ctx, sx, 300, 0, 320, [[0, 'rgba(255,248,214,1)'], [0.1, 'rgba(255,226,150,.85)'], [0.5, 'rgba(255,184,100,.3)'], [1, 'rgba(255,170,90,0)']]);
  ctx.fillRect(0, 0, W, 330);
  circle(ctx, sx, 304, 34, '#FFF7DC', 0);
  // streaks and layered clouds
  ctx.fillStyle = dusk ? 'rgba(255,200,170,.45)' : 'rgba(255,224,160,.5)';
  [[300, 214, 420, 7], [900, 236, 520, 8], [120, 250, 260, 6], [1000, 178, 300, 6]].forEach(([x, y, w, h]) => {
    ctx.beginPath();
    ctx.ellipse(x, y, w / 2, h, 0, 0, TAU);
    ctx.fill();
  });
  [[160, 84, 1.3], [520, 52, 1], [930, 98, 1.5], [1190, 44, 0.9], [330, 172, 0.8], [770, 150, 0.9], [1090, 196, 0.7]].forEach(([x, y, s]) => {
    ctx.fillStyle = grad(ctx, 0, y - 46 * s, 0, y + 26 * s, [[0, '#FFF6DA'], [0.55, dusk ? '#FFD0BF' : '#FFE0A8'], [1, dusk ? '#E48AA0' : '#F2955F']]);
    ctx.beginPath();
    [[0, 0, 46], [44, -14, 38], [-46, -6, 32], [86, 2, 30], [-88, 6, 24], [20, 6, 50]].forEach(([dx, dy, r]) => {
      ctx.moveTo(x + dx * s + r * s, y + dy * s);
      ctx.arc(x + dx * s, y + dy * s, r * s, 0, TAU);
    });
    ctx.fill();
  });
}

function paintSea(ctx, y0, y1, dusk) {
  ctx.fillStyle = grad(ctx, 0, y0, 0, y1, dusk
    ? [[0, '#8fd0c8'], [0.25, '#35aaa8'], [1, '#0f5f78']]
    : [[0, '#86d4c6'], [0.3, '#33aaa6'], [1, '#0d6577']]);
  ctx.fillRect(0, y0, W, y1 - y0);
  const sx = dusk ? 700 : 470;
  ctx.fillStyle = grad(ctx, 0, y0, 0, y1, [[0, 'rgba(255,240,180,.75)'], [1, 'rgba(255,210,120,.18)']]);
  ctx.beginPath();
  ctx.moveTo(sx - 26, y0);
  ctx.lineTo(sx + 26, y0);
  ctx.lineTo(sx + 150, y1);
  ctx.lineTo(sx - 150, y1);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,240,200,.55)'; // hazy horizon
  ctx.fillRect(0, y0 - 3, W, 9);
}

function paintHeadland(ctx, dusk) {
  ctx.beginPath();
  ctx.moveTo(610, 312);
  ctx.bezierCurveTo(680, 276, 740, 262, 800, 258);
  ctx.bezierCurveTo(880, 256, 960, 280, 1030, 312);
  ctx.closePath();
  inked(ctx, grad(ctx, 0, 256, 0, 312, [[0, '#6fa66a'], [0.4, '#3f7f72'], [1, '#2c6270']]), 2);
  ctx.fillStyle = 'rgba(255,214,130,.55)';
  ctx.beginPath();
  ctx.moveTo(660, 296);
  ctx.bezierCurveTo(710, 272, 760, 264, 800, 261);
  ctx.lineTo(800, 268);
  ctx.bezierCurveTo(750, 272, 710, 284, 680, 304);
  ctx.fill();
  // cottage with terracotta roof
  poly(ctx, [[868, 296], [868, 281], [892, 281], [892, 296]], '#F6EFE0', 1.5);
  poly(ctx, [[864, 282], [880, 270], [896, 282]], '#C8562F', 1.5);
  // lighthouse: striped tower, brass gallery, glass lantern, red cap
  const lx = 800;
  poly(ctx, [[lx - 11, 262], [lx + 11, 262], [lx + 7, 196], [lx - 7, 196]], '#F6EFE0', 1.8);
  [[236, 20], [214, 16]].forEach(([y, h]) => {
    ctx.fillStyle = '#C8432E';
    ctx.beginPath();
    ctx.moveTo(lx - 9.4 + (262 - y - h) * 0.0, y + h);
    ctx.lineTo(lx + 9.4, y + h);
    ctx.lineTo(lx + 8.4, y);
    ctx.lineTo(lx - 8.4, y);
    ctx.fill();
  });
  poly(ctx, [[lx - 13, 196], [lx + 13, 196], [lx + 13, 191], [lx - 13, 191]], BRASS, 1.5);
  poly(ctx, [[lx - 8, 191], [lx + 8, 191], [lx + 8, 174], [lx - 8, 174]], dusk ? '#FFF0A0' : '#FFE890', 1.5);
  poly(ctx, [[lx - 11, 174], [lx, 160], [lx + 11, 174]], '#C8432E', 1.5);
}

/** Sky + headland + lighthouse + sea, shared by the pier, the loft window, the belfry arch and (dusk) the finale. */
function paintHarbourBackdrop(ctx, dusk = false) {
  paintSky(ctx, dusk);
  paintHeadland(ctx, dusk);
  paintSea(ctx, 310, 440, dusk);
}

function shimmer(ctx, t, y0, y1, sx) {
  const r = rnd(3);
  ctx.lineCap = 'round';
  for (let i = 0; i < 95; i++) {
    const d = r();
    const y = y0 + (y1 - y0) * d * d;
    const dd = (y - y0) / (y1 - y0);
    const x = r() * W + Math.sin(t * 1.3 + i) * 7 * (0.3 + dd);
    const len = 10 + dd * 52;
    const near = Math.abs(x - sx) < 50 + dd * 130;
    const a = (0.12 + 0.3 * Math.pow(Math.sin(t * 2 + i * 1.7), 2)) * (near ? 1.8 : 1);
    ctx.strokeStyle = near ? `rgba(255,241,176,${a})` : `rgba(232,255,248,${a})`;
    ctx.lineWidth = 1.5 + dd * 2.5;
    ctx.beginPath();
    ctx.moveTo(x - len / 2, y);
    ctx.lineTo(x + len / 2, y);
    ctx.stroke();
  }
}

function lighthouseBeam(ctx, t, lx = 800, ly = 182) {
  const c = Math.cos(t * 0.5);
  const len = 520 * c;
  const dir = Math.sign(c) || 1;
  ctx.fillStyle = grad(ctx, lx, 0, lx + len, 0, [[0, 'rgba(255,240,170,.55)'], [1, 'rgba(255,240,170,0)']]);
  ctx.beginPath();
  ctx.moveTo(lx, ly - 3);
  ctx.lineTo(lx + len, ly - 22 - Math.abs(len) * 0.05);
  ctx.lineTo(lx + len, ly + 22 + Math.abs(len) * 0.05);
  ctx.lineTo(lx, ly + 3);
  ctx.fill();
  glow(ctx, lx, ly, 46, 'rgba(255,238,150,A)', 0.55 + 0.15 * dir * c);
}

function motes(ctx, t, n, seed, x0, y0, x1, y1, a = 0.5) {
  const r = rnd(seed);
  for (let i = 0; i < n; i++) {
    const bx = x0 + r() * (x1 - x0);
    const by = y0 + r() * (y1 - y0);
    const sp = 0.15 + r() * 0.35;
    const x = bx + Math.sin(t * sp + i) * 22;
    const y = by - ((t * 6 * sp + i * 17) % (y1 - y0)) + (y1 - y0) * 0.5;
    const yy = y0 + ((y - y0 + (y1 - y0) * 2) % (y1 - y0));
    ctx.fillStyle = `rgba(255,244,200,${a * (0.4 + 0.6 * Math.abs(Math.sin(t * sp * 2 + i)))})`;
    ctx.beginPath();
    ctx.arc(x, yy, 1.4 + r() * 1.8, 0, TAU);
    ctx.fill();
  }
}

// ---------- stone / timber building blocks ----------
function stoneRows(ctx, x0, x1, y0, y1, seed, { grow = 0, palette }) {
  const r = rnd(seed);
  let y = y0;
  let row = 0;
  while (y < y1) {
    const h = Math.min(y1 - y, 20 + (y - y0) * grow);
    const sc = 1 + (y - y0) * grow * 0.7;
    let bx = x0 - (row % 2 ? 45 * sc : 0) - r() * 20;
    while (bx < x1) {
      const bw = (62 + r() * 56) * sc;
      const a = Math.max(bx, x0);
      const b = Math.min(bx + bw, x1);
      if (b - a > 2) {
        ctx.fillStyle = palette[Math.floor(r() * palette.length)];
        ctx.fillRect(a, y, b - a, h);
        ctx.fillStyle = 'rgba(255,240,200,.28)';
        ctx.fillRect(a, y, b - a, 3);
        ctx.fillStyle = 'rgba(60,30,10,.16)';
        ctx.fillRect(a, y + h - 3, b - a, 3);
        ctx.strokeStyle = 'rgba(27,40,56,.5)';
        ctx.lineWidth = 1.4;
        ctx.strokeRect(a, y, b - a, h);
        if (r() < 0.12) { // crack
          ctx.beginPath();
          ctx.moveTo(a + (b - a) * 0.4, y + 2);
          ctx.lineTo(a + (b - a) * 0.5, y + h * 0.5);
          ctx.lineTo(a + (b - a) * 0.42, y + h - 2);
          ctx.stroke();
        }
      }
      bx += bw;
    }
    y += h;
    row++;
  }
}
const OCHRE = ['#E3B572', '#D9A85F', '#EBC083', '#CF9C55', '#DDB06A'];

function plankFloor(ctx, y0, y1, c0, c1, seam) {
  ctx.fillStyle = grad(ctx, 0, y0, 0, y1, [[0, c0], [1, c1]]);
  ctx.fillRect(0, y0, W, y1 - y0);
  ctx.strokeStyle = seam;
  ctx.lineWidth = 1.6;
  for (let i = -22; i <= 22; i++) {
    ctx.beginPath();
    ctx.moveTo(640 + i * 92 * ((y0 - 300) / (y1 - 300)), y0);
    ctx.lineTo(640 + i * 92, y1);
    ctx.stroke();
  }
  [y0 + 34, y0 + 84, y0 + 150].forEach((y) => {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(W, y);
    ctx.stroke();
  });
  ctx.fillStyle = 'rgba(255,236,180,.18)';
  ctx.fillRect(0, y0, W, 4);
}

function tilePattern(ctx, x, y, w, h, c1, c2) {
  ctx.fillStyle = c1;
  ctx.fillRect(x, y, w, h);
  ctx.fillStyle = c2;
  for (let ty = y; ty < y + h; ty += 12) {
    for (let tx = x - ((ty - y) % 24 ? 10 : 0); tx < x + w; tx += 20) {
      ctx.beginPath();
      ctx.arc(tx + 10, ty, 10, 0, Math.PI);
      ctx.fill();
    }
  }
}

function towerBody(ctx, x, w, y0, y1) {
  stoneRows(ctx, x, x + w, y0, y1, 11, { palette: ['#EDC17F', '#E2B26C', '#E8B976', '#D8A862'] });
  ctx.fillStyle = grad(ctx, x, 0, x + w, 0, [[0, 'rgba(255,236,180,.22)'], [0.55, 'rgba(255,236,180,0)'], [1, 'rgba(30,60,100,.42)']]);
  ctx.fillRect(x, y0, w, y1 - y0);
  ctx.strokeStyle = INK;
  ctx.lineWidth = 3;
  ctx.strokeRect(x, y0, w, y1 - y0);
}

// ---------- Act I: Harbour Pier ----------
function drawPierBack(ctx) {
  paintHarbourBackdrop(ctx);
  // wooded hillside with a village of terracotta roofs
  ctx.beginPath();
  ctx.moveTo(0, 190);
  ctx.bezierCurveTo(160, 200, 380, 250, 640, 314);
  ctx.lineTo(0, 330);
  ctx.closePath();
  inked(ctx, grad(ctx, 0, 190, 0, 330, [[0, '#86b36a'], [1, '#3f7f62']]), 2);
  const r = rnd(21);
  for (let i = 0; i < 13; i++) {
    const x = 20 + i * 46 + r() * 14;
    const y = 238 + i * 4.8 - r() * 10;
    const w = 24 + r() * 14;
    poly(ctx, [[x, y + 18], [x, y], [x + w, y], [x + w, y + 18]], ['#F6EFE0', '#F2D9A8', '#EAB98A'][i % 3], 1.5);
    poly(ctx, [[x - 4, y + 1], [x + w / 2, y - 14], [x + w + 4, y + 1]], ['#C8562F', '#B9482A', '#D26A3A'][i % 3], 1.5);
    ctx.fillStyle = '#FFD470';
    ctx.fillRect(x + w * 0.35, y + 6, 6, 7);
  }
}

function drawPierFront(ctx) {
  // quay deck: ochre masonry, rows widen toward the viewer
  stoneRows(ctx, 0, W, 436, 640, 5, { grow: 0.085, palette: OCHRE });
  ctx.fillStyle = grad(ctx, 0, 0, W, 0, [[0, 'rgba(255,232,160,.22)'], [1, 'rgba(27,40,56,.14)']]);
  ctx.fillRect(0, 436, W, 204);
  // coping stones along the water's edge
  ctx.fillStyle = '#F0CE8D';
  ctx.fillRect(0, 424, W, 14);
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2;
  ctx.strokeRect(-2, 424, W + 4, 14);
  for (let x = 40; x < W; x += 96) {
    ctx.beginPath();
    ctx.moveTo(x, 424);
    ctx.lineTo(x, 438);
    ctx.stroke();
  }
  // moss tufts
  const r = rnd(9);
  ctx.fillStyle = 'rgba(80,140,70,.6)';
  for (let i = 0; i < 40; i++) {
    const x = r() * W;
    const y = 450 + r() * 170;
    ctx.beginPath();
    ctx.ellipse(x, y, 6 + r() * 8, 2 + r() * 2, 0, 0, TAU);
    ctx.fill();
  }
  // timber pilings with iron bands, and mooring rope between them
  for (let x = 90; x < 1020; x += 150) {
    ctx.fillStyle = grad(ctx, x - 9, 0, x + 9, 0, [[0, '#9a6a3f'], [0.5, '#6e4527'], [1, '#4a2e1b']]);
    ctx.beginPath();
    ctx.roundRect(x - 9, 384, 18, 54, 4);
    ctx.fill();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = '#5b6a78';
    ctx.fillRect(x - 10, 396, 20, 5);
    ctx.fillRect(x - 10, 420, 20, 5);
    circle(ctx, x, 384, 8, '#8d5d36', 2);
  }
  ctx.strokeStyle = '#C9A46A';
  ctx.lineWidth = 3;
  for (let x = 90; x < 870; x += 150) {
    ctx.beginPath();
    ctx.moveTo(x + 6, 392);
    ctx.quadraticCurveTo(x + 75, 418, x + 144, 392);
    ctx.stroke();
  }
  // boathouse: rust-red planks, terracotta gable, brass round window, arched door
  poly(ctx, [[84, 454], [84, 262], [346, 262], [346, 454]], '#B5482F', 2.5);
  ctx.strokeStyle = 'rgba(27,40,56,.45)';
  ctx.lineWidth = 1.5;
  for (let x = 100; x < 346; x += 18) {
    ctx.beginPath();
    ctx.moveTo(x, 262);
    ctx.lineTo(x, 454);
    ctx.stroke();
  }
  ctx.fillStyle = 'rgba(255,214,150,.2)';
  ctx.fillRect(84, 262, 90, 192);
  poly(ctx, [[60, 268], [215, 156], [370, 268]], '#C85A32', 3);
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(60, 268);
  ctx.lineTo(215, 156);
  ctx.lineTo(370, 268);
  ctx.closePath();
  ctx.clip();
  for (let y = 176; y < 270; y += 14) {
    ctx.strokeStyle = 'rgba(27,40,56,.5)';
    ctx.beginPath();
    ctx.moveTo(40, y);
    ctx.lineTo(390, y);
    ctx.stroke();
  }
  ctx.fillStyle = 'rgba(255,210,140,.3)';
  ctx.fillRect(40, 156, 150, 120);
  ctx.restore();
  circle(ctx, 215, 222, 22, BRASS, 3);
  circle(ctx, 215, 222, 14, '#FFE9A0', 2);
  rrect(ctx, 172, 318, 100, 28, 4, '#F6EFE0', 2.5);
  text(ctx, 'CHARTS', 222, 332, 16, '#8C2F1C', 'center');
  // door
  ctx.beginPath();
  ctx.moveTo(170, 456);
  ctx.lineTo(170, 380);
  ctx.arc(225, 380, 55, Math.PI, 0);
  ctx.lineTo(280, 456);
  ctx.closePath();
  inked(ctx, '#7C4A2A', 3);
  ctx.strokeStyle = 'rgba(27,40,56,.5)';
  ctx.lineWidth = 1.5;
  for (let x = 188; x < 280; x += 18) {
    ctx.beginPath();
    ctx.moveTo(x, 340);
    ctx.lineTo(x, 456);
    ctx.stroke();
  }
  circle(ctx, 262, 408, 5, BRASS, 1.5);
  [[110, 352], [290, 352]].forEach(([x, y]) => {
    rrect(ctx, x - 24 + (x > 200 ? 20 : 0), y - 8, 44, 52, 4, '#FFD470', 2.5);
    ctx.strokeStyle = INK;
    ctx.beginPath();
    ctx.moveTo(x - 2 + (x > 200 ? 20 : 0), y - 8);
    ctx.lineTo(x - 2 + (x > 200 ? 20 : 0), y + 44);
    ctx.moveTo(x - 24 + (x > 200 ? 20 : 0), y + 18);
    ctx.lineTo(x + 20 + (x > 200 ? 20 : 0), y + 18);
    ctx.stroke();
  });
  // bell tower (right): sunlit masonry, arched belfry window, door arch with steps
  towerBody(ctx, 1020, 260, -10, 460);
  [[262, 280]].forEach(([y0, y1]) => {
    ctx.fillStyle = '#C48B4D';
    ctx.fillRect(1010, y0, 280, y1 - y0);
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.5;
    ctx.strokeRect(1010, y0, 280, y1 - y0);
  });
  ctx.beginPath();
  ctx.moveTo(1100, 214);
  ctx.lineTo(1100, 130);
  ctx.arc(1140, 130, 40, Math.PI, 0);
  ctx.lineTo(1180, 214);
  ctx.closePath();
  inked(ctx, '#7a4a2a', 3);
  ctx.beginPath();
  ctx.moveTo(1100, 456);
  ctx.lineTo(1100, 390);
  ctx.arc(1150, 390, 50, Math.PI, 0);
  ctx.lineTo(1200, 456);
  ctx.closePath();
  inked(ctx, '#5E3A22', 3);
  ctx.fillStyle = 'rgba(255,200,120,.35)';
  ctx.fillRect(1110, 400, 80, 56);
  [[1090, 462, 120], [1080, 470, 140]].forEach(([x, y, w]) => rrect(ctx, x, y - 12, w, 14, 2, '#EBC083', 2));
  // Tide Almanac Post
  ctx.fillStyle = grad(ctx, 392, 0, 408, 0, [[0, '#9a6a3f'], [1, '#5a3820']]);
  ctx.fillRect(392, 378, 16, 96);
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.5;
  ctx.strokeRect(392, 378, 16, 96);
  poly(ctx, [[336, 292], [464, 292], [464, 384], [336, 384]], BRASS, 3);
  rrect(ctx, 346, 301, 108, 74, 3, '#F6EFE0', 2);
  poly(ctx, [[330, 292], [400, 262], [470, 292]], '#C85A32', 2.5);
  ctx.strokeStyle = '#2A8F96';
  ctx.lineWidth = 3;
  ctx.beginPath();
  for (let x = 354; x <= 446; x += 2) ctx.lineTo(x, 340 + Math.sin((x - 354) / 14) * 17);
  ctx.stroke();
  ['III', 'I', 'II'].forEach((n, i) => {
    rrect(ctx, 355 + i * 34, 310, 28, 18, 3, '#C8432E', 1.5);
    text(ctx, n, 369 + i * 34, 319, 13, '#FFF6DA');
  });
  ctx.fillStyle = INK;
  ctx.font = `bold 12px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.fillText('LOW TIDE HARMONIC', 400, 362);
  // sluice housing, barrels, bollards
  rrect(ctx, 778, 402, 154, 72, 4, '#CDA264', 3);
  ctx.strokeStyle = 'rgba(27,40,56,.5)';
  ctx.lineWidth = 1.5;
  for (let x = 800; x < 932; x += 28) {
    ctx.beginPath();
    ctx.moveTo(x, 402);
    ctx.lineTo(x, 474);
    ctx.stroke();
  }
  rrect(ctx, 806, 420, 96, 54, 3, '#4B7A86', 2.5);
  [[950, 450], [978, 456]].forEach(([x, y]) => {
    rrect(ctx, x - 17, y - 34, 34, 44, 8, '#9A5C32', 2.5);
    ctx.fillStyle = '#4B5C6B';
    ctx.fillRect(x - 17, y - 22, 34, 4);
    ctx.fillRect(x - 17, y - 4, 34, 4);
    ctx.strokeRect(x - 17, y - 22, 34, 4);
    ctx.strokeRect(x - 17, y - 4, 34, 4);
  });
  [330, 612, 1004].forEach((x) => {
    rrect(ctx, x - 9, 430, 18, 22, 5, '#455566', 2.5);
    circle(ctx, x, 430, 11, '#5d7083', 2.5);
  });
  // contact shadows
  ctx.fillStyle = 'rgba(27,40,56,.22)';
  [[215, 460, 130, 9], [400, 478, 38, 6], [855, 478, 80, 8], [1150, 462, 120, 8]].forEach(([x, y, rx, ry]) => {
    ctx.beginPath();
    ctx.ellipse(x, y, rx, ry, 0, 0, TAU);
    ctx.fill();
  });
}

function mooredBoat(ctx, t) {
  const bob = Math.sin(t * 1.6) * 2.5;
  const tilt = Math.sin(t * 1.2) * 0.02;
  ctx.save();
  ctx.translate(560, 416 + bob);
  ctx.rotate(tilt);
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2;
  ctx.beginPath(); // mast, boom, rigging
  ctx.moveTo(-6, 0);
  ctx.lineTo(-6, -92);
  ctx.stroke();
  poly(ctx, [[-4, -88], [60, -12], [-4, -12]], '#F6EFE0', 2);
  poly(ctx, [[-10, -80], [-10, -16], [-64, -16]], '#F2D9A8', 2);
  ctx.lineWidth = 1.2;
  [[-6, -92, -86, -4], [-6, -92, 84, -4], [-6, -92, 30, -6]].forEach(([a, b, c, d]) => {
    ctx.beginPath();
    ctx.moveTo(a, b);
    ctx.lineTo(c, d);
    ctx.stroke();
  });
  poly(ctx, [[-6, -92], [14, -98], [-6, -104]], '#C8432E', 1.5);
  ctx.beginPath(); // hull
  ctx.moveTo(-90, -6);
  ctx.quadraticCurveTo(-60, 28, 0, 26);
  ctx.quadraticCurveTo(70, 26, 96, -8);
  ctx.closePath();
  inked(ctx, grad(ctx, 0, -6, 0, 26, [[0, '#2E7A8E'], [1, '#1D4E6B']]), 2.5);
  ctx.fillStyle = '#F1E3C0';
  ctx.beginPath();
  ctx.moveTo(-84, 2);
  ctx.quadraticCurveTo(0, 14, 90, 0);
  ctx.lineTo(92, -5);
  ctx.quadraticCurveTo(0, 6, -88, -5);
  ctx.fill();
  ctx.restore();
  ctx.fillStyle = 'rgba(255,255,255,.4)';
  ctx.beginPath();
  ctx.ellipse(560, 436 + bob * 0.3, 104, 3, 0, 0, TAU);
  ctx.fill();
}

function crankWheel(ctx, t, state) {
  const oiled = state.flags.crankOiled;
  ctx.save();
  ctx.translate(855, 428);
  ctx.rotate(oiled ? t * 0.9 : 0.35);
  ctx.strokeStyle = INK;
  ctx.lineWidth = 3;
  for (let i = 0; i < 6; i++) {
    ctx.save();
    ctx.rotate((i * TAU) / 6);
    ctx.fillStyle = oiled ? '#D99A2B' : '#A5522C';
    ctx.fillRect(-3.5, 0, 7, 40);
    ctx.strokeRect(-3.5, 0, 7, 40);
    ctx.restore();
  }
  ctx.beginPath();
  ctx.arc(0, 0, 42, 0, TAU);
  ctx.lineWidth = 7;
  ctx.strokeStyle = INK;
  ctx.stroke();
  ctx.lineWidth = 4;
  ctx.strokeStyle = oiled ? '#F2BE4A' : '#B5603A';
  ctx.stroke();
  circle(ctx, 0, 0, 9, BRASS, 2.5);
  circle(ctx, 40, 0, 6, '#5b6a78', 2);
  ctx.restore();
  if (!oiled) { // rust flecks
    ctx.fillStyle = 'rgba(120,50,20,.6)';
    [[830, 450], [880, 440], [858, 462]].forEach(([x, y]) => ctx.fillRect(x, y, 6, 3));
  } else {
    glow(ctx, 835, 408, 28, 'rgba(255,230,140,A)', 0.55 + Math.sin(t * 4) * 0.2);
  }
}

function lanternGlow(ctx, t, x, y, r = 46) {
  glow(ctx, x, y, r, 'rgba(255,214,110,A)', 0.55 + 0.12 * Math.sin(t * 7 + x));
}

export function paintHarbourPier(ctx, state, t) {
  ctx.drawImage(layer('pier-back', drawPierBack), 0, 0);
  lighthouseBeam(ctx, t);
  shimmer(ctx, t, 316, 424, 470);
  mooredBoat(ctx, t);
  ctx.drawImage(layer('pier-front', drawPierFront), 0, 0);
  // bell peeking from the belfry window
  const swing = state.bellRungAt !== null ? Math.sin((t - state.bellRungAt) * 8) * 0.25 * Math.exp(-(t - state.bellRungAt) * 0.3) : 0;
  ctx.save();
  ctx.translate(1140, 118);
  ctx.rotate(swing);
  paintBellShape(ctx, 0, 0, 0.19, false);
  ctx.restore();
  // pennant on the boathouse, almanac lamp, tower lamp, crank
  const wave = Math.sin(t * 5) * 4;
  ctx.fillStyle = '#C8432E';
  ctx.beginPath();
  ctx.moveTo(215, 158);
  ctx.lineTo(215, 118);
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.5;
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(215, 120);
  ctx.quadraticCurveTo(240, 114 + wave, 262, 124 + wave * 0.6);
  ctx.quadraticCurveTo(240, 130 + wave, 215, 134);
  ctx.fill();
  ctx.stroke();
  crankWheel(ctx, t, state);
  circle(ctx, 304, 346, 7, '#FFD470', 2);
  lanternGlow(ctx, t, 304, 346);
  circle(ctx, 1062, 354, 7, '#FFD470', 2);
  lanternGlow(ctx, t, 1062, 354);
  ctx.fillStyle = 'rgba(255,214,130,.07)';
  ctx.fillRect(0, 0, W, 720);
  motes(ctx, t, 36, 4, 0, 160, W, 520, 0.55);
}

// ---------- brass bell (belfry, tower window, finale) ----------
function paintBellShape(ctx, cx, top, s, detail = true) {
  ctx.save();
  ctx.translate(cx, top);
  ctx.scale(s, s);
  // yoke
  rrect(ctx, -60, -8, 120, 26, 6, '#6e4527', 3 / s);
  ctx.beginPath();
  ctx.moveTo(-34, 18);
  ctx.quadraticCurveTo(-40, 66, -112, 262);
  ctx.quadraticCurveTo(-130, 290, -128, 300);
  ctx.quadraticCurveTo(0, 332, 128, 300);
  ctx.quadraticCurveTo(130, 290, 112, 262);
  ctx.quadraticCurveTo(40, 66, 34, 18);
  ctx.closePath();
  inked(ctx, grad(ctx, -128, 0, 128, 0, [[0, '#FFE592'], [0.25, '#F2BC3E'], [0.65, '#C98A1A'], [1, '#7E4F10']]), 3.2 / s);
  if (detail) {
    ctx.strokeStyle = 'rgba(27,40,56,.75)';
    ctx.lineWidth = 2.5;
    [140, 184, 262].forEach((y, i) => {
      ctx.beginPath();
      ctx.moveTo(-60 - i * 28 - (y - 140) * 0.1, y);
      ctx.quadraticCurveTo(0, y + 14, 60 + i * 28 + (y - 140) * 0.1, y);
      ctx.stroke();
    });
    ctx.fillStyle = 'rgba(255,250,210,.55)'; // sun glint down the left shoulder
    ctx.beginPath();
    ctx.moveTo(-26, 40);
    ctx.quadraticCurveTo(-52, 130, -84, 240);
    ctx.lineTo(-70, 244);
    ctx.quadraticCurveTo(-40, 130, -16, 46);
    ctx.fill();
  }
  ctx.beginPath(); // dark mouth of the bell
  ctx.ellipse(0, 306, 126, 14, 0, 0, TAU);
  inked(ctx, '#5a370f', 2.5 / s);
  ctx.restore();
}

// ---------- Act II: Chart-Mender's Loft ----------
function archPath(ctx, x0, x1, springY, bottom) {
  const r = (x1 - x0) / 2;
  ctx.beginPath();
  ctx.moveTo(x0, bottom);
  ctx.lineTo(x0, springY);
  ctx.arc((x0 + x1) / 2, springY, r, Math.PI, 0);
  ctx.lineTo(x1, bottom);
  ctx.closePath();
}

function drawLoft(ctx) {
  ctx.fillStyle = grad(ctx, 0, 0, 0, 440, [[0, '#F3D8A2'], [1, '#DBA662']]);
  ctx.fillRect(0, 0, W, 450);
  const r = rnd(31);
  for (let i = 0; i < 40; i++) {
    ctx.fillStyle = `rgba(${r() < 0.5 ? '255,244,214' : '170,100,50'},.07)`;
    ctx.beginPath();
    ctx.ellipse(r() * W, r() * 400, 40 + r() * 90, 20 + r() * 40, 0, 0, TAU);
    ctx.fill();
  }
  // wainscot panels
  ctx.fillStyle = '#B16F3F';
  ctx.fillRect(0, 350, W, 92);
  for (let x = 0; x < W; x += 110) rrect(ctx, x + 12, 362, 86, 66, 4, '#C07B49', 2);
  ctx.fillStyle = '#7a4a2a';
  ctx.fillRect(0, 344, W, 10);
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2;
  ctx.strokeRect(-2, 344, W + 4, 10);
  plankFloor(ctx, 440, 640, '#CC9158', '#A5683A', 'rgba(60,30,10,.35)');
  // rug
  poly(ctx, [[330, 478], [950, 478], [1010, 612], [270, 612]], '#2F3E8C', 3);
  poly(ctx, [[350, 488], [930, 488], [982, 602], [298, 602]], '#C8432E', 2);
  poly(ctx, [[372, 498], [908, 498], [952, 594], [328, 594]], '#F1E3C0', 2);
  for (let i = 0; i < 9; i++) poly(ctx, [[640 - 270 + i * 66, 546], [640 - 238 + i * 66, 526], [640 - 206 + i * 66, 546], [640 - 238 + i * 66, 566]], i % 2 ? '#2F3E8C' : '#C8432E', 1.5);
  // beams and posts
  ctx.fillStyle = '#6a4128';
  ctx.fillRect(0, 0, W, 38);
  ctx.fillStyle = '#85542f';
  ctx.fillRect(0, 0, W, 8);
  ctx.strokeStyle = INK;
  ctx.lineWidth = 3;
  ctx.strokeRect(-2, -2, W + 4, 40);
  ctx.fillStyle = '#6a4128';
  ctx.fillRect(0, 0, 28, 450);
  ctx.fillRect(W - 28, 0, 28, 450);
  ctx.strokeRect(0, 0, 28, 450);
  ctx.strokeRect(W - 28, 0, 28, 450);
  // arched window onto the sunset harbour
  ctx.save();
  archPath(ctx, 380, 750, 245, 342);
  ctx.clip();
  ctx.drawImage(layer('backdrop-gold', (c) => paintHarbourBackdrop(c)), 440, 46, 520, 394, 380, 60, 370, 280);
  ctx.restore();
  archPath(ctx, 380, 750, 245, 342);
  ctx.lineWidth = 16;
  ctx.strokeStyle = '#6a4128';
  ctx.stroke();
  ctx.lineWidth = 3;
  ctx.strokeStyle = INK;
  ctx.stroke();
  ctx.fillStyle = '#6a4128';
  ctx.fillRect(560, 62, 10, 280);
  ctx.fillRect(380, 196, 370, 10);
  ctx.strokeRect(560, 62, 10, 280);
  ctx.strokeRect(380, 196, 370, 10);
  rrect(ctx, 360, 340, 410, 18, 3, '#8a5530', 3);
  // chart racks (left of window)
  rrect(ctx, 168, 300, 206, 140, 4, '#8a5530', 3);
  for (let i = 0; i < 3; i++) {
    for (let j = 0; j < 4; j++) {
      const x = 178 + j * 50;
      const y = 308 + i * 42;
      rrect(ctx, x, y, 46, 38, 4, '#5a3820', 2);
      ctx.beginPath();
      ctx.ellipse(x + 23, y + 19, 9, 9, 0, 0, TAU);
      inked(ctx, ['#F6EFE0', '#F2D9A8', '#EAC58A'][(i + j) % 3], 2);
      ctx.fillStyle = '#C8432E';
      ctx.fillRect(x + 14, y + 17, 18, 3);
    }
  }
  // pinned charts on the right wall
  [[1086, 70, 70, 90, -0.05], [1170, 80, 64, 80, 0.06], [1100, 178, 80, 100, 0.03], [1190, 176, 54, 96, -0.04]].forEach(([x, y, w, h, a]) => {
    ctx.save();
    ctx.translate(x + w / 2, y + h / 2);
    ctx.rotate(a);
    rrect(ctx, -w / 2, -h / 2, w, h, 2, '#F6EFE0', 2);
    ctx.strokeStyle = '#2A8F96';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-w / 2 + 8, 0);
    ctx.bezierCurveTo(-10, -h / 3, 10, h / 3, w / 2 - 8, -4);
    ctx.stroke();
    circle(ctx, 0, -h / 2 + 7, 4, '#C8432E', 1.5);
    ctx.restore();
  });
  // door down to the pier: open, warm light, steps
  ctx.beginPath();
  ctx.moveTo(44, 484);
  ctx.lineTo(44, 380);
  ctx.arc(100, 380, 56, Math.PI, 0);
  ctx.lineTo(156, 484);
  ctx.closePath();
  inked(ctx, grad(ctx, 0, 320, 0, 484, [[0, '#FFE9A8'], [1, '#F6A95E']]), 4);
  [[54, 432], [54, 450], [54, 468]].forEach(([x, y], i) => rrect(ctx, x, y, 92 - i * 0, 14, 2, ['#C9955A', '#B8834A', '#A87440'][i], 2));
  ctx.beginPath();
  ctx.moveTo(44, 484);
  ctx.lineTo(44, 380);
  ctx.arc(100, 380, 56, Math.PI, 0);
  ctx.lineTo(156, 484);
  ctx.lineWidth = 8;
  ctx.strokeStyle = '#6a4128';
  ctx.stroke();
  // drafting table with the sea chart
  [[792, 428, 12, 52], [1052, 428, 12, 52]].forEach(([x, y, w, h]) => rrect(ctx, x, y, w, h, 2, '#6a4128', 2.5));
  rrect(ctx, 796, 452, 262, 8, 2, '#6a4128', 2);
  poly(ctx, [[772, 430], [1078, 430], [1078, 444], [772, 444]], '#8a5530', 3);
  poly(ctx, [[802, 372], [1048, 372], [1078, 430], [772, 430]], '#B97C48', 3);
  poly(ctx, [[818, 380], [1034, 380], [1056, 424], [796, 424]], '#F6EFE0', 2);
  ctx.fillStyle = '#9ccdb3'; // coastline and sea on the chart
  ctx.beginPath();
  ctx.moveTo(830, 384);
  ctx.bezierCurveTo(870, 400, 860, 412, 900, 420);
  ctx.lineTo(806, 421);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#2A8F96';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(840, 392);
  ctx.bezierCurveTo(900, 378, 940, 410, 1020, 392);
  ctx.stroke();
  ctx.setLineDash([5, 4]);
  ctx.strokeStyle = '#C8432E';
  ctx.beginPath();
  ctx.moveTo(880, 414);
  ctx.quadraticCurveTo(940, 384, 1000, 408);
  ctx.stroke();
  ctx.setLineDash([]);
  circle(ctx, 940, 400, 11, '#F6EFE0', 1.8);
  poly(ctx, [[940, 388], [943, 398], [952, 400], [943, 402], [940, 412], [937, 402], [928, 400], [937, 398]], '#C8432E', 1);
  ['III', 'I', 'II'].forEach((n, i) => text(ctx, n, 976 + i * 20, 405 + i * 1, 11, INK));
  circle(ctx, 1022, 420, 5, '#222', 1.5); // inkwell
  // shelf under the lockbox
  rrect(ctx, 1080, 430, 140, 14, 3, '#8a5530', 3);
  ctx.fillStyle = 'rgba(27,40,56,.2)';
  ctx.beginPath();
  ctx.ellipse(920, 486, 190, 10, 0, 0, TAU);
  ctx.fill();
}

function lockbox(ctx, t, open) {
  ctx.save();
  ctx.translate(1100, 430);
  rrect(ctx, 0, -92, 110, 92, 6, grad(ctx, 0, -92, 110, 0, [[0, '#F2C85A'], [0.5, '#D9A441'], [1, '#A8761A']]), 3);
  ctx.beginPath();
  if (open) {
    poly(ctx, [[0, -92], [110, -92], [104, -142], [6, -142]], '#E8B93E', 3);
    glow(ctx, 55, -96, 70, 'rgba(255,236,150,A)', 0.8);
  } else {
    ctx.roundRect(-4, -112, 118, 24, 8);
    inked(ctx, '#E8B93E', 3);
  }
  [[20, 38], [38, 54], [56, 44], [74, 34], [92, 46]].slice(0, 3).forEach(([x], i) => {
    const hh = [46, 60, 38][i];
    const vib = open ? Math.sin(t * 40 + i) * 1.4 : 0;
    rrect(ctx, 22 + i * 28 + vib, -hh - 6, 16, hh, 7, grad(ctx, 0, 0, 16, 0, [[0, '#FFF0B0'], [1, '#B98A20']]), 2.5);
  });
  rrect(ctx, 40, -34, 30, 26, 4, '#8a5530', 2.5);
  circle(ctx, 55, -24, 4, INK, 0);
  [[8, -84], [102, -84], [8, -8], [102, -8]].forEach(([x, y]) => circle(ctx, x, y, 3, '#FFF0B0', 1.5));
  ctx.restore();
  if (open) {
    ctx.strokeStyle = `rgba(255,230,130,${0.5 + 0.4 * Math.sin(t * 6)})`;
    ctx.lineWidth = 2;
    [20, 30].forEach((r) => {
      ctx.beginPath();
      ctx.arc(1155, 380, r + (t * 22) % 18, -2.4, -0.7);
      ctx.stroke();
    });
  }
}

function astrolabe(ctx, t) {
  const sway = Math.sin(t * 0.9) * 3;
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(285, 38);
  ctx.lineTo(285 + sway * 0.4, 118);
  ctx.stroke();
  ctx.save();
  ctx.translate(285 + sway, 190);
  [[0, 72], [0.9, 64], [2.0, 56]].forEach(([a, rr], i) => {
    ctx.save();
    ctx.rotate(a + Math.sin(t * 0.5 + i) * 0.12);
    ctx.scale(1, 0.55 + 0.4 * Math.abs(Math.cos(t * 0.4 + i * 1.3)));
    ctx.beginPath();
    ctx.arc(0, 0, rr, 0, TAU);
    ctx.lineWidth = 9;
    ctx.strokeStyle = INK;
    ctx.stroke();
    ctx.lineWidth = 5;
    ctx.strokeStyle = i === 1 ? '#F4D06A' : BRASS;
    ctx.stroke();
    ctx.restore();
  });
  ctx.beginPath();
  ctx.moveTo(-72, 0);
  ctx.lineTo(72, 0);
  ctx.moveTo(0, -72);
  ctx.lineTo(0, 72);
  ctx.lineWidth = 3;
  ctx.strokeStyle = INK;
  ctx.stroke();
  circle(ctx, 0, 0, 12, '#2A8F96', 2.5);
  circle(ctx, 0, 0, 5, '#FFF0B0', 1.5);
  ctx.restore();
  glow(ctx, 285 + sway, 190, 86, 'rgba(255,230,140,A)', 0.28);
}

export function paintChartLoft(ctx, state, t) {
  ctx.drawImage(layer('loft', drawLoft), 0, 0);
  // light shafts from the window across the floor
  ctx.save();
  ctx.globalAlpha = 0.2 + 0.05 * Math.sin(t * 0.8);
  [[390, 560], [470, 640], [580, 740], [660, 820]].forEach(([x0, x1], i) => {
    ctx.fillStyle = grad(ctx, x0, 340, x1 + 260, 630, [[0, '#FFF0B8'], [1, 'rgba(255,225,150,.2)']]);
    ctx.beginPath();
    ctx.moveTo(x0 - 40 + i * 20, 342);
    ctx.lineTo(x0 + 28 + i * 20, 342);
    ctx.lineTo(x1 + 230 + i * 50, 628);
    ctx.lineTo(x1 + 110 + i * 50, 628);
    ctx.fill();
  });
  ctx.restore();
  glow(ctx, 565, 200, 260, 'rgba(255,225,150,A)', 0.25);
  astrolabe(ctx, t);
  lockbox(ctx, t, state.flags.lockboxOpen);
  if (!state.flags.forkTaken) { // the tuning fork lying on the chart
    ctx.save();
    ctx.translate(1006, 398);
    ctx.rotate(-0.5);
    rrect(ctx, -2, 0, 5, 26, 2, '#E6E0CF', 1.8);
    ctx.beginPath();
    ctx.moveTo(-9, -22);
    ctx.lineTo(-9, 2);
    ctx.quadraticCurveTo(0, 12, 9, 2);
    ctx.lineTo(9, -22);
    ctx.lineWidth = 5;
    ctx.strokeStyle = INK;
    ctx.stroke();
    ctx.lineWidth = 2.5;
    ctx.strokeStyle = '#F2C85A';
    ctx.stroke();
    ctx.restore();
    const g = 0.45 + 0.4 * Math.sin(t * 4);
    glow(ctx, 1000, 388, 30, 'rgba(255,240,170,A)', g);
  }
  motes(ctx, t, 46, 12, 360, 90, 900, 560, 0.7);
}

// ---------- Act III: Bell-Tower Belfry ----------
function drawBelfry(ctx) {
  stoneRows(ctx, 0, W, -10, 442, 17, { palette: ['#E0AC68', '#D49C58', '#E7B674', '#CD9552'] });
  ctx.fillStyle = grad(ctx, 0, 0, W, 0, [[0, 'rgba(30,60,100,.34)'], [0.2, 'rgba(255,236,180,0)'], [0.8, 'rgba(255,236,180,0)'], [1, 'rgba(30,60,100,.34)']]);
  ctx.fillRect(0, 0, W, 442);
  // great arch with the harbour beyond
  ctx.save();
  archPath(ctx, 360, 920, 310, 442);
  ctx.clip();
  ctx.drawImage(layer('backdrop-gold', (c) => paintHarbourBackdrop(c)), 0, 0);
  ctx.restore();
  archPath(ctx, 360, 920, 310, 442);
  ctx.lineWidth = 30;
  ctx.strokeStyle = '#C98B4A';
  ctx.stroke();
  ctx.lineWidth = 3;
  ctx.strokeStyle = INK;
  ctx.stroke();
  ctx.save();
  ctx.lineWidth = 2;
  for (let a = Math.PI; a <= TAU + 0.01; a += Math.PI / 14) { // voussoir joints
    ctx.beginPath();
    ctx.moveTo(640 + Math.cos(a) * 266, 310 + Math.sin(a) * 266);
    ctx.lineTo(640 + Math.cos(a) * 294, 310 + Math.sin(a) * 294);
    ctx.stroke();
  }
  ctx.restore();
  rrect(ctx, 340, 436, 600, 16, 3, '#E7B674', 3);
  plankFloor(ctx, 452, 640, '#C3884E', '#9A6236', 'rgba(60,30,10,.38)');
  // heavy timber beam
  rrect(ctx, 330, 14, 620, 46, 4, '#6e4527', 3.5);
  ctx.fillStyle = '#8c5a33';
  ctx.fillRect(334, 18, 612, 8);
  [[360, 60], [920, 60]].forEach(([x, y]) => poly(ctx, [[x - 16, y], [x + 16, y], [x + 16, y + 40], [x, y + 56], [x - 16, y + 40]], '#5b6a78', 2.5));
  // fresnel lens (wall lantern) at left
  circle(ctx, 258, 150, 78, BRASS, 4);
  circle(ctx, 258, 150, 66, '#D8FAF2', 3);
  for (let i = 1; i <= 5; i++) {
    ctx.beginPath();
    ctx.arc(258, 150, i * 12, 0, TAU);
    ctx.lineWidth = 2;
    ctx.strokeStyle = i % 2 ? 'rgba(27,40,56,.55)' : 'rgba(255,255,255,.8)';
    ctx.stroke();
  }
  circle(ctx, 258, 150, 10, '#FFF4B0', 2.5);
  // stairs down
  ctx.beginPath();
  ctx.moveTo(44, 484);
  ctx.lineTo(44, 380);
  ctx.arc(95, 380, 51, Math.PI, 0);
  ctx.lineTo(146, 484);
  ctx.closePath();
  inked(ctx, grad(ctx, 0, 330, 0, 484, [[0, '#FFD98C'], [1, '#C8803F']]), 4);
  [0, 1, 2, 3].forEach((i) => rrect(ctx, 50 + i * 3, 420 + i * 16, 90 - i * 6, 14, 2, ['#E3B572', '#D6A25F', '#C8924F', '#B9823F'][i], 2));
  // lever panel
  rrect(ctx, 866, 292, 280, 184, 8, grad(ctx, 866, 292, 1146, 476, [[0, '#F2C85A'], [1, '#B98A20']]), 4);
  [[880, 306], [1132, 306], [880, 462], [1132, 462]].forEach(([x, y]) => circle(ctx, x, y, 4, '#FFF0B0', 1.8));
  ctx.fillStyle = 'rgba(27,40,56,.2)';
  ctx.beginPath();
  ctx.ellipse(1006, 486, 150, 10, 0, 0, TAU);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(250, 488, 100, 9, 0, 0, TAU);
  ctx.fill();
}

function sluiceGear(ctx, t, oiled) {
  ctx.fillStyle = '#6e4527'; // timber frame
  ctx.fillRect(176, 292, 140, 10);
  ctx.fillRect(176, 440, 140, 12);
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.5;
  ctx.strokeRect(176, 292, 140, 10);
  ctx.strokeRect(176, 440, 140, 12);
  const cog = (cx, cy, r, n, rot, col) => {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(rot);
    ctx.beginPath();
    for (let i = 0; i < n; i++) {
      const a = (i / n) * TAU;
      const b = ((i + 0.5) / n) * TAU;
      ctx.lineTo(Math.cos(a - 0.07) * r, Math.sin(a - 0.07) * r);
      ctx.lineTo(Math.cos(a + 0.07) * (r + 14), Math.sin(a + 0.07) * (r + 14));
      ctx.lineTo(Math.cos(b - 0.1) * (r + 14), Math.sin(b - 0.1) * (r + 14));
      ctx.lineTo(Math.cos(b + 0.1) * r, Math.sin(b + 0.1) * r);
    }
    ctx.closePath();
    inked(ctx, col, 3);
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.62, 0, TAU);
    inked(ctx, 'rgba(0,0,0,0.12)', 2.5);
    for (let i = 0; i < 4; i++) {
      ctx.rotate(Math.PI / 4);
      ctx.fillStyle = INK;
      ctx.fillRect(-r * 0.62, -2, r * 1.24, 4);
    }
    circle(ctx, 0, 0, 9, oiled ? '#FFE08A' : '#8d5d36', 2.5);
    ctx.restore();
  };
  const col = oiled ? grad(ctx, 180, 300, 320, 440, [[0, '#FFD66E'], [1, '#C98A1A']]) : grad(ctx, 180, 300, 320, 440, [[0, '#B5603A'], [1, '#7a3a20']]);
  cog(244, 362, 56, 12, oiled ? t * 0.6 : 0.2, col);
  cog(306, 424, 28, 8, oiled ? -t * 1.2 : 0.1, col);
  ctx.strokeStyle = '#C9A46A';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(244, 300);
  ctx.bezierCurveTo(260, 200, 330, 90, 380, 60);
  ctx.stroke();
  if (!oiled) {
    ctx.fillStyle = 'rgba(255,255,255,.7)'; // salt crust
    [[210, 330], [270, 336], [232, 392], [284, 380]].forEach(([x, y]) => ctx.fillRect(x, y, 8, 3));
  } else {
    glow(ctx, 244, 362, 90, 'rgba(255,225,130,A)', 0.3 + 0.1 * Math.sin(t * 3));
  }
}

function leverPanel(ctx, t, state) {
  [1, 2, 3].forEach((n, i) => {
    const x = 920 + i * 85;
    const idx = state.levers.indexOf(n);
    const pulled = idx >= 0 || state.flags.bellRung;
    rrect(ctx, x - 24, 302, 48, 28, 5, '#F6EFE0', 2.5);
    text(ctx, ['I', 'II', 'III'][i], x, 316, 20, INK);
    circle(ctx, x, 348, 9, pulled ? '#FFE56A' : '#7a4a2a', 2.5);
    if (pulled) glow(ctx, x, 348, 34, 'rgba(255,230,110,A)', 0.8);
    rrect(ctx, x - 6, 362, 12, 86, 6, '#6e4527', 2.5);
    const since = t - (state.leverPulse[n] ?? -9);
    const ang = pulled ? 0.62 - Math.max(0, 1 - since * 3) * 0.62 + (since < 0.3 ? 0 : 0) : 0;
    ctx.save();
    ctx.translate(x, 446);
    ctx.rotate(-ang + (pulled ? 0.62 : 0) * 0 + (pulled ? -0.0 : 0));
    ctx.rotate(pulled ? 0.62 : -0.35);
    ctx.fillStyle = INK;
    ctx.fillRect(-4.5, -84, 9, 90);
    ctx.fillStyle = '#C8432E';
    ctx.fillRect(-2.5, -82, 5, 86);
    circle(ctx, 0, -86, 11, '#C8432E', 2.5);
    circle(ctx, -3, -89, 3, '#FF9C7E', 0);
    ctx.restore();
    circle(ctx, x, 446, 8, BRASS, 2.5);
  });
}

export function paintBellTower(ctx, state, t) {
  ctx.drawImage(layer('belfry', drawBelfry), 0, 0);
  // fresnel beams across the belfry
  ctx.save();
  ctx.globalAlpha = 0.5 + 0.12 * Math.sin(t * 1.2);
  [[-0.15, 0.14], [0.05, 0.1], [0.25, 0.08]].forEach(([a, w]) => {
    ctx.fillStyle = grad(ctx, 258, 150, 258 + Math.cos(a) * 760, 150 + Math.sin(a) * 760, [[0, 'rgba(255,244,170,.6)'], [1, 'rgba(255,244,170,0)']]);
    ctx.beginPath();
    ctx.moveTo(258, 150);
    ctx.lineTo(258 + Math.cos(a - w) * 900, 150 + Math.sin(a - w) * 900);
    ctx.lineTo(258 + Math.cos(a + w) * 900, 150 + Math.sin(a + w) * 900);
    ctx.fill();
  });
  ctx.restore();
  glow(ctx, 258, 150, 120, 'rgba(255,244,170,A)', 0.55);
  // arch light falling on the floor
  ctx.fillStyle = 'rgba(255,230,150,.28)';
  ctx.beginPath();
  ctx.moveTo(420, 452);
  ctx.lineTo(860, 452);
  ctx.lineTo(980, 636);
  ctx.lineTo(300, 636);
  ctx.fill();
  sluiceGear(ctx, t, state.flags.gearOiled);
  leverPanel(ctx, t, state);
  // the Great Fog-Bell
  const since = state.bellRungAt !== null ? t - state.bellRungAt : null;
  const swing = since !== null ? Math.sin(since * 7) * 0.2 * Math.exp(-since * 0.25) : Math.sin(t * 0.8) * 0.012;
  ctx.save();
  ctx.translate(640, 62);
  ctx.rotate(swing);
  paintBellShape(ctx, 0, 0, 0.9, true);
  // clapper and pin
  ctx.beginPath();
  ctx.moveTo(0, 262);
  ctx.lineTo(0, 300);
  ctx.lineWidth = 6;
  ctx.strokeStyle = INK;
  ctx.stroke();
  circle(ctx, 0, 316, 15, '#C98A1A', 3);
  if (state.flags.pinSeated) {
    rrect(ctx, -5, 254, 10, 34, 4, '#FFE592', 2.5);
    circle(ctx, 0, 254, 9, BRASS, 2.5);
    glow(ctx, 0, 270, 46, 'rgba(255,230,120,A)', 0.55 + 0.2 * Math.sin(t * 5));
  } else {
    ctx.beginPath();
    ctx.arc(0, 262, 8, 0, TAU);
    ctx.lineWidth = 3;
    ctx.stroke();
  }
  ctx.restore();
  if (since !== null && since < 6) { // sound rings
    for (let i = 0; i < 4; i++) {
      const p = ((since * 0.9 + i * 0.25) % 1);
      ctx.strokeStyle = `rgba(255,236,150,${0.6 * (1 - p)})`;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(640, 270, 90 + p * 360, 0, TAU);
      ctx.stroke();
    }
  }
  motes(ctx, t, 54, 18, 300, 80, 1000, 560, 0.75);
}

// ---------- Act IV: Safe Harbour ----------
function drawFinaleBack(ctx) {
  paintSky(ctx, true);
  paintHeadland(ctx, true);
  paintSea(ctx, 310, 720, true);
  // lamp-lit village across the bay
  const r = rnd(41);
  for (let i = 0; i < 16; i++) {
    const x = 560 + i * 36 + r() * 10;
    const y = 296 + r() * 8;
    poly(ctx, [[x, y + 22], [x, y], [x + 26, y], [x + 26, y + 22]], '#F6EFE0', 1.5);
    poly(ctx, [[x - 4, y + 1], [x + 13, y - 13], [x + 30, y + 1]], ['#C8562F', '#B9482A'][i % 2], 1.5);
    ctx.fillStyle = '#FFD470';
    ctx.fillRect(x + 8, y + 8, 7, 8);
  }
  // quay and bell tower at right
  stoneRows(ctx, 960, W, 560, 720, 7, { grow: 0.08, palette: OCHRE });
  ctx.fillStyle = '#F0CE8D';
  ctx.fillRect(960, 548, 320, 14);
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.5;
  ctx.strokeRect(960, 548, 330, 14);
  towerBody(ctx, 1040, 230, -10, 552);
  ctx.beginPath();
  ctx.moveTo(1100, 232);
  ctx.lineTo(1100, 150);
  ctx.arc(1155, 150, 55, Math.PI, 0);
  ctx.lineTo(1210, 232);
  ctx.closePath();
  inked(ctx, '#7a4a2a', 3);
  ctx.beginPath();
  ctx.moveTo(1110, 552);
  ctx.lineTo(1110, 490);
  ctx.arc(1155, 490, 45, Math.PI, 0);
  ctx.lineTo(1200, 552);
  ctx.closePath();
  inked(ctx, '#5E3A22', 3);
  ctx.fillStyle = '#E3B572';
  ctx.fillRect(1030, 270, 250, 16);
  ctx.strokeRect(1030, 270, 250, 16);
}

export function paintHarbourFinale(ctx, state, t) {
  ctx.drawImage(layer('finale-back', drawFinaleBack), 0, 0);
  const tf = t - state.sceneEnteredAt;
  lighthouseBeam(ctx, t);
  shimmer(ctx, t, 316, 720, 700);
  // bell ringing in the tower window
  const since = state.bellRungAt !== null ? t - state.bellRungAt : t;
  ctx.save();
  ctx.translate(1155, 104);
  ctx.rotate(Math.sin(t * 7) * 0.16);
  paintBellShape(ctx, 0, 0, 0.28, true);
  ctx.restore();
  for (let i = 0; i < 4; i++) {
    const p = (since * 0.5 + i * 0.25) % 1;
    ctx.strokeStyle = `rgba(255,236,150,${0.6 * (1 - p)})`;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(1155, 160, 60 + p * 300, Math.PI * 0.55, Math.PI * 1.45);
    ctx.stroke();
  }
  // packet steamer glides in from the left
  const e = Math.min(1, tf / 7);
  const sx = -260 + (1 - Math.pow(1 - e, 3)) * 1020;
  steamer(ctx, sx, 560, t, e);
  // gulls
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.5;
  [[620, 120], [700, 90], [780, 140]].forEach(([x, y], i) => {
    const f = Math.sin(t * 5 + i * 2) * 6;
    ctx.beginPath();
    ctx.moveTo(x + Math.sin(t * 0.5 + i) * 30 - 14, y - f);
    ctx.quadraticCurveTo(x + Math.sin(t * 0.5 + i) * 30, y + 4, x + Math.sin(t * 0.5 + i) * 30 + 14, y - f);
    ctx.stroke();
  });
  motes(ctx, t, 30, 8, 0, 100, W, 520, 0.5);
}

function steamer(ctx, x, y, t, e) {
  const bob = Math.sin(t * 1.5) * 3;
  ctx.save();
  ctx.translate(x, y + bob);
  // wake
  ctx.strokeStyle = 'rgba(255,255,255,.75)';
  ctx.lineWidth = 3;
  [0, 1, 2].forEach((i) => {
    ctx.beginPath();
    ctx.moveTo(-10 - i * 40, 24 + i * 5);
    ctx.quadraticCurveTo(-120 - i * 60, 30 + i * 6 + Math.sin(t * 3 + i) * 2, -260 - i * 40, 22 + i * 6);
    ctx.stroke();
  });
  // hull
  ctx.beginPath();
  ctx.moveTo(-170, -10);
  ctx.lineTo(180, -10);
  ctx.quadraticCurveTo(205, -14, 232, -40);
  ctx.lineTo(214, 26);
  ctx.lineTo(-150, 26);
  ctx.quadraticCurveTo(-176, 16, -170, -10);
  ctx.closePath();
  inked(ctx, '#243B55', 3);
  ctx.fillStyle = '#C8432E';
  ctx.fillRect(-160, 14, 372, 8);
  ctx.fillStyle = '#F6EFE0';
  ctx.fillRect(-170, -10, 400, 5);
  // cabin, funnel, mast
  rrect(ctx, -90, -62, 190, 52, 4, '#F6EFE0', 3);
  rrect(ctx, -60, -96, 110, 34, 4, '#F2D9A8', 3);
  for (let i = 0; i < 6; i++) {
    rrect(ctx, -78 + i * 30, -48, 18, 20, 3, '#FFD470', 2);
  }
  for (let i = 0; i < 3; i++) rrect(ctx, -48 + i * 34, -86, 20, 16, 3, '#FFD470', 2);
  rrect(ctx, 100, -92, 34, 82, 3, '#C8432E', 3);
  ctx.fillStyle = '#1B2838';
  ctx.fillRect(100, -100, 34, 12);
  ctx.fillStyle = '#F6EFE0';
  ctx.fillRect(100, -66, 34, 8);
  ctx.strokeStyle = INK;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(-120, -10);
  ctx.lineTo(-120, -84);
  ctx.moveTo(-120, -84);
  ctx.lineTo(-40, -96);
  ctx.moveTo(-120, -84);
  ctx.lineTo(-170, -10);
  ctx.stroke();
  poly(ctx, [[-120, -84], [-96, -78], [-120, -72]], '#C8432E', 1.5);
  // lanterns
  [[-166, -16], [222, -24], [-8, -100]].forEach(([lx, ly]) => {
    circle(ctx, lx, ly, 5, '#FFE56A', 2);
    glow(ctx, lx, ly, 44, 'rgba(255,220,110,A)', 0.55);
  });
  // smoke puffs
  for (let i = 0; i < 6; i++) {
    const p = ((t * 0.4 + i / 6) % 1);
    ctx.fillStyle = `rgba(250,240,225,${0.75 * (1 - p)})`;
    ctx.beginPath();
    ctx.arc(117 - p * 90, -104 - p * 70, 10 + p * 24, 0, TAU);
    ctx.fill();
  }
  // bow foam
  ctx.fillStyle = 'rgba(255,255,255,.8)';
  ctx.beginPath();
  ctx.ellipse(224, 24, 20 + 8 * (1 - e), 6, 0, 0, TAU);
  ctx.fill();
  ctx.restore();
}

// ---------- characters ----------
export function paintCharacterSilhouette(ctx, who, x, y, o = {}) {
  const t = o.t ?? 0;
  const walking = !!o.walking;
  const bob = walking ? Math.abs(Math.sin(t * 10)) * -3 : Math.sin(t * 2.2) * -1.2;
  const sw = walking ? Math.sin(t * 10) * 9 : 0;
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = 'rgba(20,50,70,.34)';
  ctx.beginPath();
  ctx.ellipse(0, 2, 36, 8, 0, 0, TAU);
  ctx.fill();
  if (o.facing < 0) ctx.scale(-1, 1);
  ctx.translate(0, bob);
  if (who === 'clara') drawClara(ctx, t, sw, !!o.talking);
  else if (who === 'bram') drawBram(ctx, t, !!o.talking);
  else drawMaren(ctx, t, !!o.talking);
  ctx.restore();
}

function legs(ctx, sw, color, boot, spread = 6, top = -58) {
  [[-spread, sw], [spread, -sw]].forEach(([lx, s]) => {
    ctx.beginPath();
    ctx.moveTo(lx, top);
    ctx.lineTo(lx + s, -8);
    ctx.lineWidth = 12;
    ctx.strokeStyle = INK;
    ctx.stroke();
    ctx.lineWidth = 8;
    ctx.strokeStyle = color;
    ctx.stroke();
    rrect(ctx, lx + s - 9, -11, 21, 11, 4, boot, 2.2);
  });
}

function drawClara(ctx, t, sw, talking) {
  // far arm
  ctx.beginPath();
  ctx.moveTo(-17, -104);
  ctx.lineTo(-24 - sw * 0.5, -78);
  ctx.lineWidth = 11;
  ctx.strokeStyle = INK;
  ctx.stroke();
  ctx.lineWidth = 7;
  ctx.strokeStyle = '#B8381F';
  ctx.stroke();
  legs(ctx, sw, '#2B3A55', '#3b2a20');
  // vermilion hooded raincoat
  ctx.beginPath();
  ctx.moveTo(-20, -108);
  ctx.lineTo(20, -108);
  ctx.quadraticCurveTo(30, -76, 38, -44);
  ctx.quadraticCurveTo(0, -36, -38, -44);
  ctx.quadraticCurveTo(-30, -76, -20, -108);
  ctx.closePath();
  inked(ctx, grad(ctx, -34, 0, 38, 0, [[0, '#E8664A'], [0.6, '#C8432E'], [1, '#A2321D']]), 2.8);
  ctx.strokeStyle = 'rgba(27,40,56,.55)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(2, -106);
  ctx.lineTo(4, -44);
  ctx.stroke();
  rrect(ctx, -24, -80, 48, 6, 2, BRASS, 2); // belt
  // brass satchel and strap
  ctx.beginPath();
  ctx.moveTo(-18, -106);
  ctx.lineTo(26, -74);
  ctx.lineWidth = 6;
  ctx.strokeStyle = INK;
  ctx.stroke();
  ctx.lineWidth = 3;
  ctx.strokeStyle = '#A8761A';
  ctx.stroke();
  rrect(ctx, 12, -76, 28, 24, 4, '#E8B93E', 2.5);
  rrect(ctx, 12, -76, 28, 8, 3, '#C98A1A', 2);
  // near arm with the storm lantern
  const ly = -70 + (talking ? Math.sin(t * 9) * 1.5 : 0);
  ctx.beginPath();
  ctx.moveTo(17, -104);
  ctx.lineTo(36, ly - 12);
  ctx.lineWidth = 11;
  ctx.strokeStyle = INK;
  ctx.stroke();
  ctx.lineWidth = 7;
  ctx.strokeStyle = '#C8432E';
  ctx.stroke();
  glow(ctx, 36, ly + 8, 70, 'rgba(255,214,100,A)', 0.6 + 0.12 * Math.sin(t * 8));
  ctx.beginPath();
  ctx.moveTo(36, ly - 12);
  ctx.lineTo(36, ly - 4);
  ctx.lineWidth = 2.5;
  ctx.strokeStyle = INK;
  ctx.stroke();
  rrect(ctx, 28, ly - 4, 16, 24, 3, '#C98F1E', 2.5);
  rrect(ctx, 31, ly, 10, 16, 2, '#FFEA8A', 1.5);
  // hood and face
  ctx.beginPath();
  ctx.ellipse(-3, -126, 24, 22, 0, 0, TAU);
  inked(ctx, '#C8432E', 2.8);
  poly(ctx, [[-22, -118], [-36, -108], [-14, -108]], '#B8381F', 2.4);
  ctx.beginPath();
  ctx.ellipse(5, -124, 13, 14, 0, 0, TAU);
  inked(ctx, '#F2C9A0', 2.4);
  ctx.fillStyle = '#5a3a24';
  ctx.beginPath();
  ctx.ellipse(2, -134, 13, 6, 0, Math.PI, TAU);
  ctx.fill();
  circle(ctx, 10, -125, 1.8, INK, 0);
  circle(ctx, 0, -125, 1.8, INK, 0);
  ctx.beginPath();
  ctx.moveTo(6, -116);
  ctx.quadraticCurveTo(10, talking ? -112 : -114, 14, -116);
  ctx.lineWidth = 2;
  ctx.strokeStyle = INK;
  ctx.stroke();
}

function drawBram(ctx, t, talking) {
  // cane
  ctx.beginPath();
  ctx.moveTo(36, 0);
  ctx.lineTo(40, -92);
  ctx.lineWidth = 7;
  ctx.strokeStyle = INK;
  ctx.stroke();
  ctx.lineWidth = 4;
  ctx.strokeStyle = '#8a5530';
  ctx.stroke();
  legs(ctx, 0, '#3A4B6A', '#241a14', 10);
  // yellow oilskin coat
  ctx.beginPath();
  ctx.moveTo(-26, -110);
  ctx.lineTo(26, -110);
  ctx.quadraticCurveTo(44, -80, 40, -44);
  ctx.quadraticCurveTo(0, -34, -40, -44);
  ctx.quadraticCurveTo(-44, -80, -26, -110);
  ctx.closePath();
  inked(ctx, grad(ctx, -40, 0, 40, 0, [[0, '#F8D860'], [0.55, '#E8B923'], [1, '#C4920F']]), 2.8);
  ctx.strokeStyle = 'rgba(27,40,56,.55)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, -108);
  ctx.lineTo(0, -42);
  ctx.stroke();
  [-96, -76, -58].forEach((y) => circle(ctx, 8, y, 3, '#7a4a2a', 1.5));
  poly(ctx, [[-22, -110], [22, -110], [10, -98], [-10, -98]], '#2A8F96', 2.2);
  // arms: one on the cane, one holding a brass key
  ctx.beginPath();
  ctx.moveTo(24, -104);
  ctx.lineTo(38, -88);
  ctx.lineWidth = 12;
  ctx.strokeStyle = INK;
  ctx.stroke();
  ctx.lineWidth = 8;
  ctx.strokeStyle = '#E8B923';
  ctx.stroke();
  const gest = talking ? Math.sin(t * 7) * 5 : 0;
  ctx.beginPath();
  ctx.moveTo(-24, -104);
  ctx.lineTo(-38, -80 - gest);
  ctx.lineWidth = 12;
  ctx.strokeStyle = INK;
  ctx.stroke();
  ctx.lineWidth = 8;
  ctx.strokeStyle = '#E8B923';
  ctx.stroke();
  circle(ctx, -40, -76 - gest, 6, '#F2C9A0', 2);
  // head: sou'wester, white beard
  circle(ctx, 2, -122, 17, '#E9B58E', 2.6);
  ctx.beginPath();
  ctx.moveTo(-8, -118);
  ctx.quadraticCurveTo(-24, -86, 2, -76);
  ctx.quadraticCurveTo(28, -86, 14, -118);
  ctx.quadraticCurveTo(4, -108, -8, -118);
  inked(ctx, '#F7F3E8', 2.6);
  ctx.fillStyle = '#F7F3E8';
  ctx.beginPath();
  ctx.ellipse(8, -113, 9, 4, 0.1, 0, TAU);
  ctx.fill();
  ctx.stroke();
  ctx.strokeStyle = INK;
  ctx.beginPath();
  ctx.moveTo(-3, -128);
  ctx.lineTo(4, -130);
  ctx.moveTo(10, -130);
  ctx.lineTo(18, -128);
  ctx.lineWidth = 3;
  ctx.stroke();
  circle(ctx, 4, -123, 1.6, INK, 0);
  circle(ctx, 14, -123, 1.6, INK, 0);
  ctx.beginPath();
  ctx.ellipse(2, -134, 22, 12, 0, Math.PI, TAU);
  inked(ctx, '#E0A31C', 2.6);
  ctx.beginPath();
  ctx.ellipse(2, -134, 30, 5, 0, 0, TAU);
  inked(ctx, '#D79419', 2.6);
}

function drawMaren(ctx, t, talking) {
  // skirt and legs
  ctx.beginPath();
  ctx.moveTo(-18, -66);
  ctx.lineTo(18, -66);
  ctx.quadraticCurveTo(34, -30, 36, -8);
  ctx.quadraticCurveTo(0, 0, -36, -8);
  ctx.quadraticCurveTo(-34, -30, -18, -66);
  ctx.closePath();
  inked(ctx, '#3A2F5E', 2.8);
  rrect(ctx, -22, -8, 17, 9, 3, '#2a1d17', 2);
  rrect(ctx, 6, -8, 17, 9, 3, '#2a1d17', 2);
  // cream blouse and indigo apron
  ctx.beginPath();
  ctx.moveTo(-19, -108);
  ctx.lineTo(19, -108);
  ctx.quadraticCurveTo(24, -86, 22, -64);
  ctx.lineTo(-22, -64);
  ctx.quadraticCurveTo(-24, -86, -19, -108);
  inked(ctx, '#F1E3C0', 2.6);
  ctx.beginPath();
  ctx.moveTo(-14, -98);
  ctx.lineTo(14, -98);
  ctx.lineTo(24, -20);
  ctx.quadraticCurveTo(0, -10, -24, -20);
  ctx.closePath();
  inked(ctx, grad(ctx, -24, 0, 24, 0, [[0, '#4757B8'], [1, '#2B3883']]), 2.8);
  rrect(ctx, -10, -64, 20, 14, 3, '#C9D4FF', 2);
  // arms: chart roll under one, other gestures
  ctx.save();
  ctx.translate(-26, -66);
  ctx.rotate(-0.5);
  rrect(ctx, -6, -34, 14, 70, 6, '#F6EFE0', 2.5);
  ctx.fillStyle = '#C8432E';
  ctx.fillRect(-6, -8, 14, 5);
  ctx.restore();
  ctx.beginPath();
  ctx.moveTo(-18, -104);
  ctx.lineTo(-22, -74);
  ctx.lineWidth = 11;
  ctx.strokeStyle = INK;
  ctx.stroke();
  ctx.lineWidth = 7;
  ctx.strokeStyle = '#F1E3C0';
  ctx.stroke();
  const g = talking ? Math.sin(t * 7) * 8 : 0;
  ctx.beginPath();
  ctx.moveTo(18, -104);
  ctx.lineTo(34, -84 - g);
  ctx.lineWidth = 11;
  ctx.strokeStyle = INK;
  ctx.stroke();
  ctx.lineWidth = 7;
  ctx.strokeStyle = '#F1E3C0';
  ctx.stroke();
  circle(ctx, 36, -84 - g, 6, '#EBC09A', 2);
  // head with auburn bun and brass spectacles
  circle(ctx, -10, -146, 11, '#9A4424', 2.4);
  circle(ctx, 2, -124, 16, '#EBC09A', 2.6);
  ctx.beginPath();
  ctx.ellipse(0, -131, 17, 11, 0, Math.PI, TAU);
  inked(ctx, '#9A4424', 2.6);
  ctx.beginPath();
  ctx.moveTo(-10, -132);
  ctx.quadraticCurveTo(-18, -110, -12, -104);
  ctx.lineTo(-6, -112);
  ctx.fillStyle = '#9A4424';
  ctx.fill();
  [[-2, -124], [11, -124]].forEach(([sx, sy]) => {
    ctx.beginPath();
    ctx.arc(sx, sy, 6, 0, TAU);
    ctx.lineWidth = 2.6;
    ctx.strokeStyle = BRASS;
    ctx.stroke();
    circle(ctx, sx + 1, sy, 1.5, INK, 0);
  });
  ctx.beginPath();
  ctx.moveTo(4, -124);
  ctx.lineTo(5, -124);
  ctx.lineWidth = 2.5;
  ctx.strokeStyle = BRASS;
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(4, -113);
  ctx.quadraticCurveTo(8, talking ? -109 : -111, 12, -113);
  ctx.lineWidth = 2;
  ctx.strokeStyle = INK;
  ctx.stroke();
}

/** Bust portrait for the dialogue banner: bright backdrop, ink frame. */
export function paintPortrait(ctx, who, x, y, size, mood = 'neutral') {
  const bg = { clara: ['#A9D8F0', '#5DA9CF'], bram: ['#8FDAD0', '#2A9AA0'], maren: ['#FFC49A', '#E58A5E'] }[who];
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(x, y, size, size, 10);
  ctx.clip();
  ctx.fillStyle = grad(ctx, x, y, x, y + size, [[0, bg[0]], [1, bg[1]]]);
  ctx.fillRect(x, y, size, size);
  glow(ctx, x + size * 0.5, y + size * 0.4, size * 0.7, 'rgba(255,236,170,A)', 0.55);
  ctx.translate(x + size / 2, y + size * 1.02);
  ctx.scale(size / 120, size / 120);
  const smile = mood === 'warm' ? 5 : mood === 'wary' ? -2 : 1;
  if (who === 'clara') {
    ctx.beginPath();
    ctx.ellipse(0, -2, 52, 36, 0, Math.PI, TAU);
    inked(ctx, '#C8432E', 3);
    ctx.beginPath();
    ctx.ellipse(0, -64, 40, 44, 0, 0, TAU);
    inked(ctx, '#C8432E', 3);
    ctx.beginPath();
    ctx.ellipse(2, -60, 26, 30, 0, 0, TAU);
    inked(ctx, '#F2C9A0', 3);
    ctx.fillStyle = '#5a3a24';
    ctx.beginPath();
    ctx.ellipse(2, -76, 27, 12, 0, Math.PI, TAU);
    ctx.fill();
    circle(ctx, -8, -58, 3, INK, 0);
    circle(ctx, 14, -58, 3, INK, 0);
    ctx.beginPath();
    ctx.moveTo(-2, -44);
    ctx.quadraticCurveTo(5, -44 + smile, 12, -44);
    ctx.lineWidth = 2.6;
    ctx.strokeStyle = INK;
    ctx.stroke();
    glow(ctx, 50, -10, 40, 'rgba(255,214,100,A)', 0.7);
  } else if (who === 'bram') {
    ctx.beginPath();
    ctx.ellipse(0, -2, 56, 38, 0, Math.PI, TAU);
    inked(ctx, '#E8B923', 3);
    circle(ctx, 0, -62, 30, '#E9B58E', 3);
    ctx.beginPath();
    ctx.moveTo(-26, -56);
    ctx.quadraticCurveTo(-34, -6, 0, -4);
    ctx.quadraticCurveTo(34, -6, 26, -56);
    ctx.quadraticCurveTo(0, -38, -26, -56);
    inked(ctx, '#F7F3E8', 3);
    ctx.strokeStyle = INK;
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(-18, -74);
    ctx.lineTo(-4, -74);
    ctx.moveTo(6, -74);
    ctx.lineTo(20, -74);
    ctx.stroke();
    circle(ctx, -10, -66, 2.6, INK, 0);
    circle(ctx, 12, -66, 2.6, INK, 0);
    ctx.beginPath();
    ctx.moveTo(-3, -56);
    ctx.quadraticCurveTo(2, -52 + smile, 8, -56);
    ctx.lineWidth = 2.4;
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(0, -84, 38, 20, 0, Math.PI, TAU);
    inked(ctx, '#E0A31C', 3);
    ctx.beginPath();
    ctx.ellipse(0, -84, 50, 8, 0, 0, TAU);
    inked(ctx, '#D79419', 3);
  } else {
    ctx.beginPath();
    ctx.ellipse(0, -2, 50, 36, 0, Math.PI, TAU);
    inked(ctx, '#2F3E8C', 3);
    ctx.beginPath();
    ctx.ellipse(0, -6, 30, 26, 0, Math.PI, TAU);
    inked(ctx, '#F1E3C0', 3);
    circle(ctx, -22, -104, 17, '#9A4424', 3);
    circle(ctx, 0, -62, 29, '#EBC09A', 3);
    ctx.beginPath();
    ctx.ellipse(0, -74, 30, 18, 0, Math.PI, TAU);
    inked(ctx, '#9A4424', 3);
    [[-11, -62], [13, -62]].forEach(([sx, sy]) => {
      ctx.beginPath();
      ctx.arc(sx, sy, 10, 0, TAU);
      ctx.lineWidth = 3.4;
      ctx.strokeStyle = BRASS;
      ctx.stroke();
      circle(ctx, sx, sy, 2.4, INK, 0);
    });
    ctx.beginPath();
    ctx.moveTo(-4, -62);
    ctx.lineTo(6, -62);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-6, -42);
    ctx.quadraticCurveTo(1, -42 + smile, 8, -42);
    ctx.lineWidth = 2.6;
    ctx.strokeStyle = INK;
    ctx.stroke();
  }
  ctx.restore();
  ctx.beginPath();
  ctx.roundRect(x, y, size, size, 10);
  ctx.lineWidth = 3;
  ctx.strokeStyle = INK;
  ctx.stroke();
}

// ---------- scene dispatcher, cues, cursor, sparks ----------
export function paintSceneBackground(ctx, state, t) {
  if (state.scene === 'pier') paintHarbourPier(ctx, state, t);
  else if (state.scene === 'loft') paintChartLoft(ctx, state, t);
  else if (state.scene === 'belfry') paintBellTower(ctx, state, t);
  else paintHarbourFinale(ctx, state, t);
}

/** Glowing brass corner brackets mark what can be clicked; the hovered hotspot gets a full outline. */
export function paintHotspotCue(ctx, hs, t, hovered) {
  const [x, y, w, h] = hs.rect;
  const pulse = 0.7 + 0.3 * Math.sin(t * 3 + x * 0.01);
  const L = Math.min(22, w * 0.3, h * 0.3);
  ctx.save();
  ctx.lineCap = 'round';
  ctx.shadowColor = '#FFC247';
  ctx.shadowBlur = hovered ? 18 : 9;
  const corners = [[x, y, 1, 1], [x + w, y, -1, 1], [x, y + h, 1, -1], [x + w, y + h, -1, -1]];
  [[INK, hovered ? 8 : 6], ['#FFD25E', hovered ? 4.5 : 3.2]].forEach(([c, lw]) => {
    ctx.strokeStyle = c;
    ctx.lineWidth = lw;
    ctx.globalAlpha = c === INK ? 0.7 : pulse;
    corners.forEach(([cx, cy, dx, dy]) => {
      ctx.beginPath();
      ctx.moveTo(cx + dx * L, cy);
      ctx.lineTo(cx, cy);
      ctx.lineTo(cx, cy + dy * L);
      ctx.stroke();
    });
  });
  if (hovered) {
    ctx.globalAlpha = 0.9;
    ctx.shadowBlur = 0;
    ctx.strokeStyle = 'rgba(255,230,140,.9)';
    ctx.lineWidth = 2;
    ctx.setLineDash([8, 6]);
    ctx.strokeRect(x, y, w, h);
    ctx.fillStyle = 'rgba(255,230,140,.12)';
    ctx.fillRect(x, y, w, h);
  }
  ctx.restore();
}

const VERB_COLOR = { look: '#1F7C84', use: '#B8381F', talk: '#3342A0' };

/** Brass-and-ink pointer with a verb pill: "[USE] Rusted Sluice Crank". */
export function paintCustomCursor(ctx, x, y, verb, label, t = 0) {
  if (label) {
    ctx.font = `bold 18px ${FONT}`;
    const tag = `[${verb.toUpperCase()}]`;
    const tw = ctx.measureText(`${tag} `).width;
    const lw = ctx.measureText(label).width;
    const pw = tw + lw + 26;
    let px = x + 26;
    if (px + pw > W - 8) px = x - pw - 10;
    const py = Math.min(Math.max(y + 8, 8), 590);
    ctx.save();
    ctx.shadowColor = 'rgba(27,40,56,.35)';
    ctx.shadowBlur = 8;
    ctx.shadowOffsetY = 3;
    rrect(ctx, px, py, pw, 34, 17, '#F6EFE0', 2.5);
    ctx.restore();
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = VERB_COLOR[verb];
    ctx.fillText(tag, px + 13, py + 18);
    ctx.fillStyle = INK;
    ctx.fillText(label, px + 13 + tw, py + 18);
  }
  ctx.save();
  ctx.translate(x, y);
  ctx.shadowColor = '#FFC247';
  ctx.shadowBlur = 8 + 3 * Math.sin(t * 5);
  poly(ctx, [[0, 0], [0, 25], [6.5, 19], [11, 30], [16, 27.5], [11.5, 17.5], [20, 17]], '#FFD25E', 2.5);
  ctx.restore();
}

export function paintSparks(ctx, fx) {
  fx.forEach((p) => {
    const a = Math.max(0, p.life / p.max);
    ctx.fillStyle = `rgba(255,${200 + Math.floor(55 * a)},${100 + Math.floor(80 * (1 - a))},${a})`;
    ctx.beginPath();
    ctx.moveTo(p.x, p.y - p.r * 2);
    ctx.lineTo(p.x + p.r * 0.6, p.y);
    ctx.lineTo(p.x, p.y + p.r * 2);
    ctx.lineTo(p.x - p.r * 0.6, p.y);
    ctx.fill();
    glow(ctx, p.x, p.y, 12, 'rgba(255,220,110,A)', 0.5 * a);
  });
}

export { HOTSPOTS, CHIME_ORDER };
