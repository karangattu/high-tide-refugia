import { test } from 'node:test';
import assert from 'node:assert/strict';
import { LevelManager, WAVE_PROFILES } from '../src/systems/LevelManager.js';

test('three quick waves add new hunters and more rails', () => {
    const manager = new LevelManager({});
    manager.startLevel();
    WAVE_PROFILES.forEach((profile, i) => {
        assert.equal(manager.isLevelComplete(), false);
        const result = manager.startNextWave();
        assert.equal(result.waveNumber, i + 1);
        assert.equal(result.railsToSpawn, profile.rails);
        assert.equal(manager.getWaveProfile(), profile);
        assert.ok(profile.hint.length > 0);
        if (i) assert.ok(profile.rails > WAVE_PROFILES[i - 1].rails);
    });
    assert.equal(manager.isLevelComplete(), true);
    assert.deepEqual(WAVE_PROFILES.map(w => [w.cats, w.foxes, w.harriers]), [[1, 0, 0], [1, 1, 0], [1, 1, 1]]);
    manager.startLevel();
    assert.equal(manager.getWaveProfile(), WAVE_PROFILES[0]);
});

test('rails come out where the wave says they will', () => {
    const manager = new LevelManager({});
    manager.startLevel();
    manager.waveNumber = WAVE_PROFILES.findIndex(w => w.lane === 'alternating') + 1;
    for (let i = 0; i < 20; i++) {
        manager.railsSpawned = i;
        const height = manager.getSpawnHeight();
        assert.ok(i % 2 ? height >= 0.65 && height <= 0.92 : height >= 0.08 && height <= 0.35);
    }
});
