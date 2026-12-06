// ui.js: Editorial parchment HUD, dialogue banner, illustrated inventory strip,
// non-blocking story deduction strip, custom verb cursor, and finale case chronicle.
import { STAGE_W, STAGE_H, UI_TOP, SCENES, ITEMS, STORY_PUZZLES } from './worldData.js';
import { INK, FONT, SERIF, paintPortrait, paintCustomCursor } from './painter.js';
import { evaluateNpcAttitude, formatMemoryRecap } from './npcMemory.js';
import { currentGoal } from './puzzles.js';

const PARCHMENT = '#F6EFE0';
const PARCHMENT_DEEP = '#EAE0C8';
const VERMILION = '#C8432E';
const BRASS = '#C9922B';
const BRASS_BRIGHT = '#F0C05A';
const TEAL = '#1F7C84';
const INDIGO = '#2F3E8C';

const SPEAKER_META = {
  clara: { name: 'CLARA VANE', role: 'CLOCKMAKER', accent: VERMILION },
  bram: { name: 'OLD BRAM', role: 'BELL-KEEPER', accent: TEAL },
  maren: { name: 'MAREN', role: 'CHART-MENDER', accent: INDIGO },
};

const ITEM_ORDER = ['almanac', 'fork', 'tallow', 'pin'];

export const UI_LAYOUT = {
  verbs: [
    { id: 'look', key: '1', label: 'LOOK', x: 20, y: UI_TOP + 14, w: 96, h: 56, color: TEAL },
    { id: 'use', key: '2', label: 'USE', x: 124, y: UI_TOP + 14, w: 92, h: 56, color: VERMILION },
    { id: 'talk', key: '3', label: 'TALK', x: 224, y: UI_TOP + 14, w: 96, h: 56, color: INDIGO },
    { id: 'journal', key: 'J', label: 'JOURNAL', x: 328, y: UI_TOP + 14, w: 128, h: 56, color: BRASS },
  ],
  invSlots: [0, 1, 2, 3].map((i) => ({
    index: i,
    x: 478 + i * 196,
    y: UI_TOP + 12,
    w: 186,
    h: 60,
  })),
  dialogue: { x: 36, y: 498, w: 1208, h: 126 },
  choiceRect: (idx, total) => {
    const h = 44;
    const gap = 8;
    const baseY = 490 - total * (h + gap);
    return { x: 164, y: baseY + idx * (h + gap), w: 952, h };
  },
  journal: { x: 140, y: 66, w: 1000, h: 146 },
  journalClose: { x: 1094, y: 76, w: 34, h: 34 },
  playAgain: { x: 56, y: 470, w: 224, h: 48 },
};

export function pointInRect(px, py, r) {
  return px >= r.x && px <= r.x + r.w && py >= r.y && py <= r.y + r.h;
}

function drawCard(ctx, x, y, w, h, radius = 10, fill = PARCHMENT, stroke = INK, lw = 2.5, shadow = true) {
  ctx.save();
  if (shadow) {
    ctx.shadowColor = 'rgba(27,40,56,0.28)';
    ctx.shadowBlur = 12;
    ctx.shadowOffsetY = 4;
  }
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, radius);
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.restore();
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, radius);
  ctx.lineWidth = lw;
  ctx.strokeStyle = stroke;
  ctx.stroke();
}

function drawRivets(ctx, x, y, w, h, inset = 10) {
  const pts = [
    [x + inset, y + inset],
    [x + w - inset, y + inset],
    [x + inset, y + h - inset],
    [x + w - inset, y + h - inset],
  ];
  ctx.save();
  for (const [rx, ry] of pts) {
    ctx.beginPath();
    ctx.arc(rx, ry, 3.2, 0, Math.PI * 2);
    ctx.fillStyle = BRASS;
    ctx.fill();
    ctx.lineWidth = 1.2;
    ctx.strokeStyle = INK;
    ctx.stroke();
  }
  ctx.restore();
}

function wrapText(ctx, text, maxWidth) {
  const words = String(text).split(/\s+/);
  const lines = [];
  let line = '';
  for (const word of words) {
    const test = line ? `${line} ${word}` : word;
    if (ctx.measureText(test).width > maxWidth && line) {
      lines.push(line);
      line = word;
    } else {
      line = test;
    }
  }
  if (line) lines.push(line);
  return lines;
}

/** Crisp hand-drawn item icons for the bottom inventory strip. */
function drawItemIcon(ctx, itemId, cx, cy, r = 20) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  if (itemId === 'almanac') {
    // Bound brass-clasped tide almanac
    ctx.fillStyle = '#B8381F';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.roundRect(-14, -17, 28, 34, 4);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#F6EFE0';
    ctx.fillRect(-10, -13, 20, 26);
    ctx.strokeStyle = BRASS;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-7, -5);
    ctx.lineTo(7, -5);
    ctx.moveTo(-7, 1);
    ctx.lineTo(7, 1);
    ctx.moveTo(-7, 7);
    ctx.lineTo(4, 7);
    ctx.stroke();
    // Brass clasp
    ctx.fillStyle = BRASS_BRIGHT;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.6;
    ctx.fillRect(10, -4, 6, 8);
    ctx.strokeRect(10, -4, 6, 8);
  } else if (itemId === 'fork') {
    // Brass tuning fork
    ctx.strokeStyle = INK;
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(-7, -16);
    ctx.lineTo(-7, -2);
    ctx.quadraticCurveTo(-7, 6, 0, 6);
    ctx.quadraticCurveTo(7, 6, 7, -2);
    ctx.lineTo(7, -16);
    ctx.moveTo(0, 6);
    ctx.lineTo(0, 17);
    ctx.stroke();
    ctx.strokeStyle = BRASS_BRIGHT;
    ctx.lineWidth = 3;
    ctx.stroke();
    // Tiny chime arcs
    ctx.strokeStyle = TEAL;
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.arc(-13, -10, 4, Math.PI * 0.7, Math.PI * 1.3);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(13, -10, 4, -Math.PI * 0.3, Math.PI * 0.3);
    ctx.stroke();
  } else if (itemId === 'tallow') {
    // Whale-tallow oil tin with brass spout
    ctx.fillStyle = '#D99B2A';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.roundRect(-14, -8, 28, 24, 5);
    ctx.fill();
    ctx.stroke();
    // Cream label band
    ctx.fillStyle = '#F6EFE0';
    ctx.fillRect(-11, -1, 22, 11);
    ctx.strokeStyle = TEAL;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-7, 4);
    ctx.quadraticCurveTo(-2, 1, 2, 4);
    ctx.quadraticCurveTo(6, 7, 8, 4);
    ctx.stroke();
    // Cap + spout
    ctx.fillStyle = '#8C5B20';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(-6, -15, 12, 8, 2);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(4, -13);
    ctx.lineTo(14, -18);
    ctx.stroke();
  } else if (itemId === 'pin') {
    // Brass clapper pin with ring head
    ctx.rotate(-0.45);
    ctx.fillStyle = BRASS_BRIGHT;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.roundRect(-4.5, -6, 9, 24, 3);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(0, -11, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = PARCHMENT;
    ctx.beginPath();
    ctx.arc(0, -11, 3.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }
  ctx.restore();
}

/** Compact top editorial bar: Scene badge (left) and Goal pill (right). */
export function renderTopHud(ctx, state) {
  if (state.scene === 'finale') return;
  const sc = SCENES[state.scene];

  // Top-left scene pill
  ctx.save();
  ctx.font = `bold 15px ${FONT}`;
  const actText = sc.act;
  ctx.font = `bold 18px ${SERIF}`;
  const titleText = sc.title;
  const leftW = Math.max(256, ctx.measureText(titleText).width + 114);
  drawCard(ctx, 18, 14, leftW, 40, 10, PARCHMENT, INK, 2.5);
  // Vermilion act tag
  ctx.beginPath();
  ctx.roundRect(24, 20, 68, 28, 6);
  ctx.fillStyle = VERMILION;
  ctx.fill();
  ctx.font = `bold 14px ${FONT}`;
  ctx.fillStyle = PARCHMENT;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(actText, 58, 34);
  // Scene title
  ctx.font = `bold 18px ${SERIF}`;
  ctx.fillStyle = INK;
  ctx.textAlign = 'left';
  ctx.fillText(titleText, 104, 35);

  // Top-right current objective pill
  const goal = currentGoal(state);
  ctx.font = `bold 16px ${FONT}`;
  const goalW = Math.min(540, Math.max(280, ctx.measureText(goal).width + 116));
  const gx = STAGE_W - goalW - 18;
  drawCard(ctx, gx, 14, goalW, 40, 10, PARCHMENT, INK, 2.5);
  ctx.beginPath();
  ctx.roundRect(gx + 6, 20, 72, 28, 6);
  ctx.fillStyle = BRASS;
  ctx.fill();
  ctx.font = `bold 13px ${FONT}`;
  ctx.fillStyle = PARCHMENT;
  ctx.textAlign = 'center';
  ctx.fillText('LEAD', gx + 42, 34);
  ctx.font = `bold 16px ${FONT}`;
  ctx.fillStyle = INK;
  ctx.textAlign = 'left';
  ctx.fillText(goal, gx + 90, 35);

  // Toast notification (item gained / lever pulled)
  if (state.toast && state.time < state.toast.until) {
    const txt = state.toast.text;
    ctx.font = `bold 18px ${FONT}`;
    const tw = Math.max(220, ctx.measureText(txt).width + 44);
    const tx = (STAGE_W - tw) / 2;
    drawCard(ctx, tx, 14, tw, 40, 20, BRASS_BRIGHT, INK, 2.5);
    ctx.fillStyle = INK;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(txt, STAGE_W / 2, 35);
  }
  ctx.restore();
}

/** Warm parchment dialogue banner with NPC portrait, bold >=20px copy, and optional branching choices. */
export function renderDialogueBanner(ctx, state, hoverPoint = null) {
  const dlg = state.dialogue;
  if (!dlg || !dlg.lines || dlg.lines.length === 0) return;
  const line = dlg.lines[Math.min(dlg.idx, dlg.lines.length - 1)];
  const meta = SPEAKER_META[line.who] ?? SPEAKER_META.clara;
  const { x, y, w, h } = UI_LAYOUT.dialogue;

  ctx.save();
  // Branching choice cards floating cleanly above the banner (no dark modal backdrop!)
  const showChoices = dlg.choices && dlg.idx >= dlg.lines.length - 1;
  if (showChoices) {
    dlg.choices.forEach((choice, idx) => {
      const r = UI_LAYOUT.choiceRect(idx, dlg.choices.length);
      const hovered = hoverPoint && pointInRect(hoverPoint.x, hoverPoint.y, r);
      drawCard(ctx, r.x, r.y, r.w, r.h, 10, hovered ? '#FFF7E4' : PARCHMENT, hovered ? VERMILION : INK, hovered ? 3 : 2.5);
      // Number pill
      ctx.beginPath();
      ctx.roundRect(r.x + 10, r.y + 8, 28, 28, 6);
      ctx.fillStyle = hovered ? VERMILION : BRASS;
      ctx.fill();
      ctx.font = `bold 16px ${FONT}`;
      ctx.fillStyle = PARCHMENT;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(String(idx + 1), r.x + 24, r.y + 23);
      // Choice text
      ctx.font = `bold 19px ${SERIF}`;
      ctx.fillStyle = INK;
      ctx.textAlign = 'left';
      ctx.fillText(choice.label, r.x + 50, r.y + 23);
    });
  }

  // Main parchment card
  drawCard(ctx, x, y, w, h, 12, PARCHMENT, INK, 2.8);
  drawRivets(ctx, x, y, w, h, 9);

  // Subtle brass accent bar along top edge inside frame
  ctx.fillStyle = meta.accent;
  ctx.fillRect(x + 128, y + 8, w - 146, 4);

  // Portrait on left
  const mood = line.who === 'clara' ? 'warm' : evaluateNpcAttitude(state, line.who);
  paintPortrait(ctx, line.who, x + 16, y + 13, 100, mood);

  // Speaker header (>= 18px)
  ctx.font = `bold 19px ${FONT}`;
  ctx.fillStyle = meta.accent;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  ctx.fillText(meta.name, x + 132, y + 18);
  const nameW = ctx.measureText(meta.name).width;
  ctx.font = `bold 15px ${FONT}`;
  ctx.fillStyle = '#5D6B7A';
  ctx.fillText(`·  ${meta.role}`, x + 144 + nameW, y + 21);

  // Memory badge for NPCs who remember Clara's deeds
  if (line.who === 'bram' || line.who === 'maren') {
    const badge = mood === 'warm' ? 'REMEMBERS KINDLY' : mood === 'wary' ? 'WARY MEMORY' : 'LISTENING';
    ctx.font = `bold 13px ${FONT}`;
    const bw = ctx.measureText(badge).width + 20;
    const bx = x + w - bw - 18;
    ctx.beginPath();
    ctx.roundRect(bx, y + 16, bw, 24, 12);
    ctx.fillStyle = mood === 'warm' ? '#DCEFE4' : mood === 'wary' ? '#F6DDD7' : PARCHMENT_DEEP;
    ctx.fill();
    ctx.lineWidth = 1.6;
    ctx.strokeStyle = INK;
    ctx.stroke();
    ctx.fillStyle = INK;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(badge, bx + bw / 2, y + 28);
  }

  // Dialogue body (>= 20px, high contrast)
  ctx.font = `bold 21px ${SERIF}`;
  ctx.fillStyle = INK;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  const lines = wrapText(ctx, line.text, w - 160);
  lines.slice(0, 3).forEach((l, i) => {
    ctx.fillText(l, x + 132, y + 46 + i * 26);
  });

  // Continue cue at bottom-right
  if (!showChoices) {
    const more = dlg.idx < dlg.lines.length - 1;
    const hint = more ? 'NEXT  ▸' : 'CONTINUE  ▸';
    ctx.font = `bold 15px ${FONT}`;
    ctx.fillStyle = VERMILION;
    ctx.textAlign = 'right';
    ctx.textBaseline = 'bottom';
    ctx.fillText(hint, x + w - 20, y + h - 10);
  }
  ctx.restore();
}

/** Bottom verb bar + illustrated inventory strip (y = UI_TOP..720). */
export function renderInventoryStrip(ctx, state, hoverPoint = null) {
  if (state.scene === 'finale') return;
  ctx.save();
  // Warm parchment bar with crisp ink top rule
  ctx.fillStyle = PARCHMENT;
  ctx.fillRect(0, UI_TOP, STAGE_W, STAGE_H - UI_TOP);
  ctx.fillStyle = BRASS;
  ctx.fillRect(0, UI_TOP, STAGE_W, 4);
  ctx.strokeStyle = INK;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(0, UI_TOP);
  ctx.lineTo(STAGE_W, UI_TOP);
  ctx.stroke();

  // Verb buttons on left
  for (const v of UI_LAYOUT.verbs) {
    const active = v.id === 'journal' ? state.journalOpen : (!state.journalOpen && state.verb === v.id);
    const hovered = hoverPoint && pointInRect(hoverPoint.x, hoverPoint.y, v);
    const fill = active ? v.color : hovered ? '#FFF7E4' : PARCHMENT_DEEP;
    drawCard(ctx, v.x, v.y, v.w, v.h, 9, fill, INK, active ? 3 : 2.5, false);

    // Key badge
    ctx.font = `bold 12px ${FONT}`;
    ctx.fillStyle = active ? 'rgba(246,239,224,0.85)' : '#5A6775';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    ctx.fillText(`[${v.key}]`, v.x + v.w / 2, v.y + 7);

    // Verb label
    ctx.font = `bold 17px ${FONT}`;
    ctx.fillStyle = active ? PARCHMENT : INK;
    ctx.textBaseline = 'bottom';
    ctx.fillText(v.label, v.x + v.w / 2, v.y + v.h - 9);
  }

  // Divider between verbs and inventory
  ctx.strokeStyle = 'rgba(27,40,56,0.28)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(466, UI_TOP + 14);
  ctx.lineTo(466, STAGE_H - 14);
  ctx.stroke();

  // Inventory slots (4 illustrated slots)
  UI_LAYOUT.invSlots.forEach((slot, idx) => {
    const itemId = state.inventory[idx];
    const hovered = hoverPoint && pointInRect(hoverPoint.x, hoverPoint.y, slot);
    const selected = itemId && state.selected === itemId;
    const fill = selected ? '#FFE7B0' : itemId ? (hovered ? '#FFF9EB' : '#FBF6EA') : '#EFE6D2';
    const border = selected ? VERMILION : INK;
    drawCard(ctx, slot.x, slot.y, slot.w, slot.h, 9, fill, border, selected ? 3.2 : 2.2, false);

    if (itemId && ITEMS[itemId]) {
      const item = ITEMS[itemId];
      // Icon medallion
      ctx.beginPath();
      ctx.arc(slot.x + 28, slot.y + slot.h / 2, 22, 0, Math.PI * 2);
      ctx.fillStyle = selected ? '#FFF8E2' : PARCHMENT_DEEP;
      ctx.fill();
      ctx.lineWidth = 1.8;
      ctx.strokeStyle = INK;
      ctx.stroke();
      drawItemIcon(ctx, itemId, slot.x + 28, slot.y + slot.h / 2, 18);

      // Item label (>= 15px bold)
      ctx.font = `bold 16px ${FONT}`;
      ctx.fillStyle = INK;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText(item.short, slot.x + 56, slot.y + (selected ? 22 : slot.h / 2));
      if (selected) {
        ctx.font = `bold 12px ${FONT}`;
        ctx.fillStyle = VERMILION;
        ctx.fillText('EQUIPPED', slot.x + 56, slot.y + 42);
      }
    } else {
      ctx.font = `bold 14px ${FONT}`;
      ctx.fillStyle = 'rgba(27,40,56,0.35)';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('— EMPTY SLOT —', slot.x + slot.w / 2, slot.y + slot.h / 2);
    }
  });
  ctx.restore();
}

/** Non-blocking compact Story Deduction Strip at upper center (NEVER dims or hides the scene). */
export function renderDeductionJournal(ctx, state, hoverPoint = null) {
  if (!state.journalOpen || state.scene === 'finale') return;
  const { x, y, w, h } = UI_LAYOUT.journal;
  const f = state.flags;

  ctx.save();
  drawCard(ctx, x, y, w, h, 12, PARCHMENT, INK, 2.8);
  drawRivets(ctx, x, y, w, h, 9);

  // Header
  ctx.font = `bold 16px ${FONT}`;
  ctx.fillStyle = VERMILION;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  ctx.fillText('STORY DEDUCTION LEDGER', x + 22, y + 12);

  // Close pill
  const cr = UI_LAYOUT.journalClose;
  const closeHover = hoverPoint && pointInRect(hoverPoint.x, hoverPoint.y, cr);
  drawCard(ctx, cr.x, cr.y, cr.w, cr.h, 8, closeHover ? VERMILION : PARCHMENT_DEEP, INK, 2, false);
  ctx.font = `bold 18px ${FONT}`;
  ctx.fillStyle = closeHover ? PARCHMENT : INK;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('×', cr.x + cr.w / 2, cr.y + cr.h / 2 + 1);

  // 3 linked clue boxes: Tide Almanac -> Sea Chart -> Chime Order III-I-II
  const cards = [
    {
      title: '1. TIDE ALMANAC',
      done: !!f.almanacRead,
      text: f.almanacRead ? 'Low-tide harmonic: III, I, II' : 'Inspect the Almanac Post on the pier.',
    },
    {
      title: '2. SEA CHART',
      done: !!f.chartSeen,
      text: f.chartSeen ? "Maren's chart inks: III, I, II" : "Check Maren's drafting table chart.",
    },
    {
      title: '3. CHIME DEDUCTION',
      done: !!(f.deduced || (f.almanacRead && f.chartSeen)),
      text: (f.deduced || (f.almanacRead && f.chartSeen)) ? 'LEVER ORDER: III  —  I  —  II' : 'Link both clues to confirm order.',
      highlight: true,
    },
  ];

  const cardW = 286;
  const cardH = 74;
  const startX = x + 22;
  const cardY = y + 38;
  cards.forEach((c, i) => {
    const cx = startX + i * (cardW + 49);
    const fill = c.done ? (c.highlight ? '#FFE7B0' : '#E7F3EC') : PARCHMENT_DEEP;
    const stroke = c.done && c.highlight ? VERMILION : INK;
    drawCard(ctx, cx, cardY, cardW, cardH, 8, fill, stroke, c.done ? 2.4 : 1.8, false);

    ctx.font = `bold 14px ${FONT}`;
    ctx.fillStyle = c.done ? (c.highlight ? VERMILION : TEAL) : '#606D7A';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillText(c.done ? `✓ ${c.title}` : c.title, cx + 12, cardY + 10);

    ctx.font = `bold 16px ${SERIF}`;
    ctx.fillStyle = INK;
    ctx.fillText(c.text, cx + 12, cardY + 36);

    // Connecting brass arrow to next card
    if (i < 2) {
      const ax = cx + cardW + 8;
      const ay = cardY + cardH / 2;
      ctx.strokeStyle = c.done ? VERMILION : '#8D806A';
      ctx.lineWidth = 3.2;
      ctx.beginPath();
      ctx.moveTo(ax, ay);
      ctx.lineTo(ax + 30, ay);
      ctx.lineTo(ax + 22, ay - 7);
      ctx.moveTo(ax + 30, ay);
      ctx.lineTo(ax + 22, ay + 7);
      ctx.stroke();
    }
  });

  // Compact footer showing remembered NPC states
  const bramNote = f.crankOiled ? 'Bram: crank oiled' : f.toldPawn ? 'Bram: told about pawned pin' : 'Bram: waiting by pier';
  const marenNote = state.memory.maren.tone
    ? `Maren: remembers you were ${state.memory.maren.tone}`
    : 'Maren: in the Chart-Mender\'s Loft';
  ctx.font = `bold 14px ${FONT}`;
  ctx.fillStyle = '#4A5766';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'bottom';
  ctx.fillText(`MEMORY LOG:   ${bramNote}   ·   ${marenNote}`, x + 22, y + h - 10);
  ctx.restore();
}

/** Custom brass cursor + verb pill. */
export function renderVerbCursor(ctx, x, y, verb, label, t = 0) {
  paintCustomCursor(ctx, x, y, verb, label, t);
}

/** Non-modal editorial Case Chronicle for Act IV: Safe Harbour (leaves steamer & ringing tower clearly visible). */
export function renderFinaleChronicle(ctx, state, hoverPoint = null) {
  if (state.scene !== 'finale') return;
  const x = 32;
  const y = 24;
  const w = 590;
  const h = 514;

  ctx.save();
  drawCard(ctx, x, y, w, h, 14, PARCHMENT, INK, 3);
  drawRivets(ctx, x, y, w, h, 11);

  // Header ribbon
  ctx.beginPath();
  ctx.roundRect(x + 22, y + 18, 224, 28, 6);
  ctx.fillStyle = VERMILION;
  ctx.fill();
  ctx.font = `bold 14px ${FONT}`;
  ctx.fillStyle = PARCHMENT;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('ACT IV  ·  SAFE HARBOUR', x + 134, y + 32);

  // Title
  ctx.font = `bold 25px ${SERIF}`;
  ctx.fillStyle = INK;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  ctx.fillText('BRASS TIDE — CASE CHRONICLE', x + 22, y + 56);

  ctx.font = `bold 15px ${FONT}`;
  ctx.fillStyle = TEAL;
  ctx.fillText("The packet steamer cleared the shoals on the bell's third chime.", x + 22, y + 90);

  // Divider
  ctx.strokeStyle = BRASS;
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(x + 22, y + 118);
  ctx.lineTo(x + w - 22, y + 118);
  ctx.stroke();

  // 3 Story Puzzles Solved
  ctx.font = `bold 14px ${FONT}`;
  ctx.fillStyle = VERMILION;
  ctx.fillText('3 STORY PUZZLES SOLVED', x + 22, y + 128);

  STORY_PUZZLES.forEach((p, idx) => {
    const py = y + 152 + idx * 46;
    const solved = !!state.flags[p.flag];
    // Brass checkmark badge
    ctx.beginPath();
    ctx.arc(x + 34, py + 15, 11, 0, Math.PI * 2);
    ctx.fillStyle = solved ? TEAL : BRASS;
    ctx.fill();
    ctx.lineWidth = 1.8;
    ctx.strokeStyle = INK;
    ctx.stroke();
    ctx.font = `bold 14px ${FONT}`;
    ctx.fillStyle = PARCHMENT;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('✓', x + 34, py + 16);

    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.font = `bold 17px ${SERIF}`;
    ctx.fillStyle = INK;
    ctx.fillText(p.title, x + 54, py + 2);
    ctx.font = `15px ${FONT}`;
    ctx.fillStyle = '#3E4C5C';
    ctx.fillText(p.detail, x + 54, py + 23);
  });

  // NPC Memory Quotes
  ctx.strokeStyle = 'rgba(27,40,56,0.22)';
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.moveTo(x + 22, y + 296);
  ctx.lineTo(x + w - 22, y + 296);
  ctx.stroke();

  const quotes = [
    { who: 'bram', name: 'OLD BRAM', text: formatMemoryRecap(state, 'bram') },
    { who: 'maren', name: 'MAREN', text: formatMemoryRecap(state, 'maren') },
  ];
  quotes.forEach((q, idx) => {
    const qy = y + 310 + idx * 66;
    const mood = evaluateNpcAttitude(state, q.who);
    paintPortrait(ctx, q.who, x + 22, qy, 50, mood);
    ctx.font = `bold 13px ${FONT}`;
    ctx.fillStyle = SPEAKER_META[q.who].accent;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillText(q.name, x + 84, qy);
    ctx.font = `italic 15px ${SERIF}`;
    ctx.fillStyle = INK;
    const qlines = wrapText(ctx, q.text, w - 108);
    qlines.slice(0, 2).forEach((l, li) => ctx.fillText(l, x + 84, qy + 18 + li * 18));
  });

  // Play Again button
  const btn = UI_LAYOUT.playAgain;
  const hovered = hoverPoint && pointInRect(hoverPoint.x, hoverPoint.y, btn);
  drawCard(ctx, btn.x, btn.y, btn.w, btn.h, 10, hovered ? '#DF533C' : VERMILION, INK, 2.8);
  ctx.font = `bold 19px ${FONT}`;
  ctx.fillStyle = PARCHMENT;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('PLAY AGAIN  ↻', btn.x + btn.w / 2, btn.y + btn.h / 2 + 1);

  ctx.font = `bold 14px ${FONT}`;
  ctx.fillStyle = '#4A5766';
  ctx.textAlign = 'left';
  ctx.fillText('Press Enter or click to sail again', btn.x + btn.w + 18, btn.y + btn.h / 2 + 1);
  ctx.restore();
}
