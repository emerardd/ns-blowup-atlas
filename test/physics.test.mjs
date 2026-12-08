import assert from 'node:assert/strict';
import test from 'node:test';
import { balanceAt, pulseAt, scales } from '../src/physics.js';

test('scale changes and energy follow the normalized power law', () => {
  for (const h of [0.001, 0.006, 0.009]) {
    const initial = scales(0, h);
    const late = scales(4, h);
    assert.ok(late.speed > initial.speed && late.volume < initial.volume && late.energy < initial.energy, `h=${h}`);
    assert.ok(Math.abs(late.energy - late.tau ** (0.5 - 3 * h)) < 1e-12, `energy at h=${h}`);
    assert.ok(late.radius < late.length, `aspect ratio at h=${h}`);
  }
});

test('pulse grows, decays, and is damped by viscosity', () => {
  const peakSample = pulseAt(0.5, 0.55).amplitude;
  assert.ok(peakSample > pulseAt(0.1, 0.55).amplitude);
  assert.ok(pulseAt(0.9, 0.55).amplitude < peakSample);
  assert.ok(pulseAt(0.8, 1.5).amplitude < pulseAt(0.8, 0.1).amplitude);
  assert.ok(pulseAt(1, 0.55).amplitude < 1e-12);
});

test('signed transport, viscosity, and pressure sum to the residual', () => {
  for (const k of [0, 0.5, 1]) {
    for (const strength of [1, 3, 10]) {
      const { transport, viscosity, pressure, residual } = balanceAt(k, strength);
      assert.ok(Math.abs(transport + viscosity + pressure - residual) < 1e-12, `k=${k}, strength=${strength}`);
    }
  }
});
