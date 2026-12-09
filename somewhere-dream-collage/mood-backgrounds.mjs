// The first three indices preserve the meaning of previously saved drafts.
export const MOODS = [
  { id: 'calm', name: 'Calm', scene: 'clouds', top: '#386cc0', horizon: '#c5dcef', fog: '#c5dcef', light: '#fff1da', cloud: '#fff9ef' },
  { id: 'tender', name: 'Tender', scene: 'garden', top: '#ac91b7', horizon: '#f4d8db', fog: '#e7ccdf', light: '#ffe3ec', cloud: '#ffe5ee' },
  { id: 'wonder', name: 'Wonder', scene: 'cosmos', top: '#171d43', horizon: '#74618f', fog: '#9693b8', light: '#c5c4ff', cloud: '#c2bae3' },
  { id: 'joy', name: 'Joy', scene: 'sunrise', top: '#d77c83', horizon: '#ffdbb4', fog: '#f3c9b8', light: '#fff1c5', cloud: '#ffe5d2' },
  { id: 'melancholy', name: 'Melancholy', scene: 'rain', top: '#354c69', horizon: '#bdc9cf', fog: '#91a8b6', light: '#d8e6ed', cloud: '#adc3ce' },
  { id: 'restless', name: 'Restless', scene: 'liminal', top: '#827396', horizon: '#e3c6ce', fog: '#c4aebf', light: '#efdeed', cloud: '#ead5e4' },
];

const unit = n => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
function gradient(ctx, w, h, top, bottom) {
  const fill = ctx.createLinearGradient(0, 0, 0, h); fill.addColorStop(0, top); fill.addColorStop(1, bottom);
  ctx.fillStyle = fill; ctx.fillRect(0, 0, w, h);
}
function glow(ctx, x, y, radius, color) {
  const fill = ctx.createRadialGradient(x, y, 0, x, y, radius);
  fill.addColorStop(0, color); fill.addColorStop(1, `${color.slice(0, 7)}00`);
  ctx.fillStyle = fill; ctx.fillRect(x - radius, y - radius, radius * 2, radius * 2);
}
function ellipse(ctx, x, y, rx, ry, fill) {
  ctx.fillStyle = fill; ctx.beginPath(); ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2); ctx.fill();
}
function hill(ctx, w, h, y, lift, color, shift = 0) {
  ctx.fillStyle = color; ctx.beginPath(); ctx.moveTo(0, y);
  ctx.bezierCurveTo(w * .28, y - lift, w * .53, y + lift * .55, w, y - shift);
  ctx.lineTo(w, h); ctx.lineTo(0, h); ctx.closePath(); ctx.fill();
}
function arch(ctx, x, y, w, h) {
  ctx.beginPath(); ctx.moveTo(x, y + h); ctx.lineTo(x, y + w / 2);
  ctx.arc(x + w / 2, y + w / 2, w / 2, Math.PI, 0); ctx.lineTo(x + w, y + h); ctx.closePath();
}

export function drawMoodBackground(ctx, w, h, mood, { preview = false } = {}) {
  ctx.save(); ctx.clearRect(0, 0, w, h);
  if (mood.scene === 'clouds' && !preview) { ctx.restore(); return; }
  gradient(ctx, w, h, mood.top, mood.horizon);
  const s = Math.min(w, h);
  if (mood.scene === 'clouds') {
    for (let i = 0; i < 5; i++) {
      const x = (i * .27 - .05) * w, y = (.24 + unit(i + 2) * .55) * h;
      glow(ctx, x, y, w * .27, '#fff9efb0');
      ellipse(ctx, x, y, w * .2, h * .055, '#eef0f2b0');
      ellipse(ctx, x - w * .045, y - h * .035, w * .1, h * .08, '#f9f5efc0');
    }
  }
  if (mood.scene === 'garden') {
    glow(ctx, w * .7, h * .3, s * .65, '#ffe8dba0');
    ellipse(ctx, w * .7, h * .3, s * .085, s * .085, '#fff2df');
    hill(ctx, w, h, h * .76, h * .17, '#a5ad99', h * .03);
    hill(ctx, w, h, h * .87, h * .17, '#7f9d8b', -h * .03);
    for (let i = 0; i < 70; i++) {
      const x = unit(i + 8) * w, y = h * (.8 + unit(i + 80) * .2), r = s * (.0015 + unit(i + 20) * .003);
      ctx.strokeStyle = '#607e6b'; ctx.lineWidth = Math.max(.5, s * .001); ctx.beginPath(); ctx.moveTo(x, y + r * 4); ctx.lineTo(x, y); ctx.stroke();
      for (let j = 0; j < 5; j++) ellipse(ctx, x + Math.cos(j * 1.256) * r, y + Math.sin(j * 1.256) * r, r, r * .65, i % 3 ? '#f5e8d9' : '#e9bfd0');
      ellipse(ctx, x, y, r * .6, r * .6, '#c7a974');
    }
  }
  if (mood.scene === 'cosmos') {
    glow(ctx, w * .64, h * .45, s * .7, '#a17eaf60');
    glow(ctx, w * .3, h * .65, s * .5, '#6c96bb45');
    for (let i = 0; i < 140; i++) {
      const r = s * (.0007 + unit(i + 300) * .0014);
      ellipse(ctx, unit(i) * w, unit(i + 200) * h, r, r, i % 5 ? '#efe9dfb0' : '#fff3db');
    }
    const x = w * .76, y = h * .25, r = s * .07;
    glow(ctx, x, y, r * 2, '#f4e8e950'); ellipse(ctx, x, y, r, r, '#efdfdc');
    ctx.save(); ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.clip();
    for (let i = 0; i < 11; i++) ellipse(ctx, x + (unit(i + 4) - .5) * r * 1.7, y + (unit(i + 30) - .5) * r * 1.7, r * (.1 + unit(i) * .16), r * .09, '#b6a7b345');
    ctx.restore();
  }
  if (mood.scene === 'sunrise') {
    const horizon = h * .64;
    glow(ctx, w * .48, horizon, s * .65, '#ffe6bdc0');
    ellipse(ctx, w * .48, horizon - s * .085, s * .135, s * .135, '#fff0c9');
    const water = ctx.createLinearGradient(0, horizon, 0, h); water.addColorStop(0, '#d9adab'); water.addColorStop(1, '#7c8fa8');
    ctx.fillStyle = water; ctx.fillRect(0, horizon, w, h - horizon);
    for (let i = 0; i < 58; i++) {
      const t = i / 58, y = horizon + t * t * (h - horizon), half = (s * .06 + t * s * .3) * (.5 + unit(i) * .5);
      ctx.strokeStyle = i % 3 ? '#ffdfb85c' : '#f6e9c999'; ctx.lineWidth = Math.max(1, s * .0018);
      ctx.beginPath(); ctx.moveTo(w * .48 - half, y); ctx.lineTo(w * .48 + half, y); ctx.stroke();
    }
  }
  if (mood.scene === 'rain') {
    hill(ctx, w, h, h * .59, h * .2, '#8d9fac', h * .02);
    hill(ctx, w, h, h * .73, h * .18, '#6f879b', -h * .05);
    const mist = ctx.createLinearGradient(0, h * .55, 0, h); mist.addColorStop(0, '#d7e1e000'); mist.addColorStop(.6, '#d7e1e0a0'); mist.addColorStop(1, '#91aab8');
    ctx.fillStyle = mist; ctx.fillRect(0, h * .55, w, h * .45);
    ctx.lineWidth = Math.max(.5, s * .0008); ctx.strokeStyle = '#e0e9ed55';
    for (let i = 0; i < 110; i++) {
      const x = unit(i + 500) * w, y = unit(i + 600) * h;
      ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - s * .004, y + s * .025); ctx.stroke();
    }
  }
  if (mood.scene === 'liminal') {
    const horizon = h * .59, vanishing = w * .54;
    ctx.fillStyle = '#c4b6c2'; ctx.fillRect(0, horizon, w, h - horizon);
    const rows = [0, .025, .06, .12, .22, .38, .61, 1];
    for (let row = 0; row < rows.length - 1; row++) {
      const a = rows[row], b = rows[row + 1], y1 = horizon + a * (h - horizon), y2 = horizon + b * (h - horizon);
      for (let col = -12; col < 12; col++) if ((row + col) % 2 === 0) {
        const scale1 = .015 + a, scale2 = .015 + b;
        ctx.fillStyle = '#887f9b'; ctx.beginPath();
        ctx.moveTo(vanishing + col * w * .21 * scale1, y1); ctx.lineTo(vanishing + (col + 1) * w * .21 * scale1, y1);
        ctx.lineTo(vanishing + (col + 1) * w * .21 * scale2, y2); ctx.lineTo(vanishing + col * w * .21 * scale2, y2); ctx.closePath(); ctx.fill();
      }
    }
    const aw = s * .22, ah = s * .46, x = vanishing - aw / 2, y = horizon - ah;
    ctx.save(); ctx.shadowColor = '#695c7e50'; ctx.shadowBlur = s * .03; ctx.shadowOffsetX = s * .025;
    arch(ctx, x - s * .017, y - s * .017, aw + s * .034, ah + s * .017); ctx.fillStyle = '#ead8d7'; ctx.fill(); ctx.restore();
    ctx.save(); arch(ctx, x, y, aw, ah); ctx.clip(); gradient(ctx, w, h, '#89a9cf', '#f2e3d6');
    glow(ctx, vanishing, horizon - ah * .45, s * .16, '#fff6e4c0'); ctx.restore();
  }
  ctx.restore();
}

export function moodPreview(mood) {
  const canvas = document.createElement('canvas'); canvas.width = 240; canvas.height = 160;
  drawMoodBackground(canvas.getContext('2d'), 240, 160, mood, { preview: true });
  return canvas.toDataURL('image/png');
}
