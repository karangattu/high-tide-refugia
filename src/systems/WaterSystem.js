export class WaterSystem {
    constructor(scene, startX = 0, topY = 0, bottomY = null) {
        this.scene = scene;
        this.startX = startX;
        this.currentX = startX;
        this.rise = null;
        this.wetEdge = [];
        this.elapsed = 0;

        const { height } = scene.scale;
        this.topY = topY || 0;
        this.bottomY = bottomY || height;
        this.stripH = this.bottomY - this.topY;
        this.centerY = (this.topY + this.bottomY) / 2;

        this.wetSandGraphics = scene.add.graphics().setDepth(4);
        this.waterGraphics = scene.add.graphics().setDepth(5);
        this.foamGraphics = scene.add.graphics().setDepth(6);

        // Spray flung off the crest as the wave breaks
        this.foamEmitter = scene.add.particles(startX, 0, 'particle', {
            y: { min: this.topY, max: this.bottomY },
            speedX: { min: 6, max: 26 },
            speedY: { min: -14, max: 14 },
            lifespan: 1800,
            quantity: 1,
            frequency: 90,
            scale: { start: 0.42, end: 0 },
            alpha: { start: 0.7, end: 0 },
            tint: 0xffffff,
        }).setDepth(7);
    }

    /** Swash: each wave pushes up the mud quickly and drains back slowly. */
    getSurge(t) {
        const cycle = Math.sin(t * 0.0012) * 0.5 + 0.5;
        return Math.pow(cycle, 1.7) * 14 - 7;
    }

    /** The marsh is not flat: water runs up low creeks before it covers the
     *  ground between them. Fades in as the tide leaves its starting line. */
    getCreekReach(y) {
        const u = (y - this.topY) / this.stripH;
        const creek = (centre, width) => Math.exp(-(((u - centre) / width) ** 2));
        const shape = creek(0.1, 0.05) * 34 + creek(0.31, 0.04) * 20 + creek(0.8, 0.07) * 48
            + Math.sin(u * 11) * 6;
        const flooded = Math.max(0, this.currentX - this.startX) / 150;
        return shape * Math.min(1, flooded);
    }

    getWaveOffset(y, t) {
        const swell = Math.sin(y * 0.014 + t * 0.0011) * 5
            + Math.cos(y * 0.036 - t * 0.0016) * 3
            + Math.sin(y * 0.085 + t * 0.0028) * 1.2;
        return swell + this.getSurge(t) + this.getCreekReach(y);
    }

    /** 0..1 — how hard the wave is breaking at this point of the edge.
     *  Drives foam thickness, bubbles and spray. */
    getFoamIntensity(y, t) {
        const crest = Math.max(0, Math.sin(y * 0.0075 - t * 0.0016));
        const local = Math.sin(y * 0.045 + t * 0.0038) * 0.5 + 0.5;
        return Math.min(1, crest * 0.65 + local * 0.35);
    }

    getWaterX(y) {
        const t = this.elapsed;
        const offset = y !== undefined ? this.getWaveOffset(y, t) : this.getSurge(t);
        return this.currentX + offset;
    }

    /** Fill between two edges running down the shore. Emits triangles directly:
     *  a filled path would be re-triangulated by Phaser every frame. */
    fillStrip(g, points, leftOf, rightOf) {
        for (let i = 0; i < points.length - 1; i++) {
            const a = points[i], b = points[i + 1];
            const la = leftOf(a), ra = rightOf(a), lb = leftOf(b), rb = rightOf(b);
            g.fillTriangle(la, a.y, ra, a.y, lb, b.y);
            g.fillTriangle(ra, a.y, rb, b.y, lb, b.y);
        }
    }

    /** Few-pixel foam dot as an octagon; fillCircle uses ~100 points each. */
    fillDot(g, x, y, r) {
        const k = r * Math.SQRT1_2;
        g.fillRect(x - k, y - k, k * 2, k * 2);
        g.fillTriangle(x - k, y - k, x, y - r, x + k, y - k);
        g.fillTriangle(x + k, y - k, x + r, y, x + k, y + k);
        g.fillTriangle(x + k, y + k, x, y + r, x - k, y + k);
        g.fillTriangle(x - k, y + k, x - r, y, x - k, y - k);
    }

    update(delta) {
        this.elapsed += delta;

        this.advanceTide(delta);

        const isMobile = this.scene?.scale?.height <= 520 || (this.scene?.scale?.width < 768 && this.scene?.scale?.height < 600);
        const step = isMobile ? 8 : 12;
        const points = [];
        for (let y = this.topY; y <= this.bottomY + step; y += step) {
            const clampedY = Math.min(y, this.bottomY);
            points.push({
                x: this.getWaterX(clampedY),
                y: clampedY,
                foam: this.getFoamIntensity(clampedY, this.elapsed),
            });
        }

        const t = this.elapsed;

        // ── Wet mud: darkened by the last wave, drying slowly behind it ──
        const drying = delta * 0.006;
        points.forEach((p, i) => {
            this.wetEdge[i] = Math.max(p.x + 5, (this.wetEdge[i] ?? 0) - drying);
            p.wet = this.wetEdge[i];
        });
        this.wetSandGraphics.clear();
        this.wetSandGraphics.fillStyle(0x1d1a12, 0.42);
        this.fillStrip(this.wetSandGraphics, points, () => 0, p => p.wet);

        // ── Water: clear at the edge, deeper and darker further out, so
        //    plants sink from view gradually as the tide passes them ──
        this.waterGraphics.clear();
        this.waterGraphics.fillStyle(0x4f9a9c, 0.4);
        this.fillStrip(this.waterGraphics, points, () => 0, p => p.x);
        this.waterGraphics.fillStyle(0x0f4a60, 0.24);
        for (let layer = 1; layer <= 6; layer++) {
            this.fillStrip(this.waterGraphics, points, () => 0, p => Math.max(0, p.x - layer * 20));
        }

        // ── Light glinting on slow ripples ──
        const ripples = 14;
        for (let i = 0; i < ripples; i++) {
            const point = points[Math.floor((i + 0.5) / ripples * points.length)];
            const length = 12 + (i % 4) * 7;
            const room = point.x - length - 16;
            if (room <= 0) continue;
            const x = ((i * 0.618 + t * 0.00002) % 1) * room;
            const alpha = 0.12 + Math.sin(t * 0.0015 + i * 2.1) * 0.1;
            this.waterGraphics.lineStyle(1.5, 0xc8eef0, alpha);
            this.waterGraphics.beginPath();
            this.waterGraphics.moveTo(x, point.y);
            this.waterGraphics.lineTo(x + length, point.y);
            this.waterGraphics.strokePath();
        }

        // ── Foam: a thin broken line at the edge and a fainter one behind ──
        this.foamGraphics.clear();
        for (let i = 0; i < points.length - 1; i++) {
            const a = points[i], b = points[i + 1];
            this.strokeSegment(1 + a.foam * 2.2, 0.25 + a.foam * 0.5, a, b, 0);
            this.strokeSegment(1, a.foam * 0.3, a, b, 13);
        }

        // ── Flecks of foam left behind the edge ──
        this.foamGraphics.fillStyle(0xffffff, 0.25);
        for (let i = 0; i < points.length; i += 2) {
            const p = points[i];
            const hash = Math.sin(i * 12.9898) * 43758.5453;
            const frac = hash - Math.floor(hash);
            const driftBack = 6 + frac * 34 + Math.sin(t * 0.001 + i) * 4;
            this.fillDot(this.foamGraphics, p.x - driftBack, p.y + frac * 10, 0.8 + frac);
        }

        const midY = (this.topY + this.bottomY) / 2;
        this.foamEmitter.setPosition(this.getWaterX(midY), 0);

        return this.currentX;
    }

    strokeSegment(width, alpha, a, b, inset) {
        this.foamGraphics.lineStyle(width, 0xffffff, alpha);
        this.foamGraphics.beginPath();
        this.foamGraphics.moveTo(a.x - inset, a.y);
        this.foamGraphics.lineTo(b.x - inset, b.y);
        this.foamGraphics.strokePath();
    }

    /** Rise to `toX` like a real tide: slow at first, fastest halfway, then
     *  easing to a standstill at high water. */
    startRise(toX, duration) {
        this.rise = { fromX: this.currentX, toX, duration, time: 0 };
    }

    advanceTide(delta) {
        const rise = this.rise;
        if (!rise) return;
        rise.time = Math.min(rise.duration, rise.time + delta);
        const eased = (1 - Math.cos(Math.PI * rise.time / rise.duration)) / 2;
        this.currentX = rise.fromX + (rise.toX - rise.fromX) * eased;
        if (rise.time >= rise.duration) this.rise = null;
    }

    /** Surge announcing the final wave: higher and much faster. */
    triggerKingTide(toX, duration) {
        this.startRise(toX, duration);

        if (!this.scene.reducedMotion) this.scene.cameras.main.shake(500, 0.01);

        const warning = this.scene.add.text(
            this.scene.scale.width / 2,
            100,
            'KING TIDE!',
            {
                fontFamily: 'Mona Sans',
                fontSize: '64px',
                fontStyle: 'bold',
                color: '#ff6b6b',
                stroke: '#000000',
                strokeThickness: 7,
                resolution: (typeof window !== 'undefined' && window.devicePixelRatio) || 2,
            }
        ).setOrigin(0.5).setDepth(100);

        const halfW = warning.width / 2;
        const alertL = this.scene.textures && this.scene.textures.exists('icon_alert')
            ? this.scene.add.image(this.scene.scale.width / 2 - halfW - 36, 100, 'icon_alert').setScale(1.8).setDepth(100)
            : null;
        const alertR = this.scene.textures && this.scene.textures.exists('icon_alert')
            ? this.scene.add.image(this.scene.scale.width / 2 + halfW + 36, 100, 'icon_alert').setScale(1.8).setDepth(100)
            : null;

        const targets = [warning, alertL, alertR].filter(Boolean);
        this.scene.tweens.add({
            targets,
            scale: this.scene.reducedMotion ? 1 : { from: 0.5, to: 1.2 },
            alpha: { from: 1, to: 0 },
            duration: 2000,
            onComplete: () => targets.forEach(t => t.destroy()),
        });
    }

    reset() {
        this.currentX = this.startX;
        this.rise = null;
        this.wetEdge = [];
        this.elapsed = 0;

        if (this.wetSandGraphics) this.wetSandGraphics.clear();
        if (this.waterGraphics) this.waterGraphics.clear();
        if (this.foamGraphics) this.foamGraphics.clear();
    }
}
