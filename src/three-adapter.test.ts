import { describe, expect, it } from 'vitest';
import { applyTransformToObject3D } from './three-adapter';
import { applyHingeJoint, createHingeJoint, setHingeAngle } from './hinge';

function fakeObject3D() {
  const calls = { position: null as [number, number, number] | null, quaternion: null as [number, number, number, number] | null };
  return {
    calls,
    position: { set: (x: number, y: number, z: number) => { calls.position = [x, y, z]; } },
    quaternion: { set: (x: number, y: number, z: number, w: number) => { calls.quaternion = [x, y, z, w]; } },
  };
}

describe('three-adapter (optional, structurally-typed, no three.js dependency)', () => {
  it('writes a Transform onto any Object3D-shaped target', () => {
    const joint = createHingeJoint({ pivot: [1, 2, 3], axis: [0, 1, 0] });
    setHingeAngle(joint, 0.5);
    const transform = applyHingeJoint(joint);

    const obj = fakeObject3D();
    applyTransformToObject3D(obj, transform);
    expect(obj.calls.position).toEqual([1, 2, 3]);
    expect(obj.calls.quaternion).toEqual(transform.rotation);
  });

  it('returns the same object it was given, for chaining', () => {
    const obj = fakeObject3D();
    const transform = { position: [0, 0, 0] as const, rotation: [0, 0, 0, 1] as const };
    expect(applyTransformToObject3D(obj, transform)).toBe(obj);
  });
});
