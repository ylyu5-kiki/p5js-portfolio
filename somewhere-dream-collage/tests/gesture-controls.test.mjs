import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { PageTurnGesture } from '../gestures.mjs';
import { isGestureControl, gestureControlFromElement, activateGestureControl } from '../gesture-controls.mjs';

function buttonFixture(options = {}) {
  const state = { disabled: false, hidden: false, ancestorHidden: false, hasRect: true, visibility: 'visible', pointerEvents: 'auto', display: 'inline-flex', ...options };
  const button = {
    dataset: options.asset ? { assetId: 'door' } : {},
    get disabled() { return state.disabled; },
    get hidden() { return state.hidden; },
    getClientRects: () => state.hasRect ? [{}] : [],
    closest: () => state.ancestorHidden ? {} : null,
    ownerDocument: { defaultView: { getComputedStyle: () => state } },
    click() { state.clicks = (state.clicks || 0) + 1; },
  };
  const child = { closest: selector => selector === 'button' ? button : null };
  return { button, child, state };
}

test('Every project button is selectable without an opt-in data attribute when visible and enabled', () => {
  const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
  const ids = [...html.matchAll(/<button\b[^>]*\bid="([^"]+)"/g)].map(match => match[1]).filter(id => id !== 'add-set');
  assert.ok(ids.length >= 25);
  for (const id of ids) {
    const fixture = buttonFixture();
    assert.equal(gestureControlFromElement(fixture.child), fixture.button, id);
    assert.equal(activateGestureControl(fixture.button), true, id);
    assert.equal(fixture.state.clicks, 1, id);
  }
  for (const id of ['save', 'wake', 'undo', 'focus', 'smaller', 'larger', 'delete', 'guide-close', 'camera', 'restore', 'import']) assert.ok(ids.includes(id));
});

test('Fragment cards keep their pinch-drag path rather than being clicked as icon controls', () => {
  const fixture = buttonFixture({ asset: true });
  assert.equal(gestureControlFromElement(fixture.child), null);
  assert.equal(activateGestureControl(fixture.button), false);
  assert.equal(fixture.state.clicks, undefined);
});

test('Locked, hidden, inert and CSS-hidden controls cannot be activated', () => {
  for (const options of [{ disabled: true }, { hidden: true }, { ancestorHidden: true }, { hasRect: false }, { visibility: 'hidden' }, { visibility: 'collapse' }, { display: 'none' }, { pointerEvents: 'none' }]) {
    const fixture = buttonFixture(options);
    assert.equal(isGestureControl(fixture.button), false);
    assert.equal(gestureControlFromElement(fixture.child), null);
    assert.equal(activateGestureControl(fixture.button), false);
    assert.equal(fixture.state.clicks, undefined);
  }
});

test('A control locked between pointing and activation is not clicked', () => {
  const fixture = buttonFixture();
  const target = gestureControlFromElement(fixture.child);
  fixture.state.disabled = true;
  assert.equal(activateGestureControl(target), false);
});

test('Menu changes during a held pinch cannot activate the newly exposed control', () => {
  const gesture = new PageTurnGesture(), first = buttonFixture(), second = buttonFixture();
  const press = (target, pinching, now) => {
    const action = gesture.update({ target, pinching }, now);
    if (action) activateGestureControl(action);
  };
  press(first.button, true, 0);
  first.state.hidden = true;
  press(second.button, true, 1000);
  assert.equal(first.state.clicks, 1);
  assert.equal(second.state.clicks, undefined);
  press(second.button, false, 1100);
  press(second.button, false, 1220);
  press(second.button, true, 1300);
  assert.equal(second.state.clicks, 1);
});

test('Dragging blocks icon activation, including destructive controls', () => {
  const gesture = new PageTurnGesture(), fixture = buttonFixture();
  const action = gesture.update({ target: fixture.button, pinching: true, blocked: true }, 0);
  assert.equal(action, null);
  assert.equal(fixture.state.clicks, undefined);
});

test('A pinch that begins while controls are blocked cannot activate later just by being held', () => {
  const gesture = new PageTurnGesture(), fixture = buttonFixture();
  assert.equal(gesture.update({ target: fixture.button, pinching: true, blocked: true }, 100), null);
  assert.equal(gesture.update({ target: fixture.button, pinching: true, blocked: false }, 500), null);
  gesture.update({ target: fixture.button, pinching: false }, 600);
  assert.equal(gesture.update({ target: fixture.button, pinching: true }, 800), fixture.button);
});

test('Empty canvas and a missing target never resolve to an icon action', () => {
  assert.equal(gestureControlFromElement(null), null);
  assert.equal(gestureControlFromElement({ closest: () => null }), null);
  assert.equal(activateGestureControl(null), false);
});
