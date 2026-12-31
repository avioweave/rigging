import { applyHingeJoint, createHingeJoint, setHingeAngle } from './hinge';
import type { HingeJoint, HingeJointOptions } from './hinge';
import { IDENTITY_TRANSFORM } from './transform';
import type { Transform } from './types';

/**
 * An ordered list of hinge joints, each one's pivot given in the PREVIOUS
 * link's local space (e.g. offset along the previous segment's length) —
 * shoulder -> boom -> stick -> bucket, generalizing
 * `avioweave/heavy-equipment`'s hand-rolled `buildArmChain` boom/stick pivot
 * pattern into reusable math.
 */
export interface KinematicChain {
  readonly links: readonly HingeJoint[];
}

/** Creates a chain from a list of per-link hinge options, in order from the root outward. */
export function createKinematicChain(linkOptions: readonly HingeJointOptions[]): KinematicChain {
  return { links: linkOptions.map((options) => createHingeJoint(options)) };
}

/**
 * Sets every link's angle in one call, in order. `angles` may be shorter
 * than the chain (trailing links keep their current angle) but not longer.
 */
export function setChainAngles(chain: KinematicChain, angles: readonly number[]): number[] {
  if (angles.length > chain.links.length) {
    throw new RangeError(`got ${angles.length} angles for a chain of ${chain.links.length} links`);
  }
  return angles.map((angle, i) => setHingeAngle(chain.links[i], angle));
}

/**
 * Computes the WORLD transform at every link's hinge, chained from
 * `rootTransform` (defaults to identity) through each link in order — link
 * `i`'s transform is `compose(transforms[i - 1], link[i].local)`, so a
 * downstream link's offset is relative to the link before it, exactly like
 * each arm segment's length offset feeding the next pivot.
 */
export function computeChainTransforms(
  chain: KinematicChain,
  rootTransform: Transform = IDENTITY_TRANSFORM
): Transform[] {
  const transforms: Transform[] = [];
  let parent = rootTransform;
  for (const link of chain.links) {
    parent = applyHingeJoint(link, parent);
    transforms.push(parent);
  }
  return transforms;
}

/** Convenience: the chain's final (tip) world transform, e.g. where a bucket/hook attaches. */
export function chainTipTransform(chain: KinematicChain, rootTransform?: Transform): Transform {
  const transforms = computeChainTransforms(chain, rootTransform);
  return transforms[transforms.length - 1] ?? rootTransform ?? IDENTITY_TRANSFORM;
}
