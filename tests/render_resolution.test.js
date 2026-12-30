import test from 'node:test';
import assert from 'node:assert/strict';
import { getRenderScale } from '../src/utils/renderResolution.js';

test('draws one canvas pixel per physical pixel on phones, tablets and laptops', () => {
    assert.equal(getRenderScale(844, 390, 3), 3);
    assert.equal(getRenderScale(1180, 820, 2), 2);
    assert.equal(getRenderScale(1512, 860, 2), 2);
});

test('caps the pixel count on very large screens but never goes below 1x', () => {
    const scale = getRenderScale(2560, 1440, 2);
    assert.ok(scale > 1 && scale < 2);
    assert.ok(2560 * 1440 * scale ** 2 <= 6_000_001);
    assert.equal(getRenderScale(3840, 2160, 1), 1);
});
