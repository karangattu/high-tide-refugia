import * as Phaser from 'phaser';
import '@fontsource/mona-sans/index.css';
import { BootScene } from './scenes/BootScene.js';
import { MenuScene } from './scenes/MenuScene.js';
import { GameScene } from './scenes/GameScene.js';
import { UIScene } from './scenes/UIScene.js';
import { GameOverScene } from './scenes/GameOverScene.js';
import { IntroScene } from './scenes/IntroScene.js';
import { shouldRequireLandscape, triggerFullscreenAndOrientation } from './utils/mobile.js';
import { pwaInstall } from './utils/pwaInstall.js';
import { installCrispCameras, resizeCrisp } from './utils/renderResolution.js';
import { scheduleOrientationRefresh } from './utils/viewportResize.js';

const MOBILE_LANDSCAPE_MAX_DIMENSION = 1100; // iPad Pro 13" is 1032 px wide
// Paused while held upright, so a round never starts or runs behind the prompt.
const PAUSED_WHEN_UPRIGHT = ['IntroScene', 'GameScene', 'UIScene'];

pwaInstall.start();

// Game configuration
const config = {
    type: Phaser.AUTO,
    parent: 'game-container',
    width: window.innerWidth,
    height: window.innerHeight,
    backgroundColor: '#0a3d62',
    pixelArt: false,
    roundPixels: false,
    scale: {
        mode: Phaser.Scale.NONE, // sized by resizeGameToContainer()
        autoCenter: Phaser.Scale.CENTER_BOTH,
    },
    input: {
        activePointers: 2,  // support multi-touch (plant + scroll prevention)
        touch: {
            target: null,   // auto
            capture: true,  // prevent default browser touch gestures on canvas
        },
    },
    physics: {
        default: 'arcade',
        arcade: {
            gravity: { y: 0 },
            debug: false,
            // Step once per rendered frame. The default fixed 60 Hz step makes
            // animals freeze and jump on 90/120/144 Hz screens.
            fixedStep: false,
        },
    },
    scene: [BootScene, MenuScene, IntroScene, GameScene, UIScene, GameOverScene],
};

const game = new Phaser.Game(config);
if (typeof window !== 'undefined') {
    window.__game = game;
}

function syncMobileOrientationLock() {
    const isTouchDevice = window.matchMedia('(pointer: coarse)').matches || 'ontouchstart' in window;
    const portraitLocked = shouldRequireLandscape(
        window.innerWidth,
        window.innerHeight,
        isTouchDevice,
        MOBILE_LANDSCAPE_MAX_DIMENSION
    );

    document.body.classList.toggle('landscape-required', portraitLocked);

    PAUSED_WHEN_UPRIGHT.forEach((sceneKey) => {
        if (portraitLocked) {
            if (game.scene.isActive(sceneKey)) {
                game.scene.pause(sceneKey);
            }
            return;
        }

        if (game.scene.isPaused(sceneKey)) {
            game.scene.resume(sceneKey);
        }
    });

    if (portraitLocked) {
        game.sound.pauseAll();
    } else if (document.hasFocus()) {
        game.sound.resumeAll();
    }
}

syncMobileOrientationLock();

function resizeGameToContainer() {
    const container = document.getElementById('game-container');
    // Exclude the notch padding, or the browser squashes the canvas to fit.
    const style = window.getComputedStyle(container);
    const width = container.clientWidth - parseFloat(style.paddingLeft) - parseFloat(style.paddingRight);
    const height = container.clientHeight - parseFloat(style.paddingTop) - parseFloat(style.paddingBottom);
    if (width > 0 && height > 0) resizeCrisp(game, Math.round(width), Math.round(height));
    syncMobileOrientationLock();
}

game.events.once('ready', () => {
    installCrispCameras(game);
    resizeGameToContainer();
});

// Handle window focus for audio
window.addEventListener('blur', () => {
    game.sound.pauseAll();
});

window.addEventListener('focus', () => {
    syncMobileOrientationLock();
});

// Prevent pinch-to-zoom and other unwanted gestures on the game container
document.addEventListener('gesturestart', (e) => e.preventDefault());
document.addEventListener('gesturechange', (e) => e.preventDefault());

let cancelOrientationRefresh = null;

// Android reports several intermediate viewport sizes while rotating. Re-fit
// across the whole transition, then let responsive scenes rebuild once.
window.addEventListener('orientationchange', () => {
    if (document.activeElement instanceof window.HTMLElement) {
        document.activeElement.blur();
    }
    if (cancelOrientationRefresh) cancelOrientationRefresh();
    cancelOrientationRefresh = scheduleOrientationRefresh(
        () => resizeGameToContainer(),
        () => window.dispatchEvent(new window.Event('refugia:orientation-settled'))
    );
});

// Also listen for resize to handle split-screen / multi-window on tablets
window.addEventListener('resize', () => {
    resizeGameToContainer();
});

export { triggerFullscreenAndOrientation };

// Fullscreen needs transient user activation. On touch devices pointerdown
// does not grant it (only pointerup/click/touchend do), so listen on click.
const triggerAutoFullscreen = () => {
    const isTouch = window.matchMedia('(pointer: coarse)').matches || 'ontouchstart' in window;
    if (isTouch) {
        triggerFullscreenAndOrientation();
    }
    window.removeEventListener('click', triggerAutoFullscreen);
};
window.addEventListener('click', triggerAutoFullscreen, { once: true });

// Register as early as possible: Android Chrome only offers "Install app" once
// an active service worker with a fetch handler controls the page, so we do not
// wait for the (heavy) `load` event.
if (typeof window !== 'undefined' && 'serviceWorker' in window.navigator && window.location.protocol.startsWith('http')) {
    const serviceWorkerUrl = new window.URL('./sw.js', window.location.href);
    window.navigator.serviceWorker.register(serviceWorkerUrl, { scope: './' }).catch(() => {});
}

export default game;
