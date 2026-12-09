import test from 'node:test';
import assert from 'node:assert/strict';
import { startHandCamera } from '../camera-startup.mjs';

const cameraFixture = () => {
  const calls = [], track = { stop: () => calls.push('stop') }, stream = { getTracks: () => [track] };
  const options = {
    requestStream: async () => { calls.push('request'); return stream; },
    attachStream: async () => { calls.push('preview'); },
    prepareTracker: async () => { calls.push('model'); },
    isCurrent: () => true,
  };
  return { calls, stream, options };
};

test('Start requests camera immediately and prepares the model only after permission and preview', async () => {
  const { calls, stream, options } = cameraFixture(); let permit;
  options.requestStream = () => { calls.push('request'); return new Promise(resolve => { permit = resolve; }); };
  const opening = startHandCamera(options);
  assert.deepEqual(calls, ['request']);
  permit(stream); assert.equal(await opening, stream);
  assert.deepEqual(calls, ['request', 'preview', 'model']);
});

test('permission denial does not load the model or attach a preview', async () => {
  const { calls, options } = cameraFixture();
  options.requestStream = async () => { calls.push('request'); throw new Error('denied'); };
  await assert.rejects(startHandCamera(options), /denied/);
  assert.deepEqual(calls, ['request']);
});

test('a cancelled permission request stops late camera tracks before attachment', async () => {
  const { calls, options } = cameraFixture(); options.isCurrent = () => false;
  assert.equal(await startHandCamera(options), null);
  assert.deepEqual(calls, ['request', 'stop']);
});

test('leaving during preview does not start the hand model and closes the stream', async () => {
  const { calls, options } = cameraFixture(); let current = true;
  options.isCurrent = () => current;
  options.attachStream = async () => { calls.push('preview'); current = false; };
  assert.equal(await startHandCamera(options), null);
  assert.deepEqual(calls, ['request', 'preview', 'stop']);
});

test('model failure and cancellation after preparation both stop the camera', async () => {
  for (const failure of [true, false]) {
    const { calls, options } = cameraFixture(); let current = true; options.isCurrent = () => current;
    options.prepareTracker = async () => { calls.push('model'); if (failure) throw new Error('offline'); current = false; };
    if (failure) await assert.rejects(startHandCamera(options), /offline/);
    else assert.equal(await startHandCamera(options), null);
    assert.deepEqual(calls, ['request', 'preview', 'model', 'stop']);
  }
});

test('a failed video preview also releases camera tracks', async () => {
  const { calls, options } = cameraFixture();
  options.attachStream = async () => { calls.push('preview'); throw new Error('video'); };
  await assert.rejects(startHandCamera(options), /video/);
  assert.deepEqual(calls, ['request', 'preview', 'stop']);
});
