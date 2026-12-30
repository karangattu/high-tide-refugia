const MAX_TEXTURE_SIZE = 4096;

/**
 * Flatten Graphics into one texture. Phaser re-triangulates every Graphics
 * path on every frame, even when nothing changed, so artwork that is static
 * (or changes rarely) is much cheaper as a single image.
 *
 * Takes ownership of `graphics` (listed back to front): they leave the display
 * list and are destroyed with the returned image. After editing them, call
 * `image.rebake()`.
 */
export function bakeGraphics(scene, graphics, x, y, width, height) {
    // Render textures have no MSAA, so supersample to keep edges smooth.
    const res = Math.min(2, MAX_TEXTURE_SIZE / Math.max(width, height));
    const image = scene.add.renderTexture(x, y, Math.ceil(width * res), Math.ceil(height * res))
        .setOrigin(0)
        .setScale(1 / res);
    image.camera.setOrigin(0, 0).setZoom(res);

    graphics.forEach(g => g.removeFromDisplayList());

    image.rebake = () => {
        image.clear();
        image.draw(graphics, -x, -y);
    };
    image.rebake();

    // Render textures come back empty after a lost WebGL context (e.g. when
    // Android backgrounds the app).
    const renderer = scene.sys.renderer;
    renderer.on('restorewebgl', image.rebake);
    image.once('destroy', () => {
        renderer.off('restorewebgl', image.rebake);
        graphics.forEach(g => g.destroy());
    });
    return image;
}
