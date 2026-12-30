import { test } from 'node:test';
import assert from 'node:assert/strict';
import { isInView } from '../src/systems/vision.js';

test('cats and foxes see along their spotlight, plus all round when very close', () => {
    const cat = { x: 100, y: 100, visionRange: 150, senseRadius: 40, flipX: false };
    assert.equal(isInView(cat, 240, 100), true, 'straight ahead');
    assert.equal(isInView(cat, 260, 100), false, 'beyond the light');
    assert.equal(isInView(cat, 160, 135), true, 'inside the beam edge');
    assert.equal(isInView(cat, 130, 190), false, 'above or below the beam');
    assert.equal(isInView(cat, 20, 100), false, 'behind');
    assert.equal(isInView(cat, 70, 100), true, 'behind but very close');
    assert.equal(isInView({ ...cat, flipX: true }, 20, 100), true, 'turned round');
});
