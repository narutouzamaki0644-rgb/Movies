import test from 'node:test';
import assert from 'node:assert/strict';
import { LAYERED_POSTER_PRESETS, sanitizeSvgMarkup, svgToDataUrl } from './svgLayers';

test('layered poster presets contain valid named <g> groups and <text> elements', () => {
  assert.ok(LAYERED_POSTER_PRESETS.length >= 3);
  for (const preset of LAYERED_POSTER_PRESETS) {
    assert.ok(preset.svg.includes('<g id='), `Preset ${preset.id} must have <g> layers`);
    assert.ok(preset.svg.includes('<text '), `Preset ${preset.id} must have editable <text> elements`);
  }
});

test('sanitizeSvgMarkup strips dangerous script tags and produces valid SVG data URL', () => {
  const dirty = '<svg><script>alert(1)</script><g id="a"><text>Safe</text></g></svg>';
  const clean = sanitizeSvgMarkup(dirty);
  assert.equal(clean.includes('<script'), false);
  assert.ok(svgToDataUrl(clean).startsWith('data:image/svg+xml;charset=utf-8,'));
});
