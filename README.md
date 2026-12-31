# AvioWeave Rigging

Articulated joints for vehicles — hinges, linked axles, trailer connections — as reusable math,
no three.js required. Part of the [AvioWeave](https://github.com/avioweave) family.

## Why this repo exists
Several AvioWeave vehicle repos have independently hand-rolled the same class of problem: a rigid
body attached to another rigid body at a pivot, where one body's rotation/steering should (or
should NOT) propagate to the other. The clearest proof this needed solving once, not four times:
`emergency-services`' tiller-truck has a tractor+trailer joined at a fifth-wheel yaw hinge, with an
aerial ladder on independent pivots, and a tillerman cab that steers the trailer's OWN rear axle
**independently** from the tractor's front axle — and that repo had to write a dedicated test
specifically to prove the two steering groups don't cross-affect each other. That's exactly the
primitive this repo should ship generically.

## What exists today that this repo should absorb/generalize (read before writing new code)
- `avioweave/emergency-services/src/{firetruck.js, wheel.js, mesh.js}` — the fifth-wheel hinge +
  independent front/rear steering groups, plus its own test proving isolation between the two.
  This is the best reference implementation that exists in the org right now.
- `avioweave/heavy-equipment/src/{mesh.js, build.js}` — boom/bucket pivot chains (excavator arm,
  loader bucket, crane boom) — a different articulation shape (a kinematic chain of hinges, not a
  tow-hitch yaw joint) but the same underlying need for composable joint math.
- `avioweave/watercraft`, `avioweave/road-work` (message-board trailer), `avioweave/automobiles`
  (if it has any trailer/towing content) — check each for ad hoc trailer-hitch code before this
  ships; they're candidates to migrate, not necessarily sources of a better reference
  implementation.

## Scope (v1)
Pure math/data, framework-agnostic (importable with zero three.js dependency; a thin three.js
adapter can live in `src/three-adapter.js` as a separate, optional entry point):
1. **Hinge joint**: a pivot point + axis + current angle, with min/max angle limits and an
   `applyTo(parentTransform)` that returns the child's world transform. This generalizes the
   fifth-wheel yaw joint.
2. **Linked axle group**: a named steering group (e.g. "front", "tiller-rear") holding one or more
   wheel/axle references that all steer together, explicitly isolated from other groups on the
   same vehicle — port the emergency-services isolation test as the acceptance proof for this
   primitive, generalized to N groups instead of exactly 2.
3. **Kinematic chain**: an ordered list of hinge joints (shoulder→boom→stick→bucket, etc.) with a
   single `setChainAngles([...])` driving all of them, for excavator/crane-style articulation.
4. **Determinism & tests**: given the same joint graph and inputs, the same output transforms,
   every time. Real unit tests, not just "it renders something."

## Repos to rework once this ships
- **`avioweave/emergency-services`** — migrate the tiller-truck to depend on this package's hinge
  + linked-axle-group primitives instead of its own bespoke implementation; re-run its existing
  isolation test against the migrated version to prove no regression.
- **`avioweave/heavy-equipment`** — migrate boom/bucket articulation to the kinematic-chain
  primitive.
- **`avioweave/watercraft`**, **`avioweave/road-work`**, **`avioweave/automobiles`** — audit each
  for any trailer-hitch/tow-joint code and migrate if found; if none exists yet, this becomes the
  default implementation the next trailer-equipped vehicle in any of these repos should reach for
  instead of writing new joint math.

## Done means
- Published as `@avioweave/rigging` with a real `README.md` quick-start (standalone 5-line example
  — a hinge with two angle limits, applied to a transform, no other AvioWeave package required).
- `.d.ts` types shipped from day one (this is a new package — no legacy JS debt to carry).
- At least one real migration completed and re-verified (emergency-services is the strongest
  candidate given it already has the isolation test to prove against).
- A minimal live demo (GitHub Pages) showing the three primitives working — even a plain colored-box
  rig is enough; this is a math library, not a visual showcase repo.
- Push to `main`, no PR (standing org convention: skip PRs, Lewis reviews files directly). Commit as
  Lewis Moten with `Co-authored-by: Claude Sonnet 5 <noreply@anthropic.com>`.
