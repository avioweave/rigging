# AvioWeave Rigging

<img src="icon.svg" width="72" height="72" alt="icon" align="right">

Articulated vehicle joints — hinges, linked axle groups, kinematic chains — as
reusable math. Pure data/functions, **zero three.js dependency** in the core,
with an optional `@avioweave/rigging/three-adapter` entry point for callers
that want to drive a `THREE.Object3D` directly. Part of the
[AvioWeave](https://github.com/avioweave) family.

## Why this repo exists

Several AvioWeave vehicle repos have independently hand-rolled the same class
of problem: a rigid body attached to another rigid body at a pivot, where one
body's rotation/steering should (or should NOT) propagate to the other. The
clearest proof this needed solving once, not four times:
[`avioweave/emergency-services`](https://github.com/avioweave/emergency-services)'
tiller fire truck has a tractor+trailer joined at a fifth-wheel yaw hinge, with
a tillerman cab that steers the trailer's OWN rear axle **independently** from
the tractor's front axle — and that repo had to write a dedicated test
specifically to prove the two steering groups don't cross-affect each other.
This repo ships that primitive generically, plus a kinematic-chain primitive
generalizing [`avioweave/heavy-equipment`](https://github.com/avioweave/heavy-equipment)'s
hand-rolled boom/stick/bucket pivot chain.

## Install

```sh
npm install @avioweave/rigging
```

## Quick start

A hinge with two angle limits, applied to a transform — no other AvioWeave
package required:

```ts
import { createHingeJoint, setHingeAngle, applyHingeJoint } from '@avioweave/rigging';

const fifthWheel = createHingeJoint({
  pivot: [-1.45, 0, 0],   // where the trailer pivots, relative to the tractor
  axis: [0, 1, 0],        // yaw
  minAngle: -Math.PI / 2,
  maxAngle: Math.PI / 2,
});

setHingeAngle(fifthWheel, 0.4); // clamped to [minAngle, maxAngle]
const trailerWorldTransform = applyHingeJoint(fifthWheel); // { position, rotation }
```

## The three primitives

### 1. Hinge joint

A pivot point + axis + current angle, with optional min/max limits.
`applyHingeJoint(joint, parentTransform?)` returns the resulting WORLD
transform (`{ position: Vec3, rotation: Quat }`) — this generalizes the
fifth-wheel yaw joint above, and works equally for a door, turntable, or any
single-DOF pivot.

```ts
import { createHingeJoint, setHingeAngle, applyHingeJoint } from '@avioweave/rigging';

const doorHinge = createHingeJoint({ pivot: [0.9, 0, 1.6], axis: [0, 1, 0], minAngle: 0, maxAngle: Math.PI * 0.75 });
setHingeAngle(doorHinge, Math.PI / 2);
const doorWorldTransform = applyHingeJoint(doorHinge, vehicleBodyTransform);
```

### 2. Linked axle group (generalized to N groups)

A named steering group holding one or more members (wheels, axle refs — this
package doesn't care what they are) that all steer together, isolated from
every other group on the same vehicle. `createAxleGroupRegistry()` manages any
number of groups by name:

```ts
import { createAxleGroupRegistry } from '@avioweave/rigging';

const steering = createAxleGroupRegistry();
steering.register('tractor-front', [frontAxle], { minAngle: -0.6, maxAngle: 0.6 });
steering.register('trailer-rear', [trailerAxle], { minAngle: -0.6, maxAngle: 0.6 }); // tillerman's own axle

steering.steer('tractor-front', 0.35);
steering.steer('trailer-rear', -0.5); // fully independent of the front group
steering.getAngle('tractor-front'); // 0.35 -- untouched by the rear steer above
```

`src/axle-group.test.ts` is the acceptance proof for this primitive: it
reproduces emergency-services' original 2-group isolation test as the N=2
case, then generalizes the same proof to 5 independently-steered groups.

### 3. Kinematic chain

An ordered list of hinge joints (shoulder → boom → stick → bucket, etc.),
each one's pivot given relative to the link before it. `setChainAngles`
drives every joint in one call; `computeChainTransforms` returns each link's
resulting world transform, chained.

```ts
import { createKinematicChain, setChainAngles, computeChainTransforms } from '@avioweave/rigging';

const arm = createKinematicChain([
  { pivot: [0, 0.6, 0.2], axis: [1, 0, 0], minAngle: -1.6, maxAngle: 1.6 }, // boom
  { pivot: [0, 0, 3.2], axis: [1, 0, 0], minAngle: -2.6, maxAngle: 0.2 },   // stick
  { pivot: [0, 0, 2.1], axis: [1, 0, 0], minAngle: -2, maxAngle: 1.2 },     // bucket
]);

setChainAngles(arm, [0.55, -1.15, -0.6]);
const [boomWorld, stickWorld, bucketWorld] = computeChainTransforms(arm);
```

### Determinism

Every primitive is pure math over plain data: the same joint graph and the
same inputs always produce the same output transforms. No hidden state, no
randomness, no three.js object identity involved — see the `is deterministic`
test in each `src/*.test.ts` file.

## Optional three.js adapter

The core package never imports `three`. If you ARE using three.js, a tiny,
structurally-typed adapter writes a `Transform` onto any `Object3D`-shaped
target (so it still doesn't need `three` as a real dependency to type-check):

```ts
import { applyTransformToObject3D } from '@avioweave/rigging/three-adapter';

applyTransformToObject3D(trailerGroup, trailerWorldTransform); // sets .position and .quaternion
```

## API summary

| Export | Shape |
| --- | --- |
| `createHingeJoint(options?)` | `HingeJoint` — `{ pivot, axis, angle, minAngle, maxAngle }` |
| `setHingeAngle(joint, angle)` | clamps + mutates, returns the resulting angle |
| `applyHingeJoint(joint, parentTransform?)` | `Transform` — the joint's resulting world transform |
| `createAxleGroupRegistry<T>()` | `{ register, steer, getAngle, getGroup, names }` |
| `createAxleGroup(name, members?, options?)` | a single `AxleGroup<T>`, for direct use without a registry |
| `createKinematicChain(linkOptions[])` | `KinematicChain` — `{ links: HingeJoint[] }` |
| `setChainAngles(chain, angles[])` | sets every link's angle in order |
| `computeChainTransforms(chain, rootTransform?)` | `Transform[]`, one per link |
| `chainTipTransform(chain, rootTransform?)` | the chain's final link's transform |
| `composeTransform`, `quatFromAxisAngle`, `quatMultiply`, `quatRotateVec3`, `vec3Add`, `vec3Normalize` | the underlying transform math |
| `applyTransformToObject3D` (`/three-adapter`) | writes a `Transform` onto any `{ position, quaternion }`-shaped object |

Full types live alongside each module in `src/`; see `src/**/*.test.ts` for
the behavior contract each export is held to.

## Repos migrated to depend on this package

- **`avioweave/emergency-services`** — the tiller fire truck's fifth-wheel
  hinge and front/rear independent steering groups now go through this
  package's `createHingeJoint`/`applyHingeJoint` and
  `createAxleGroupRegistry`, with the existing isolation test re-run against
  the migrated version to confirm no regression. See that repo's README for
  the exact before/after and commit.
- **`avioweave/heavy-equipment`** — the excavator's and backhoe loader's
  boom→stick arm chains (`buildArmChain` in `src/build.js`) now build a real
  `KinematicChain` from this package and drive it via `setChainAngles`,
  replacing the hand-rolled per-pivot Euler assignment this package's own
  kinematic-chain primitive was written to generalize. A segment can still
  carry a fixed `staticRotation` composed on top of its hinge (via this
  package's `quatFromAxisAngle`/`quatMultiply`) for a link that needs a
  constant mount orientation, e.g. the backhoe's backward-stowing boom — see
  that repo's README and test suite for the exact migration and the
  quaternion-composition proof it's bit-for-bit identical to the
  pre-migration behavior.

## Repos that should migrate next

- **`avioweave/watercraft`**, **`avioweave/road-work`**, **`avioweave/automobiles`**
  — audit each for ad hoc trailer-hitch/tow-joint code and migrate if found;
  otherwise this is the default implementation the next trailer-equipped
  vehicle in any of these repos should reach for.

## Development

```sh
npm install
npm test        # vitest — hinge, axle-group isolation (N groups), kinematic
                 # chain, transform math, and the optional three-adapter
npm run typecheck
npm run build    # emits dist/ (ESM + CJS + .d.ts) via tsup
```

## License

MIT
