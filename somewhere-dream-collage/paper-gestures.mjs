const clamp = value => Math.max(0, Math.min(1, value));

export function isPaperPlanePose(hand, other, active = false) {
  if (other?.pose !== 'open') return false;
  if (active) return true;
  const below = other.y - hand.y;
  return Math.abs(other.x - hand.x) <= .22 && below >= .08 && below <= .45;
}

// The open secondary palm acts as a paper plane. Measure relative screen motion,
// not unreliable webcam depth: lift a held sticker up or press it down, then pause.
export class PaperLayerGesture {
  constructor() { this.reset(); }
  reset() { this.state = null; this.releasedAt = null; this.lastSample = null; }
  update(intent, now) {
    if (this.lastSample !== null && now - this.lastSample > 260) this.reset();
    this.lastSample = now;
    if (!intent) {
      this.releasedAt ??= now;
      if (this.state) this.state.candidate = null;
      if (now - this.releasedAt >= 240) this.state = null;
      return { action: null, mode: null, progress: 0 };
    }
    this.releasedAt = null;
    const key = `${intent.itemId}:${intent.hand}:${intent.table}`;
    const x = intent.x - intent.tableX, y = intent.y - intent.tableY;
    if (this.state?.key !== key) this.state = { key, x, y, fired: false, candidate: null };
    const state = this.state, dy = y - state.y, dx = x - state.x;
    if (state.fired) return { action: null, mode: state.mode, progress: 1 };
    const mode = Math.abs(dx) <= .12 && Math.abs(dy) >= .1 ? (dy < 0 ? 'front' : 'back') : null;
    if (!mode) { state.candidate = null; return { action: null, mode: 'ready', progress: 0 }; }
    if (state.candidate?.mode !== mode || Math.hypot(x - state.candidate.x, y - state.candidate.y) > .035) {
      state.candidate = { mode, x, y, since: now };
    }
    const progress = clamp((now - state.candidate.since) / 450);
    if (progress === 1) { state.fired = true; state.mode = mode; return { action: mode, mode, progress }; }
    return { action: null, mode, progress };
  }
}

// Fold the spread-out paper collection by bringing two open palms together.
export class FoldTrayGesture {
  constructor() { this.reset(); }
  reset() { this.state = null; this.releasedAt = null; this.lastSample = null; }
  update(intent, now) {
    if (this.lastSample !== null && now - this.lastSample > 260) this.reset();
    this.lastSample = now;
    if (!intent) {
      this.releasedAt ??= now;
      if (this.state) this.state.since = null;
      if (now - this.releasedAt >= 240) this.state = null;
      return { action: false, progress: 0 };
    }
    this.releasedAt = null;
    const key = [...intent.labels].sort().join(':');
    if (this.state?.key !== key) this.state = { key, widest: intent.distance, since: null, fired: false };
    const state = this.state;
    if (state.fired) return { action: false, progress: 0 };
    state.widest = Math.max(state.widest, intent.distance);
    const folded = state.widest >= .22 && intent.distance <= state.widest * .62 && state.widest - intent.distance >= .09;
    if (!folded) { state.since = null; return { action: false, progress: 0 }; }
    state.since ??= now;
    const progress = clamp((now - state.since) / 300);
    if (progress === 1) { state.fired = true; return { action: true, progress }; }
    return { action: false, progress };
  }
}

// A sustained V or two deliberate snips can cut the same selected sticker.
export class ScissorCutGesture {
  constructor() { this.reset(); }
  reset() { this.state = null; this.lastSample = null; }
  update(intent, now) {
    if (!intent || (this.lastSample !== null && now - this.lastSample > 260)) this.reset();
    this.lastSample = now;
    if (!intent) return { action: null, progress: 0 };
    const key = `${intent.itemId}:${intent.label}`;
    if (this.state?.key !== key) this.state = { key, itemId: intent.itemId, x: intent.x, y: intent.y, started: now, phase: 'open', snips: 0, edgeSince: null, spreadSince: null, fired: false };
    const state = this.state;
    if (state.fired) return { action: null, progress: 1 };
    if (Math.hypot(intent.x - state.x, intent.y - state.y) > .065) {
      this.reset(); return { action: null, progress: 0 };
    }
    const spread = intent.gap >= .42;
    // Allow a little fingertip jitter after the fingers have clearly separated.
    if (spread) state.spreadSince ??= now;
    else if (intent.gap < .36) state.spreadSince = null;
    const held = state.spreadSince === null ? 0 : clamp((now - state.spreadSince) / 800);
    if (now - state.started > 2600) {
      state.started = now; state.phase = 'open'; state.snips = 0; state.edgeSince = null;
    }
    const edge = state.phase === 'open' ? spread : intent.gap <= .22;
    if (!edge) state.edgeSince = null;
    else {
      state.edgeSince ??= now;
      if (now - state.edgeSince >= 90) {
        state.edgeSince = null;
        if (state.phase === 'open') state.phase = 'close';
        else { state.snips++; state.phase = 'open'; }
      }
    }
    if (held === 1 || state.snips === 2) {
      state.fired = true; return { action: state.itemId, progress: 1 };
    }
    const snipProgress = state.snips > 0 ? (state.snips * 2 + (state.phase === 'close' ? 1 : 0)) / 4 : 0;
    return { action: null, progress: Math.max(held, snipProgress) };
  }
}
