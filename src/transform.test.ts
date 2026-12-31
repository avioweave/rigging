import { describe, expect, it } from 'vitest';
import {
  composeTransform,
  IDENTITY_TRANSFORM,
  quatFromAxisAngle,
  quatMultiply,
  quatRotateVec3,
  vec3Add,
  vec3Normalize,
} from './transform';

describe('transform math', () => {
  it('composing with identity returns the local transform unchanged', () => {
    const local = { position: [1, 2, 3] as const, rotation: quatFromAxisAngle([0, 1, 0], 0.4) };
    const result = composeTransform(IDENTITY_TRANSFORM, local);
    expect(result.position).toEqual(local.position);
    expect(result.rotation).toEqual(local.rotation);
  });

  it('rotating 90deg about Y maps +Z to +X', () => {
    const q = quatFromAxisAngle([0, 1, 0], Math.PI / 2);
    const [x, y, z] = quatRotateVec3(q, [0, 0, 1]);
    expect(x).toBeCloseTo(1, 10);
    expect(y).toBeCloseTo(0, 10);
    expect(z).toBeCloseTo(0, 10);
  });

  it('composeTransform chains parent rotation into the child offset', () => {
    const parent = { position: [0, 0, 0] as const, rotation: quatFromAxisAngle([0, 1, 0], Math.PI / 2) };
    const local = { position: [1, 0, 0] as const, rotation: [0, 0, 0, 1] as const };
    const world = composeTransform(parent, local);
    // parent is rotated 90deg about Y, so local's +X offset lands on -Z.
    expect(world.position[0]).toBeCloseTo(0, 10);
    expect(world.position[2]).toBeCloseTo(-1, 10);
  });

  it('quatMultiply composes two axis-angle rotations consistently with manual application', () => {
    const a = quatFromAxisAngle([0, 1, 0], 0.3);
    const b = quatFromAxisAngle([0, 1, 0], 0.5);
    const combined = quatMultiply(a, b);
    const viaTwoSteps = quatRotateVec3(a, quatRotateVec3(b, [1, 0, 0]));
    const viaCombined = quatRotateVec3(combined, [1, 0, 0]);
    for (let i = 0; i < 3; i++) expect(viaCombined[i]).toBeCloseTo(viaTwoSteps[i], 10);
  });

  it('vec3Add and vec3Normalize behave as expected, with a safe zero-vector fallback', () => {
    expect(vec3Add([1, 2, 3], [4, 5, 6])).toEqual([5, 7, 9]);
    const n = vec3Normalize([3, 0, 4]);
    expect(n[0]).toBeCloseTo(0.6, 10);
    expect(n[1]).toBeCloseTo(0, 10);
    expect(n[2]).toBeCloseTo(0.8, 10);
    expect(vec3Normalize([0, 0, 0])).toEqual([0, 1, 0]);
  });

  it('is deterministic: identical inputs always produce identical outputs', () => {
    const run = () => {
      const q = quatFromAxisAngle([0.3, 0.6, 0.1], 1.234);
      return quatRotateVec3(q, [2, -1, 5]);
    };
    expect(run()).toEqual(run());
  });
});
