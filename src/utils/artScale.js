// The source sheets are several times larger than anything drawn on screen.
// BootScene shrinks them by these factors with high-quality smoothing, and the
// entities divide them back out of their display scale. Minifying by more than
// ~2x on the GPU makes moving sprites shimmer and wastes texture memory.
export const RAIL_ART_SCALE = 0.25;
export const CAT_ART_SCALE = 0.6;
export const PLANT_ART_SCALE = 0.75;
