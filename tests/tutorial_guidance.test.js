import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import { TutorialFlow } from '../src/systems/TutorialFlow.js';

// Load the real predator methods without starting Phaser's browser renderer.
const source = fs.readFileSync('src/entities/predators/Cat.js', 'utf8')
    .replace(/^import .*;$/gm, '').replace(/export class/g, 'class');
const Cat = vm.runInNewContext(`${source}\nCat`, {
    Phaser: { Physics: { Arcade: { Sprite: class {} } } },
});

for (const patrolOnly of [true, false]) {
    test(patrolOnly ? 'practice cat keeps patrolling beside exposed prey' : 'normal cat still pursues exposed prey', () => {
        const cat = Object.create(Cat.prototype);
        const rail = { x: 200, isAlive: true, isDetectable: true };
        Object.assign(cat, {
            patrolOnly, state: 'patrol', scene: { safeZoneX: 700 },
            getWaterXAtCat: () => 50, isRailInCover: () => false, canSeeRail: () => true,
            startChase(target) { this.state = 'chase'; this.target = target; },
        });
        cat.searchForPrey({ children: { entries: [rail] } });
        assert.equal(cat.state, patrolOnly ? 'patrol' : 'chase');
        assert.equal(cat.target, patrolOnly ? undefined : rail);
    });
}

test('guided planting prevents skipping ahead and advances after each patch', () => {
    const targets = [{ id: 0, x: 100, y: 200 }, { id: 1, x: 220, y: 200 }];
    const flow = new TutorialFlow(targets, { guided: true });
    flow.beginPlanting();
    assert.equal(flow.claimTarget(220, 200), null);
    assert.deepEqual(flow.claimTarget(100, 200), targets[0]);
    assert.equal(flow.claimTarget(100, 200), null);
    assert.deepEqual(flow.claimTarget(220, 200), targets[1]);
    assert.equal(flow.stage, 'demonstrate');
});
