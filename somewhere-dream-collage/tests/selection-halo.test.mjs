import test from 'node:test';
import assert from 'node:assert/strict';
import { layoutSelectionHalo } from '../selection-halo.mjs';

test('the quiet ring has only front, back and more; expanded adjustments stay local', () => {
  const item = { x: .5, y: .4, size: .3, rotation: 0 };
  const closed = layoutSelectionHalo(item, 1, 1280, 720);
  assert.deepEqual(closed.controls.map(c => c.id), ['forward', 'backward', 'halo-more']);
  assert.ok(Math.abs(closed.cx - 640) < 1);
  const expanded = layoutSelectionHalo(item, 1, 1280, 720, { expanded: true });
  assert.equal(expanded.controls.length, 10);
  assert.ok(expanded.controls.some(c => c.id === 'flip'));
  assert.ok(expanded.controls.some(c => c.id === 'rotate-left'));
});

test('the ring follows position and accounts for a rotated sticker footprint', () => {
  const item = { x: .5, y: .5, size: .35, rotation: 0 };
  const upright = layoutSelectionHalo(item, 2, 1400, 1000);
  const rotated = layoutSelectionHalo({ ...item, rotation: Math.PI / 2 }, 2, 1400, 1000);
  assert.ok(rotated.ry > upright.ry); assert.ok(rotated.rx < upright.rx);
  const moved = layoutSelectionHalo({ ...item, x: .6 }, 2, 1400, 1000);
  assert.ok(moved.cx > upright.cx);
});

for (const [width, height] of [[1280, 720], [850, 650], [390, 844]]) test(`all expanded targets stay reachable and avoid the tray at ${width}px`, () => {
  const obstacles = [
    { left: width < 650 ? 10 : 90, top: height * .56, right: width - 10, bottom: height - 18 },
    { left: 18, top: height / 2 - 130, right: 74, bottom: height / 2 + 130 },
    { left: width - 150, top: 20, right: width - 20, bottom: 76 },
  ];
  for (const [x, y, size, rotation] of [[.61, .34, .32, 0], [.03, .05, .12, 1], [.98, .95, .6, 1]]) {
    const layout = layoutSelectionHalo({ x, y, size, rotation }, .7, width, height, { expanded: true, obstacles });
    assert.equal(layout.size, width <= 650 ? 56 : 68);
    assert.equal(layout.controls.length, 10, `all controls at ${x},${y}`);
    for (const point of layout.controls) {
      const half = layout.size / 2;
      assert.ok(point.x - half >= 0 && point.x + half <= width && point.y - half >= 0 && point.y + half <= height);
      assert.ok(!obstacles.some(r => point.x + half > r.left && point.x - half < r.right && point.y + half > r.top && point.y - half < r.bottom));
    }
    for (let a = 0; a < layout.controls.length; a++) for (let b = a + 1; b < layout.controls.length; b++) {
      assert.ok(Math.hypot(layout.controls[a].x - layout.controls[b].x, layout.controls[a].y - layout.controls[b].y) >= layout.size + 8);
    }
  }
});
