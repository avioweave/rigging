export type { Vec3, Quat, Transform } from './types';
export {
  IDENTITY_TRANSFORM,
  vec3Add,
  vec3Normalize,
  quatFromAxisAngle,
  quatMultiply,
  quatRotateVec3,
  composeTransform,
} from './transform';

export type { HingeJoint, HingeJointOptions } from './hinge';
export { createHingeJoint, setHingeAngle, clampAngle, hingeLocalTransform, applyHingeJoint } from './hinge';

export type { AxleGroup, AxleGroupOptions, AxleGroupRegistry } from './axle-group';
export { createAxleGroup, steerAxleGroup, createAxleGroupRegistry } from './axle-group';

export type { KinematicChain } from './kinematic-chain';
export {
  createKinematicChain,
  setChainAngles,
  computeChainTransforms,
  chainTipTransform,
} from './kinematic-chain';
