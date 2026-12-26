import test from 'node:test';
import assert from 'node:assert/strict';
import {
  computeSparkleAlpha,
  computeSparkleCount,
  createSparkle,
  hexToRgbTriplet,
  stepSparkle,
} from './sparkleLogic';

function makeSeededRand(seed = 42) {
  let s = seed;
  return () => {
    s = (s * 1664525 + 1013904223) % 4294967296;
    return s / 4294967296;
  };
}

test('computeSparkleCount scales cleanly across mobile and desktop viewports', () => {
  assert.equal(computeSparkleCount(0, 0), 22);
  const mobile = computeSparkleCount(390, 844);
  const desktop = computeSparkleCount(1280, 800);
  const ultrawide = computeSparkleCount(3840, 2160);
  assert.ok(mobile >= 22 && mobile <= 32, `unexpected mobile count: ${mobile}`);
  assert.ok(desktop > mobile && desktop <= 68, `unexpected desktop count: ${desktop}`);
  assert.equal(ultrawide, 68);
});

test('createSparkle produces bounded upward-drifting particles', () => {
  const rand = makeSeededRand(7);
  for (let i = 0; i < 40; i++) {
    const p = createSparkle(1000, 800, rand);
    assert.ok(p.x >= 0 && p.x <= 1000);
    assert.ok(p.y >= 0 && p.y <= 800);
    assert.ok(p.vy < 0, 'sparkle should drift gently upward');
    assert.ok(p.size > 0);
    assert.ok(p.colorIndex === 0 || p.colorIndex === 1 || p.colorIndex === 2);
  }
});

test('stepSparkle advances position and wraps top-exiting sparkles to bottom', () => {
  const rand = makeSeededRand(99);
  const p = createSparkle(800, 600, rand);
  p.y = -20;
  p.vy = -120;
  stepSparkle(p, 0.25, 1.5, 800, 600, rand);
  assert.ok(p.y > 600, 'sparkle should wrap below bottom edge');
  assert.ok(p.x >= 0 && p.x <= 800);
});

test('stepSparkle clamps large delta times from inactive tabs', () => {
  const rand = makeSeededRand(11);
  const p = createSparkle(800, 600, rand);
  p.y = 300;
  p.vy = -10;
  stepSparkle(p, 10, 0, 800, 600, rand);
  // Clamped dt is 0.05s, so y moves by -0.5px
  assert.ok(Math.abs(p.y - 299.5) < 0.001);
});

test('computeSparkleAlpha stays within [0, 1] and glows brighter in dark mode', () => {
  const rand = makeSeededRand(3);
  const p = createSparkle(800, 600, rand);
  p.twinklePhase = Math.PI / 2;
  const lightAlpha = computeSparkleAlpha(p, false);
  const darkAlpha = computeSparkleAlpha(p, true);
  assert.ok(lightAlpha >= 0 && lightAlpha <= 1);
  assert.ok(darkAlpha >= 0 && darkAlpha <= 1);
  assert.ok(darkAlpha > lightAlpha);
});

test('hexToRgbTriplet parses 3-digit and 6-digit hex codes and rejects invalid input', () => {
  assert.equal(hexToRgbTriplet('#fff'), '255, 255, 255');
  assert.equal(hexToRgbTriplet('#b8914a'), '184, 145, 74');
  assert.equal(hexToRgbTriplet('  #D45D82 '), '212, 93, 130');
  assert.equal(hexToRgbTriplet('rgba(0,0,0,0.5)'), null);
  assert.equal(hexToRgbTriplet('not-a-color'), null);
});
