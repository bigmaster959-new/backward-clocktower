// The Backward Clocktower — an original point-and-click escape room.
// Three locks chain upward: gears that must turn in the wall clock's
// backward order, tuning forks that wake the great bell, and a star
// chart that sets the observatory dials before the star gate opens.
// Mouse, touch and keyboard all play: H hints, M mutes, arrows climb.
import { drawScene } from './scenes.js';
import { Sfx } from './audio.js';
import {
  GEAR_ORDER, BELL_ORDER, FORK_NOTES, DIAL_SYMBOLS, DIAL_TARGET,
  CLOCK_TARGET, freshState, pressSequence, HINTS, rating, ITEM_INFO, STORY,
} from './puzzles.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusEl = document.getElementById('status');
const W = 960, H = 540;
const sfx = new Sfx();

let screen = 'title';            // title | room | end
let state = freshState();
let hover = null;
let message = '';
let messageUntil = 0;
let hintText = '';
let hintLevel = [0, 0, 0];
let startedAt = 0;
let finishedIn = 0;
let thunderAt = 6 + Math.random() * 8;

const ROOM_NAMES = ['I · The Gear Loft', 'II · The Bell Chamber', 'III · The Observatory'];
const OBJECTIVES = [
  'Free the rusted gears, then turn them in the wall clock\u2019s order.',
  'Wake the great bell with the tuning forks.',
  'Set the star dials, fit the three shards, and dial midnight.',
];

function say(text, seconds = 4.2) {
  message = text;
  messageUntil = performance.now() / 1000 + seconds;
  if (statusEl) statusEl.textContent = text;
}
function has(item) { return state.items.includes(item); }
function give(item) {
  if (!has(item)) {
    state.items.push(item);
    sfx.pickup();
    say(`Picked up: ${ITEM_INFO[item].name}. ${ITEM_INFO[item].desc}`);
  }
  save();
}
function elapsed() {
  if (!startedAt) return 0;
  return Math.max(0, (screen === 'end' ? finishedIn : performance.now() / 1000 - startedAt));
}
function fmt(sec) {
  const m = Math.floor(sec / 60), s = Math.floor(sec % 60);
  return `${m}:${String(s).padStart(2, '0')}`;
}
function save() {
  try {
    localStorage.setItem('backward-clocktower', JSON.stringify({
      items: state.items, flags: state.flags, dials: state.dials,
      clockHour: state.clockHour, room: state.room, hintsUsed: state.hintsUsed,
    }));
  } catch (e) { /* storage is a nicety, never a gate */ }
}
function shardCount() {
  return ['shard1', 'shard2', 'shard3'].filter(has).length;
}

// ---- hotspots: one table per room, coordinates shared with scenes.js ----
function hotspots() {
  if (screen === 'title') return [{ id: 'start', x: 480, y: 452, r: 150, label: 'Begin the climb' }];
  if (screen === 'end') return [{ id: 'again', x: 480, y: 462, r: 150, label: 'Climb again' }];
  const f = state.flags;
  const common = [
    { id: 'hint', x: 884, y: 30, r: 34, label: 'Hint (H)' },
    { id: 'mute', x: 820, y: 30, r: 30, label: sfx.muted ? 'Sound off' : 'Sound on' },
  ];
  if (state.room === 0) {
    const list = [...common];
    if (!has('wrench')) list.push({ id: 'wrench', x: 150, y: 430, r: 52, label: 'Wrench' });
    if (!has('oil')) list.push({ id: 'oil', x: 250, y: 445, r: 52, label: 'Oil can' });
    list.push({ id: 'clockface', x: 150, y: 150, r: 78, label: 'Backward wall clock' });
    list.push({ id: 'rusty', x: 480, y: 300, r: 62, label: f.oiled ? 'Oiled gear hub' : 'Rusted gear hub' });
    const gearPos = [[330, 210], [480, 165], [630, 210], [480, 330]];
    gearPos.forEach(([x, y], i) => list.push({
      id: `gear${i}`, x, y, r: 58, label: `Gear ${['I', 'II', 'III', 'IV'][i]}`,
    }));
    if (f.gearSolved && !has('shard1')) list.push({ id: 'shard1', x: 760, y: 180, r: 50, label: 'Hour-hand shard' });
    if (f.gearSolved && !has('key')) list.push({ id: 'key', x: 760, y: 270, r: 50, label: 'Copper key' });
    list.push({ id: 'door1', x: 855, y: 300, r: 72, label: has('key') ? 'Unlock the bell door' : 'Locked bell door' });
    return list;
  }
  if (state.room === 1) {
    const list = [...common, { id: 'down', x: 52, y: 300, r: 46, label: 'Down to the gears' }];
    if (!has('sheet')) list.push({ id: 'sheet', x: 170, y: 420, r: 56, label: 'Torn sheet music' });
    else list.push({ id: 'sheet', x: 170, y: 420, r: 56, label: 'Read the sheet music' });
    FORK_NOTES.forEach((n, i) => list.push({
      id: `fork${i}`, x: 300 + i * 95, y: 380, r: 46, label: `Tuning fork ${n.name}`,
    }));
    list.push({ id: 'bell', x: 480, y: 190, r: 105, label: 'The great bell' });
    if (f.bellSolved && !has('shard2')) list.push({ id: 'shard2', x: 770, y: 200, r: 50, label: 'Hour-hand shard' });
    if (f.bellSolved && !has('chart')) list.push({ id: 'chart', x: 770, y: 290, r: 50, label: 'Star chart fragment' });
    list.push({ id: 'door2', x: 865, y: 300, r: 70, label: f.bellSolved ? 'Up to the observatory' : 'Stair door, barred by silence' });
    return list;
  }
  const list = [...common, { id: 'down', x: 52, y: 300, r: 46, label: 'Down to the bell' }];
  list.push({ id: 'telescope', x: 250, y: 330, r: 86, label: 'Brass telescope' });
  if (has('chart')) list.push({ id: 'chart', x: 150, y: 445, r: 52, label: 'Read the star chart' });
  state.dials.forEach((d, i) => list.push({
    id: `dial${i}`, x: 430 + i * 110, y: 400, r: 52,
    label: `Star dial ${i + 1}: ${DIAL_SYMBOLS[d]}`,
  }));
  if (f.starSolved && !has('shard3') && !f.shardsFitted) {
    list.push({ id: 'shard3', x: 620, y: 215, r: 48, label: 'Hour-hand shard' });
  }
  list.push({
    id: 'gate', x: 760, y: 250, r: 96,
    label: f.shardsFitted ? `Star gate clock: ${state.clockHour}:00 — turn it` : 'The star gate',
  });
  return list;
}

// ---- the three locks ----
function pressGear(i) {
  const f = state.flags;
  if (f.gearSolved) { say('The gears turn sweetly now, keeping backward time.'); return; }
  if (!f.oiled) {
    sfx.wrong();
    say(has('oil')
      ? 'Rust locks the hub. Use the oil can on the rusted hub first.'
      : 'The gear hub is rusted solid. Something on the workbench could free it.');
    return;
  }
  const res = pressSequence(state.gearProgress, GEAR_ORDER, i);
  state.gearProgress = res.progress;
  if (res.solved) {
    f.gearSolved = true;
    sfx.gear(); sfx.unlock();
    say('Click, clunk, chime — the gear train catches! A shard and a copper key drop from the housing.', 5.5);
  } else if (res.wrong) {
    sfx.wrong();
    say('The train shudders and resets. The wall clock ticks III, then I… read its backward order.');
  } else {
    sfx.gear();
    say(`Gear ${['I', 'II', 'III', 'IV'][i]} meshes. ${state.gearProgress.length} of 4 in place.`);
  }
  save();
}

function pressFork(i) {
  const f = state.flags;
  sfx.fork(FORK_NOTES[i].freq);
  if (f.bellSolved) { say(`The ${FORK_NOTES[i].name} fork hums; the bell answers softly.`); return; }
  if (!has('sheet')) {
    say('Five forks, no order. The torn sheet music on the stand must know the tune.');
    return;
  }
  const res = pressSequence(state.bellProgress, BELL_ORDER, i);
  state.bellProgress = res.progress;
  if (res.solved) {
    f.bellSolved = true;
    setTimeout(() => sfx.bell(), 350);
    say('The great bell wakes! Its toll shakes a shard and a star chart loose from the beams.', 5.5);
  } else if (res.wrong) {
    say('The harmony sours and fades. The sheet reads: Mi – Do – La – Re – Mi.');
  } else {
    say(`${FORK_NOTES[i].name} rings true. ${state.bellProgress.length} of 5 notes.`);
  }
  save();
}

function pressDial(i) {
  const f = state.flags;
  if (f.starSolved) { say('The dials hold their constellation. The star gate is listening.'); return; }
  state.dials[i] = (state.dials[i] + 1) % DIAL_SYMBOLS.length;
  sfx.click();
  const names = state.dials.map(d => DIAL_SYMBOLS[d]).join(' – ');
  if (state.dials.every((d, k) => d === DIAL_TARGET[k])) {
    f.starSolved = true;
    sfx.chime();
    say('Comet – Owl – Key. The dome iris opens and a third shard slides from the star plate!', 5.5);
  } else {
    say(`The dials read ${names}. ${has('chart') ? 'The chart shows the true order.' : 'A star chart would name the true order.'}`);
  }
  save();
}

function pressGate() {
  const f = state.flags;
  if (!f.starSolved) {
    sfx.wrong();
    say('The star gate is dark. Three dials below it wait for their constellation.');
    return;
  }
  if (!f.shardsFitted) {
    if (shardCount() < 3) {
      sfx.wrong();
      say(`The gate clock is missing its hands: ${shardCount()} of 3 hour-hand shards found.`);
      return;
    }
    f.shardsFitted = true;
    sfx.unlock(); sfx.chime();
    say('The three shards fuse into one hour hand. Now turn the gate clock to midnight.', 5);
    save();
    return;
  }
  state.clockHour = state.clockHour >= 12 ? 1 : state.clockHour + 1;
  sfx.gear();
  if (state.clockHour === CLOCK_TARGET) {
    f.escaped = true;
    finishedIn = elapsed();
    screen = 'end';
    sfx.bell(); sfx.chime();
    say('Midnight, forwards at last. The star gate opens onto dawn.');
  } else {
    say(`The hour hand creeps to ${state.clockHour}:00. Midnight is the key.`);
  }
  save();
}

function useHint() {
  const room = state.room;
  const level = Math.min(hintLevel[room], HINTS[room].length - 1);
  hintText = HINTS[room][level];
  hintLevel[room] += 1;
  state.hintsUsed += 1;
  sfx.click();
  say(`Hint: ${hintText}`, 6);
  save();
}

function startGame() {
  state = freshState();
  hintLevel = [0, 0, 0];
  hintText = '';
  startedAt = performance.now() / 1000;
  screen = 'room';
  sfx.ensure(); sfx.rainStart(); sfx.unlock();
  say('Midnight is running backwards. Climb: free the gears first.', 5);
  save();
}

function act(id) {
  const f = state.flags;
  sfx.ensure();
  if (id === 'start') { startGame(); return; }
  if (id === 'again') { startGame(); return; }
  if (id === 'hint') { useHint(); return; }
  if (id === 'mute') { sfx.toggleMute(); say(sfx.muted ? 'Sound off.' : 'Sound on.'); return; }
  if (id === 'wrench') { give('wrench'); return; }
  if (id === 'oil') { give('oil'); return; }
  if (id === 'key') { give('key'); return; }
  if (id === 'shard1') { give('shard1'); return; }
  if (id === 'shard2') { give('shard2'); return; }
  if (id === 'shard3') { give('shard3'); return; }
  if (id === 'chart' && state.room === 1) { give('chart'); return; }
  if (id === 'chart') {
    f.chartOpen = !f.chartOpen;
    sfx.click();
    say(f.chartOpen ? 'The chart: Comet first, then Owl, then Key.' : 'You roll the chart closed.');
    return;
  }
  if (id === 'sheet') {
    if (!has('sheet')) { give('sheet'); f.sheetOpen = true; }
    else { f.sheetOpen = !f.sheetOpen; sfx.click(); }
    if (f.sheetOpen) say('Sheet music, in a careful hand: Mi – Do – La – Re – Mi.', 5);
    save();
    return;
  }
  if (id === 'clockface') {
    sfx.click();
    say('The wall clock runs backwards, ticking its gears in order: III – I – IV – II.', 5);
    return;
  }
  if (id === 'rusty') {
    if (f.oiled) { say('The hub glistens with oil, ready to turn.'); return; }
    if (has('oil')) {
      f.oiled = true;
      sfx.gear();
      say(has('wrench')
        ? 'Oil, then a wrench-turn: the hub breaks free with a sigh of steam.'
        : 'Oil soaks the rust. The hub can turn now — barely.');
    } else {
      sfx.wrong();
      say('Rusted solid. An oil can would loosen this hub.');
    }
    save();
    return;
  }
  if (id.startsWith('gear')) { pressGear(Number(id.slice(4))); return; }
  if (id.startsWith('fork')) { pressFork(Number(id.slice(4))); return; }
  if (id.startsWith('dial')) { pressDial(Number(id.slice(4))); return; }
  if (id === 'bell') {
    if (f.bellSolved) { sfx.bell(); say('The bell tolls forwards now. The tower approves.'); }
    else say('The great bell sleeps. Only the right five notes can wake it.');
    return;
  }
  if (id === 'telescope') {
    sfx.click();
    say(f.starSolved
      ? 'Through the telescope: dawn, one gate away.'
      : 'The telescope points at three bright stars: a comet, an owl, a key.', 5);
    return;
  }
  if (id === 'gate') { pressGate(); return; }
  if (id === 'door1') {
    if (has('key')) {
      state.room = 1; f.room1 = true; sfx.unlock();
      say('The copper key turns. Up into the bell chamber.');
    } else {
      sfx.wrong();
      say('Locked. A copper keyhole, green with age. The gears must hide its key.');
    }
    save();
    return;
  }
  if (id === 'door2') {
    if (f.bellSolved) {
      state.room = 2; f.room2 = true; sfx.unlock();
      say('The stair door swings wide. The observatory smells of rain and starlight.');
    } else {
      sfx.wrong();
      say('Barred by silence. Wake the bell and the way up will open.');
    }
    save();
    return;
  }
  if (id === 'down') {
    state.room = Math.max(0, state.room - 1);
    sfx.click();
    say(ROOM_NAMES[state.room]);
    save();
  }
}

// ---- HUD, inventory, overlays (drawn over the scene) ----
function pill(x, y, w, h, fill) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, h / 2);
  ctx.fillStyle = fill;
  ctx.fill();
}
function drawItemIcon(item, x, y, s) {
  ctx.save();
  ctx.translate(x, y);
  ctx.lineWidth = 3;
  ctx.strokeStyle = '#e8b34b';
  ctx.fillStyle = '#e8b34b';
  if (item === 'wrench') {
    ctx.beginPath(); ctx.arc(-s * 0.25, -s * 0.25, s * 0.32, 0.6, 5.2); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-s * 0.05, -s * 0.05); ctx.lineTo(s * 0.45, s * 0.45); ctx.stroke();
  } else if (item === 'oil') {
    ctx.beginPath(); ctx.roundRect(-s * 0.3, -s * 0.1, s * 0.6, s * 0.55, 4); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(0, -s * 0.1); ctx.lineTo(s * 0.4, -s * 0.5); ctx.stroke();
  } else if (item === 'key') {
    ctx.beginPath(); ctx.arc(-s * 0.28, 0, s * 0.3, 0, 7); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(s * 0.5, 0);
    ctx.moveTo(s * 0.32, 0); ctx.lineTo(s * 0.32, s * 0.28);
    ctx.moveTo(s * 0.5, 0); ctx.lineTo(s * 0.5, s * 0.34); ctx.stroke();
  } else if (item === 'sheet' || item === 'chart') {
    ctx.fillStyle = '#f2e3bb';
    ctx.beginPath(); ctx.roundRect(-s * 0.38, -s * 0.45, s * 0.76, s * 0.9, 3); ctx.fill();
    ctx.strokeStyle = '#7a5a22'; ctx.lineWidth = 2;
    for (let i = 0; i < 3; i++) {
      ctx.beginPath();
      ctx.moveTo(-s * 0.26, -s * 0.2 + i * s * 0.24);
      ctx.lineTo(s * 0.26, -s * 0.2 + i * s * 0.24);
      ctx.stroke();
    }
    if (item === 'chart') {
      ctx.fillStyle = '#31567d';
      ctx.beginPath(); ctx.arc(0, -s * 0.28, s * 0.1, 0, 7); ctx.fill();
    }
  } else { // shards
    ctx.beginPath();
    ctx.moveTo(0, -s * 0.55); ctx.lineTo(s * 0.2, s * 0.1);
    ctx.lineTo(s * 0.05, s * 0.5); ctx.lineTo(-s * 0.18, s * 0.05);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#fff3cf';
    ctx.beginPath(); ctx.arc(0, -s * 0.18, s * 0.09, 0, 7); ctx.fill();
  }
  ctx.restore();
}

function drawHud(t) {
  if (screen === 'title') {
    pill(330, 424, 300, 56, hover === 'start' ? 'rgba(232,179,75,.95)' : 'rgba(20,52,44,.88)');
    ctx.fillStyle = hover === 'start' ? '#17352c' : '#f2e3bb';
    ctx.font = '700 24px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText('Begin the climb', 480, 460);
    ctx.font = '16px Georgia, serif';
    ctx.fillStyle = 'rgba(242,227,187,.85)';
    ctx.fillText('Click to explore · collect · solve three locks · H for a hint', 480, 512);
    return;
  }
  // top bar
  const grad = ctx.createLinearGradient(0, 0, 0, 62);
  grad.addColorStop(0, 'rgba(5,18,15,.88)');
  grad.addColorStop(1, 'rgba(5,18,15,0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, W, 62);
  ctx.textAlign = 'left';
  ctx.fillStyle = '#f2e3bb';
  ctx.font = '700 21px Georgia, serif';
  ctx.fillText(screen === 'end' ? 'The Star Gate' : ROOM_NAMES[state.room], 20, 30);
  ctx.font = 'italic 15px Georgia, serif';
  ctx.fillStyle = 'rgba(242,227,187,.8)';
  ctx.fillText(screen === 'end' ? 'Time runs forwards again.' : OBJECTIVES[state.room], 20, 52);
  ctx.textAlign = 'right';
  ctx.font = '700 20px Georgia, serif';
  ctx.fillStyle = '#e8b34b';
  ctx.fillText(`⏳ ${fmt(elapsed())}`, 778, 32);
  ctx.font = '14px Georgia, serif';
  ctx.fillText(`shards ${shardCount()}/3`, 778, 52);
  // mute + hint buttons
  for (const [id, x, label] of [['mute', 820, sfx.muted ? '✕' : '♪'], ['hint', 884, '? Hint']]) {
    pill(x - (id === 'hint' ? 42 : 24), 12, id === 'hint' ? 84 : 48, 38,
      hover === id ? 'rgba(232,179,75,.95)' : 'rgba(20,52,44,.85)');
    ctx.fillStyle = hover === id ? '#17352c' : '#f2e3bb';
    ctx.font = '700 17px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText(label, x, 37);
  }
  if (screen === 'end') {
    const r = rating(finishedIn, state.hintsUsed);
    pill(280, 330, 400, 118, 'rgba(7,20,17,.82)');
    ctx.fillStyle = '#f2e3bb';
    ctx.font = '700 30px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText(`You escaped in ${fmt(finishedIn)}`, 480, 372);
    ctx.font = '19px Georgia, serif';
    ctx.fillText(`Hints used: ${state.hintsUsed}   ·   Keeper's grade: ${r}`, 480, 402);
    ctx.font = 'italic 16px Georgia, serif';
    ctx.fillText('The tower ticks forwards. Dawn keeps your name.', 480, 428);
    pill(330, 434, 300, 56, hover === 'again' ? 'rgba(232,179,75,.95)' : 'rgba(20,52,44,.9)');
    ctx.fillStyle = hover === 'again' ? '#17352c' : '#f2e3bb';
    ctx.font = '700 23px Georgia, serif';
    ctx.fillText('Climb again', 480, 470);
    return;
  }
  // inventory bar
  ctx.fillStyle = 'rgba(5,18,15,.88)';
  ctx.fillRect(0, 486, W, 54);
  ctx.strokeStyle = 'rgba(232,179,75,.5)';
  ctx.beginPath(); ctx.moveTo(0, 486); ctx.lineTo(W, 486); ctx.stroke();
  ctx.textAlign = 'left';
  ctx.fillStyle = 'rgba(242,227,187,.75)';
  ctx.font = '700 13px Georgia, serif';
  ctx.fillText('INVENTORY', 16, 519);
  if (!state.items.length) {
    ctx.font = 'italic 15px Georgia, serif';
    ctx.fillText('empty — click the room to search it', 116, 519);
  }
  const slotW = Math.min(104, (W - 126) / Math.max(1, state.items.length));
  state.items.forEach((item, i) => {
    const x = 118 + i * slotW;
    const sel = state.selected === item;
    pill(x, 492, slotW - 8, 42, sel ? 'rgba(232,179,75,.95)' : 'rgba(28,66,55,.9)');
    drawItemIcon(item, x + 20, 513, 24);
    ctx.fillStyle = sel ? '#17352c' : '#f2e3bb';
    ctx.font = `700 ${slotW < 104 ? 11 : 13}px Georgia, serif`;
    ctx.fillText(ITEM_INFO[item].name.replace('Hour-hand ', ''), x + 36, 518, slotW - 42);
  });
  // hover label
  const spot = hotspots().find(h => h.id === hover);
  if (spot && hover !== 'hint' && hover !== 'mute') {
    ctx.font = '700 16px Georgia, serif';
    const w = ctx.measureText(spot.label).width + 28;
    const x = Math.min(Math.max(spot.x - w / 2, 8), W - w - 8);
    const y = Math.max(66, spot.y - spot.r - 44);
    pill(x, y, w, 32, 'rgba(7,20,17,.88)');
    ctx.fillStyle = '#f2e3bb';
    ctx.textAlign = 'center';
    ctx.fillText(spot.label, x + w / 2, y + 21);
  }
  // message toast
  if (message && t < messageUntil) {
    ctx.font = '17px Georgia, serif';
    const w = Math.min(860, ctx.measureText(message).width + 40);
    pill((W - w) / 2, 66, w, 38, 'rgba(7,20,17,.9)');
    ctx.strokeStyle = 'rgba(232,179,75,.65)';
    ctx.beginPath(); ctx.roundRect((W - w) / 2, 66, w, 38, 19); ctx.stroke();
    ctx.fillStyle = '#f6ead0';
    ctx.textAlign = 'center';
    ctx.fillText(message, W / 2, 90, 830);
  }
  // sheet / chart overlay
  const f = state.flags;
  if ((f.sheetOpen && state.room === 1) || (f.chartOpen && state.room === 2)) {
    const sheet = f.sheetOpen && state.room === 1;
    ctx.save();
    ctx.translate(480, 238); ctx.rotate(-0.02);
    ctx.fillStyle = '#f2e3bb';
    ctx.beginPath(); ctx.roundRect(-210, -104, 420, 208, 8); ctx.fill();
    ctx.strokeStyle = '#7a5a22'; ctx.lineWidth = 3; ctx.stroke();
    ctx.fillStyle = '#4a3512';
    ctx.textAlign = 'center';
    ctx.font = '700 24px Georgia, serif';
    ctx.fillText(sheet ? 'Torn sheet music' : 'Star chart fragment', 0, -62);
    ctx.font = 'italic 16px Georgia, serif';
    ctx.fillText(sheet ? 'in the old keeper\u2019s hand:' : 'three stars, in climbing order:', 0, -34);
    ctx.font = '700 34px Georgia, serif';
    ctx.fillStyle = '#17352c';
    ctx.fillText(sheet ? 'Mi – Do – La – Re – Mi' : 'Comet – Owl – Key', 0, 22);
    if (sheet) {
      BELL_ORDER.forEach((fi, i) => {
        ctx.fillStyle = FORK_NOTES[fi].color;
        ctx.beginPath(); ctx.arc(-96 + i * 48, 58, 15, 0, 7); ctx.fill();
        ctx.fillStyle = '#17352c';
        ctx.font = '700 13px Georgia, serif';
        ctx.fillText(FORK_NOTES[fi].name, -96 + i * 48, 63);
      });
    } else {
      ctx.font = '30px Georgia, serif';
      ctx.fillText('☄   🦉   🗝', 0, 66);
    }
    ctx.font = 'italic 14px Georgia, serif';
    ctx.fillStyle = '#7a5a22';
    ctx.fillText('click the paper again to put it away', 0, 92);
    ctx.restore();
  }
}

// ---- input ----
function toGame(ev) {
  const r = canvas.getBoundingClientRect();
  return {
    x: (ev.clientX - r.left) / r.width * W,
    y: (ev.clientY - r.top) / r.height * H,
  };
}
function spotAt(x, y) {
  // inventory first
  if (screen === 'room' && y > 486) {
    const slotW = Math.min(104, (W - 126) / Math.max(1, state.items.length));
    const i = Math.floor((x - 118) / slotW);
    if (i >= 0 && i < state.items.length && x > 118) return { id: `item:${state.items[i]}` };
    return null;
  }
  const list = hotspots();
  for (let i = list.length - 1; i >= 0; i--) {
    const h = list[i];
    const dx = x - h.x, dy = y - h.y;
    if (dx * dx + dy * dy <= h.r * h.r) return h;
  }
  return null;
}
canvas.addEventListener('pointermove', ev => {
  const p = toGame(ev);
  const s = spotAt(p.x, p.y);
  hover = s ? s.id : null;
  canvas.style.cursor = hover ? 'pointer' : 'default';
});
canvas.addEventListener('pointerdown', ev => {
  canvas.focus();
  const p = toGame(ev);
  const s = spotAt(p.x, p.y);
  if (!s) {
    if (screen === 'room') { sfx.click(); say('Dust, rain on glass, and backward ticking. Nothing here.'); }
    return;
  }
  if (s.id.startsWith('item:')) {
    const item = s.id.slice(5);
    state.selected = state.selected === item ? null : item;
    sfx.click();
    say(`${ITEM_INFO[item].name}: ${ITEM_INFO[item].desc}`);
    if (item === 'sheet') act('sheet');
    if (item === 'chart' && state.room === 2) act('chart');
    return;
  }
  act(s.id);
});
canvas.addEventListener('keydown', ev => {
  const k = ev.key.toLowerCase();
  if (screen === 'title' && (k === 'enter' || k === ' ')) { act('start'); return; }
  if (screen === 'end' && (k === 'enter' || k === 'r')) { act('again'); return; }
  if (screen !== 'room') return;
  if (k === 'h') useHint();
  if (k === 'm') act('mute');
  if (k === 'arrowdown' || k === 's') { if (state.room > 0) act('down'); }
  if (k === 'arrowup' || k === 'w') {
    if (state.room === 0 && has('key')) act('door1');
    else if (state.room === 1 && state.flags.bellSolved) act('door2');
  }
  const num = Number(k);
  if (num >= 1 && num <= 5 && state.room === 1) pressFork(num - 1);
});

// ---- screenshot presets (?shot=gear|bell|stars|end|title) ----
function applyShot(name) {
  if (!name || name === 'title') return;
  startedAt = performance.now() / 1000 - 214;
  screen = 'room';
  state.items = ['wrench', 'oil'];
  state.flags.oiled = true;
  state.gearProgress = [2, 0];
  say('Gear I meshes. 2 of 4 in place.', 9999);
  if (name === 'gear') return;
  state.flags.gearSolved = true;
  state.items.push('shard1', 'key', 'sheet');
  state.room = 1;
  state.bellProgress = [2, 0, 4];
  say('La rings true. 3 of 5 notes.', 9999);
  if (name === 'bell') return;
  state.flags.bellSolved = true;
  state.items.push('shard2', 'chart');
  state.room = 2;
  state.dials = [2, 0, 3];
  say('The dials read Comet – Owl – Wolf. The chart shows the true order.', 9999);
  if (name === 'stars') return;
  state.dials = [2, 0, 1];
  state.flags.starSolved = true;
  state.flags.shardsFitted = true;
  state.items.push('shard3');
  state.clockHour = 12;
  finishedIn = 214;
  state.hintsUsed = 1;
  screen = 'end';
  say('Midnight, forwards at last. The star gate opens onto dawn.', 9999);
}
applyShot(new URLSearchParams(location.search).get('shot'));

// ---- main loop ----
function frame(nowMs) {
  const t = nowMs / 1000;
  if (screen === 'room' && t > thunderAt) {
    thunderAt = t + 9 + Math.random() * 14;
    if (sfx.ctx) sfx.thunder();
  }
  drawScene(ctx, {
    screen, room: state.room, state, hover,
    message, hintText, elapsed: elapsed(), hintsUsed: state.hintsUsed,
  }, t);
  drawHud(t);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

// Test hook: lets a headless check play the whole escape without pixels.
window.__game = {
  get screen() { return screen; },
  get state() { return state; },
  act, startGame, hotspots,
};
