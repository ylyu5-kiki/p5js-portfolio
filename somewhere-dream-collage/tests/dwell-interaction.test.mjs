import test from 'node:test';
import assert from 'node:assert/strict';
import { DwellSelection, TwoPalmMenu, PalmRotation, palmAngle } from '../gestures.mjs';

const sample = (target = 'asset:door', x = .5, y = .5, blocked = false) => ({ target, x, y, blocked });
function hover(dwell, input, from, until) {
  let result;
  for (let time = from; time <= until; time += 50) result = dwell.update(input, time);
  return result;
}

test('a steady one-second hover selects exactly one copy', () => {
  const dwell = new DwellSelection();
  assert.equal(hover(dwell, sample(), 0, 950).action, null);
  const chosen = dwell.update(sample(), 1000);
  assert.equal(chosen.action, 'asset:door');
  assert.equal(hover(dwell, sample(), 1050, 5000).action, null);
});

test('leaving a chosen sticker and returning requires a fresh full countdown', () => {
  const dwell = new DwellSelection();
  hover(dwell, sample(), 0, 1000); hover(dwell, sample(null), 1050, 2000);
  assert.equal(hover(dwell, sample(), 2050, 3000).action, null);
  assert.equal(dwell.update(sample(), 3050).action, 'asset:door');
});

test('a different target starts its own countdown on the very next sample', () => {
  const dwell = new DwellSelection();
  hover(dwell, sample(), 0, 1000);
  assert.equal(hover(dwell, sample('asset:moon'), 1050, 1550).progress, .5);
  assert.equal(hover(dwell, sample('asset:moon'), 1600, 2000).action, null);
  assert.equal(dwell.update(sample('asset:moon'), 2050).action, 'asset:moon');
});

test('placing over a tray picture suppresses repeats on that source only', () => {
  const dwell = new DwellSelection();
  dwell.capture('asset:door');
  assert.equal(hover(dwell, sample(), 0, 1500).action, null);
  assert.equal(hover(dwell, sample('control:flip'), 1550, 2550).action, 'control:flip');
});

test('switching target, moving too far, pinching or tracking gaps cancel elapsed dwell time', () => {
  for (const interruption of ['target', 'movement', 'blocked', 'gap']) {
    const dwell = new DwellSelection(); hover(dwell, sample(), 0, 700);
    const input = interruption === 'target' ? sample('asset:moon') : interruption === 'movement' ? sample('asset:door', .7) : sample();
    if (interruption === 'blocked') dwell.update(sample('asset:door', .5, .5, true), 750);
    else if (interruption !== 'gap') dwell.update(input, 750);
    const time = interruption === 'gap' ? 1500 : 800;
    const result = dwell.update(input, time);
    assert.equal(result.action, null, interruption);
    assert.ok(result.progress < .1, interruption);
  }
});

test('small hand tremors keep countdown progress and stable departures are required', () => {
  const dwell = new DwellSelection();
  hover(dwell, sample(), 0, 450);
  assert.equal(dwell.update(sample('asset:door', .52, .51), 500).progress, .5);
  hover(dwell, sample(), 550, 1000);
  hover(dwell, sample(), 1050, 2000);
  dwell.update(sample(null), 2050); dwell.update(sample(), 2150);
  assert.equal(hover(dwell, sample(), 2200, 4000).action, null);
});

test('two open palms need 450 ms and cannot reopen a manually hidden tray until released', () => {
  const menu = new TwoPalmMenu(); let result;
  for (let now = 0; now <= 400; now += 50) result = menu.update(true, now);
  assert.equal(result.action, false); assert.equal(menu.update(true, 450).action, true);
  for (let now = 500; now <= 3000; now += 50) assert.equal(menu.update(true, now).action, false);
  menu.update(false, 3050); menu.update(true, 3150);
  assert.equal(menu.update(true, 3200).action, false);
  menu.update(false, 3250); menu.update(false, 3500);
  for (let now = 3550; now <= 3950; now += 50) assert.equal(menu.update(true, now).action, false);
  assert.equal(menu.update(true, 4000).action, true);
});

test('two-palm menu dwell cancels while dragging, locked or tracking is interrupted', () => {
  const menu = new TwoPalmMenu();
  menu.update(true, 0); menu.update(true, 200);
  assert.equal(menu.update(true, 400, true).progress, 0);
  assert.equal(menu.update(true, 600).progress, 0);
  assert.equal(menu.update(true, 1000).progress, 0);
  assert.equal(menu.update(false, 1050).action, false);
});

test('open palm rotation ignores jitter, follows the hand and starts one undo step', () => {
  const palm = new PalmRotation();
  const intent = angle => ({ itemId: 'a', label: 'Left', angle, rotation: 0 });
  assert.equal(palm.update(intent(0)).changed, false);
  assert.equal(palm.update(intent(.02)).changed, false);
  const moved = palm.update(intent(.5));
  assert.equal(moved.started, true); assert.ok(moved.rotation > 0);
  assert.equal(palm.update(intent(.6)).started, false);
  for (let i = 0; i < 20; i++) palm.update(intent(.6));
  assert.ok(Math.abs(palm.state.applied - .6) < .005);
});

test('palm turns cross the angle boundary without jumping and reset on hand/item changes', () => {
  const palm = new PalmRotation();
  palm.update({ itemId: 'a', label: 'Left', angle: Math.PI - .1, rotation: .7 });
  const crossed = palm.update({ itemId: 'a', label: 'Left', angle: -Math.PI + .1, rotation: .7 });
  assert.ok(crossed.rotation > .7 && crossed.rotation < 1);
  assert.equal(palm.update({ itemId: 'b', label: 'Left', angle: 0, rotation: 2 }).rotation, 2);
  assert.equal(palm.update({ itemId: 'b', label: 'Right', angle: 2, rotation: 2 }).changed, false);
  palm.update(null); assert.equal(palm.state, null);
});

test('palm direction mirrors the preview and respects the camera aspect ratio', () => {
  const points = Array.from({ length: 21 }, () => ({ x: .5, y: .5 }));
  points[9] = { x: .6, y: .3 };
  assert.ok(Math.abs(palmAngle(points, 640, 480) - Math.atan2(-.2 * 480, -.1 * 640)) < 1e-12);
});
