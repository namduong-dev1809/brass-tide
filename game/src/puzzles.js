// puzzles.js: the story puzzles. Each function changes state and returns a result for main.js:
// { say:[{who,text}], sfx, sparks, toast, goto:{scene,spawn} }.
import { CHIME_ORDER, ITEMS } from './worldData.js';
import { addInventoryItem, recordPlayerAction } from './state.js';
import { getNpcDialogue } from './npcMemory.js';

const clara = (text) => ({ who: 'clara', text });
const reply = (text, extra = {}) => ({ say: [clara(text)], ...extra });
const gain = (state, id) => (addInventoryItem(state, id) ? `+ ${ITEMS[id].name}` : null);

/** Almanac + sea chart together reveal the chime order: the "deduction" the journal shows. */
export function combineStoryClues(state) {
  if (state.flags.almanacRead && state.flags.chartSeen && !state.flags.deduced) {
    recordPlayerAction(state, 'deduced', 'Almanac and chart agree: chime order III, I, II');
    return true;
  }
  return false;
}

/** Short hint for the top-right objective card. */
export function currentGoal(state) {
  const f = state.flags;
  if (f.bellRung) return 'The bell is ringing. Watch the harbour.';
  if (f.pinSeated && f.gearOiled) return 'Pull the three chime levers: III, I, II.';
  if (f.lockboxOpen) return f.gearOiled ? 'Seat the Clapper Pin in the Fog-Bell.' : 'Climb the tower. Oil the gear, seat the pin.';
  if (f.forkTaken && f.almanacRead) return "Use the Tuning Fork on Maren's lockbox.";
  if (f.toldPawn && !f.forkTaken) return "Find Maren in the Chart-Mender's Loft.";
  if (!f.almanacRead) return "Read the Tide Almanac Post. Talk to Old Bram.";
  return 'Take the Tuning Fork from the drafting table.';
}

export function inspectHotspot(state, hs) {
  const f = state.flags;
  switch (hs.id) {
    case 'almanacPost': {
      if (f.almanacRead) return reply('The almanac, again: at low tide the harbour hums III, then I, then II.');
      recordPlayerAction(state, 'almanacRead', 'Read the Tide Almanac: low-tide harmonic III, I, II');
      combineStoryClues(state);
      return { say: [clara(hs.look)], toast: gain(state, 'almanac'), sfx: 'chime', sparks: true };
    }
    case 'crank':
      recordPlayerAction(state, 'crankLooked');
      return reply(f.crankOiled ? 'The sluice crank turns sweetly now, thanks to the tallow.' : hs.look);
    case 'astrolabe':
      recordPlayerAction(state, 'astrolabeSeen');
      return reply(hs.look);
    case 'chart': {
      recordPlayerAction(state, 'chartSeen', 'Maren\'s chart inks the bell-notes III, I, II');
      const deduced = combineStoryClues(state);
      const note = f.almanacRead ? " It matches Bram's almanac: that's the chime order!" : ' Bram\'s almanac may explain what they mean.';
      return { say: [clara(hs.look + note)], sfx: deduced ? 'solved' : null };
    }
    case 'bell':
      return reply(f.pinSeated ? 'The clapper pin sits snug. Now the levers must ring it.' : hs.look);
    case 'gear':
      return reply(f.gearOiled ? 'The gear glides, glossy with tallow.' : hs.look);
    case 'lockbox':
      return reply(f.lockboxOpen ? 'The lockbox hangs open and quiet. Its pipes still hum faintly.' : hs.look);
    default:
      if (hs.lever) {
        return reply(f.almanacRead ? `Lever ${hs.short.slice(6)}. The almanac says pull III, then I, then II.` : 'Three levers, one per note. What order? The tide almanac on the pier might say.');
      }
      return reply(hs.look);
  }
}

export function useHotspot(state, hs) {
  const f = state.flags;
  if (hs.exit) return { goto: hs.exit };
  if (hs.lever) return solveBelfryChime(state, hs.lever);
  switch (hs.id) {
    case 'almanacPost':
      return inspectHotspot(state, hs);
    case 'crank':
      return reply('It will not budge. Salt has locked it solid.');
    case 'chart': {
      if (f.forkTaken) return inspectHotspot(state, hs);
      recordPlayerAction(state, 'forkTaken', 'Took the Brass Tuning Fork from the drafting table');
      return { say: [clara("I borrow Maren's Brass Tuning Fork from the table. It rings a clean, bright note.")], toast: gain(state, 'fork'), sfx: 'chime', sparks: true };
    }
    case 'lockbox':
      return reply(f.lockboxOpen ? 'Already open.' : 'Locked tight. Three tuned pipes guard the clasp. It wants a pitch struck on a fork.');
    case 'gear':
      return reply('It will not turn. The gear is crusted solid with salt.');
    case 'bell':
      return reply(f.pinSeated ? 'Cold bronze, ready. The levers will swing the clapper.' : 'Cold bronze. Without its clapper pin, it cannot ring.');
    case 'astrolabe':
      return reply('The rings turn gently in the light. Nothing here needs adjusting.');
    default:
      return inspectHotspot(state, hs);
  }
}

export function useItemOnHotspot(state, hs, itemId) {
  const f = state.flags;
  const here = state.scene;
  if (itemId === 'tallow' && hs.id === 'crank') {
    recordPlayerAction(state, 'crankOiled', 'Oiled the sluice crank with whale-tallow');
    return reply('I work a thumb of tallow into the crank. It turns with a golden glide. Bram will like that.', { sfx: 'chime', sparks: true });
  }
  if (itemId === 'tallow' && hs.id === 'gear') {
    if (f.gearOiled) return reply('The gear is already running smooth.');
    recordPlayerAction(state, 'gearOiled', 'Oiled the seized sluice gear');
    return reply('Whale-tallow melts into the salt-seized gear. The teeth release with a groan and begin to turn!', { sfx: 'solved', sparks: true });
  }
  if (itemId === 'fork' && hs.id === 'lockbox') {
    if (f.lockboxOpen) return reply('Already open.');
    if (!f.almanacRead) return reply("I strike the fork, but I don't know the pitch of the tide. Bram's almanac post must say.");
    recordPlayerAction(state, 'lockboxOpen', 'Tuned the lockbox to the almanac harmonic with the fork');
    const rewardLines = getNpcDialogue(state, 'maren', 'reward').lines;
    const toasts = [gain(state, 'tallow'), gain(state, 'pin')].filter(Boolean).join('   ');
    return {
      say: [clara('I strike the fork and hold it to the pipes. They sing III, I, II, and the clasp springs open!'), ...rewardLines],
      toast: toasts,
      sfx: 'solved',
      sparks: true,
    };
  }
  if (itemId === 'pin' && hs.id === 'bell') {
    if (f.pinSeated) return reply('The pin is already seated.');
    recordPlayerAction(state, 'pinSeated', 'Seated the Brass Clapper Pin in the Fog-Bell');
    return reply('I seat the Brass Clapper Pin. The clapper swings free at last!', { sfx: 'chime', sparks: true });
  }
  if (itemId === 'almanac') return reply('I check the almanac: at low tide the harbour hums III, then I, then II.');
  if (here === 'belfry' && itemId === 'fork') return reply('A fork will not help here. It tunes things; it does not move them.');
  return reply(`The ${ITEMS[itemId].short} won't help with the ${hs.short}.`);
}

/** One lever pulled. After three, the order must be III, I, II (the almanac harmonic). */
export function solveBelfryChime(state, lever) {
  const f = state.flags;
  if (f.bellRung) return { say: [] };
  if (!f.gearOiled) return reply('The lever will not shift: the sluice gear is seized solid. It needs oil first.');
  if (!f.pinSeated) return reply('The lever moves, but the bell has no clapper pin to strike with.');
  state.leverPulse[lever] = state.time;
  state.levers.push(lever);
  if (state.levers.length < 3) return { say: [], toast: `Lever ${lever} pulled`, sfx: 'chime' };
  const ok = CHIME_ORDER.every((n, i) => state.levers[i] === n);
  if (!ok) {
    state.levers = [];
    return reply("The bell clanks flat: wrong order. Bram's almanac says III, then I, then II.", { sfx: 'chime' });
  }
  recordPlayerAction(state, 'bellRung', 'Pulled the chime levers III, I, II and rang the fog-bell');
  state.bellRungAt = state.time;
  state.finaleAt = state.time + 5.5;
  return reply('III, then I, then II. The Great Fog-Bell booms across the harbour!', { sfx: 'solved', sparks: true });
}
