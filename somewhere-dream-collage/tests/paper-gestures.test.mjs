import test from 'node:test';
import assert from 'node:assert/strict';
import { isPaperPlanePose, PaperLayerGesture, FoldTrayGesture, ScissorCutGesture } from '../paper-gestures.mjs';
import { describeHand } from '../gestures.mjs';

const layerInput = (y = .5, overrides = {}) => ({ itemId: 'a', hand: 'Left', table: 'Right', x: .4, y, tableX: .7, tableY: .6, ...overrides });
test('an unrelated open hand cannot interrupt dragging; the paper palm starts below and nearby', () => {
  const hand = { x: .5, y: .35 };
  assert.equal(isPaperPlanePose(hand, { pose: 'open', x: .6, y: .6 }), true);
  for (const other of [null, { pose: 'open', x: .9, y: .6 }, { pose: 'open', x: .5, y: .2 }, { pose: 'open', x: .5, y: .36 }, { pose: 'neutral', x: .6, y: .6 }]) {
    assert.equal(isPaperPlanePose(hand, other), false);
  }
});

test('an active paper plane allows pressing across it, but closing the palm resumes ordinary manipulation', () => {
  assert.equal(isPaperPlanePose({ x: .5, y: .7 }, { pose: 'open', x: .5, y: .6 }, true), true);
  assert.equal(isPaperPlanePose({ x: .5, y: .7 }, { pose: 'neutral', x: .5, y: .6 }, true), false);
});
function layerSamples(gesture, input, from, to) {
  const actions = [];
  for (let now = from; now <= to; now += 50) {
    const result = gesture.update(input, now); if (result.action) actions.push(result.action);
  }
  return actions;
}

for (const [name, y] of [['front', .35], ['back', .65]]) test(`a held cutout moves directly to ${name} after a deliberate relative move and pause`, () => {
  const gesture = new PaperLayerGesture(); gesture.update(layerInput(), 0);
  assert.deepEqual(layerSamples(gesture, layerInput(y), 50, 450), []);
  assert.equal(gesture.update(layerInput(y), 500).action, name);
  assert.deepEqual(layerSamples(gesture, layerInput(y), 550, 2000), []);
});

test('moving both hands together or sideways does not change layer', () => {
  for (const input of [layerInput(.35, { tableY: .45 }), layerInput(.35, { x: .65 }), layerInput(.46)]) {
    const gesture = new PaperLayerGesture(); gesture.update(layerInput(), 0);
    assert.deepEqual(layerSamples(gesture, input, 50, 2000), []);
  }
});

test('layer selection requires a stable pause and cancels on tracking gaps', () => {
  const gesture = new PaperLayerGesture(); gesture.update(layerInput(), 0);
  layerSamples(gesture, layerInput(.35), 50, 350);
  assert.equal(gesture.update(layerInput(.30), 400).progress, 0);
  assert.equal(gesture.update(layerInput(.30), 800).progress, 0);
  assert.deepEqual(layerSamples(gesture, layerInput(.30), 850, 1500), []);
});

test('changing cutouts or hands rebases the layer gesture without applying an old command', () => {
  const gesture = new PaperLayerGesture(); gesture.update(layerInput(), 0);
  layerSamples(gesture, layerInput(.35), 50, 400);
  assert.equal(gesture.update(layerInput(.35, { itemId: 'b' }), 450).mode, 'ready');
  assert.equal(gesture.update(layerInput(.2, { itemId: 'b', hand: 'Right', table: 'Left' }), 500).mode, 'ready');
});

test('one palm chord fires once, release jitter cannot rearm it, stable release can', () => {
  const gesture = new PaperLayerGesture(); gesture.update(layerInput(), 0);
  assert.deepEqual(layerSamples(gesture, layerInput(.35), 50, 500), ['front']);
  gesture.update(null, 550);
  assert.equal(gesture.update(layerInput(.35), 650).action, null);
  assert.deepEqual(layerSamples(gesture, layerInput(.7), 700, 1300), []);
  gesture.update(null, 1350); gesture.update(null, 1600);
  gesture.update(layerInput(), 1650);
  assert.deepEqual(layerSamples(gesture, layerInput(.65), 1700, 2200), ['back']);
});

const foldInput = (distance, labels = ['Left', 'Right']) => ({ distance, labels });
test('two open palms fold the tray only after a substantial contraction and a pause', () => {
  const gesture = new FoldTrayGesture(); gesture.update(foldInput(.6), 0);
  let result;
  for (let now = 50; now <= 300; now += 50) result = gesture.update(foldInput(.3), now);
  assert.equal(result.action, false);
  assert.equal(gesture.update(foldInput(.3), 350).action, true);
  for (let now = 400; now <= 2000; now += 50) assert.equal(gesture.update(foldInput(.3), now).action, false);
});

test('stationary close palms and minor contractions never hide the tray', () => {
  for (const [start, end] of [[.15, .08], [.6, .5], [.6, .6]]) {
    const gesture = new FoldTrayGesture(); gesture.update(foldInput(start), 0);
    for (let now = 50; now <= 1500; now += 50) assert.equal(gesture.update(foldInput(end), now).action, false);
  }
});

test('folding is independent of detection order and requires release before repeating', () => {
  const gesture = new FoldTrayGesture(); gesture.update(foldInput(.6), 0);
  for (let now = 50; now <= 350; now += 50) gesture.update(foldInput(.3, ['Right', 'Left']), now);
  gesture.update(null, 400);
  assert.equal(gesture.update(foldInput(.6), 500).action, false);
  for (let now = 550; now <= 1000; now += 50) assert.equal(gesture.update(foldInput(.3), now).action, false);
  gesture.update(null, 1050); gesture.update(null, 1300);
  gesture.update(foldInput(.6), 1350);
  for (let now = 1400; now <= 1650; now += 50) gesture.update(foldInput(.3), now);
  assert.equal(gesture.update(foldInput(.3), 1700).action, true);
});

test('a tracking interruption cancels an unfinished fold', () => {
  const gesture = new FoldTrayGesture(); gesture.update(foldInput(.6), 0);
  gesture.update(foldInput(.3), 100); gesture.update(foldInput(.3), 200);
  assert.equal(gesture.update(foldInput(.3), 600).progress, 0);
});

const cutInput = (gap, overrides = {}) => ({ itemId: 'a', label: 'Left', x: .5, y: .5, gap, ...overrides });
function snip(gesture, start, overrides = {}) {
  const results = [];
  for (const [offset, gap] of [[0, .6], [50, .6], [100, .6], [150, .1], [200, .1], [250, .1]]) {
    results.push(gesture.update(cutInput(gap, overrides), start + offset));
  }
  return results;
}

test('two complete scissor snips remove a cutout exactly once', () => {
  const gesture = new ScissorCutGesture();
  assert.ok(snip(gesture, 0).every(result => !result.action));
  assert.equal(snip(gesture, 300).at(-1).action, 'a');
  assert.ok(snip(gesture, 600).every(result => !result.action));
});

test('a sustained V fills the ring for 800 ms and cuts once', () => {
  const gesture = new ScissorCutGesture();
  for (let now = 0; now < 800; now += 50) {
    const result = gesture.update(cutInput(now === 450 ? .38 : .6), now);
    assert.equal(result.action, null);
    assert.equal(result.progress, now / 800);
  }
  assert.deepEqual(gesture.update(cutInput(.6), 800), { action: 'a', progress: 1 });
  for (let now = 850; now <= 4000; now += 50) assert.equal(gesture.update(cutInput(.6), now).action, null);
});

test('closed fingers and rapid open-close jitter never delete', () => {
  for (const gap of [.1, .3]) {
    const gesture = new ScissorCutGesture();
    for (let now = 0; now <= 3000; now += 50) assert.equal(gesture.update(cutInput(gap), now).action, null);
  }
  const jitter = new ScissorCutGesture();
  for (let now = 0; now <= 2000; now += 50) assert.equal(jitter.update(cutInput(now % 100 ? .1 : .6), now).action, null);
});

test('interrupted V holds require a fresh 800 ms on the same cutout and hand', () => {
  for (const interrupt of [null, cutInput(.1), cutInput(.6, { label: 'Right' }), cutInput(.6, { itemId: 'b' }), cutInput(.6, { x: .8 })]) {
    const gesture = new ScissorCutGesture();
    for (let now = 0; now <= 700; now += 100) gesture.update(cutInput(.6), now);
    assert.equal(gesture.update(interrupt, 750).action, null);
    for (let now = 800; now < 1600; now += 100) assert.equal(gesture.update(cutInput(.6), now).action, null);
    assert.equal(gesture.update(cutInput(.6), 1600).action, 'a');
  }
});

test('a tracking gap restarts a V hold; time with closed fingers never leaks into it', () => {
  const gesture = new ScissorCutGesture();
  for (let now = 0; now <= 600; now += 100) gesture.update(cutInput(.6), now);
  assert.deepEqual(gesture.update(cutInput(.6), 900), { action: null, progress: 0 });
  for (let now = 1000; now <= 3400; now += 100) gesture.update(cutInput(.1), now);
  for (let now = 3500; now < 4300; now += 100) assert.equal(gesture.update(cutInput(.6), now).action, null);
  assert.equal(gesture.update(cutInput(.6), 4300).action, 'a');
});

test('moving away, switching cutouts, changing hands or losing tracking cancels scissors', () => {
  for (const interruption of ['move', 'item', 'hand', 'lost', 'gap']) {
    const gesture = new ScissorCutGesture(); snip(gesture, 0);
    const overrides = interruption === 'item' ? { itemId: 'b' } : interruption === 'hand' ? { label: 'Right' } : interruption === 'move' ? { x: .8 } : {};
    if (interruption === 'lost') gesture.update(null, 300);
    if (interruption === 'move') gesture.update(cutInput(.6, overrides), 300);
    const start = interruption === 'gap' ? 700 : 350;
    assert.ok(snip(gesture, start, overrides).every(result => !result.action), interruption);
  }
});

test('scissors time out rather than retaining one old cut indefinitely', () => {
  const gesture = new ScissorCutGesture(); snip(gesture, 0);
  for (let now = 300; now <= 2800; now += 50) gesture.update(cutInput(.3), now);
  assert.ok(snip(gesture, 2850).every(result => !result.action));
});

test('open and closed scissor landmarks both retain the required two-finger pose', () => {
  const points = Array.from({ length: 21 }, () => ({ x: .5, y: .6 }));
  points[0] = { x: .5, y: .9 }; points[9] = { x: .5, y: .55 }; points[4] = { x: .15, y: .6 };
  for (const [index, x] of [[6, .4], [10, .6], [14, .6], [18, .7]]) points[index] = { x, y: .45 };
  points[16] = { x: .6, y: .65 }; points[20] = { x: .7, y: .7 };
  const gesture = new ScissorCutGesture(); let action = null;
  for (let now = 0; now <= 550; now += 50) {
    const open = now % 300 < 150;
    points[8] = { x: open ? .4 : .49, y: .15 };
    points[12] = { x: open ? .6 : .51, y: .15 };
    const hand = describeHand(points);
    assert.equal(hand.pose, 'peace');
    assert.ok(open ? hand.scissorGap > .42 : hand.scissorGap < .22);
    action = gesture.update(cutInput(hand.scissorGap), now).action || action;
  }
  assert.equal(action, 'a');
});
