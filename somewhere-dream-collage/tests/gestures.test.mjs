import test from 'node:test';
import assert from 'node:assert/strict';
import { HoldGesture, PalmSwipe, PageTurnGesture, TrashDropGesture, PinchGrabIntent, handScreenPoint, beginTransform, transformFromHands, describeHand } from '../gestures.mjs';

test('抓取前需要明确松手，持续捏合只产生一次抓取意图', () => {
  const grab = new PinchGrabIntent();
  assert.equal(grab.update({ pinching: true, open: false }, 0), false);
  grab.update({ pinching: false, open: true }, 100);
  grab.update({ pinching: false, open: true }, 300);
  // 关闭手指会经过中间区域，已准备好的抓取仍然有效。
  grab.update({ pinching: false, open: false }, 350);
  assert.equal(grab.update({ pinching: true, open: false }, 400), true);
  assert.equal(grab.update({ pinching: true, open: false }, 2000), false);
});
test('放下后的多次开合抖动不会重新抓取，明确松手后可以再次抓取', () => {
  const grab = new PinchGrabIntent();
  grab.update({ pinching: false, open: true }, 0);
  grab.update({ pinching: false, open: true }, 200);
  assert.equal(grab.update({ pinching: true, open: false }, 300), true);
  grab.update({ pinching: false, open: true }, 400);
  for (const time of [450, 550, 650, 800, 1000]) {
    grab.update({ pinching: false, open: true }, time);
    assert.equal(grab.update({ pinching: true, open: false }, time + 50), false);
  }
  grab.update({ pinching: false, open: true }, 1100);
  grab.update({ pinching: false, open: true }, 1300);
  assert.equal(grab.update({ pinching: true, open: false }, 1400), true);
});
test('放下时明确张开手指，下一帧便可以再次捏住贴纸', () => {
  const grab = new PinchGrabIntent();
  for (const start of [0, 140]) {
    grab.update({ pinching: false, open: true, fullyOpen: true }, start);
    assert.equal(grab.update({ pinching: true, open: false }, start + 70), true);
  }
});
test('手指没有明确分开时不能重新抓取，追踪重置后也要先松手', () => {
  const grab = new PinchGrabIntent();
  grab.update({ pinching: false, open: false }, 0);
  grab.update({ pinching: false, open: false }, 2000);
  assert.equal(grab.update({ pinching: true, open: false }, 2100), false);
  grab.update({ pinching: false, open: true }, 2200);
  grab.update({ pinching: false, open: true }, 2400);
  grab.reset();
  assert.equal(grab.update({ pinching: true, open: false }, 2500), false);
});

test('捏住经过回收区不删除，稳定松手后才确认删除', () => {
  const drop = new TrashDropGesture();
  assert.equal(drop.update({ itemId: 'flower', pinching: true, inside: true }, 0), null);
  assert.equal(drop.update({ itemId: 'flower', pinching: true, inside: true }, 5000), null);
  assert.equal(drop.update({ itemId: 'flower', pinching: false, inside: true }, 5100), null);
  assert.equal(drop.update({ itemId: 'flower', pinching: false, inside: true }, 5220), 'flower');
});
test('移出回收区、短暂识别抖动、追踪丢失都不会删除', () => {
  const drop = new TrashDropGesture();
  drop.update({ itemId: 'flower', pinching: false, inside: true }, 0);
  assert.equal(drop.update({ itemId: 'flower', pinching: false, inside: false }, 200), null);
  drop.update({ itemId: 'flower', pinching: false, inside: true }, 300);
  drop.update({ itemId: 'flower', pinching: true, inside: true }, 350);
  assert.equal(drop.update({ itemId: 'flower', pinching: false, inside: true }, 500), null);
  drop.reset();
  assert.equal(drop.update({ itemId: null, pinching: false, inside: true }, 1000), null);
});
test('更换拖动目标不会继承上一个素材的删除确认时间', () => {
  const drop = new TrashDropGesture();
  drop.update({ itemId: 'flower', pinching: false, inside: true }, 0);
  assert.equal(drop.update({ itemId: 'door', pinching: false, inside: true }, 200), null);
  assert.equal(drop.update({ itemId: 'door', pinching: false, inside: true }, 320), 'door');
});

test('A fresh pinch turns a page immediately, and a held pinch never repeats', () => {
  const turn = new PageTurnGesture();
  assert.equal(turn.update({ pinching: false, target: 'next' }, 0), null);
  assert.equal(turn.update({ pinching: true, target: 'next' }, 100), 'next');
  assert.equal(turn.update({ pinching: true, target: 'next' }, 5000), null);
  assert.equal(turn.update({ pinching: false, target: 'next' }, 5100), null);
  assert.equal(turn.update({ pinching: false, target: 'next' }, 5220), null);
  assert.equal(turn.update({ pinching: true, target: 'next' }, 5300), 'next');
});
test('Pointer drift after activation cannot activate another icon in the same pinch', () => {
  const turn = new PageTurnGesture();
  assert.equal(turn.update({ pinching: true, target: 'next' }, 0), 'next');
  assert.equal(turn.update({ pinching: true, target: 'previous' }, 100), null);
  assert.equal(turn.update({ pinching: false, target: null }, 200), null);
  assert.equal(turn.update({ pinching: false, target: null }, 320), null);
  assert.equal(turn.engaged, false);
});
test('Hovering, moving an existing pinch onto an arrow, and dragging a fragment cannot turn a page', () => {
  const turn = new PageTurnGesture();
  assert.equal(turn.update({ pinching: false, target: 'next' }, 0), null);
  turn.update({ pinching: true, target: null }, 100);
  assert.equal(turn.update({ pinching: true, target: 'next' }, 200), null);
  turn.update({ pinching: false, target: 'next' }, 300);
  assert.equal(turn.update({ pinching: true, target: 'next', blocked: true }, 500), null);
});
test('Brief release jitter cannot create a second page turn', () => {
  const turn = new PageTurnGesture();
  assert.equal(turn.update({ pinching: true, target: 'next' }, 0), 'next');
  turn.update({ pinching: false, target: 'next' }, 500);
  assert.equal(turn.update({ pinching: true, target: 'next' }, 550), null);
  turn.update({ pinching: false, target: 'next' }, 700);
  turn.update({ pinching: false, target: 'next' }, 820);
  assert.equal(turn.update({ pinching: true, target: 'previous' }, 900), 'previous');
});
test('Rapid pinch chatter is captured through the cooldown instead of replayed later', () => {
  const turn = new PageTurnGesture();
  assert.equal(turn.update({ pinching: true, target: 'next' }, 0), 'next');
  turn.update({ pinching: false, target: 'next' }, 20);
  turn.update({ pinching: false, target: 'next' }, 140);
  assert.equal(turn.update({ pinching: true, target: 'next' }, 200), null);
  assert.equal(turn.update({ pinching: true, target: 'next' }, 800), null);
  turn.update({ pinching: false, target: 'next' }, 900);
  turn.update({ pinching: false, target: 'next' }, 1020);
  assert.equal(turn.update({ pinching: true, target: 'next' }, 1100), 'next');
});
test('Central camera motion can reach all screen edges while keeping points bounded', () => {
  assert.deepEqual(handScreenPoint({ x: .5, y: .5 }, 1200, 800), { x: 600, y: 400 });
  assert.deepEqual(handScreenPoint({ x: .08, y: .1 }, 1200, 800), { x: 0, y: 0 });
  assert.deepEqual(handScreenPoint({ x: 1.1, y: 1.1 }, 1200, 800), { x: 1200, y: 800 });
});

const intent = (targetId = 'a', x = .5) => ({ key: 'Right:open', targetId, x, y: .5, duration: 1000, action: 'duplicate' });
test('持续张掌只复制一次，复制后的目标变化不会继续连发', () => {
  const hold = new HoldGesture();
  assert.equal(hold.update(intent(), 0).action, null);
  assert.equal(hold.update(intent(), 1000).action, 'duplicate');
  assert.equal(hold.update(intent('new-copy'), 5000).action, null);
  hold.update(null, 5001); hold.update(intent(), 5002);
  assert.equal(hold.update(intent(), 6002).action, 'duplicate');
});
test('张掌时移动太多会重新计时，追踪丢失也取消待触发动作', () => {
  const hold = new HoldGesture(); hold.update(intent(), 0);
  assert.equal(hold.update(intent('a', .7), 900).progress, 0);
  assert.equal(hold.update(intent('a', .7), 1000).action, null);
  hold.reset(); assert.equal(hold.update(intent('a', .7), 3000).action, null);
});
test('挥手要求足够位移和较小纵向偏移，并且有冷却', () => {
  const swipe = new PalmSwipe();
  swipe.update({ label: 'Left', x: .2, y: .5 }, 0);
  assert.equal(swipe.update({ label: 'Left', x: .5, y: .5 }, 200), 1);
  assert.equal(swipe.update({ label: 'Left', x: .1, y: .5 }, 300), 0);
  swipe.update({ label: 'Left', x: .2, y: .2 }, 2200);
  assert.equal(swipe.update({ label: 'Left', x: .5, y: .7 }, 2400), 0);
});
test('双手同时缩放、旋转和平移；跨角度边界不会跳一圈', () => {
  const start = beginTransform({ size: .3, rotation: 0, x: .5, y: .5 }, { x: 100, y: 200 }, { x: 300, y: 200 });
  const result = transformFromHands(start, { x: 250, y: 50 }, { x: 250, y: 450 }, 1000, 1000);
  assert.equal(result.size, .6); assert.ok(Math.abs(result.rotation - Math.PI / 2) < 1e-8);
  assert.equal(result.x, .55); assert.equal(result.y, .55);
  const nearPi = { ...start, lastAngle: Math.PI - .01, turn: 0 };
  const crossed = transformFromHands(nearPi, { x: 100, y: 100 }, { x: 0, y: 99 }, 1000, 1000);
  assert.ok(Math.abs(crossed.rotation) < .03);
  const fromZero = beginTransform({ size: .3, rotation: 0, x: .5, y: .5 }, { x: 0, y: 0 }, { x: 100, y: 0 });
  for (const angle of [1, 2, 3, 3.3, 4]) {
    const rotated = transformFromHands(fromZero, { x: 0, y: 0 }, { x: Math.cos(angle) * 100, y: Math.sin(angle) * 100 }, 1000, 1000);
    assert.ok(Math.abs(rotated.rotation - angle) < 1e-8);
  }
});

test('区分张掌、V 手势与捏合，整体平面旋转不改变姿势', () => {
  const points = Array.from({ length: 21 }, () => ({ x: 0, y: .6 }));
  points[0] = { x: 0, y: .9 }; points[9] = { x: 0, y: .55 }; points[4] = { x: -.35, y: .6 };
  for (const [tip, x, y] of [[8, -.1, .15], [12, 0, .1], [16, .1, .18], [20, .2, .35]]) {
    points[tip] = { x, y }; points[tip - 2] = { x, y: .45 };
  }
  assert.equal(describeHand(points).pose, 'open');
  points[16].y = .65; points[20].y = .7;
  assert.equal(describeHand(points).pose, 'peace');
  const rotated = points.map(p => ({ x: -p.y, y: p.x }));
  assert.equal(describeHand(rotated).pose, 'peace');
  points[4] = { x: -.09, y: .16 };
  assert.ok(describeHand(points).ratio < .3);
  assert.equal(describeHand(points).pose, 'neutral');
});
