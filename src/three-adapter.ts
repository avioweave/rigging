// Optional entry point: `@avioweave/rigging/three-adapter`. The core package
// (`src/index.ts`) has ZERO dependency on three.js — this file is the only
// place that bridges a `Transform` onto a three.js-SHAPED object, and it
// does so structurally (duck-typed), so it still doesn't need `three` as an
// actual dependency to type-check or run.
import type { Transform } from './types';

/** The minimal subset of `THREE.Object3D` this adapter needs. */
export interface Object3DLike {
  position: { set(x: number, y: number, z: number): unknown };
  quaternion: { set(x: number, y: number, z: number, w: number): unknown };
}

/** Writes a `Transform` onto an `Object3D`-shaped target's position + quaternion. */
export function applyTransformToObject3D<T extends Object3DLike>(object: T, transform: Transform): T {
  object.position.set(...transform.position);
  object.quaternion.set(...transform.rotation);
  return object;
}
