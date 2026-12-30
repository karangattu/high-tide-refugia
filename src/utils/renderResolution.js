// Enough for a 14" MacBook or a 3x phone at full sharpness; larger screens
// render slightly below native so the game stays smooth.
const MAX_RENDER_PIXELS = 6_000_000;

/** Physical pixels to draw per layout (CSS) pixel. */
export function getRenderScale(width, height, devicePixelRatio = window.devicePixelRatio || 1) {
    const affordable = Math.sqrt(MAX_RENDER_PIXELS / (width * height));
    return Math.max(1, Math.min(devicePixelRatio, affordable));
}

function fitCamera(camera, game) {
    const { gameSize, baseSize } = game.scale;
    camera.setSize(baseSize.width, baseSize.height)
        .setOrigin(0, 0)
        .setZoom(baseSize.width / gameSize.width);
}

/** Point every scene's camera at the full-resolution canvas as it starts. */
export function installCrispCameras(game) {
    game.scene.scenes.forEach(scene => {
        scene.sys.events.on('ready', () => fitCamera(scene.cameras.main, game));
    });
}

/**
 * Resize the game. Scenes keep laying out in CSS pixels (`scale.width`), while
 * the canvas behind them has one pixel per physical screen pixel. Phaser calls
 * these gameSize and baseSize. Pointer x/y are canvas pixels, so scenes must
 * read worldX/worldY instead.
 */
export function resizeCrisp(game, width, height) {
    const { scale } = game;
    const renderScale = getRenderScale(width, height);
    scale.resize(width, height);
    scale.baseSize.setSize(Math.round(width * renderScale), Math.round(height * renderScale));
    game.canvas.width = scale.baseSize.width;
    game.canvas.height = scale.baseSize.height;
    scale.refresh();
    game.scene.getScenes(false).forEach(scene => {
        if (scene.cameras?.main) fitCamera(scene.cameras.main, game);
    });
}

const textureScale = () => Math.ceil(Math.min(window.devicePixelRatio || 1, 3));

/**
 * Create a canvas texture that lays out as `width` x `height` but holds enough
 * pixels for a high-density screen. `draw(texture, scale)` fills it in.
 */
export function createSharpTexture(scene, key, width, height, draw) {
    const s = textureScale();
    const texture = scene.textures.createCanvas(key, width * s, height * s);
    if (!texture) return null;
    draw(texture, s);
    texture.refresh();
    // Logical size for layout, whole canvas for sampling.
    texture.get().setSize(width, height).setUVs(width * s, height * s, 0, 0, 1, 1);
    return texture;
}

/** Like `graphics.generateTexture`, but sharp on high-density screens. */
export function generateSharpTexture(graphics, key, width, height) {
    createSharpTexture(graphics.scene, key, width, height, (texture, s) => {
        graphics.setScale(s).generateTexture(key, width * s, height * s);
    });
}
