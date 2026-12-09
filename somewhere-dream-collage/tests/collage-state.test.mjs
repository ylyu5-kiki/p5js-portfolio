import test from 'node:test';
import assert from 'node:assert/strict';
import { DreamSequence, imageCoordinates } from '../collage-state.mjs';

test('停止互动不会清空作品；必须先导出当前版本才允许苏醒', () => {
  const flow = new DreamSequence({ formationMs: 100, wakingMs: 200 });
  flow.edit(true, 0);
  assert.equal(flow.wake(1), false);
  flow.tick(100000);
  assert.equal(flow.stage, 'lucid');
  assert.equal(flow.hasItems, true);
  assert.equal(flow.wake(100001), false);
  flow.markExported(flow.revision);
  assert.equal(flow.wake(100002), true);
});

test('导出后继续编辑或导出过程中发生编辑，都不会误解锁苏醒', () => {
  const flow = new DreamSequence({ formationMs: 100 });
  flow.edit(true, 0); flow.tick(101);
  const oldRevision = flow.revision;
  flow.edit(true, 102);
  assert.equal(flow.markExported(oldRevision), false);
  assert.equal(flow.canWake, false);
  flow.markExported(flow.revision); assert.equal(flow.canWake, true);
  flow.edit(true, 103); assert.equal(flow.canWake, false);
});

test('梦境形成完成后才可以苏醒；消散结束只发出一次清理信号', () => {
  const flow = new DreamSequence({ formationMs: 100, wakingMs: 200 });
  flow.edit(true, 0); flow.markExported(flow.revision);
  assert.equal(flow.canWake, false);
  flow.tick(100); assert.equal(flow.canWake, true);
  flow.wake(100);
  assert.equal(flow.tick(200).clarity, .5);
  assert.equal(flow.edit(true, 210), false);
  assert.equal(flow.tick(300).completedWake, true);
  assert.equal(flow.stage, 'sleep'); assert.equal(flow.hasItems, false);
  assert.equal(flow.tick(301).completedWake, false);
});

test('旋转和翻转后仍能定位图片内部，图片以外返回空', () => {
  const item = { x: .5, y: .5, size: .2, rotation: Math.PI / 2, flip: false };
  const hit = imageCoordinates(item, 500, 440, 1000, 800, 2);
  assert.ok(Math.abs(hit.u - .75) < 1e-8);
  assert.ok(Math.abs(hit.v - .5) < 1e-8);
  item.flip = true;
  assert.ok(Math.abs(imageCoordinates(item, 500, 440, 1000, 800, 2).u - .25) < 1e-8);
  assert.equal(imageCoordinates(item, 20, 20, 1000, 800, 2), null);
});
