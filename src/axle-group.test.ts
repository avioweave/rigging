import { describe, expect, it } from 'vitest';
import { createAxleGroup, createAxleGroupRegistry, steerAxleGroup } from './axle-group';

describe('axle group isolation (generalized N-group proof)', () => {
  // The exact scenario emergency-services' own test covers (2 groups:
  // tractor front axle steered by the driver, trailer rear axle steered by
  // the tillerman), reproduced here as the N=2 case of the generalized proof.
  it('N=2 matches emergency-services original proof: front/rear never cross-affect', () => {
    const registry = createAxleGroupRegistry();
    registry.register('tractor-front', ['frontAxleWheelL', 'frontAxleWheelR']);
    registry.register('trailer-rear', ['tillerAxleWheelL', 'tillerAxleWheelR']);

    registry.steer('tractor-front', 0.35);
    registry.steer('trailer-rear', -0.5);
    expect(registry.getAngle('tractor-front')).toBeCloseTo(0.35, 10);
    expect(registry.getAngle('trailer-rear')).toBeCloseTo(-0.5, 10);
    expect(registry.getAngle('tractor-front')).not.toBe(registry.getAngle('trailer-rear'));

    // Changing only the front group must never move the rear group, and vice versa.
    registry.steer('tractor-front', 0.9);
    expect(registry.getAngle('trailer-rear')).toBeCloseTo(-0.5, 10);
    registry.steer('trailer-rear', 0.1);
    expect(registry.getAngle('tractor-front')).toBeCloseTo(0.9, 10);
  });

  it('generalizes to N independent groups: steering one never moves any other', () => {
    const groupNames = ['front', 'mid-left', 'mid-right', 'tiller-rear', 'trailer-2-rear'];
    const registry = createAxleGroupRegistry();
    for (const name of groupNames) registry.register(name, [`${name}-wheel`]);

    // Baseline: every group starts at 0.
    for (const name of groupNames) expect(registry.getAngle(name)).toBe(0);

    // Steer each group to a distinct angle, one at a time, and after EACH
    // steer re-check every other group is still exactly where it was before
    // this call -- the core isolation guarantee, for an arbitrary N.
    const before = new Map(groupNames.map((name) => [name, registry.getAngle(name)]));
    groupNames.forEach((name, i) => {
      const angle = (i + 1) * 0.1;
      registry.steer(name, angle);
      expect(registry.getAngle(name)).toBeCloseTo(angle, 10);
      for (const other of groupNames) {
        if (other === name) continue;
        expect(registry.getAngle(other)).toBe(before.get(other));
      }
      before.set(name, registry.getAngle(name));
    });

    // Final check: every group holds its own distinct angle, not collapsed to one value.
    const finalAngles = groupNames.map((name) => registry.getAngle(name));
    expect(new Set(finalAngles).size).toBe(groupNames.length);
  });

  it('two separately-created groups never share state even with identical names elsewhere', () => {
    const a = createAxleGroup('front', ['wheelA']);
    const b = createAxleGroup('front', ['wheelB']);
    steerAxleGroup(a, 0.7);
    expect(a.angle).toBeCloseTo(0.7, 10);
    expect(b.angle).toBe(0); // same name, but a genuinely different object -- no shared state
  });

  it('registering a duplicate name is rejected rather than silently overwriting a group', () => {
    const registry = createAxleGroupRegistry();
    registry.register('front');
    expect(() => registry.register('front')).toThrow();
  });

  it('steering or reading an unregistered group name throws instead of silently no-oping', () => {
    const registry = createAxleGroupRegistry();
    expect(() => registry.steer('ghost', 0.1)).toThrow();
    expect(() => registry.getAngle('ghost')).toThrow();
  });

  it('each group respects its own angle limits independently of every other group', () => {
    const registry = createAxleGroupRegistry();
    registry.register('tight', [], { minAngle: -0.2, maxAngle: 0.2 });
    registry.register('wide', [], { minAngle: -2, maxAngle: 2 });
    expect(registry.steer('tight', 5)).toBeCloseTo(0.2, 10);
    expect(registry.steer('wide', 5)).toBeCloseTo(2, 10);
  });

  it('members are preserved as given, for the caller to apply its own rotation logic to', () => {
    const registry = createAxleGroupRegistry<string>();
    registry.register('front', ['wheelL', 'wheelR']);
    expect(registry.getGroup('front').members).toEqual(['wheelL', 'wheelR']);
  });
});
