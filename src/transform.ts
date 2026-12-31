import type { Quat, Transform, Vec3 } from './types';

/** The identity transform: no translation, no rotation. */
export const IDENTITY_TRANSFORM: Transform = {
  position: [0, 0, 0],
  rotation: [0, 0, 0, 1],
};

export function vec3Add(a: Vec3, b: Vec3): Vec3 {
  return [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
}

function vec3Length(v: Vec3): number {
  return Math.sqrt(v[0] * v[0] + v[1] * v[1] + v[2] * v[2]);
}

/** Normalizes a vector; a zero-length input falls back to +Y rather than NaN. */
export function vec3Normalize(v: Vec3): Vec3 {
  const len = vec3Length(v);
  if (!Number.isFinite(len) || len < 1e-12) return [0, 1, 0];
  return [v[0] / len, v[1] / len, v[2] / len];
}

/** Builds a quaternion representing a rotation of `angleRad` about `axis`. */
export function quatFromAxisAngle(axis: Vec3, angleRad: number): Quat {
  const [ax, ay, az] = vec3Normalize(axis);
  const half = angleRad / 2;
  const s = Math.sin(half);
  return [ax * s, ay * s, az * s, Math.cos(half)];
}

/** Hamilton product a * b (apply b first, then a — same convention three.js uses). */
export function quatMultiply(a: Quat, b: Quat): Quat {
  const [ax, ay, az, aw] = a;
  const [bx, by, bz, bw] = b;
  return [
    aw * bx + ax * bw + ay * bz - az * by,
    aw * by - ax * bz + ay * bw + az * bx,
    aw * bz + ax * by - ay * bx + az * bw,
    aw * bw - ax * bx - ay * by - az * bz,
  ];
}

/** Rotates a vector by a quaternion. */
export function quatRotateVec3(q: Quat, v: Vec3): Vec3 {
  const [qx, qy, qz, qw] = q;
  const [vx, vy, vz] = v;
  // t = 2 * cross(q.xyz, v)
  const tx = 2 * (qy * vz - qz * vy);
  const ty = 2 * (qz * vx - qx * vz);
  const tz = 2 * (qx * vy - qy * vx);
  // v' = v + qw * t + cross(q.xyz, t)
  return [
    vx + qw * tx + (qy * tz - qz * ty),
    vy + qw * ty + (qz * tx - qx * tz),
    vz + qw * tz + (qx * ty - qy * tx),
  ];
}

/**
 * Composes a child's LOCAL transform (relative to parent) with the parent's
 * WORLD transform, producing the child's resulting world transform. This is
 * the single operation every joint primitive in this package reduces to:
 * `world = compose(parentWorld, childLocal)`.
 */
export function composeTransform(parent: Transform, local: Transform): Transform {
  const rotatedLocalPos = quatRotateVec3(parent.rotation, local.position);
  return {
    position: vec3Add(parent.position, rotatedLocalPos),
    rotation: quatMultiply(parent.rotation, local.rotation),
  };
}
