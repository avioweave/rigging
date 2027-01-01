# Audit: avioweave/rigging (2027-01-01)

Scope: verify the hinge / axle-group / kinematic-chain primitives are
mathematically correct, check whether any consumer actually migrated to
depend on the package (the real risk for a freshly-extracted library), and
verify live demo coverage. Fixed what was found; no regressions introduced.

## 1. Math correctness

Ran the package's own suite fresh (`npm install && npm test`): **30/30
passing** across `hinge`, `axle-group` (N=2 and N=5 isolation), `kinematic-chain`,
`transform`, and `three-adapter`.

Hand-verified the core formulas against known three.js/scene-graph conventions,
not just "tests pass":

- `composeTransform(parent, local)` — `position = parent.position + rotate(parent.rotation,
  local.position)`, `rotation = parent.rotation * local.rotation`. This is the standard
  parent→world transform composition every 3D engine (including three.js's own
  `Object3D.updateMatrixWorld`) uses; confirmed by direct numeric comparison against
  `THREE.Object3D`'s own matrix composition for several sample pivots (see the
  `heavy-equipment` migration tests below, which cross-check a rigging-composed
  quaternion against a `THREE.Object3D` built the old way).
- `quatMultiply(a, b)` — Hamilton product applying `b` first, then `a`; matches
  three.js's own `Quaternion.multiply` convention, which is what lets
  `applyTransformToObject3D` and the three-adapter drop straight into an existing
  three.js scene graph with no surprise axis flips.
- Axle-group isolation (the acceptance primitive this package exists for, per its own
  README) is proven for N=2 (reproducing emergency-services' original two-group test)
  and generalized to N=5 independently-steered groups, including duplicate-name
  rejection, per-group angle-limit independence, and "unregistered name throws" —
  no gap found here.
- Kinematic chain: pivot-relative-to-previous-link chaining, angle clamping per link,
  `setChainAngles` refusing more angles than links, and determinism are all covered
  and correct.

**No math bugs found.** The core library was solid before this audit.

## 2. Consumer migration status (the real gap)

This is where the genuine risk was: a library with correct math and zero real callers
is still an unused library, not a solved duplication problem.

- **`avioweave/emergency-services`** — already migrated (commit `63a1cd7`, landed before
  this audit). The tiller fire truck's fifth-wheel yaw hinge and front/rear independent
  steering groups go through `createHingeJoint`/`applyHingeJoint`/`createAxleGroupRegistry`.
  Verified fresh: `npm test` → 14/14 passing, including the isolation test this package's
  own `axle-group.test.ts` N=2 case reproduces.
- **`avioweave/heavy-equipment`** — **was NOT migrated** before this audit, despite being
  named explicitly in both rigging's own README ("Repos that should migrate next") and the
  `kinematic-chain.ts` source comment ("generalizing `avioweave/heavy-equipment`'s
  hand-rolled `buildArmChain` boom/stick pivot pattern"). This is the real gap the task
  asked to either close or document honestly. **Closed it**: migrated `buildArmChain` (used
  by the excavator's boom→stick chain and the backhoe loader's rear boom→stick chain) to
  build a real `@avioweave/rigging` `KinematicChain` and drive it through `setChainAngles`,
  replacing the previous hand-rolled per-pivot `object.rotation.x = ...` assignment. See
  "What changed" below for the one non-trivial wrinkle (a static mount-orientation flip on
  the backhoe's boom) and how it was resolved without changing behavior.
- **`avioweave/watercraft`, `avioweave/road-work`, `avioweave/automobiles`** — rigging's
  README flags these as "audit and migrate if found". Audited all three fresh: `road-work`
  has a towed message-board trailer (`src/trailer.js`) but it's a **static hitch ball**,
  no rotating pivot/hinge group at all (nothing to migrate). `watercraft`'s tug/trawler/etc.
  builders have no hinge/tow/pivot code. `automobiles` has no trailer code at all. None of
  the three currently have an actual hand-rolled joint that rigging would replace — the
  README's "audit each" language was accurate (not a missed gap), so left as-is.

## 3. Live demo coverage

- `avioweave/rigging` itself is a pure math/data library with no three.js dependency in
  its core — there's no live Pages demo for the package itself, and none is warranted;
  its own `vitest` suite + the `three-adapter` tests are the right verification surface
  for a library repo like this (consistent with how the org treats other pure-math
  AvioWeave packages).
- `avioweave/emergency-services`'s live demo (already migrated) was spot-checked: no new
  issue found, pre-existing and out of this audit's scope.
- `avioweave/heavy-equipment`'s live demo was rebuilt and re-verified after the migration
  (see "What changed" — headless Playwright run against the local `docs/` build, zero
  console errors across all 34 shots, visually confirmed the excavator's dig pose and the
  backhoe's backward-stowed rear arm still render correctly).

## 4. What changed (heavy-equipment migration)

- `package.json`: added `"@avioweave/rigging": "github:avioweave/rigging#main"` as a real
  dependency (matching emergency-services' own dependency style).
- `src/build.js`'s `buildArmChain` now builds a `createKinematicChain(...)` alongside the
  existing `THREE.Group` hierarchy, and exposes `setAngles(angles)` (backed by rigging's
  `setChainAngles`) instead of letting callers poke `pivots[i].rotation.x` directly.
- One wrinkle: the backhoe loader's rear boom pivot previously set **two** Euler
  components on the same object (`rotation.x` for the hinge angle, `rotation.y = Math.PI`
  as a fixed "boom mounts pointing backward" flip) — a compound rotation a plain
  single-axis `HingeJoint` can't express alone. Added an optional per-segment
  `staticRotation: { axis, angle }` that composes as `hingeQuat ∘ staticQuat` via
  rigging's own `quatFromAxisAngle`/`quatMultiply` — verified numerically (see
  `test/heavy-equipment.test.mjs`, "staticRotation composition matches the old
  Euler('XYZ') result bit-for-bit") that this reproduces the exact pre-migration
  quaternion (three.js default Euler order 'XYZ', z=0) rather than an approximation.
  This was a real, non-obvious trap: the naive fix (move the Y-flip to a separate parent
  `THREE.Group`, hinge-only child) produces a *different* rotation than the original
  single-Euler compound once both angles are non-zero (the two compositions diverge
  except when `y` is a multiple of `2π` or the hinge angle is exactly `0`/`π` — since the
  backhoe's actual `y = π` and a live hinge angle, they really did diverge; this was
  caught by the regression test, not by inspection).
- Vendored the built `@avioweave/rigging` dist into `docs/vendor/rigging/` and added its
  entries to `docs/index.html`'s import map (mirroring the exact pattern
  `emergency-services` already uses for its own demo), and mirrored the updated
  `src/build.js` into `docs/src/build.js` (the `/docs`-is-the-Pages-root convention this
  repo already follows).
- Added 4 new tests in `test/heavy-equipment.test.mjs`: the chain is genuinely rigging's
  own object (not a lookalike), `setAngles` clamps through rigging exactly like a bare
  `HingeJoint` would, the `staticRotation` composition matches the old Euler result
  bit-for-bit (within float32 precision — `angleTo < 1e-5`, not exact equality, since
  three.js's `Quaternion` is `Float32Array`-backed and round-trips Euler→quaternion
  conversion at float32 precision), and the backhoe's rear arm still visibly articulates.
- Full suite after the change: **21/21 passing** (17 pre-existing unchanged + 4 new),
  confirmed on a fresh `npm install && npm test`, not just the working tree.
- Live-rendered check: served `docs/` locally, ran the repo's own
  `test/browser-demo.mjs` (headless Playwright) — 34/34 shots captured, 0 console errors,
  visually confirmed both the excavator (boom/stick/bucket dig pose) and backhoe loader
  (front bucket + distinct raised rear arm) render correctly post-migration.

## Bottom line

The primitives were already correct; the real gap was that one of the two repos named as
motivating use cases in rigging's own README/source comments (`heavy-equipment`) hadn't
actually migrated yet — "unused library" risk for half its stated purpose. That gap is now
closed with a real, tested migration (not a stub), verified against a fresh clone, the full
test suite, and a live headless-browser render. The other three candidate repos named in
rigging's README were audited and genuinely have nothing to migrate today; left as-is.
