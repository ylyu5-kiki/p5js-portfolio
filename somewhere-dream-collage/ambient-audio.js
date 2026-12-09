import { loadP5Sound } from './p5-runtime.mjs?v=20261209-selection-1';

// Generated locally with p5.sound; no recordings, audio files or microphone input.
export class DreamAudio {
  constructor(onChange = () => {}, { loadRuntime = loadP5Sound } = {}) {
    this.onChange = onChange; this.loadRuntime = loadRuntime;
    this.muted = false; this.hidden = false; this.context = null; this.runtime = null;
    this.master = null; this.filter = null; this.delay = null; this.sources = []; this.nodes = [];
    this.stage = 'sleep'; this.clarity = 1; this.started = false;
    this.lastTarget = -1; this.lastFrequency = -1; this.startPromise = null;
    this.generation = 0; this.visibilityVersion = 0; this.visibilityTask = Promise.resolve();
  }
  buildGraph(runtime) {
    this.runtime = runtime; this.context = runtime.sketch.getAudioContext();
    const { P5 } = runtime, own = node => { this.nodes.push(node); return node; };
    this.master = own(new P5.Gain()); this.master.amp(0); this.master.connect();
    this.filter = own(new P5.LowPass()); this.filter.disconnect(); this.filter.freq(420); this.filter.res(.7);
    this.delay = own(new P5.Delay()); this.delay.disconnect();
    // process() connects the filter to the delay; avoid a second, duplicate route.
    this.delay.process(this.filter, .43, .24, 1200); this.delay.drywet(.2); this.delay.connect(this.master);
    const wind = own(new P5.Noise('brown'));
    wind.disconnect(); wind.amp(.7); wind.connect(this.filter); this.sources.push(wind);
    for (const frequency of [110, 130.81, 164.81]) {
      const tone = own(new P5.Oscillator('sine'));
      tone.disconnect(); tone.freq(frequency); tone.amp(.026); tone.connect(this.filter); this.sources.push(tone);
    }
    this.sources.forEach(source => source.start());
  }
  unlock() {
    if (this.muted || this.hidden) return Promise.resolve();
    if (this.started && this.context?.state === 'running') { this.applyStage(); return Promise.resolve(); }
    if (this.startPromise) return this.startPromise;
    const generation = this.generation;
    const task = (async () => {
      try {
        const runtime = this.runtime || await this.loadRuntime();
        if (generation !== this.generation || this.muted || this.hidden) return;
        if (!this.master) this.buildGraph(runtime);
        await runtime.sketch.userStartAudio();
        if (generation !== this.generation || this.muted || this.hidden) return;
        this.started = true; this.lastTarget = -1; this.lastFrequency = -1;
        this.applyStage(); this.onChange(true);
      } catch {
        if (generation !== this.generation || this.muted) return;
        this.disposeGraph(); this.muted = true;
        this.onChange(false, 'p5.sound could not start. Select the sound icon to try again.');
      }
    })();
    this.startPromise = task;
    void task.finally(() => { if (this.startPromise === task) this.startPromise = null; });
    return task;
  }
  async toggle() {
    if (this.muted || (!this.master && !this.startPromise)) {
      this.muted = false; this.lastTarget = -1;
      if (this.started && this.context?.state === 'running' && !this.hidden) {
        this.applyStage(); this.onChange(true);
      } else await this.unlock();
    } else {
      this.muted = true; this.master?.amp(0, .3); this.onChange(false);
    }
  }
  update(stage, clarity = 1) {
    this.stage = stage; this.clarity = Math.min(1, Math.max(0, clarity)); this.applyStage();
  }
  applyStage() {
    if (!this.master || !this.started || this.muted || this.hidden) return;
    const level = this.stage === 'waking' ? .13 * this.clarity : this.stage === 'sleep' ? .12 : .18;
    const frequency = this.stage === 'waking' ? 180 + this.clarity * 420 : this.stage === 'sleep' ? 420 : 950;
    if ((level !== 0 || this.lastTarget === 0) && Math.abs(level - this.lastTarget) < .003 &&
      Math.abs(frequency - this.lastFrequency) < 12) return;
    this.lastTarget = level; this.lastFrequency = frequency;
    // p5.Gain has a fixed .5 input gain; compensate at its output.
    this.master.amp(level * 2, .6); this.filter.freq(frequency, .8);
  }
  setHidden(hidden) {
    this.hidden = Boolean(hidden); const version = ++this.visibilityVersion;
    this.visibilityTask = this.visibilityTask.catch(() => {}).then(async () => {
      if (version !== this.visibilityVersion || !this.context) return;
      try {
        if (this.hidden) {
          this.master?.amp(0, .05); this.started = false; await this.context.suspend();
          if (version === this.visibilityVersion) this.onChange(false);
        } else if (!this.muted) {
          if (this.context.state !== 'running') await this.runtime.sketch.userStartAudio();
          if (version === this.visibilityVersion) await this.unlock();
        }
      } catch { this.onChange(false, 'Select the sound icon to resume p5.sound.'); }
    });
    return this.visibilityTask;
  }
  disposeGraph() {
    this.master?.amp(0);
    for (const source of this.sources) { try { source.stop(); } catch { /* Already stopped. */ } }
    for (const node of [...this.nodes].reverse()) { try { node.dispose(); } catch { /* Already disposed. */ } }
    this.sources = []; this.nodes = []; this.master = null; this.filter = null; this.delay = null;
    this.started = false; this.context = null; this.lastTarget = -1; this.lastFrequency = -1;
  }
  dispose() {
    this.generation++; this.visibilityVersion++; this.muted = true; this.startPromise = null;
    const context = this.context; this.disposeGraph();
    // p5.sound owns the shared context; suspend it instead of closing it.
    if (context?.state === 'running') void context.suspend().catch(() => {});
    this.onChange(false);
  }
}
