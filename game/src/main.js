// main.js: Game loop, input routing, walking, hotspot execution, sparks, and audio cues for BRASS TIDE.
import { createGameState, setCurrentScene, selectInventoryItem } from './state.js';
import { STAGE_W, STAGE_H, UI_TOP, SCENES, ITEMS, HOTSPOTS } from './worldData.js';
import { getNpcDialogue } from './npcMemory.js';
import { inspectHotspot, useHotspot, useItemOnHotspot } from './puzzles.js';
import { initAudio, playFootstep, playDialogueTick, playBrassChime, playPuzzleSolved } from './audio.js';
import { paintSceneBackground, paintCharacterSilhouette, paintHotspotCue, paintSparks } from './painter.js';
import {
  renderTopHud,
  renderDialogueBanner,
  renderInventoryStrip,
  renderVerbCursor,
  renderDeductionJournal,
  renderFinaleChronicle,
  UI_LAYOUT,
  pointInRect,
} from './ui.js';

const WALK_SPEED = 310;
const NPC_POS = {
  pier: [{ who: 'bram', x: 720, y: 482, facing: -1 }],
  loft: [{ who: 'maren', x: 570, y: 485, facing: -1 }],
};

let runtime = null;

function clamp(v, lo, hi) {
  return Math.max(lo, Math.min(hi, v));
}

function sceneHotspots(sceneId) {
  return HOTSPOTS.filter((h) => h.scene === sceneId);
}

function hotspotAt(sceneId, x, y) {
  const list = sceneHotspots(sceneId);
  for (let i = list.length - 1; i >= 0; i--) {
    const [rx, ry, rw, rh] = list[i].rect;
    if (x >= rx && x <= rx + rw && y >= ry && y <= ry + rh) return list[i];
  }
  return null;
}

function spawnSparks(state, x, y, count = 26) {
  for (let i = 0; i < count; i++) {
    const ang = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.4;
    const spd = 65 + Math.random() * 170;
    const max = 0.55 + Math.random() * 0.65;
    state.fx.push({
      x: x + (Math.random() - 0.5) * 24,
      y: y + (Math.random() - 0.5) * 24,
      vx: Math.cos(ang) * spd,
      vy: Math.sin(ang) * spd - 45,
      r: 3 + Math.random() * 4.5,
      life: max,
      max,
    });
  }
}

function showDialogue(state, lines, choices = null, onDone = null) {
  if (!lines || lines.length === 0) return;
  state.dialogue = { lines, idx: 0, choices, onDone };
  playDialogueTick();
}

function applyActionResult(state, hs, res) {
  if (!res) return;
  if (res.toast) state.toast = { text: res.toast, until: state.time + 3.2 };
  if (res.sparks && hs) {
    const [rx, ry, rw, rh] = hs.rect;
    spawnSparks(state, rx + rw / 2, ry + rh / 2, 28);
  }
  if (res.sfx === 'chime') playBrassChime(hs && hs.lever ? 0.8 + hs.lever * 0.18 : 1);
  else if (res.sfx === 'solved') playPuzzleSolved();

  if (res.goto) {
    state.dialogue = null;
    state.selected = null;
    setCurrentScene(state, res.goto.scene, res.goto.spawn);
    playFootstep();
    return;
  }
  if (res.say && res.say.length > 0) {
    showDialogue(state, res.say);
  }
}

function executePending(state) {
  const job = state.pending;
  if (!job) return;
  state.pending = null;
  const { hotspot: hs, verb, item } = job;
  // Face the hotspot center
  const cx = hs.rect[0] + hs.rect[2] / 2;
  if (Math.abs(cx - state.clara.x) > 8) state.clara.facing = cx >= state.clara.x ? 1 : -1;

  if (item) {
    const res = useItemOnHotspot(state, hs, item);
    state.selected = null;
    applyActionResult(state, hs, res);
    return;
  }
  if (hs.npc && (verb === 'talk' || verb === 'use')) {
    const dlg = getNpcDialogue(state, hs.npc, 'talk');
    showDialogue(state, dlg.lines, dlg.choices);
    return;
  }
  if (verb === 'look') {
    applyActionResult(state, hs, inspectHotspot(state, hs));
    return;
  }
  applyActionResult(state, hs, useHotspot(state, hs));
}

function advanceDialogue(state) {
  const dlg = state.dialogue;
  if (!dlg) return;
  const atLast = dlg.idx >= dlg.lines.length - 1;
  if (atLast && dlg.choices && dlg.choices.length > 0) return; // Wait for explicit choice
  if (!atLast) {
    dlg.idx += 1;
    playDialogueTick();
    return;
  }
  const done = dlg.onDone;
  state.dialogue = null;
  if (done) done();
}

function pickDialogueChoice(state, index) {
  const dlg = state.dialogue;
  if (!dlg || !dlg.choices || dlg.idx < dlg.lines.length - 1) return false;
  const choice = dlg.choices[index];
  if (!choice) return false;
  if (choice.onChoose) choice.onChoose();
  showDialogue(state, choice.reply, null);
  return true;
}

function canvasPoint(canvas, clientX, clientY) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: ((clientX - rect.left) / rect.width) * STAGE_W,
    y: ((clientY - rect.top) / rect.height) * STAGE_H,
  };
}

export function handlePointerMove(rt, clientX, clientY) {
  const p = canvasPoint(rt.canvas, clientX, clientY);
  rt.pointer.x = clamp(p.x, 0, STAGE_W);
  rt.pointer.y = clamp(p.y, 0, STAGE_H);
  rt.pointer.inside = true;
}

export function handlePointerClick(rt, clientX, clientY) {
  initAudio();
  const { state } = rt;
  const p = canvasPoint(rt.canvas, clientX, clientY);
  rt.pointer.x = clamp(p.x, 0, STAGE_W);
  rt.pointer.y = clamp(p.y, 0, STAGE_H);
  rt.pointer.inside = true;

  // Finale Play Again button
  if (state.scene === 'finale') {
    if (pointInRect(p.x, p.y, UI_LAYOUT.playAgain)) {
      rt.state = createGameState();
      playBrassChime(1.1);
    }
    return;
  }

  // Deduction journal close button
  if (state.journalOpen && pointInRect(p.x, p.y, UI_LAYOUT.journalClose)) {
    state.journalOpen = false;
    playDialogueTick();
    return;
  }

  // Bottom bar: verbs and inventory slots
  if (p.y >= UI_TOP) {
    for (const v of UI_LAYOUT.verbs) {
      if (pointInRect(p.x, p.y, v)) {
        if (v.id === 'journal') {
          state.journalOpen = !state.journalOpen;
        } else {
          state.verb = v.id;
          state.selected = null;
          state.journalOpen = false;
        }
        playDialogueTick();
        return;
      }
    }
    for (const slot of UI_LAYOUT.invSlots) {
      if (pointInRect(p.x, p.y, slot)) {
        const itemId = state.inventory[slot.index];
        if (itemId) {
          selectInventoryItem(state, itemId);
          playDialogueTick();
        }
        return;
      }
    }
    return;
  }

  // Active dialogue banner / branching choices
  if (state.dialogue) {
    const dlg = state.dialogue;
    if (dlg.choices && dlg.idx >= dlg.lines.length - 1) {
      for (let i = 0; i < dlg.choices.length; i++) {
        if (pointInRect(p.x, p.y, UI_LAYOUT.choiceRect(i, dlg.choices.length))) {
          pickDialogueChoice(state, i);
          return;
        }
      }
      return;
    }
    if (pointInRect(p.x, p.y, UI_LAYOUT.dialogue)) {
      advanceDialogue(state);
      return;
    }
    // Clicking outside the banner advances if more lines remain, otherwise dismisses and continues
    if (dlg.idx < dlg.lines.length - 1) {
      advanceDialogue(state);
      return;
    }
    advanceDialogue(state);
  }

  // Clicking inside the open journal (outside close button) keeps it open without walking through it
  if (state.journalOpen && pointInRect(p.x, p.y, UI_LAYOUT.journal)) {
    return;
  }

  // Scene hotspot click
  const hs = hotspotAt(state.scene, p.x, p.y);
  if (hs) {
    const verb = state.selected ? 'use' : state.verb;
    const item = state.selected;
    state.pending = { hotspot: hs, verb, item };
    state.clara.tx = hs.stand.x;
    state.clara.ty = hs.stand.y;
    const dist = Math.hypot(hs.stand.x - state.clara.x, hs.stand.y - state.clara.y);
    if (dist < 14) {
      state.clara.walking = false;
      executePending(state);
    } else {
      state.clara.walking = true;
      state.clara.facing = hs.stand.x >= state.clara.x ? 1 : -1;
    }
    return;
  }

  // Walk to clicked point within walkable floor
  const walk = SCENES[state.scene].walk;
  if (walk && walk.x1 > walk.x0) {
    state.pending = null;
    state.clara.tx = clamp(p.x, walk.x0, walk.x1);
    state.clara.ty = clamp(p.y, walk.y0, walk.y1);
    state.clara.walking = Math.hypot(state.clara.tx - state.clara.x, state.clara.ty - state.clara.y) > 8;
    if (state.clara.walking) state.clara.facing = state.clara.tx >= state.clara.x ? 1 : -1;
  }
}

export function handleKeyDown(rt, e) {
  initAudio();
  const { state } = rt;
  const key = e.key.toLowerCase();

  if (state.scene === 'finale') {
    if (key === 'enter' || key === ' ') {
      e.preventDefault();
      rt.state = createGameState();
      playBrassChime(1.1);
    }
    return;
  }

  // Branching dialogue choices via 1 / 2
  if (state.dialogue && state.dialogue.choices && state.dialogue.idx >= state.dialogue.lines.length - 1) {
    if (key === '1' && pickDialogueChoice(state, 0)) { e.preventDefault(); return; }
    if (key === '2' && pickDialogueChoice(state, 1)) { e.preventDefault(); return; }
  }

  if (key === ' ' || key === 'enter') {
    if (state.dialogue) {
      e.preventDefault();
      advanceDialogue(state);
      return;
    }
  }

  if (key === '1') { state.verb = 'look'; state.selected = null; state.journalOpen = false; playDialogueTick(); }
  else if (key === '2') { state.verb = 'use'; state.selected = null; state.journalOpen = false; playDialogueTick(); }
  else if (key === '3') { state.verb = 'talk'; state.selected = null; state.journalOpen = false; playDialogueTick(); }
  else if (key === '4' || key === 'j') { state.journalOpen = !state.journalOpen; playDialogueTick(); }
  else if (key === 'escape') { state.selected = null; state.journalOpen = false; }
}

function updateState(rt, dt) {
  const { state } = rt;
  state.time += dt;

  // Clara smooth walking
  if (state.clara.walking && state.scene !== 'finale') {
    const dx = state.clara.tx - state.clara.x;
    const dy = state.clara.ty - state.clara.y;
    const dist = Math.hypot(dx, dy);
    const step = WALK_SPEED * dt;
    if (dist <= step) {
      state.clara.x = state.clara.tx;
      state.clara.y = state.clara.ty;
      state.clara.walking = false;
      if (state.pending) executePending(state);
    } else {
      state.clara.x += (dx / dist) * step;
      state.clara.y += (dy / dist) * step;
      state.clara.facing = dx >= 0 ? 1 : -1;
      rt.stepTimer += dt;
      if (rt.stepTimer >= 0.34) {
        rt.stepTimer = 0;
        playFootstep();
      }
    }
  } else {
    rt.stepTimer = 0.25;
  }

  // Update spark particles
  for (let i = state.fx.length - 1; i >= 0; i--) {
    const p = state.fx[i];
    p.life -= dt;
    if (p.life <= 0) {
      state.fx.splice(i, 1);
      continue;
    }
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vy += 210 * dt;
  }

  // Finale trigger after fog-bell rings
  if (state.finaleAt !== null && state.time >= state.finaleAt && state.scene !== 'finale') {
    state.dialogue = null;
    state.journalOpen = false;
    state.selected = null;
    setCurrentScene(state, 'finale');
    playPuzzleSolved();
  }
}

function getCursorInfo(rt) {
  const { state, pointer } = rt;
  if (state.scene === 'finale') {
    const overBtn = pointInRect(pointer.x, pointer.y, UI_LAYOUT.playAgain);
    return { verb: 'use', label: overBtn ? 'Play Again' : '' };
  }
  if (pointer.y >= UI_TOP) return { verb: state.verb, label: '' };
  if (state.dialogue) {
    const dlg = state.dialogue;
    if (dlg.choices && dlg.idx >= dlg.lines.length - 1) return { verb: 'talk', label: '' };
    if (pointInRect(pointer.x, pointer.y, UI_LAYOUT.dialogue)) return { verb: state.verb, label: '' };
  }
  if (state.journalOpen && pointInRect(pointer.x, pointer.y, UI_LAYOUT.journal)) {
    return { verb: 'look', label: '' };
  }
  const hs = hotspotAt(state.scene, pointer.x, pointer.y);
  if (!hs) {
    if (state.selected && ITEMS[state.selected]) {
      return { verb: 'use', label: ITEMS[state.selected].short };
    }
    return { verb: state.verb, label: '' };
  }
  if (state.selected && ITEMS[state.selected]) {
    return { verb: 'use', label: `${ITEMS[state.selected].short} on ${hs.short}` };
  }
  const activeVerb = hs.npc && state.verb === 'talk' ? 'talk' : state.verb;
  return { verb: activeVerb, label: hs.name };
}

function renderFrame(rt) {
  const { ctx, state, pointer } = rt;
  ctx.clearRect(0, 0, STAGE_W, STAGE_H);

  // 1. Painted coastal scene background
  paintSceneBackground(ctx, state, state.time);

  // 2. Scene hotspots + characters
  if (state.scene !== 'finale') {
    const overDialogue = state.dialogue && (
      (state.dialogue.choices && state.dialogue.idx >= state.dialogue.lines.length - 1) ||
      pointInRect(pointer.x, pointer.y, UI_LAYOUT.dialogue)
    );
    const overJournal = state.journalOpen && pointInRect(pointer.x, pointer.y, UI_LAYOUT.journal);
    const hoveredHs = pointer.y < UI_TOP && !overDialogue && !overJournal ? hotspotAt(state.scene, pointer.x, pointer.y) : null;
    for (const hs of sceneHotspots(state.scene)) {
      paintHotspotCue(ctx, hs, state.time, hoveredHs && hoveredHs.id === hs.id);
    }

    // Depth-sorted characters
    const speaker = state.dialogue ? state.dialogue.lines[Math.min(state.dialogue.idx, state.dialogue.lines.length - 1)]?.who : null;
    const actors = [
      {
        who: 'clara',
        x: state.clara.x,
        y: state.clara.y,
        facing: state.clara.facing,
        walking: state.clara.walking,
        talking: speaker === 'clara',
      },
      ...(NPC_POS[state.scene] || []).map((n) => ({
        ...n,
        facing: state.clara.x >= n.x ? 1 : -1,
        walking: false,
        talking: speaker === n.who,
      })),
    ];
    actors.sort((a, b) => a.y - b.y);
    for (const a of actors) {
      paintCharacterSilhouette(ctx, a.who, a.x, a.y, {
        t: state.time,
        walking: a.walking,
        facing: a.facing,
        talking: a.talking,
      });
    }
  }

  // 3. Particle sparks
  if (state.fx.length > 0) paintSparks(ctx, state.fx);

  // 4. Editorial UI layers (zero dark dimmed modals!)
  renderTopHud(ctx, state);
  renderDeductionJournal(ctx, state, pointer);
  renderDialogueBanner(ctx, state, pointer);
  renderInventoryStrip(ctx, state, pointer);
  renderFinaleChronicle(ctx, state, pointer);

  // 5. Custom brass verb cursor
  if (pointer.inside) {
    const cur = getCursorInfo(rt);
    renderVerbCursor(ctx, pointer.x, pointer.y, cur.verb, cur.label, state.time);
  }
}

export function startGameLoop(rt) {
  let last = performance.now();
  function tick(now) {
    const dt = Math.min(0.05, Math.max(0.001, (now - last) / 1000));
    last = now;
    updateState(rt, dt);
    renderFrame(rt);
    rt.rafId = requestAnimationFrame(tick);
  }
  rt.rafId = requestAnimationFrame(tick);
}

export function bootGame(canvasEl) {
  const canvas = canvasEl || document.getElementById('stage');
  canvas.width = STAGE_W;
  canvas.height = STAGE_H;
  const ctx = canvas.getContext('2d');
  const rt = {
    canvas,
    ctx,
    state: createGameState(),
    pointer: { x: 640, y: 360, inside: false },
    stepTimer: 0,
    rafId: null,
  };
  runtime = rt;
  window.__BRASS_TIDE__ = rt;

  canvas.addEventListener('pointermove', (e) => handlePointerMove(rt, e.clientX, e.clientY));
  canvas.addEventListener('pointerdown', (e) => {
    if (e.button !== 0) return;
    handlePointerClick(rt, e.clientX, e.clientY);
  });
  canvas.addEventListener('pointerleave', () => { rt.pointer.inside = false; });
  window.addEventListener('keydown', (e) => handleKeyDown(rt, e));

  startGameLoop(rt);
  return rt;
}

if (typeof document !== 'undefined') {
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => bootGame());
  } else {
    bootGame();
  }
}
