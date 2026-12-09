const CORE_URL = 'https://cdn.jsdelivr.net/npm/p5@1.11.1/lib/p5.min.js';
const SOUND_URL = 'https://cdn.jsdelivr.net/npm/p5@1.11.1/lib/addons/p5.sound.min.js';
let corePromise, soundPromise, sketchPromise;

function loadScript(src, kind, ready) {
  return new Promise((resolve, reject) => {
    const script = document.createElement('script');
    script.src = src; script.async = true; script.dataset.p5Library = kind;
    const finish = error => {
      clearTimeout(timer); script.onload = null; script.onerror = null;
      if (error) { script.remove(); reject(error); } else resolve();
    };
    const timer = setTimeout(() => finish(new Error(`${kind} load timed out`)), 15000);
    script.onload = () => finish(ready() ? null : new Error(`${kind} did not initialize`));
    script.onerror = () => finish(new Error(`${kind} could not load`));
    document.head.append(script);
  });
}

export function loadP5() {
  if (window.p5) return Promise.resolve(window.p5);
  if (!corePromise) corePromise = loadScript(CORE_URL, 'p5', () => Boolean(window.p5))
    .then(() => window.p5).catch(error => { corePromise = null; throw error; });
  return corePromise;
}

// Keep one sound sketch alive: removing any p5 sketch disposes shared sound nodes.
export function loadP5Sound() {
  if (!soundPromise) soundPromise = loadP5().then(async P5 => {
    if (!P5.Noise || !P5.prototype.userStartAudio) {
      await loadScript(SOUND_URL, 'p5.sound', () => Boolean(P5.Noise && P5.Oscillator &&
        P5.LowPass && P5.Delay && P5.Gain && P5.prototype.userStartAudio));
    }
    return P5;
  }).catch(error => { soundPromise = null; throw error; });
  if (!sketchPromise) sketchPromise = soundPromise.then(P5 => new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error('Sound sketch initialization timed out')), 15000);
    try {
      new P5(p => {
        p.setup = () => { p.noCanvas(); p.noLoop(); clearTimeout(timer); resolve({ P5, sketch: p }); };
      });
    } catch (error) { clearTimeout(timer); reject(error); }
  })).catch(error => { sketchPromise = null; throw error; });
  return sketchPromise;
}
