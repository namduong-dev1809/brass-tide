// state.js: the one mutable game-state object and the small functions that change it.
import { SCENES } from './worldData.js';

export function createGameState() {
  const start = SCENES.pier.start;
  return {
    scene: 'pier',
    time: 0,
    clara: { x: start.x, y: start.y, tx: start.x, ty: start.y, facing: 1, walking: false },
    pending: null, // { hotspot, verb, item }: what Clara does on arrival
    inventory: [],
    selected: null, // selected inventory item id
    verb: 'look', // look | use | talk
    flags: {}, // facts about what the player has done
    memory: { bram: { met: 0, tone: null }, maren: { met: 0, tone: null } },
    actions: [], // chronological log of player actions
    dialogue: null, // { lines:[{who,text}], idx, choices, onDone }
    journalOpen: false,
    levers: [], // lever numbers pulled so far in this attempt
    leverPulse: {}, // lever -> time last pulled
    fx: [], // spark particles
    toast: null, // { text, until }
    bellRungAt: null,
    finaleAt: null,
    sceneEnteredAt: 0,
  };
}

export function setCurrentScene(state, sceneId, spawn) {
  const s = SCENES[sceneId];
  const p = spawn ?? s.start;
  state.scene = sceneId;
  Object.assign(state.clara, { x: p.x, y: p.y, tx: p.x, ty: p.y, walking: false });
  state.pending = null;
  state.sceneEnteredAt = state.time;
}

export function addInventoryItem(state, itemId) {
  if (state.inventory.includes(itemId)) return false;
  state.inventory.push(itemId);
  return true;
}

export function selectInventoryItem(state, itemId) {
  state.selected = state.selected === itemId ? null : itemId;
  if (state.selected) state.verb = 'use';
}

/** Log an action and raise its flag, so NPCs and the journal can remember it later. */
export function recordPlayerAction(state, key, detail = '') {
  state.flags[key] = true;
  state.actions.push({ key, detail, at: Math.round(state.time * 10) / 10 });
}

export function hasMemoryFlag(state, key) {
  return state.flags[key] === true;
}
