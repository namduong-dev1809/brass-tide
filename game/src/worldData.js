// worldData.js: every fixed fact of BRASS TIDE: scenes, hotspots, items, dialogue text, story puzzles.
// Nothing here changes at runtime; state.js holds what the player has done.

export const STAGE_W = 1280;
export const STAGE_H = 720;
export const UI_TOP = 636; // the bottom strip (verbs + inventory) starts here

/** The correct harbour-chime order, read off the Tide Almanac: III, then I, then II. */
export const CHIME_ORDER = [3, 1, 2];

export const SCENES = {
  pier: { id: 'pier', act: 'ACT I', title: 'Harbour Pier', walk: { x0: 70, x1: 1200, y0: 452, y1: 510 }, start: { x: 520, y: 482 } },
  loft: { id: 'loft', act: 'ACT II', title: "Chart-Mender's Loft", walk: { x0: 170, x1: 1140, y0: 455, y1: 515 }, start: { x: 190, y: 492 } },
  belfry: { id: 'belfry', act: 'ACT III', title: 'Bell-Tower Belfry', walk: { x0: 170, x1: 1130, y0: 455, y1: 515 }, start: { x: 190, y: 492 } },
  finale: { id: 'finale', act: 'ACT IV', title: 'Safe Harbour', walk: { x0: 0, x1: 0, y0: 0, y1: 0 }, start: { x: 0, y: 0 } },
};

export const ITEMS = {
  almanac: { id: 'almanac', name: 'Tide Almanac', short: 'Tide Almanac', blurb: 'Low-tide harmonic: III, I, II.' },
  fork: { id: 'fork', name: 'Brass Tuning Fork', short: 'Tuning Fork', blurb: 'Sings the pitch of the tide.' },
  tallow: { id: 'tallow', name: 'Whale-Tallow Tin', short: 'Whale-Tallow', blurb: 'Thick oil that frees salt-seized iron.' },
  pin: { id: 'pin', name: 'Brass Clapper Pin', short: 'Clapper Pin', blurb: "The fog-bell's missing clapper pin." },
};

// rect = [x, y, w, h] on the 1280x720 stage; stand = where Clara walks to before acting.
export const HOTSPOTS = [
  // ---- Act I: Harbour Pier ----
  { id: 'almanacPost', scene: 'pier', name: 'Tide Almanac Post', short: 'Almanac Post', rect: [340, 285, 120, 190], stand: { x: 400, y: 484 },
    look: "Bram's Tide Almanac: at low tide the harbour hums three notes, III, then I, then II. I'll copy the page." },
  { id: 'crank', scene: 'pier', name: 'Rusted Sluice Crank', short: 'Sluice Crank', rect: [790, 375, 130, 100], stand: { x: 850, y: 488 },
    look: 'A sluice crank rusted solid by salt spray. It wants oil, and a thick one: whale-tallow.' },
  { id: 'bram', scene: 'pier', name: 'Old Bram, Bell-Keeper', short: 'Old Bram', npc: 'bram', rect: [668, 322, 104, 160], stand: { x: 640, y: 486 },
    look: 'Old Bram, the Bell-Keeper: yellow oilskin, white beard, and ears that have heard the bell silent for three days.' },
  { id: 'boathouseDoor', scene: 'pier', name: 'Boathouse Door', short: 'Boathouse Door', rect: [170, 338, 110, 130], stand: { x: 225, y: 488 },
    exit: { scene: 'loft', spawn: { x: 190, y: 492 } }, look: "A brass sign reads CHARTS & INSTRUMENTS: MAREN. Up the stairs is the Chart-Mender's Loft." },
  { id: 'towerStairs', scene: 'pier', name: 'Bell-Tower Stairs', short: 'Tower Stairs', rect: [1085, 330, 130, 140], stand: { x: 1150, y: 488 },
    exit: { scene: 'belfry', spawn: { x: 190, y: 492 } }, look: 'Ninety stone steps up to the Great Fog-Bell. Quiet for three days now.' },
  // ---- Act II: Chart-Mender's Loft ----
  { id: 'loftStairs', scene: 'loft', name: 'Stairs to Pier', short: 'Stairs', rect: [40, 320, 120, 160], stand: { x: 150, y: 492 },
    exit: { scene: 'pier', spawn: { x: 225, y: 488 } }, look: 'The stairs back down to the Harbour Pier.' },
  { id: 'astrolabe', scene: 'loft', name: 'Hanging Astrolabe', short: 'Astrolabe', rect: [225, 95, 120, 175], stand: { x: 290, y: 488 },
    look: "A brass astrolabe turning in the window light. Its rings sit at the same low-tide hour as Bram's almanac." },
  { id: 'maren', scene: 'loft', name: 'Maren, Chart-Mender', short: 'Maren', npc: 'maren', rect: [518, 325, 104, 160], stand: { x: 480, y: 490 },
    look: 'Maren, the Chart-Mender: indigo apron, brass spectacles, and a roll of charts under one arm.' },
  { id: 'chart', scene: 'loft', name: 'Drafting Table Sea Chart', short: 'Sea Chart', rect: [790, 355, 270, 115], stand: { x: 845, y: 494 },
    look: "Maren's sea chart of the quay. Three bell-notes are inked beside the tide line: III, I, II." },
  { id: 'lockbox', scene: 'loft', name: 'Brass Resonance Lockbox', short: 'Lockbox', rect: [1095, 325, 110, 105], stand: { x: 1060, y: 494 },
    look: 'A brass lockbox with three tuned pipes across its clasp. It opens only for the right pitch.' },
  // ---- Act III: Bell-Tower Belfry ----
  { id: 'belfryStairs', scene: 'belfry', name: 'Stairs Down to Pier', short: 'Stairs', rect: [40, 320, 110, 160], stand: { x: 130, y: 492 },
    exit: { scene: 'pier', spawn: { x: 1150, y: 488 } }, look: 'The stairs back down to the Harbour Pier.' },
  { id: 'gear', scene: 'belfry', name: 'Seized Sluice Gear', short: 'Sluice Gear', rect: [165, 285, 160, 170], stand: { x: 250, y: 494 },
    look: 'The gear that drives the bell winch, crusted solid with salt. It needs oil before anything here will move.' },
  { id: 'bell', scene: 'belfry', name: 'Great Brass Fog-Bell', short: 'Fog-Bell', rect: [520, 60, 250, 310], stand: { x: 640, y: 492 },
    look: 'The Great Fog-Bell of Oarsman\'s Quay. Its clapper hangs bare: the pin is missing.' },
  { id: 'lever1', scene: 'belfry', name: 'Chime Lever I', short: 'Lever I', lever: 1, rect: [885, 330, 70, 130], stand: { x: 915, y: 494 }, look: 'Chime Lever I.' },
  { id: 'lever2', scene: 'belfry', name: 'Chime Lever II', short: 'Lever II', lever: 2, rect: [970, 330, 70, 130], stand: { x: 1000, y: 494 }, look: 'Chime Lever II.' },
  { id: 'lever3', scene: 'belfry', name: 'Chime Lever III', short: 'Lever III', lever: 3, rect: [1055, 330, 70, 130], stand: { x: 1085, y: 494 }, look: 'Chime Lever III.' },
];

// Fixed lines the NPC memory module stitches together. {tone} variants are picked by evaluateNpcAttitude.
export const DIALOGUE_TREES = {
  bram: {
    first: [
      'Clara Vane, the clockmaker! The fog is rolling in and the fog-bell hangs mute: its clapper pin is gone.',
      "I pawned that pin to Maren at the Chart-Mender's Loft to pay for lamp oil. Fool that I am. Go through the boathouse door.",
      'And mind the sluice crank: salt has locked it. My almanac post shows the tide harmonics.',
    ],
    recall: {
      crankOiled: 'oiled my sluice crank',
      crankLooked: 'looked over my sluice crank',
      almanacRead: 'read my almanac',
      metMarenRespect: 'asked Maren kindly',
      metMarenBlunt: 'were curt with Maren',
      gotPin: 'carry the pin now',
    },
    clue: 'The low-tide harmonic runs III, then I, then II.',
    nudge: {
      noAlmanac: 'The tide almanac on the post tells ye the notes.',
      noPin: 'Maren holds the pin in her lockbox. Ask her, and tune it true.',
      hasPin: 'Up the tower stairs with ye, quick, before the fog sets!',
    },
  },
  maren: {
    intro: [
      "A clockmaker in my loft. Bram sent you, didn't he? About his pawned clapper pin.",
    ],
    choices: [
      { tone: 'respectful', label: '"Bram told me you keep the clapper pin. May I ask for it, kindly?"',
        reply: ['Kind words are cheaper than brass, but rarer. The pin sleeps in my resonance lockbox.', 'It opens only for the true pitch of the tide. A tuning fork lies on my drafting table. Borrow it.'] },
      { tone: 'blunt', label: '"Hand over that pin. The whole quay needs the bell."',
        reply: ['Orders from a stranger? The pin is in my lockbox, and the lockbox answers only to the right pitch.', 'Prove you can listen. There is a tuning fork on my drafting table.'] },
    ],
  },
};

// The three solved beats the finale chronicle reports.
export const STORY_PUZZLES = [
  { id: 'almanac', flag: 'almanacRead', title: "The Almanac's Harmonic", detail: 'Low tide hums III, then I, then II.' },
  { id: 'lockbox', flag: 'lockboxOpen', title: "Maren's Resonance Lockbox", detail: 'The fork sang the tide pitch; the pin and tallow came free.' },
  { id: 'bell', flag: 'bellRung', title: 'The Fog-Bell of Oarsman\'s Quay', detail: 'Gear oiled, pin seated, levers pulled III, I, II.' },
];
