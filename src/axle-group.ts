import { clampAngle } from './hinge';

/**
 * A named steering group: one or more members (wheels, axle references —
 * this package doesn't care what `T` is) that all steer together, holding
 * ONE angle shared by the whole group. Generalizes the exactly-two groups
 * in `emergency-services`' tiller truck (`tractor.frontAxle` steered by the
 * driver, `trailer.rearAxle` steered by the tillerman) to any count.
 */
export interface AxleGroup<T = unknown> {
  readonly name: string;
  readonly members: readonly T[];
  angle: number;
  readonly minAngle: number;
  readonly maxAngle: number;
}

export interface AxleGroupOptions {
  angle?: number;
  minAngle?: number;
  maxAngle?: number;
}

/** Creates a single named axle group. Most callers want `AxleGroupRegistry` instead. */
export function createAxleGroup<T>(
  name: string,
  members: readonly T[] = [],
  options: AxleGroupOptions = {}
): AxleGroup<T> {
  const minAngle = options.minAngle ?? -Infinity;
  const maxAngle = options.maxAngle ?? Infinity;
  return {
    name,
    members,
    angle: clampAngle(options.angle ?? 0, minAngle, maxAngle),
    minAngle,
    maxAngle,
  };
}

/** Sets a group's angle, clamped to its limits. Mutates the group and returns the resulting angle. */
export function steerAxleGroup<T>(group: AxleGroup<T>, angle: number): number {
  group.angle = clampAngle(angle, group.minAngle, group.maxAngle);
  return group.angle;
}

/**
 * A registry of N independent axle groups on one vehicle, keyed by name.
 * This is the acceptance primitive for isolation: steering one group's
 * angle through the registry can NEVER change any other group's angle,
 * because each group owns its own `angle` slot and `steer()` only ever
 * touches the one group named. `isolation.test.ts` asserts exactly that,
 * generalized to N groups (N=2 reproduces emergency-services' original
 * two-group proof; the registry works identically for any N >= 1).
 */
export interface AxleGroupRegistry<T = unknown> {
  /** Registers a new named group. Throws if the name is already registered. */
  register(name: string, members?: readonly T[], options?: AxleGroupOptions): AxleGroup<T>;
  /** Steers the named group, clamped to its limits. Throws if the name isn't registered. */
  steer(name: string, angle: number): number;
  /** Current angle of the named group. Throws if the name isn't registered. */
  getAngle(name: string): number;
  /** The group object itself, for direct inspection (e.g. its members). */
  getGroup(name: string): AxleGroup<T>;
  /** Every registered group name, in registration order. */
  names(): string[];
}

export function createAxleGroupRegistry<T = unknown>(): AxleGroupRegistry<T> {
  const groups = new Map<string, AxleGroup<T>>();

  function requireGroup(name: string): AxleGroup<T> {
    const group = groups.get(name);
    if (!group) throw new Error(`no axle group named "${name}" is registered`);
    return group;
  }

  return {
    register(name, members = [], options = {}) {
      if (groups.has(name)) throw new Error(`axle group "${name}" is already registered`);
      const group = createAxleGroup<T>(name, members, options);
      groups.set(name, group);
      return group;
    },
    steer(name, angle) {
      return steerAxleGroup(requireGroup(name), angle);
    },
    getAngle(name) {
      return requireGroup(name).angle;
    },
    getGroup(name) {
      return requireGroup(name);
    },
    names() {
      return [...groups.keys()];
    },
  };
}
