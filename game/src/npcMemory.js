// npcMemory.js: Old Bram and Maren remember what Clara did, and say so. All lines are built from state.flags.
import { DIALOGUE_TREES } from './worldData.js';
import { recordPlayerAction } from './state.js';

const say = (who, text) => ({ who, text });

/** Note that an NPC met Clara, or store a remembered fact (tone) on that NPC. */
export function rememberInteraction(state, npc, key, value) {
  const m = state.memory[npc];
  if (key === 'met') m.met += 1;
  else m[key] = value;
}

/** warm | neutral | wary: drives the portrait smile and the chronicle quotes. */
export function evaluateNpcAttitude(state, npc) {
  const f = state.flags;
  if (npc === 'maren') return state.memory.maren.tone === 'respectful' ? 'warm' : state.memory.maren.tone === 'blunt' ? 'wary' : 'neutral';
  if (state.memory.maren.tone === 'blunt') return 'wary';
  return (f.crankOiled ? 1 : 0) + (f.almanacRead ? 1 : 0) + (state.memory.maren.tone === 'respectful' ? 1 : 0) >= 2 ? 'warm' : 'neutral';
}

function bramLine(state) {
  const t = DIALOGUE_TREES.bram;
  const f = state.flags;
  const maren = state.memory.maren.tone;
  const picks = [];
  if (f.almanacRead) picks.push(t.recall.almanacRead);
  if (f.crankOiled) picks.push(t.recall.crankOiled);
  else if (f.crankLooked) picks.push(t.recall.crankLooked);
  if (maren) picks.push(maren === 'respectful' ? t.recall.metMarenRespect : t.recall.metMarenBlunt);
  if (f.lockboxOpen) picks.push(t.recall.gotPin);
  const recall = picks.length ? `Ye ${picks.slice(0, 2).join(' and ')}, Clara.` : 'The fog-bell still hangs mute, Clara.';
  const clue = f.almanacRead ? t.clue : t.nudge.noAlmanac;
  const nudge = f.lockboxOpen ? t.nudge.hasPin : t.nudge.noPin;
  return [say('bram', `${recall} ${clue}`), say('bram', nudge)];
}

function marenLines(state, mode) {
  const f = state.flags;
  const tone = state.memory.maren.tone;
  if (mode === 'reward') {
    return tone === 'respectful'
      ? [say('maren', "You listened, and you asked nicely. Take Bram's pin and the whale-tallow tin. Now ring that bell!")]
      : [say('maren', "You listened, if not nicely. Take the pin and the whale-tallow, and don't let that gear seize again.")];
  }
  if (f.lockboxOpen) return [say('maren', 'The pin is yours to seat. Go: the fog is closing in on the quay.')];
  const greet = tone === 'respectful' ? 'Back again, and still polite. ' : 'Back again. Still in a hurry? ';
  if (f.almanacRead && f.chartSeen) return [say('maren', `${greet}You matched my chart to Bram's almanac: III, I, II. Sharp eyes. Tune the lockbox.`)];
  if (!f.forkTaken) return [say('maren', `${greet}The tuning fork lies on my drafting table, beside the sea chart.`)];
  if (f.almanacRead) return [say('maren', `${greet}Hold the fork to the lockbox. The almanac gave you the pitch.`)];
  return [say('maren', `${greet}The lockbox wants the tide pitch. Bram's almanac post on the pier has it.`)];
}

/** What an NPC says right now. Returns { lines, choices } where choices (or null) end the conversation with a pick. */
export function getNpcDialogue(state, npc, mode = 'talk') {
  if (npc === 'bram') {
    const first = state.memory.bram.met === 0;
    rememberInteraction(state, 'bram', 'met');
    if (first) {
      recordPlayerAction(state, 'toldPawn', 'Bram: the pin was pawned to Maren');
      return { lines: DIALOGUE_TREES.bram.first.map((t) => say('bram', t)), choices: null };
    }
    return { lines: bramLine(state), choices: null };
  }
  const first = state.memory.maren.met === 0 && mode === 'talk';
  if (mode === 'talk') rememberInteraction(state, 'maren', 'met');
  if (first) {
    const tree = DIALOGUE_TREES.maren;
    return {
      lines: tree.intro.map((t) => say('maren', t)),
      choices: tree.choices.map((c) => ({
        label: c.label,
        reply: c.reply.map((t) => say('maren', t)),
        onChoose: () => {
          rememberInteraction(state, 'maren', 'tone', c.tone);
          recordPlayerAction(state, `marenTone_${c.tone}`, `Clara was ${c.tone} with Maren`);
        },
      })),
    };
  }
  return { lines: marenLines(state, mode), choices: null };
}

/** One quote per NPC for the finale chronicle, built from what they remember. */
export function formatMemoryRecap(state, npc) {
  const f = state.flags;
  if (npc === 'bram') {
    const bits = ['read my almanac'];
    if (f.crankOiled) bits.push('oiled my crank');
    return `"Clara ${bits.join(' and ')}, then rang the bell I could not. The tide never lies."`;
  }
  return state.memory.maren.tone === 'respectful'
    ? '"She asked kindly, then tuned my box to the tide chart. I would lend her a pin any day."'
    : '"She was curt, but she listened. The fork does not lie, and neither did she."';
}
