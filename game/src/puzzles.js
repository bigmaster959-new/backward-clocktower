// The Backward Clocktower — pure puzzle logic (no DOM, no network).
// All puzzle answers, item text, hints and story copy live here so the
// scene / UI layers stay purely presentational and easy to test.

// ---------------------------------------------------------------------------
// Room 0 — Gear Loft
// Four gears carry Roman numerals I..IV (indices 0..3). The worn plaque
// reads III - I - IV - II, i.e. indices 2, 0, 3, 1.
export const GEAR_ORDER = [2, 0, 3, 1];

// ---------------------------------------------------------------------------
// Room 1 — Bell Chamber
// Five tuning forks, struck in the order Mi - Do - La - Re - Mi.
export const FORK_NOTES = [
  { name: 'Do', freq: 261.63, color: '#e4572e' },
  { name: 'Re', freq: 293.66, color: '#f2a541' },
  { name: 'Mi', freq: 329.63, color: '#7fb069' },
  { name: 'Sol', freq: 392, color: '#4ea5d9' },
  { name: 'La', freq: 440, color: '#9b5de5' },
];
export const BELL_ORDER = [2, 0, 4, 1, 2];

// ---------------------------------------------------------------------------
// Room 2 — Observatory
// Three star dials, each cycling through four symbols. The star chart
// gives the alignment Comet - Owl - Key, i.e. indices 2, 0, 1.
export const DIAL_SYMBOLS = ['Owl', 'Key', 'Comet', 'Wolf'];
export const DIAL_TARGET = [2, 0, 1];

// The tower clock runs backwards; the star gate opens only at twelve.
export const CLOCK_TARGET = 12;

// ---------------------------------------------------------------------------
// Story
export const STORY = {
  title: 'The Backward Clocktower',
  intro:
    'Every night at nine the old clocktower turns its hands backwards and locks its keeper inside. ' +
    'Climb the gear loft, the bell chamber and the observatory, set the stars right, and leave before the clock strikes twelve in reverse.',
};

// ---------------------------------------------------------------------------
// Items the player can carry. Keys are stable ids used by the inventory UI.
export const ITEM_INFO = {
  wrench: {
    name: 'Wrench',
    desc: 'A heavy brass wrench, still warm from the gear loft. It fits the loose bolts on the great gears.',
  },
  oil: {
    name: 'Oil Flask',
    desc: 'A small flask of machine oil. One drop would free a rusted, squealing mechanism.',
  },
  key: {
    name: 'Copper Key',
    desc: 'An ornate brass key with a bell-shaped bow. It must open the door to the bell chamber.',
  },
  sheet: {
    name: 'Music Sheet',
    desc: 'A faded sheet of music. Five notes are circled in ink: Mi, Do, La, Re, Mi.',
  },
  chart: {
    name: 'Star Chart',
    desc: 'A hand-drawn star chart. Three constellations are linked by a silver line: Comet, Owl, Key.',
  },
  shard1: {
    name: 'Star Shard I',
    desc: 'A cold, glowing fragment of a fallen star, recovered from the gear loft.',
  },
  shard2: {
    name: 'Star Shard II',
    desc: 'A cold, glowing fragment of a fallen star, hidden among the bells.',
  },
  shard3: {
    name: 'Star Shard III',
    desc: 'A cold, glowing fragment of a fallen star, waiting by the telescope.',
  },
};

// ---------------------------------------------------------------------------
// Graded hints, three per room: direction -> specifics -> the answer.
// One short sentence each, in English for the player-facing UI.
export const HINTS = {
  0: [
    'Look for writing near the gears — the tower keeper left the turning order somewhere in this room.',
    'The worn plaque lists Roman numerals; press the gears in exactly that order, and oil or tighten anything that refuses to move.',
    'Press the gears in the order III, I, IV, II.',
  ],
  1: [
    'The bells answer to music, not force — search the chamber for something written down.',
    'The music sheet circles five notes; strike the tuning forks in that order and start over if you miss one.',
    'Strike the forks in the order Mi, Do, La, Re, Mi.',
  ],
  2: [
    'The telescope and the star chart belong together — one shows the sky, the other names it.',
    'Turn the three dials to the constellations linked on the chart, place the star shards, then set the backward clock to twelve.',
    'Set the dials to Comet, Owl, Key, then move the clock hand to 12 to open the star gate.',
  ],
};

// ---------------------------------------------------------------------------
// Fresh game state. Called on start and on restart.
export function freshState() {
  return {
    items: [],
    flags: {},
    gearProgress: [],
    bellProgress: [],
    dials: [0, 0, 0],
    clockHour: 9,
    selected: null,
    room: 0,
    hintsUsed: 0,
    startedAt: Date.now(),
    escaped: false,
  };
}

// ---------------------------------------------------------------------------
// Advance an ordered-press puzzle (gears, tuning forks, ...).
// Correct next value: progress grows; solved when the full order is entered.
// Wrong value: progress resets to empty and wrong is true — except when the
// wrong value is itself the first step of the order, in which case it counts
// as a fresh start (progress = [value]) so fast players are never punished
// for immediately beginning again.
export function pressSequence(progress, order, value) {
  const current = Array.isArray(progress) ? progress : [];
  const expected = order[current.length];

  if (value === expected) {
    const next = [...current, value];
    return { progress: next, solved: next.length === order.length, wrong: false };
  }

  if (value === order[0]) {
    return { progress: [value], solved: order.length === 1, wrong: true };
  }

  return { progress: [], solved: false, wrong: true };
}

// ---------------------------------------------------------------------------
// End-of-game rating: fast and hint-free earns an S.
export function rating(elapsedSec, hintsUsed) {
  const time = Math.max(0, Number(elapsedSec) || 0);
  const hints = Math.max(0, Number(hintsUsed) || 0);

  if (time <= 240 && hints === 0) return 'S';
  if (time <= 420 && hints <= 2) return 'A';
  if (time <= 720 && hints <= 5) return 'B';
  return 'C';
}
