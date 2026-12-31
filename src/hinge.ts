import { composeTransform, quatFromAxisAngle, IDENTITY_TRANSFORM } from './transform';
import type { Transform, Vec3 } from './types';

/**
 * A single pivot joint: a point + axis in the PARENT's local space, a
 * current angle, and optional min/max angle limits. This generalizes the
 * fifth-wheel yaw hinge in `avioweave/emergency-services`' tiller truck (and
 * applies equally to any single-DOF rotating pivot — a door, a turntable,
 * one link of a boom).
 */
export interface HingeJoint {
  /** Pivot point, in the parent's local space. */
  pivot: Vec3;
  /** Rotation axis, in the parent's local space (normalized on read). */
  axis: Vec3;
  /** Current angle, radians. Always within [minAngle, maxAngle]. */
  angle: number;
  /** Inclusive lower angle limit, radians. Default -Infinity (unlimited). */
  minAngle: number;
  /** Inclusive upper angle limit, radians. Default +Infinity (unlimited). */
  maxAngle: number;
}

export interface HingeJointOptions {
  pivot?: Vec3;
  axis?: Vec3;
  angle?: number;
  minAngle?: number;
  maxAngle?: number;
}

/** Clamps `angle` into `[minAngle, maxAngle]`. */
export function clampAngle(angle: number, minAngle: number, maxAngle: number): number {
  if (minAngle > maxAngle) {
    throw new RangeError(`minAngle (${minAngle}) must be <= maxAngle (${maxAngle})`);
  }
  return Math.min(maxAngle, Math.max(minAngle, angle));
}

/** Creates a hinge joint. The initial angle is clamped to the given limits. */
export function createHingeJoint(options: HingeJointOptions = {}): HingeJoint {
  const minAngle = options.minAngle ?? -Infinity;
  const maxAngle = options.maxAngle ?? Infinity;
  return {
    pivot: options.pivot ?? [0, 0, 0],
    axis: options.axis ?? [0, 1, 0],
    angle: clampAngle(options.angle ?? 0, minAngle, maxAngle),
    minAngle,
    maxAngle,
  };
}

/** Sets a hinge's angle, clamped to its limits. Mutates the joint and returns the resulting angle. */
export function setHingeAngle(joint: HingeJoint, angle: number): number {
  joint.angle = clampAngle(angle, joint.minAngle, joint.maxAngle);
  return joint.angle;
}

/**
 * Returns the joint's LOCAL transform (relative to its parent): translate to
 * `pivot`, then rotate by `angle` about `axis`.
 */
export function hingeLocalTransform(joint: HingeJoint): Transform {
  return {
    position: joint.pivot,
    rotation: quatFromAxisAngle(joint.axis, joint.angle),
  };
}

/**
 * Applies a hinge joint to a parent's world transform, returning the
 * resulting WORLD transform at the joint (i.e. where whatever is mounted on
 * the hinge now sits). `parentTransform` defaults to the identity, so a
 * root-level hinge can be applied directly.
 */
export function applyHingeJoint(joint: HingeJoint, parentTransform: Transform = IDENTITY_TRANSFORM): Transform {
  return composeTransform(parentTransform, hingeLocalTransform(joint));
}
