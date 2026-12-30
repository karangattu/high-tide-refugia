/** The game ends when this many rails have been lost. */
export const MAX_RAILS_LOST = 5;

// Three quick waves, so a whole game takes about a minute. `lane` is where
// rails come out of the water: around the middle, switching between the top
// and bottom, or anywhere.
export const WAVE_PROFILES = [
    { name: 'First crossing', hint: 'Plant to steer rails around the cat\'s view', lane: 'middle', rails: 5, interval: [1700, 2000], cats: 1, catVisionRange: 200, catChaseSpeed: 210, foxes: 0, harriers: 0, regen: 0.5 },
    { name: 'Fox patrol', hint: 'Rails arrive high and low, and a fox roams', lane: 'alternating', rails: 6, interval: [1600, 1900], cats: 1, catVisionRange: 200, catChaseSpeed: 210, foxes: 1, foxVisionRange: 210, foxChaseSpeed: 220, harriers: 0, regen: 0.5 },
    { name: 'King tide', hint: 'The water is surging! A hawk is searching too', lane: 'anywhere', rails: 7, interval: [1500, 1800], cats: 1, catVisionRange: 210, catChaseSpeed: 220, foxes: 1, foxVisionRange: 210, foxChaseSpeed: 220, harriers: 1, regen: 0.6 },
];

export class LevelManager {
    constructor(scene) {
        this.scene = scene;
        this.currentLevel = 1;
        this.waveNumber = 0;
        this.railsToSpawn = 0;
        this.railsSpawned = 0;

        this.levels = this.createLevels();
    }

    createLevels() {
        // Single-level game: one tide event ("High Tide Rising") made of
        // quick waves, set out in WAVE_PROFILES.
        return [
            {
                level: 1,
                name: 'High Tide Rising',
                waves: WAVE_PROFILES.length,
                seedRegen: 0.5,
                maxSeeds: 8,
                marshFact: 'Ridgway\'s Rails are secretive marsh birds that depend on dense vegetation for protection from predators.',
            },
        ];
    }

    getCurrentConfig() {
        return this.levels[0];
    }

    startLevel() {
        this.currentLevel = 1;
        this.waveNumber = 0;
        this.railsSpawned = 0;

        this.railsToSpawn = WAVE_PROFILES[0].rails;

        return this.getCurrentConfig();
    }

    startNextWave() {
        this.waveNumber++;
        this.railsSpawned = 0;
        this.railsToSpawn = this.getWaveProfile().rails;

        return {
            waveNumber: this.waveNumber,
            railsToSpawn: this.railsToSpawn,
            isLevelComplete: false,
        };
    }

    getWaveProfile() {
        return WAVE_PROFILES[Math.max(0, this.waveNumber - 1)] || WAVE_PROFILES.at(-1);
    }

    /** Where the next rail comes out, from 0 (top of the marsh) to 1 (bottom). */
    getSpawnHeight() {
        const { lane } = this.getWaveProfile();
        const between = (min, max) => min + Math.random() * (max - min);
        if (lane === 'alternating') return this.railsSpawned % 2 ? between(0.65, 0.92) : between(0.08, 0.35);
        return lane === 'anywhere' ? between(0.08, 0.92) : between(0.3, 0.7);
    }

    recordRailSpawned() {
        this.railsSpawned++;
        return this.railsSpawned >= this.railsToSpawn;
    }

    isWaveComplete() {
        return this.railsSpawned >= this.railsToSpawn;
    }

    isLevelComplete() {
        const config = this.getCurrentConfig();
        return this.waveNumber >= config.waves;
    }

    advanceLevel() {
        // Single-level game: there is no next level.
        return this.getCurrentConfig();
    }

    getLevelProgress() {
        const config = this.getCurrentConfig();
        return {
            level: 1,
            levelName: config.name,
            wave: this.waveNumber,
            totalWaves: config.waves,
            railsSpawned: this.railsSpawned,
            railsToSpawn: this.railsToSpawn,
        };
    }
}
