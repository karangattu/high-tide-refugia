import { VIEW_HALF_ANGLE } from '../systems/vision.js';

const SEARCHING = 0xffc873;
const CHASING = 0xff5a3c;
const SIZE = 256;

const smooth = (from, to, value) => {
    const t = Math.min(1, Math.max(0, (value - from) / (to - from)));
    return t * t * (3 - 2 * t);
};

/** Paint white light onto a texture; `brightness` takes a distance (0-1) and an angle. */
function paintLight(scene, key, brightness) {
    if (scene.textures.exists(key)) return;
    const texture = scene.textures.createCanvas(key, SIZE, SIZE);
    const ctx = texture.getContext();
    const image = ctx.createImageData(SIZE, SIZE);
    const half = SIZE / 2;
    for (let i = 0; i < SIZE * SIZE; i++) {
        const dx = (i % SIZE + 0.5 - half) / half;
        const dy = (Math.floor(i / SIZE) + 0.5 - half) / half;
        const light = brightness(Math.hypot(dx, dy), Math.atan2(dy, dx));
        image.data.fill(255, i * 4, i * 4 + 3);
        image.data[i * 4 + 3] = Math.round(255 * light);
    }
    ctx.putImageData(image, 0, 0);
    texture.refresh();
}

/** A round pool of light with a brighter rim, so its reach is easy to judge. */
const pool = distance => (0.55 + 0.45 * smooth(0.55, 0.93, distance)) * (1 - smooth(0.93, 1, distance));

/** Faint light at the animal's feet, fading to nothing. */
const glow = distance => 1 - smooth(0, 1, distance);

/** Soft-edged beam pointing right. */
const beam = (distance, angle) => (1 - 0.55 * smooth(0, 0.9, distance))
    * smooth(0.02, 0.16, distance)
    * (1 - smooth(0.82, 1.01, distance))
    * (1 - smooth(VIEW_HALF_ANGLE * 0.62, VIEW_HALF_ANGLE * 1.05, Math.abs(angle)));

export function createLightTextures(scene) {
    paintLight(scene, 'light_beam', beam);
    paintLight(scene, 'light_pool', pool);
    paintLight(scene, 'light_glow', glow);
}

/** Set a light's reach, and its colour for searching or attacking. */
export function setLight(light, radius, attacking) {
    light.setDisplaySize(radius * 2, radius * 2);
    light.setTint(attacking ? CHASING : SEARCHING);
    return light;
}

/** Spotlights showing where each cat and fox can see. Off while they rest, when rails are safe. */
export class VisionZones {
    constructor(scene) {
        this.scene = scene;
    }

    update(predators, delta) {
        for (const predator of predators) {
            const [beamLight, glowLight] = predator.lights ??= this.create(predator);
            const attacking = predator.state === 'chase' || predator.state === 'attack';
            const on = attacking || predator.state === 'patrol';
            predator.lights.forEach(light => light.setPosition(predator.x, predator.y).setVisible(on));

            setLight(beamLight, predator.visionRange, attacking);
            setLight(glowLight, predator.senseRadius * 1.3, attacking);

            // Swing the beam round when the animal turns.
            const facing = predator.flipX ? -1 : 1;
            predator.beamFacing += (facing - predator.beamFacing) * Math.min(1, delta / 60);
            beamLight.scaleX *= predator.beamFacing;
        }
    }

    create(predator) {
        // Under the plants, so cover visibly blocks the light.
        const add = (key, alpha) => this.scene.add.image(predator.x, predator.y, key)
            .setDepth(1.5).setAlpha(alpha).setBlendMode('ADD');
        const lights = [add('light_beam', 0.62), add('light_glow', 0.35)];
        predator.beamFacing = predator.flipX ? -1 : 1;
        predator.once('destroy', () => lights.forEach(light => light.destroy()));
        return lights;
    }
}
