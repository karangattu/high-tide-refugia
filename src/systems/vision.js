/** Half the width of a cat's or fox's view: 33 degrees either side of straight ahead. */
export const VIEW_HALF_ANGLE = Math.PI * 33 / 180;

/** Can this cat or fox see a point? It sees a beam ahead, and all round very close up. */
export function isInView(predator, x, y) {
    const dx = x - predator.x;
    const dy = y - predator.y;
    const distance = Math.hypot(dx, dy);
    if (distance <= (predator.senseRadius || 0)) return true;
    if (distance > predator.visionRange) return false;
    const ahead = predator.flipX ? -dx : dx;
    return ahead > 0 && Math.abs(dy) <= ahead * Math.tan(VIEW_HALF_ANGLE);
}
