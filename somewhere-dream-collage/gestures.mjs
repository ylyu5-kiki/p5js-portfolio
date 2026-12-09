const clamp = (value, min, max) => Math.max(min, Math.min(max, value));

// Selection requires a stable hover. A completed target stays captured until departure,
// even after the time lock expires, so resting on a sticker cannot create more copies.
export class DwellSelection {
  constructor({ duration = 1000, lockDuration = 900, departure = 240, tolerance = .065 } = {}) {
    Object.assign(this, { duration, lockDuration, departure, tolerance }); this.reset();
  }
  reset() { this.active = null; this.captured = null; this.awaySince = null; this.lockedUntil = 0; this.lastSample = null; }
  cancel() { this.active = null; }
  lock(target, now) {
    this.active = null; this.captured = target; this.awaySince = null; this.lockedUntil = now + this.lockDuration;
  }
  isLocked(now) { return now < this.lockedUntil; }
  update({ target = null, x = 0, y = 0, blocked = false }, now) {
    if (this.lastSample !== null && now - this.lastSample > 260) this.cancel();
    this.lastSample = now;
    const remainingLock = Math.max(0, this.lockedUntil - now);
    if (this.captured) {
      if (target === this.captured) this.awaySince = null;
      else {
        this.awaySince ??= now;
        if (!remainingLock && now - this.awaySince >= this.departure) { this.captured = null; this.awaySince = null; }
      }
    }
    if (blocked || remainingLock || this.captured === target || !target) {
      this.cancel(); return { action: null, progress: 0, remaining: this.duration, remainingLock };
    }
    if (this.active?.target !== target || Math.hypot(x - this.active.x, y - this.active.y) > this.tolerance) {
      this.active = { target, x, y, started: now };
    }
    const remaining = Math.max(0, this.duration - (now - this.active.started));
    if (!remaining) {
      this.lock(target, now);
      return { action: target, progress: 1, remaining: 0, remainingLock: this.lockDuration };
    }
    return { action: null, progress: 1 - remaining / this.duration, remaining, remainingLock: 0 };
  }
}

// Both palms open the tray once. A sustained pose cannot reopen it after a manual hide.
export class TwoPalmMenu {
  constructor() { this.reset(); }
  reset() { this.since = null; this.releasedAt = null; this.fired = false; this.lastSample = null; }
  update(open, now, blocked = false) {
    if (this.lastSample !== null && now - this.lastSample > 260) this.since = null;
    this.lastSample = now;
    if (!open) {
      this.since = null; this.releasedAt ??= now;
      if (now - this.releasedAt >= 240) this.fired = false;
      return { action: false, progress: 0 };
    }
    this.releasedAt = null;
    if (blocked || this.fired) { this.since = null; return { action: false, progress: 0 }; }
    this.since ??= now;
    const progress = clamp((now - this.since) / 450, 0, 1);
    if (progress === 1) { this.fired = true; return { action: true, progress }; }
    return { action: false, progress };
  }
}

export function palmAngle(points, width = 640, height = 480) {
  // Mirror x just like the camera preview; use camera pixels to preserve aspect ratio.
  return Math.atan2((points[9].y - points[0].y) * height, (points[0].x - points[9].x) * width);
}

export class PalmRotation {
  constructor() { this.reset(); }
  reset() { this.state = null; }
  update(intent) {
    if (!intent) { this.reset(); return null; }
    const { itemId, label, angle, rotation } = intent;
    if (this.state?.itemId !== itemId || this.state.label !== label) {
      this.state = { itemId, label, lastAngle: angle, initial: rotation, turn: 0, applied: rotation, moving: false };
      return { rotation, changed: false, started: false };
    }
    const state = this.state, delta = angle - state.lastAngle;
    state.turn += Math.atan2(Math.sin(delta), Math.cos(delta)); state.lastAngle = angle;
    if (!state.moving && Math.abs(state.turn) < .045) return { rotation, changed: false, started: false };
    const next = state.applied + (state.initial + state.turn - state.applied) * .45;
    if (Math.abs(next - state.applied) < .002) return { rotation, changed: false, started: false };
    const started = !state.moving; state.moving = true; state.applied = next;
    return { rotation: next, changed: true, started };
  }
}

// Use the central camera area so edge controls do not require reaching outside tracking range.
export function handScreenPoint(point, width, height) {
  return { x: clamp((point.x - .08) / .84, 0, 1) * width, y: clamp((point.y - .1) / .8, 0, 1) * height };
}

// 抓取后需明确松开才能再次抓取；放下后的短暂抖动不会被当成下一次捏合。
export class PinchGrabIntent {
  constructor() { this.reset(); }
  reset() { this.ready = false; this.wasPinching = false; this.openSince = null; this.blockedUntil = 0; }
  afterDrop(now) { this.ready = false; this.openSince = null; this.blockedUntil = now + 350; }
  update({ pinching, open }, now) {
    const started = pinching && !this.wasPinching;
    this.wasPinching = pinching;
    if (pinching) {
      const accepted = started && this.ready && now >= this.blockedUntil;
      this.ready = false; this.openSince = null;
      return accepted;
    }
    if (open) {
      this.openSince ??= now;
      if (now - this.openSince >= 200 && now >= this.blockedUntil) this.ready = true;
    } else this.openSince = null;
    return false;
  }
}

// A fresh pinch activates an icon immediately. Keep that cycle captured until a stable release.
export class PageTurnGesture {
  constructor() { this.cooldownUntil = 0; this.reset(); }
  reset() { this.engaged = false; this.target = null; this.releasedAt = null; this.wasPinching = false; }
  update({ pinching, target = null, blocked = false }, now) {
    const started = pinching && !this.wasPinching;
    this.wasPinching = pinching;
    if (!this.engaged) {
      if (!started || !target || blocked) return null;
      this.engaged = true;
      this.target = now >= this.cooldownUntil ? target : null;
      if (this.target) { this.cooldownUntil = now + 350; return this.target; }
    }
    if (blocked) this.target = null;
    if (pinching) { this.releasedAt = null; return null; }
    this.releasedAt ??= now;
    if (now - this.releasedAt < 120) return null;
    this.reset();
    return null;
  }
}

// 回收区内稳定松手才删除。追踪丢失、离开回收区或换目标都会取消待确认动作。
export class TrashDropGesture {
  constructor() { this.reset(); }
  reset() { this.itemId = null; this.releasedAt = null; }
  update({ itemId, pinching, inside }, now) {
    if (!itemId || !inside) { this.reset(); return null; }
    if (this.itemId !== itemId) { this.reset(); this.itemId = itemId; }
    if (pinching) { this.releasedAt = null; return null; }
    this.releasedAt ??= now;
    if (now - this.releasedAt < 120) return null;
    this.reset(); return itemId;
  }
}

// 同一姿势只能触发一次。必须松开/换姿势才能再次触发，防止一张素材被连续复制。
export class HoldGesture {
  constructor() { this.active = null; this.cooldownUntil = 0; }
  reset() { this.active = null; }
  update(intent, now) {
    if (!intent) { this.reset(); return { progress: 0, action: null }; }
    if (this.active?.key !== intent.key) {
      this.active = { ...intent, started: Math.max(now, this.cooldownUntil), fired: false };
    }
    const state = this.active;
    if (!intent.targetId) {
      if (!state.fired) state.started = now;
      return { progress: 0, action: null };
    }
    if (!state.fired && (state.targetId !== intent.targetId || Math.hypot(state.x - intent.x, state.y - intent.y) > .045)) {
      Object.assign(state, intent, { started: Math.max(now, this.cooldownUntil) });
    }
    const progress = clamp((now - state.started) / intent.duration, 0, 1);
    if (progress >= 1 && !state.fired) {
      state.fired = true; this.cooldownUntil = now + 1500;
      return { progress: 1, action: intent.action };
    }
    return { progress, action: null };
  }
}

export class PalmSwipe {
  constructor() { this.samples = []; this.cooldownUntil = 0; this.label = null; }
  reset() { this.samples = []; this.label = null; }
  update(point, now) {
    if (!point || now < this.cooldownUntil) { this.reset(); return 0; }
    if (point.label !== this.label) { this.reset(); this.label = point.label; }
    this.samples = this.samples.filter(sample => now - sample.time <= 450);
    this.samples.push({ ...point, time: now });
    const first = this.samples[0], dx = point.x - first.x, dy = point.y - first.y;
    if (now - first.time >= 80 && Math.abs(dx) > .22 && Math.abs(dy) < .14) {
      this.cooldownUntil = now + 1800; this.reset(); return Math.sign(dx);
    }
    return 0;
  }
}

// A closed fist owns the input until the fingers separate again. This also
// captures the pinch-like frames produced while reopening the hand.
export class FistFlipGesture {
  constructor() {
    this.hold = new DwellSelection({ duration: 700, lockDuration: 0 });
    this.reset();
  }
  reset() {
    this.hold.reset(); this.active = false; this.used = false; this.openSince = null; this.lastSample = null;
  }
  update(hand, targetId, busy, now) {
    if (this.lastSample !== null && now - this.lastSample > 260) this.openSince = null;
    this.lastSample = now;
    if (hand.pose === 'fist') {
      this.active = true; this.openSince = null;
      if (busy) this.used = true;
      const result = this.hold.update({
        target: targetId ? `${hand.label}:${targetId}` : null, blocked: this.used, x: hand.x, y: hand.y
      }, now);
      if (result.action) this.used = true;
      return { claimed: true, progress: result.action ? 1 : result.progress, flip: result.action ? targetId : null };
    }
    this.hold.cancel();
    if (this.active && hand.ratio >= .55) {
      this.openSince ??= now;
      if (now - this.openSince >= 200) this.reset();
    } else this.openSince = null;
    return { claimed: this.active, progress: 0, flip: null };
  }
}

// 用掌长归一化距离，允许手掌整体倾斜；张掌与 V 手势不依赖指尖绝对朝上。
export function describeHand(points) {
  const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
  const palm = Math.max(.01, distance(points[0], points[9]));
  const ratio = distance(points[4], points[8]) / palm;
  const tips = [8, 12, 16, 20];
  const extended = tips.map(tip => distance(points[tip], points[0]) > distance(points[tip - 2], points[0]) * 1.13);
  const open = extended.every(Boolean) && ratio > .65;
  const peace = extended[0] && extended[1] && !extended[2] && !extended[3] && ratio > .5;
  const fist = distance(points[4], points[9]) < palm * .9 && tips.every(tip =>
    distance(points[tip], points[0]) < distance(points[tip - 2], points[0]) * 1.04 &&
    distance(points[tip], points[tip - 3]) < palm * .78);
  return { ratio, scissorGap: distance(points[8], points[12]) / palm, pose: open ? 'open' : peace ? 'peace' : fist ? 'fist' : 'neutral' };
}

export function beginTransform(item, a, b) {
  return { size: item.size, rotation: item.rotation, x: item.x, y: item.y, distance: Math.max(60, Math.hypot(a.x - b.x, a.y - b.y)), lastAngle: Math.atan2(b.y - a.y, b.x - a.x), turn: 0, mx: (a.x + b.x) / 2, my: (a.y + b.y) / 2 };
}
export function transformFromHands(start, a, b, width, height) {
  const angle = Math.atan2(b.y - a.y, b.x - a.x), delta = angle - start.lastAngle;
  // 累积相邻帧的最短转角，既能跨 ±180°，也允许持续转动超过半圈。
  start.turn += Math.atan2(Math.sin(delta), Math.cos(delta)); start.lastAngle = angle;
  return {
    size: clamp(start.size * Math.hypot(a.x - b.x, a.y - b.y) / start.distance, .06, 1.2),
    rotation: start.rotation + start.turn,
    x: clamp(start.x + ((a.x + b.x) / 2 - start.mx) / width, 0, 1),
    y: clamp(start.y + ((a.y + b.y) / 2 - start.my) / height, 0, 1),
  };
}
