import test from 'node:test';
import assert from 'node:assert/strict';
import {
  TRANSITION_MS, createVinylMotionController, normalizePointer, damp,
  NEUTRAL_TILT, pointerTilt, createTiltController, listenToMediaQuery,
} from '../src/vinyl/interaction.js';

function timerHarness(options = {}) {
  let time = 0;
  let nextId = 0;
  const pending = new Map();
  const history = [];
  const changes = [];
  const controller = createVinylMotionController({
    ...options,
    setTimer(callback, delay) {
      const id = nextId++;
      pending.set(id, { callback, at: time + delay });
      history.push(callback);
      return id;
    },
    clearTimer: (id) => pending.delete(id),
    onChange: (value) => changes.push(value),
  });
  return {
    controller, pending, history, changes,
    advance(delta) {
      time += delta;
      for (const [id, entry] of [...pending]) {
        if (entry.at <= time) { pending.delete(id); entry.callback(); }
      }
    },
  };
}

function frameHarness() {
  let time = 0;
  let nextId = 0;
  const pending = new Map();
  const history = [];
  const writes = [];
  const controller = createTiltController({
    now: () => time,
    requestFrame(callback) { const id = nextId++; pending.set(id, callback); history.push(callback); return id; },
    cancelFrame: (id) => pending.delete(id),
    write: (value) => writes.push(value),
  });
  const tick = (delta = 1000 / 60) => {
    time += delta;
    for (const [id, callback] of [...pending]) { pending.delete(id); callback(time); }
  };
  return {
    controller, pending, history, writes, tick,
    finish() {
      for (let frame = 0; pending.size && frame < 300; frame += 1) tick();
      assert.equal(pending.size, 0, 'animation must stop when settled');
    },
  };
}
const almost = (actual, expected, epsilon = 1e-9) => assert.ok(Math.abs(actual - expected) <= epsilon, `${actual} != ${expected}`);

test('normal open and close each settle after exactly 1050 ms', () => {
  assert.equal(TRANSITION_MS, 1050);
  const h = timerHarness();
  assert.deepEqual(h.controller.getSnapshot(), { phase: 'closed', expanded: false, reducedMotion: false });
  h.controller.toggle();
  assert.equal(h.controller.getSnapshot().phase, 'opening');
  assert.equal(h.controller.getSnapshot().expanded, true);
  h.advance(1049);
  assert.equal(h.controller.getSnapshot().phase, 'opening');
  h.advance(1);
  assert.equal(h.controller.getSnapshot().phase, 'open');
  assert.equal(h.pending.size, 0);
  h.controller.close();
  assert.equal(h.controller.getSnapshot().phase, 'closing');
  assert.equal(h.controller.getSnapshot().expanded, false);
  h.advance(1050);
  assert.equal(h.controller.getSnapshot().phase, 'closed');
});

test('20 rapid toggles cancel previous timers and preserve the final target', () => {
  const h = timerHarness();
  for (let i = 0; i < 20; i += 1) {
    h.controller.toggle();
    assert.equal(h.controller.getSnapshot().expanded, i % 2 === 0);
    assert.equal(h.controller.getSnapshot().phase, i % 2 === 0 ? 'opening' : 'closing');
    assert.equal(h.pending.size, 1);
    h.advance(5);
  }
  const last = h.controller.getSnapshot();
  // Simulate cancelled callbacks already queued by the runtime.
  for (const stale of h.history.slice(0, -1)) stale();
  assert.equal(h.controller.getSnapshot(), last);
  h.advance(1044);
  assert.equal(h.controller.getSnapshot().phase, 'closing');
  h.advance(1);
  assert.equal(h.controller.getSnapshot().phase, 'closed');
});

test('reversal starts a fresh interval and stale completion cannot settle it early', () => {
  const h = timerHarness();
  h.controller.toggle();
  h.advance(900);
  const stale = h.history[0];
  h.controller.toggle();
  stale();
  h.advance(150);
  assert.equal(h.controller.getSnapshot().phase, 'closing');
  h.advance(900);
  assert.equal(h.controller.getSnapshot().phase, 'closed');
});

test('close is idempotent and explicit settle cancels completion', () => {
  const h = timerHarness();
  h.controller.close();
  assert.equal(h.pending.size, 0);
  h.controller.toggle();
  h.controller.settle();
  assert.equal(h.controller.getSnapshot().phase, 'open');
  assert.equal(h.pending.size, 0);
  h.controller.close();
  const count = h.history.length;
  h.controller.close();
  assert.equal(h.history.length, count);
  h.controller.settle();
  for (const stale of h.history) stale();
  assert.equal(h.controller.getSnapshot().phase, 'closed');
});

test('reduced motion settles targets immediately without timers', () => {
  const h = timerHarness({ reducedMotion: true });
  h.controller.toggle();
  assert.deepEqual(h.controller.getSnapshot(), { phase: 'open', expanded: true, reducedMotion: true });
  h.controller.close();
  assert.equal(h.controller.getSnapshot().phase, 'closed');
  assert.equal(h.history.length, 0);
});

test('OS motion preference changes settle in-flight state and invalidate queued callbacks', () => {
  const h = timerHarness();
  h.controller.toggle();
  const stale = h.history[0];
  h.controller.setReducedMotion(true);
  assert.equal(h.pending.size, 0);
  assert.equal(h.controller.getSnapshot().phase, 'open');
  h.controller.close();
  h.controller.setReducedMotion(false);
  h.controller.toggle();
  stale();
  assert.equal(h.controller.getSnapshot().phase, 'opening');
  assert.equal(h.controller.getSnapshot().reducedMotion, false);
  h.advance(1050);
  assert.equal(h.controller.getSnapshot().phase, 'open');
});

test('unmount disposal cancels timers and prevents subsequent mutation or notification', () => {
  const h = timerHarness();
  h.controller.toggle();
  h.controller.dispose();
  const state = h.controller.getSnapshot();
  const notifications = h.changes.length;
  h.history[0]();
  h.controller.toggle();
  h.controller.close();
  h.controller.settle();
  h.controller.setReducedMotion(true);
  h.controller.dispose();
  assert.equal(h.controller.getSnapshot(), state);
  assert.equal(h.changes.length, notifications);
  assert.equal(h.pending.size, 0);
});

test('pointer coordinates use client-space stable bounds and clamp all edges', () => {
  const rect = { left: 100, top: 200, width: 400, height: 200 };
  assert.deepEqual(normalizePointer(300, 300, rect), { x: 0, y: 0 });
  assert.deepEqual(normalizePointer(100, 200, rect), { x: -1, y: -1 });
  assert.deepEqual(normalizePointer(500, 400, rect), { x: 1, y: 1 });
  assert.deepEqual(normalizePointer(-10000, 10000, rect), { x: -1, y: 1 });
  // The same viewport pointer after page scroll uses a newly measured rect.
  assert.deepEqual(normalizePointer(300, 300, { ...rect, top: 100 }), { x: 0, y: 1 });
});

test('missing, zero, negative and non-finite geometry safely returns neutral', () => {
  const valid = { left: 0, top: 0, width: 100, height: 100 };
  for (const rect of [null, {}, { ...valid, width: 0 }, { ...valid, height: -1 }, { ...valid, top: NaN }, { ...valid, width: Infinity }]) {
    assert.deepEqual(normalizePointer(25, 25, rect), { x: 0, y: 0 });
  }
  for (const bad of [NaN, Infinity, undefined]) assert.deepEqual(normalizePointer(bad, 25, valid), { x: 0, y: 0 });
});

test('tilt, light and glare stay bounded; shadows oppose pointer direction', () => {
  for (const x of [-100, -1, -0.25, 0, 0.75, 1, 100, NaN]) {
    for (const y of [-100, -1, 0, 1, 100, NaN]) {
      const value = pointerTilt({ x, y });
      assert.ok(Object.values(value).every(Number.isFinite));
      assert.ok(Math.abs(value.tiltX) <= 10 && Math.abs(value.tiltY) <= 10);
      assert.ok(value.lightX >= 0 && value.lightX <= 100 && value.lightY >= 0 && value.lightY <= 100);
      assert.ok(value.glare >= 0 && value.glare <= 1);
      if (Number.isFinite(x)) assert.ok(value.shadowX * x <= 0);
      if (Number.isFinite(y)) assert.ok(value.shadowY * y <= 0);
    }
  }
});

test('damping is frame-rate independent and cannot overshoot', () => {
  const expected = damp(0, 10, 1000);
  for (const rate of [30, 60, 120, 144]) {
    let actual = 0;
    for (let i = 0; i < rate; i += 1) actual = damp(actual, 10, 1000 / rate);
    almost(actual, expected);
  }
  assert.equal(damp(4, 10, 0), 4);
  assert.equal(damp(4, 10, -20), 4);
  assert.equal(damp(4, 10, NaN), 4);
  assert.equal(damp(4, 10, 1e8), 10);
  assert.ok(Number.isFinite(damp(NaN, NaN, 16)));
});

test('animation driver has one RAF, supports reversal and stops fully at rest', () => {
  const h = frameHarness();
  h.controller.pointer({ x: 1, y: -1 });
  for (let i = 0; i < 20; i += 1) h.controller.pointer({ x: i % 2 ? 1 : -1, y: -1 });
  assert.equal(h.pending.size, 1);
  h.tick();
  const first = h.controller.getSnapshot();
  assert.ok(first.tiltY > 0 && first.tiltY < 10);
  h.controller.pointer({ x: -1, y: 1 });
  h.finish();
  assert.deepEqual(h.controller.getSnapshot(), pointerTilt({ x: -1, y: 1 }));
  h.controller.leave();
  h.finish();
  assert.deepEqual(h.controller.getSnapshot(), NEUTRAL_TILT);
});

test('animation controller uses elapsed time rather than frame counts', () => {
  const slow = frameHarness();
  const fast = frameHarness();
  slow.controller.pointer({ x: 1, y: 1 });
  fast.controller.pointer({ x: 1, y: 1 });
  for (let i = 0; i < 6; i += 1) slow.tick(200 / 6);
  for (let i = 0; i < 29; i += 1) fast.tick(200 / 29);
  for (const key of Object.keys(NEUTRAL_TILT)) almost(slow.controller.getSnapshot()[key], fast.controller.getSnapshot()[key]);
  slow.controller.dispose();
  fast.controller.dispose();
});

test('focus is centered and gentle; blur resets and leave preserves keyboard focus light', () => {
  const h = frameHarness();
  h.controller.focus();
  h.finish();
  assert.deepEqual(h.controller.getSnapshot(), { ...NEUTRAL_TILT, glare: 0.12 });
  h.controller.pointer({ x: 1, y: 1 });
  h.tick();
  h.controller.leave();
  h.finish();
  assert.deepEqual(h.controller.getSnapshot(), { ...NEUTRAL_TILT, glare: 0.12 });
  h.controller.blur();
  h.finish();
  assert.deepEqual(h.controller.getSnapshot(), NEUTRAL_TILT);
});

test('disable cancels frames immediately and stale RAF cannot write or restart', () => {
  const h = frameHarness();
  h.controller.pointer({ x: 1, y: 1 });
  const stale = h.history[0];
  h.tick();
  h.controller.configure({ enabled: false });
  const writes = h.writes.length;
  stale(500);
  h.controller.pointer({ x: 1, y: 1 });
  h.controller.focus();
  assert.equal(h.pending.size, 0);
  assert.equal(h.writes.length, writes);
  assert.deepEqual(h.controller.getSnapshot(), NEUTRAL_TILT);
  h.controller.configure({ enabled: true });
  h.controller.pointer({ x: 1, y: 0 });
  assert.equal(h.pending.size, 1);
  h.controller.dispose();
});

test('reduced motion cancels active RAF, ignores pointer tilt and keeps focus static', () => {
  const h = frameHarness();
  h.controller.pointer({ x: 1, y: 1 });
  h.tick();
  h.controller.configure({ reducedMotion: true });
  assert.equal(h.pending.size, 0);
  assert.deepEqual(h.controller.getSnapshot(), NEUTRAL_TILT);
  h.controller.pointer({ x: 1, y: 1 });
  assert.equal(h.pending.size, 0);
  h.controller.focus();
  assert.deepEqual(h.controller.getSnapshot(), { ...NEUTRAL_TILT, glare: 0.12 });
  h.controller.blur();
  assert.deepEqual(h.controller.getSnapshot(), NEUTRAL_TILT);
  h.controller.configure({ reducedMotion: false });
  h.controller.pointer({ x: 1, y: 0 });
  assert.equal(h.pending.size, 1);
  h.controller.dispose();
});

test('tilt disposal resets CSS values, cancels RAF and forbids further writes', () => {
  const h = frameHarness();
  h.controller.pointer({ x: 1, y: 1 });
  const stale = h.history[0];
  h.tick();
  h.controller.dispose();
  assert.deepEqual(h.writes.at(-1), NEUTRAL_TILT);
  const count = h.writes.length;
  stale(1000);
  h.controller.pointer({ x: -1, y: -1 });
  h.controller.focus();
  h.controller.blur();
  h.controller.leave();
  h.controller.configure({ enabled: false });
  h.controller.dispose();
  assert.equal(h.writes.length, count);
  assert.equal(h.pending.size, 0);
});

test('modern and legacy matchMedia subscriptions remove the exact original listener', () => {
  for (const legacy of [false, true]) {
    const calls = [];
    const listener = () => {};
    const media = legacy ? {
      addListener: (...args) => calls.push(['add', ...args]),
      removeListener: (...args) => calls.push(['remove', ...args]),
    } : {
      addEventListener: (...args) => calls.push(['add', ...args]),
      removeEventListener: (...args) => calls.push(['remove', ...args]),
    };
    const cleanup = listenToMediaQuery(media, listener);
    cleanup();
    assert.deepEqual(calls, legacy ? [['add', listener], ['remove', listener]] : [['add', 'change', listener], ['remove', 'change', listener]]);
  }
  assert.doesNotThrow(() => listenToMediaQuery(undefined, () => {})());
});
