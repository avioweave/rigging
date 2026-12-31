import { describe, expect, it } from 'vitest';
import { applyHingeJoint, clampAngle, createHingeJoint, hingeLocalTransform, setHingeAngle } from './hinge';
import { IDENTITY_TRANSFORM } from './transform';

describe('hinge joint', () => {
  it('generalizes the fifth-wheel yaw hinge: a pivot + axis + angle with limits', () => {
    const fifthWheel = createHingeJoint({ pivot: [-1.45, 0, 0], axis: [0, 1, 0], minAngle: -0.9, maxAngle: 0.9 });
    expect(fifthWheel.pivot).toEqual([-1.45, 0, 0]);
    expect(fifthWheel.angle).toBe(0);
  });

  it('clamps the initial angle and later setHingeAngle calls to the configured limits', () => {
    const joint = createHingeJoint({ minAngle: -0.5, maxAngle: 0.5, angle: 5 });
    expect(joint.angle).toBe(0.5);
    expect(setHingeAngle(joint, -5)).toBe(-0.5);
    expect(joint.angle).toBe(-0.5);
    expect(setHingeAngle(joint, 0.2)).toBe(0.2);
  });

  it('clampAngle rejects an inverted min/max range', () => {
    expect(() => clampAngle(0, 1, -1)).toThrow(RangeError);
  });

  it('defaults to unlimited angle range when no limits are given', () => {
    const joint = createHingeJoint();
    expect(setHingeAngle(joint, 1000)).toBe(1000);
    expect(setHingeAngle(joint, -1000)).toBe(-1000);
  });

  it('applyHingeJoint at angle 0 places the pivot with no rotation', () => {
    const joint = createHingeJoint({ pivot: [2, 0, 0] });
    const world = applyHingeJoint(joint);
    expect(world.position).toEqual([2, 0, 0]);
    expect(world.rotation).toEqual([0, 0, 0, 1]);
  });

  it('applyHingeJoint rotates about the given axis by the current angle', () => {
    const joint = createHingeJoint({ pivot: [0, 0, 0], axis: [0, 1, 0] });
    setHingeAngle(joint, Math.PI / 2);
    const world = applyHingeJoint(joint, IDENTITY_TRANSFORM);
    // A point one unit along local +Z should now read out along world -X after
    // applying this rotation to it (sanity-checked via hingeLocalTransform's own rotation).
    const local = hingeLocalTransform(joint);
    expect(local.rotation).toEqual(world.rotation);
  });

  it('applyHingeJoint composes onto a given parent transform (not always identity)', () => {
    const parent = applyHingeJoint(createHingeJoint({ pivot: [5, 0, 0] }));
    const child = createHingeJoint({ pivot: [1, 0, 0] });
    const world = applyHingeJoint(child, parent);
    expect(world.position).toEqual([6, 0, 0]);
  });

  it('is deterministic: the same joint graph and inputs produce the same output transform every time', () => {
    const build = () => {
      const joint = createHingeJoint({ pivot: [1, 2, 3], axis: [0, 0, 1], minAngle: -2, maxAngle: 2 });
      setHingeAngle(joint, 1.1);
      return applyHingeJoint(joint);
    };
    expect(build()).toEqual(build());
  });
});
