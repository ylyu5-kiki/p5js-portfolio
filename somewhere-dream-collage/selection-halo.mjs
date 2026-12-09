const clamp = (n, low, high) => Math.max(low, Math.min(high, n));
const angularDistance = (a, b) => Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b)));

// Each action prefers a familiar position, but stays reachable around edge stickers.
const LAYER_ACTIONS = [{ id: 'forward', angle: -90 }, { id: 'backward', angle: 90 }];
export const HALO_ACTIONS = [
  ...LAYER_ACTIONS,
  { id: 'duplicate', angle: -145 }, { id: 'flip', angle: 180 }, { id: 'delete', angle: 145 },
  { id: 'smaller', angle: -40 }, { id: 'larger', angle: 40 },
  { id: 'rotate-left', angle: -115 }, { id: 'rotate-right', angle: 115 },
];

export function layoutSelectionHalo(item, aspect, width, height, { expanded = false, obstacles = [] } = {}) {
  const size = width <= 650 || height <= 500 ? 56 : 68;
  const half = size / 2, margin = half + 10;
  const iw = item.size * Math.min(width, height), ih = iw / Math.max(.05, aspect);
  const c = Math.abs(Math.cos(item.rotation)), s = Math.abs(Math.sin(item.rotation));
  const boundsWidth = iw * c + ih * s, boundsHeight = iw * s + ih * c;
  const maxRx = Math.max(40, (width - margin * 2) / 2), maxRy = Math.max(40, (height - margin * 2) / 2);
  const clearance = half + 38;
  const rx = Math.min(maxRx, Math.max(expanded ? 208 : 128, boundsWidth / 2 + clearance));
  const ry = Math.min(maxRy, Math.max(expanded ? 180 : 120, boundsHeight / 2 + clearance));
  const cx = clamp(item.x * width, rx + margin, width - rx - margin);
  const cy = clamp(item.y * height, ry + margin, height - ry - margin);
  const placed = [], actions = expanded ? HALO_ACTIONS : LAYER_ACTIONS;
  const allowed = point => point.x >= margin && point.x <= width - margin && point.y >= margin && point.y <= height - margin &&
    !obstacles.some(rect => point.x + half + 5 > rect.left && point.x - half - 5 < rect.right &&
      point.y + half + 5 > rect.top && point.y - half - 5 < rect.bottom) &&
    !placed.some(previous => Math.hypot(point.x - previous.x, point.y - previous.y) < size + 9);
  for (const action of actions) {
    const preferred = action.angle * Math.PI / 180;
    const orbit = Array.from({ length: 180 }, (_, i) => {
      const angle = i * Math.PI / 90;
      return { x: cx + rx * Math.cos(angle), y: cy + ry * Math.sin(angle), angle };
    }).filter(allowed).sort((a, b) => angularDistance(a.angle, preferred) - angularDistance(b.angle, preferred));
    let point = orbit[0], tether = null;
    if (!point) {
      // On a crowded narrow screen, extend the dashed line to the nearest free target.
      const free = [];
      for (let y = margin; y <= height - margin; y += 10) for (let x = margin; x <= width - margin; x += 10) {
        const angle = Math.atan2((y - cy) / ry, (x - cx) / rx);
        const candidate = { x, y, angle };
        if (allowed(candidate)) free.push({ ...candidate, score: Math.abs(Math.hypot((x - cx) / rx, (y - cy) / ry) - 1) * 150 + angularDistance(angle, preferred) * 30 });
      }
      point = free.sort((a, b) => a.score - b.score)[0];
      if (point) tether = { x: cx + rx * Math.cos(point.angle), y: cy + ry * Math.sin(point.angle) };
    }
    if (point) placed.push({ id: action.id, x: point.x, y: point.y, tether });
  }
  return { cx, cy, rx, ry, size, controls: placed };
}
