import { test } from 'node:test';
import assert from 'node:assert/strict';
import { interpolate, Easing, spring, misuraMolla } from '../tempo/calcoli.ts';

test('interpolate a più segmenti', () => {
  assert.equal(interpolate(15, [0, 10, 20], [0, 100, 0]), 50);
});

test('interpolate con clamp', () => {
  assert.equal(interpolate(-5, [0, 10], [0, 1], { extrapolateLeft: 'clamp' }), 0);
});

test('interpolate con identity', () => {
  assert.equal(interpolate(12, [0, 10], [0, 1], { extrapolateRight: 'identity' }), 12);
});

test('bezier come CSS ease', () => {
  assert.ok(Math.abs(Easing.bezier(0.25, 0.1, 0.25, 1)(0.5) - 0.8024) < 1e-3);
});

test('molla a riposo', () => {
  assert.ok(Math.abs(spring({ frame: 300, fps: 30 }) - 1) < 1e-3);
});

test('molla senza superamento', () => {
  for (let frame = 0; frame <= 120; frame++) {
    const v = spring({ frame, fps: 30, config: { overshootClamping: true } });
    assert.ok(v <= 1, `frame ${frame}: ${v}`);
  }
});

test('molla con durata', () => {
  const D = 40;
  assert.ok(Math.abs(1 - spring({ frame: D, fps: 30, durationInFrames: D })) < 0.005);
  const a = spring({ frame: D / 2, fps: 30, durationInFrames: D });
  const b = spring({ frame: ((D / 2) * misuraMolla({ fps: 30 })) / D, fps: 30 });
  assert.ok(Math.abs(a - b) < 1e-9);
});
