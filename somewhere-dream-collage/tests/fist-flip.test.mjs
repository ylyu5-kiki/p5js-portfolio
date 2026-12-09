import test from 'node:test';
import assert from 'node:assert/strict';
import { describeHand, FistFlipGesture } from '../gestures.mjs';

function foldedHand() {
  const points = Array.from({ length: 21 }, () => ({ x: .5, y: .5 }));
  points[0] = { x: .50, y: .84 };
  points[4] = { x: .43, y: .56 };
  for (const [base, x] of [[5, .41], [9, .48], [13, .55], [17, .62]]) {
    points[base] = { x, y: .52 };
    points[base + 1] = { x, y: .44 };
    points[base + 3] = { x, y: .58 };
  }
  return points;
}

test('a tight fist is distinct from a pinch, V sign, straight hand and thumbs-up', () => {
  const points = foldedHand();
  assert.ok(describeHand(points).ratio < .30);
  assert.equal(describeHand(points).pose, 'fist');
  assert.equal(describeHand(points.map(({ x, y }) => ({ x: y, y: -x }))).pose, 'fist');
  points[4] = { x: .42, y: .18 };
  assert.notEqual(describeHand(points).pose, 'fist');
  points[8] = { ...points[4] };
  assert.equal(describeHand(points).pose, 'neutral');
  points[4] = { x: .25, y: .53 };
  points[12].y = .16;
  assert.equal(describeHand(points).pose, 'peace');
  points[16].y = .2; points[20].y = .24;
  assert.equal(describeHand(points).pose, 'open');
});

const fist = { ...describeHand(foldedHand()), label: 'Right', x: .5, y: .5 };
const open = { ...fist, pose: 'open', ratio: 1.1 };
const pinch = { ...fist, pose: 'neutral', ratio: .15 };
function hold(gesture, start, end, target = 'wing', hand = fist, busy = false) {
  const flips = [];
  for (let now = start; now <= end; now += 100) {
    const result = gesture.update(hand, target, busy, now);
    if (result.flip) flips.push(result.flip);
  }
  return flips;
}

test('one fist mirrors once after 700 ms and reopening cannot activate a pinch', () => {
  const gesture = new FistFlipGesture();
  assert.deepEqual(hold(gesture, 0, 600), []);
  assert.deepEqual(gesture.update(fist, 'wing', false, 700), { claimed: true, progress: 1, flip: 'wing' });
  assert.deepEqual(hold(gesture, 800, 2500, 'moon'), []);
  assert.equal(gesture.update(pinch, 'wing', false, 2600).claimed, true);
  assert.equal(gesture.update(open, 'wing', false, 2700).claimed, true);
  assert.equal(gesture.update(open, 'wing', false, 2900).claimed, false);
  assert.deepEqual(hold(gesture, 3000, 3700), ['wing']);
});

test('changing target or hand, losing tracking, or leaving the canvas restarts the hold', () => {
  for (const interrupt of ['target', 'unavailable', 'hand', 'gap', 'open']) {
    const gesture = new FistFlipGesture();
    hold(gesture, 0, 600);
    if (interrupt === 'target') gesture.update(fist, 'moon', false, 650);
    if (interrupt === 'unavailable') gesture.update(fist, null, false, 650);
    if (interrupt === 'hand') gesture.update({ ...fist, label: 'Left' }, 'wing', false, 650);
    if (interrupt === 'open') gesture.update(open, 'wing', false, 650);
    const resume = interrupt === 'gap' ? 950 : 700;
    assert.deepEqual(hold(gesture, resume, resume + 600), [], interrupt);
    assert.deepEqual(hold(gesture, resume + 700, resume + 700), ['wing'], interrupt);
  }
});

test('forming a fist during a drag or captured UI pinch requires release before flipping', () => {
  const gesture = new FistFlipGesture();
  assert.equal(gesture.update(fist, null, true, 0).claimed, true);
  assert.deepEqual(hold(gesture, 100, 1800), []);
  hold(gesture, 1900, 2100, null, open);
  assert.deepEqual(hold(gesture, 2200, 2900), ['wing']);
});
