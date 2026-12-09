// 四阶段的规则独立于画面、摄像头和音频，方便理解，也方便测试。
export class DreamSequence {
  constructor({ formationMs = 4500, wakingMs = 10000 } = {}) {
    this.formationMs = formationMs;
    this.wakingMs = wakingMs;
    this.stage = 'sleep';
    this.started = 0;
    this.revision = 0;
    this.savedRevision = -1;
    this.hasItems = false;
  }
  edit(hasItems, now) {
    if (this.stage === 'waking') return false;
    this.revision++;
    this.hasItems = hasItems;
    if (!hasItems) this.setStage('sleep', now);
    else if (this.stage === 'sleep') this.setStage('forming', now);
    return true;
  }
  setStage(stage, now) { this.stage = stage; this.started = now; }
  markExported(revision) {
    // 导出期间若作品改变，旧图片不能解锁新版本的苏醒。
    if (revision !== this.revision || !this.hasItems) return false;
    this.savedRevision = revision;
    return true;
  }
  get canWake() { return this.hasItems && this.stage === 'lucid' && this.savedRevision === this.revision; }
  wake(now) {
    if (!this.canWake) return false;
    this.setStage('waking', now); return true;
  }
  reset(now) {
    this.hasItems = false; this.revision++; this.savedRevision = -1;
    this.setStage('sleep', now);
  }
  tick(now) {
    if (this.stage === 'forming' && now - this.started >= this.formationMs) this.setStage('lucid', now);
    const progress = this.stage === 'waking' ? Math.min(1, Math.max(0, (now - this.started) / this.wakingMs)) : 0;
    const completedWake = this.stage === 'waking' && progress >= 1;
    if (completedWake) this.reset(now);
    return { stage: this.stage, progress, clarity: completedWake ? 0 : 1 - progress, completedWake };
  }
}

// 命中检测先逆旋转到素材自己的坐标，再检查透明度，透明留白不会挡住后面的素材。
export function imageCoordinates(item, x, y, width, height, aspect) {
  const dx = x - item.x * width, dy = y - item.y * height;
  const c = Math.cos(item.rotation), s = Math.sin(item.rotation);
  const imageWidth = item.size * Math.min(width, height), imageHeight = imageWidth / aspect;
  const u = ((dx * c + dy * s) * (item.flip ? -1 : 1)) / imageWidth + .5;
  const v = (-dx * s + dy * c) / imageHeight + .5;
  return u >= 0 && u <= 1 && v >= 0 && v <= 1 ? { u, v } : null;
}
