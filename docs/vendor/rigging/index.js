// src/transform.ts
var IDENTITY_TRANSFORM = {
  position: [0, 0, 0],
  rotation: [0, 0, 0, 1]
};
function vec3Add(a, b) {
  return [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
}
function vec3Length(v) {
  return Math.sqrt(v[0] * v[0] + v[1] * v[1] + v[2] * v[2]);
}
function vec3Normalize(v) {
  const len = vec3Length(v);
  if (!Number.isFinite(len) || len < 1e-12) return [0, 1, 0];
  return [v[0] / len, v[1] / len, v[2] / len];
}
function quatFromAxisAngle(axis, angleRad) {
  const [ax, ay, az] = vec3Normalize(axis);
  const half = angleRad / 2;
  const s = Math.sin(half);
  return [ax * s, ay * s, az * s, Math.cos(half)];
}
function quatMultiply(a, b) {
  const [ax, ay, az, aw] = a;
  const [bx, by, bz, bw] = b;
  return [
    aw * bx + ax * bw + ay * bz - az * by,
    aw * by - ax * bz + ay * bw + az * bx,
    aw * bz + ax * by - ay * bx + az * bw,
    aw * bw - ax * bx - ay * by - az * bz
  ];
}
function quatRotateVec3(q, v) {
  const [qx, qy, qz, qw] = q;
  const [vx, vy, vz] = v;
  const tx = 2 * (qy * vz - qz * vy);
  const ty = 2 * (qz * vx - qx * vz);
  const tz = 2 * (qx * vy - qy * vx);
  return [
    vx + qw * tx + (qy * tz - qz * ty),
    vy + qw * ty + (qz * tx - qx * tz),
    vz + qw * tz + (qx * ty - qy * tx)
  ];
}
function composeTransform(parent, local) {
  const rotatedLocalPos = quatRotateVec3(parent.rotation, local.position);
  return {
    position: vec3Add(parent.position, rotatedLocalPos),
    rotation: quatMultiply(parent.rotation, local.rotation)
  };
}

// src/hinge.ts
function clampAngle(angle, minAngle, maxAngle) {
  if (minAngle > maxAngle) {
    throw new RangeError(`minAngle (${minAngle}) must be <= maxAngle (${maxAngle})`);
  }
  return Math.min(maxAngle, Math.max(minAngle, angle));
}
function createHingeJoint(options = {}) {
  const minAngle = options.minAngle ?? -Infinity;
  const maxAngle = options.maxAngle ?? Infinity;
  return {
    pivot: options.pivot ?? [0, 0, 0],
    axis: options.axis ?? [0, 1, 0],
    angle: clampAngle(options.angle ?? 0, minAngle, maxAngle),
    minAngle,
    maxAngle
  };
}
function setHingeAngle(joint, angle) {
  joint.angle = clampAngle(angle, joint.minAngle, joint.maxAngle);
  return joint.angle;
}
function hingeLocalTransform(joint) {
  return {
    position: joint.pivot,
    rotation: quatFromAxisAngle(joint.axis, joint.angle)
  };
}
function applyHingeJoint(joint, parentTransform = IDENTITY_TRANSFORM) {
  return composeTransform(parentTransform, hingeLocalTransform(joint));
}

// src/axle-group.ts
function createAxleGroup(name, members = [], options = {}) {
  const minAngle = options.minAngle ?? -Infinity;
  const maxAngle = options.maxAngle ?? Infinity;
  return {
    name,
    members,
    angle: clampAngle(options.angle ?? 0, minAngle, maxAngle),
    minAngle,
    maxAngle
  };
}
function steerAxleGroup(group, angle) {
  group.angle = clampAngle(angle, group.minAngle, group.maxAngle);
  return group.angle;
}
function createAxleGroupRegistry() {
  const groups = /* @__PURE__ */ new Map();
  function requireGroup(name) {
    const group = groups.get(name);
    if (!group) throw new Error(`no axle group named "${name}" is registered`);
    return group;
  }
  return {
    register(name, members = [], options = {}) {
      if (groups.has(name)) throw new Error(`axle group "${name}" is already registered`);
      const group = createAxleGroup(name, members, options);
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
    }
  };
}

// src/kinematic-chain.ts
function createKinematicChain(linkOptions) {
  return { links: linkOptions.map((options) => createHingeJoint(options)) };
}
function setChainAngles(chain, angles) {
  if (angles.length > chain.links.length) {
    throw new RangeError(`got ${angles.length} angles for a chain of ${chain.links.length} links`);
  }
  return angles.map((angle, i) => setHingeAngle(chain.links[i], angle));
}
function computeChainTransforms(chain, rootTransform = IDENTITY_TRANSFORM) {
  const transforms = [];
  let parent = rootTransform;
  for (const link of chain.links) {
    parent = applyHingeJoint(link, parent);
    transforms.push(parent);
  }
  return transforms;
}
function chainTipTransform(chain, rootTransform) {
  const transforms = computeChainTransforms(chain, rootTransform);
  return transforms[transforms.length - 1] ?? rootTransform ?? IDENTITY_TRANSFORM;
}
export {
  IDENTITY_TRANSFORM,
  applyHingeJoint,
  chainTipTransform,
  clampAngle,
  composeTransform,
  computeChainTransforms,
  createAxleGroup,
  createAxleGroupRegistry,
  createHingeJoint,
  createKinematicChain,
  hingeLocalTransform,
  quatFromAxisAngle,
  quatMultiply,
  quatRotateVec3,
  setChainAngles,
  setHingeAngle,
  steerAxleGroup,
  vec3Add,
  vec3Normalize
};
//# sourceMappingURL=index.js.map