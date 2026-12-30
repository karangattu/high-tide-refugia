import { test } from 'node:test';
import assert from 'node:assert/strict';
import { WaterSystem } from '../src/systems/WaterSystem.js';

test('getWaveOffset returns non-zero wave offsets with multi-frequency curve', () => {
    const ws = new WaterSystem({ scale: { height: 600 }, add: { graphics: () => ({ setDepth: () => ({}) }), particles: () => ({ setDepth: () => ({}) }) } }, 50, 100, 500);
    const offset1 = ws.getWaveOffset(150, 500);
    const offset2 = ws.getWaveOffset(350, 500);
    assert.equal(typeof offset1, 'number');
    assert.equal(typeof offset2, 'number');
    assert.notEqual(offset1, offset2);
});

test('getWaterX varies across different Y values along the wave curve', () => {
    const ws = new WaterSystem({ scale: { height: 600 }, add: { graphics: () => ({ setDepth: () => ({}) }), particles: () => ({ setDepth: () => ({}) }) } }, 100, 100, 500);
    ws.currentX = 120;
    ws.elapsed = 1000;
    const xTop = ws.getWaterX(150);
    const xMid = ws.getWaterX(300);
    const xBottom = ws.getWaterX(450);
    assert.ok(xTop > 0);
    assert.ok(xMid > 0);
    assert.ok(xBottom > 0);
    assert.ok(xTop !== xMid || xMid !== xBottom);
});

test('water advance increases currentX over time in update', () => {
    const ws = new WaterSystem({ scale: { height: 600 }, add: { graphics: () => ({ setDepth: () => ({ clear: () => {}, fillStyle: () => {}, fillGradientStyle: () => {}, beginPath: () => {}, moveTo: () => {}, lineTo: () => {}, closePath: () => {}, fillPath: () => {}, lineStyle: () => {}, strokePath: () => {}, fillRect: () => {}, fillTriangle: () => {} }) }), particles: () => ({ setDepth: () => ({ setPosition: () => {} }), setPosition: () => {} }) } }, 50, 100, 500);
    const initialX = ws.currentX;
    ws.startRise(200, 10000);
    ws.update(1000);
    assert.ok(ws.currentX > initialX);
});

test('reset restores initial water state', () => {
    const ws = new WaterSystem({ scale: { height: 600 }, add: { graphics: () => ({ setDepth: () => ({ clear: () => {}, fillStyle: () => {}, fillGradientStyle: () => {}, beginPath: () => {}, moveTo: () => {}, lineTo: () => {}, closePath: () => {}, fillPath: () => {}, lineStyle: () => {}, strokePath: () => {}, fillRect: () => {}, fillTriangle: () => {} }) }), particles: () => ({ setDepth: () => ({ setPosition: () => {} }), setPosition: () => {} }) } }, 50, 100, 500);
    ws.startRise(200, 10000);
    ws.update(2000);
    assert.ok(ws.currentX > 50);
    ws.reset();
    assert.equal(ws.currentX, 50);
    assert.equal(ws.elapsed, 0);
});

test('water rendering uses solid fillStyle on waterGraphics without fillGradientStyle', () => {
    let fillGradientStyleCalled = false;
    let fillStyleCalls = 0;
    const mockGraphics = {
        clear: () => {},
        fillStyle: () => { fillStyleCalls++; },
        fillGradientStyle: () => { fillGradientStyleCalled = true; },
        beginPath: () => {},
        moveTo: () => {},
        lineTo: () => {},
        closePath: () => {},
        fillPath: () => {},
        lineStyle: () => {},
        strokePath: () => {},
        fillRect: () => {}, fillTriangle: () => {}
    };
    const ws = new WaterSystem({
        scale: { height: 600 },
        add: {
            graphics: () => ({ setDepth: () => mockGraphics }),
            particles: () => ({ setDepth: () => ({ setPosition: () => {} }), setPosition: () => {} })
        }
    }, 50, 100, 500);

    ws.update(1000);
    assert.equal(fillGradientStyleCalled, false);
    assert.ok(fillStyleCalls > 0);
});

test('tide rises slowly, then fast, then settles exactly at high water', () => {
    const ws = new WaterSystem({ scale: { height: 600 }, add: { graphics: () => ({ setDepth: () => ({}) }), particles: () => ({ setDepth: () => ({}) }) } }, 50, 100, 500);
    ws.startRise(450, 8000);
    const steps = Array.from({ length: 8 }, () => {
        const before = ws.currentX;
        ws.advanceTide(1000);
        return ws.currentX - before;
    });
    assert.ok(steps[0] < steps[3] && steps[7] < steps[4]);
    assert.equal(ws.currentX, 450);
    ws.advanceTide(5000);
    assert.equal(ws.currentX, 450, 'the tide holds at high water');
});
