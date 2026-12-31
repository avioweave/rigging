/** A 3-component vector, [x, y, z]. */
export type Vec3 = readonly [number, number, number];

/** A quaternion in (x, y, z, w) order. */
export type Quat = readonly [number, number, number, number];

/**
 * A rigid transform: a position plus an orientation. No scale — joints don't
 * need it, and leaving it out keeps composition (and the determinism
 * guarantee) simple.
 */
export interface Transform {
  readonly position: Vec3;
  readonly rotation: Quat;
}
