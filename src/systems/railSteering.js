// How far ahead a rail notices plants, and how far to either side as a share
// of the marsh height. Narrow enough that one row of plants can't catch every rail.
const SIGHT_AHEAD = 210;
const SIGHT_SIDEWAYS = 0.28;
const MIN_AHEAD = 12;

/** The plant a rail at (x, y) runs to next, or null if none is in sight. */
export function findCoverAhead(x, y, plants, marshHeight) {
    let best = null;
    let bestCost = Infinity;
    for (const plant of plants) {
        const dx = plant.x - x;
        const dy = Math.abs(plant.y - y);
        if (dx < MIN_AHEAD || dx > SIGHT_AHEAD || dy > marshHeight * SIGHT_SIDEWAYS || !plant.isCover()) continue;
        const cost = dx + dy;
        if (cost < bestCost) {
            best = plant;
            bestCost = cost;
        }
    }
    return best;
}
