import test from 'node:test';
import assert from 'node:assert/strict';
import { DreamAudio } from '../ambient-audio.js';

function fixture() {
  const made = [], changes = [];
  class Node {
    constructor(kind) { this.kind = kind; this.connections = []; this.amplitudes = []; made.push(this); }
    amp(...args) { this.amplitudes.push(args); }
    freq(...args) { this.frequency = args; }
    res(value) { this.resonance = value; }
    connect(target) { this.connections.push(target ?? 'output'); }
    disconnect() { this.disconnected = true; this.connections = []; }
    process(...args) { this.processed = args; args[0].connect(this); }
    drywet(value) { this.wet = value; }
    start() { this.starts = (this.starts || 0) + 1; }
    stop() { this.stops = (this.stops || 0) + 1; }
    dispose() { this.disposed = true; }
  }
  const context = {
    state: 'suspended', resumes: 0, suspends: 0, closes: 0,
    async resume() { this.resumes++; this.state = 'running'; },
    async suspend() { this.suspends++; this.state = 'suspended'; },
    async close() { this.closes++; this.state = 'closed'; }
  };
  const runtime = {
    P5: {
      Gain: class extends Node { constructor() { super('gain'); } },
      LowPass: class extends Node { constructor() { super('lowpass'); } },
      Delay: class extends Node { constructor() { super('delay'); } },
      Noise: class extends Node { constructor(type) { super('noise'); this.type = type; } },
      Oscillator: class extends Node { constructor(type) { super('oscillator'); this.type = type; } }
    },
    sketch: { getAudioContext: () => context, userStartAudio: () => context.resume() }
  };
  const options = { loadRuntime: async () => runtime };
  const audio = new DreamAudio((...args) => changes.push(args), options);
  return { audio, runtime, context, made, changes, options };
}

test('one p5 graph produces wind and three tones, with a single effects route', async () => {
  const { audio, made } = fixture();
  await Promise.all([audio.unlock(), audio.unlock()]);
  await audio.unlock();
  assert.equal(made.length, 7);
  assert.equal(audio.sources.length, 4);
  assert.equal(audio.sources[0].type, 'brown');
  assert.deepEqual(audio.sources.slice(1).map(n => n.frequency[0]), [110, 130.81, 164.81]);
  for (const source of audio.sources) {
    assert.equal(source.starts, 1); assert.equal(source.disconnected, true);
    assert.deepEqual(source.connections, [audio.filter]);
  }
  assert.deepEqual(audio.filter.connections, [audio.delay]);
  assert.deepEqual(audio.delay.connections, [audio.master]);
  assert.deepEqual(audio.master.connections, ['output']);
  assert.deepEqual(audio.delay.processed, [audio.filter, .43, .24, 1200]);
  assert.equal(audio.delay.wet, .2);
});

test('stage selected before loading is retained; waking reaches complete silence', async () => {
  const { audio } = fixture();
  audio.update('lucid', 1); await audio.unlock();
  assert.deepEqual(audio.master.amplitudes.at(-1), [.36, .6]);
  assert.equal(audio.filter.frequency[0], 950);
  audio.update('sleep', 1);
  assert.deepEqual(audio.master.amplitudes.at(-1), [.24, .6]);
  assert.equal(audio.filter.frequency[0], 420);
  audio.update('waking', .25);
  assert.deepEqual(audio.master.amplitudes.at(-1), [.065, .6]);
  assert.equal(audio.filter.frequency[0], 285);
  audio.update('waking', .01); audio.update('waking', 0);
  assert.deepEqual(audio.master.amplitudes.at(-1), [0, .6]);
});

test('mute persists through later interactions and background changes', async () => {
  const { audio, context, made } = fixture();
  await audio.toggle(); await audio.toggle();
  assert.equal(audio.muted, true);
  assert.deepEqual(audio.master.amplitudes.at(-1), [0, .3]);
  audio.update('lucid'); await audio.unlock();
  await audio.setHidden(true); await audio.setHidden(false);
  assert.equal(context.state, 'suspended');
  assert.equal(audio.started, false);
  await audio.toggle();
  assert.equal(context.state, 'running'); assert.equal(audio.muted, false);
  assert.equal(made.length, 7);
  assert.deepEqual(audio.master.amplitudes.at(-1), [.36, .6]);
});

test('unmuting an already running context restores the enabled icon callback', async () => {
  const { audio, changes, made } = fixture();
  await audio.toggle(); await audio.toggle();
  assert.deepEqual(changes.at(-1), [false]);
  await audio.toggle();
  assert.deepEqual(changes.at(-1), [true]);
  assert.equal(audio.muted, false); assert.equal(made.length, 7);
});

test('background suspension and rapid visibility changes reuse the same graph', async () => {
  const { audio, context, made } = fixture();
  await audio.unlock(); await audio.setHidden(true);
  assert.equal(context.state, 'suspended');
  await audio.setHidden(false);
  assert.equal(context.state, 'running');
  await Promise.all([audio.setHidden(true), audio.setHidden(false)]);
  assert.equal(audio.hidden, false); assert.equal(audio.started, true);
  assert.equal(context.state, 'running'); assert.equal(made.length, 7);
});

test('failed library load gives a retryable error', async () => {
  const { runtime, changes } = fixture(); let attempts = 0;
  const audio = new DreamAudio((...args) => changes.push(args), {
    loadRuntime: async () => { if (++attempts === 1) throw new Error('offline'); return runtime; }
  });
  await audio.unlock();
  assert.equal(audio.muted, true); assert.match(changes.at(-1)[1], /p5.sound/);
  await audio.toggle();
  assert.equal(audio.started, true); assert.equal(attempts, 2);
});

for (const action of ['mute', 'dispose', 'hide']) test(`${action} during loading prevents a late sound start`, async () => {
  const { runtime, made } = fixture(); let complete;
  const audio = new DreamAudio(() => {}, { loadRuntime: () => new Promise(resolve => { complete = resolve; }) });
  const starting = audio.unlock();
  if (action === 'mute') await audio.toggle();
  else if (action === 'hide') await audio.setHidden(true);
  else audio.dispose();
  complete(runtime); await starting;
  assert.equal(made.length, 0); assert.equal(audio.started, false);
});

test('dispose stops owned sources and releases nodes without closing the shared context', async () => {
  const { audio, made, context } = fixture();
  await audio.unlock(); const sources = [...audio.sources];
  audio.dispose();
  assert.ok(sources.every(n => n.stops === 1)); assert.ok(made.every(n => n.disposed));
  assert.equal(audio.sources.length, 0); assert.equal(context.closes, 0);
  assert.equal(context.state, 'suspended');
});
