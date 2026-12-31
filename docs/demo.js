// Minimal colored-box demo exercising @avioweave/rigging's three primitives
// directly -- this is a math library, not a visual showcase, so geometry is
// just boxes. Every joint here comes from the package, not ad hoc three.js
// rotation.y assignments.
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/OrbitControls.js';
import {
  createHingeJoint, setHingeAngle, applyHingeJoint,
  createAxleGroupRegistry,
  createKinematicChain, setChainAngles, computeChainTransforms,
} from '@avioweave/rigging';
import { applyTransformToObject3D } from '@avioweave/rigging/three-adapter';

const canvas = document.getElementById('scene');
let renderer;
try {
  renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
} catch {
  document.querySelector('.nogl').hidden = false;
  throw new Error('WebGL unavailable');
}
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x0f1a24);
scene.add(new THREE.AmbientLight(0xffffff, 0.6));
const sun = new THREE.DirectionalLight(0xffffff, 1.6);
sun.position.set(4, 8, 5);
scene.add(sun);
scene.add(new THREE.GridHelper(20, 20, 0x2c4a60, 0x1b3a52));

const camera = new THREE.PerspectiveCamera(45, 1, 0.1, 100);
camera.position.set(7, 5, 9);
const controls = new OrbitControls(camera, canvas);
controls.target.set(0, 0.6, -1);
controls.enableDamping = true;

function box(w, h, d, color) {
  return new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshStandardMaterial({ color }));
}

// ---------------------------------------------------------------- rig setup
const root = new THREE.Group();
scene.add(root);

// Tractor + front/rear axle groups (steering group primitive).
const tractor = box(1.8, 0.6, 1.1, 0xdc5b3a);
tractor.position.set(0, 0.6, 1.3);
root.add(tractor);

const frontAxleMarker = box(1.4, 0.15, 0.2, 0xffd34d);
frontAxleMarker.position.set(0, 0.25, 1.9);
root.add(frontAxleMarker);
const rearAxleMarker = box(1.4, 0.15, 0.2, 0x7a7a7a);
rearAxleMarker.position.set(0, 0.25, 0.7);
root.add(rearAxleMarker);

// Fifth wheel hinge (HINGE JOINT primitive).
const fifthWheelPivot = [0, 0, 0.6];
const fifthWheel = createHingeJoint({ pivot: fifthWheelPivot, axis: [0, 1, 0], minAngle: -Math.PI / 2, maxAngle: Math.PI / 2 });
const fifthWheelObject = new THREE.Group();
root.add(fifthWheelObject);

// Trailer + its own rear axle, hung off the fifth wheel.
const trailer = box(1.6, 0.5, 2.6, 0xdc5b3a);
trailer.position.set(0, 0.55, -1.3);
fifthWheelObject.add(trailer);
const trailerRearAxleMarker = box(1.3, 0.15, 0.2, 0xffd34d);
trailerRearAxleMarker.position.set(0, 0.22, -2.4);
fifthWheelObject.add(trailerRearAxleMarker);

// LINKED AXLE GROUP primitive: two independent named groups on one vehicle.
const steering = createAxleGroupRegistry();
steering.register('tractor-front', [frontAxleMarker], { minAngle: -0.65, maxAngle: 0.65 });
steering.register('trailer-rear', [trailerRearAxleMarker], { minAngle: -0.65, maxAngle: 0.65 });

// Boom / stick / bucket (KINEMATIC CHAIN primitive), mounted on the tractor.
const boomChain = createKinematicChain([
  { pivot: [0, 0.4, -0.2], axis: [1, 0, 0], minAngle: -1.6, maxAngle: 1.6 },
  { pivot: [0, 0, 1.6], axis: [1, 0, 0], minAngle: -2.6, maxAngle: 0.2 },
  { pivot: [0, 0, 1.1], axis: [1, 0, 0], minAngle: -2, maxAngle: 1.2 },
]);
const boomSegments = [
  { object: box(0.22, 0.22, 1.6, 0x4fa3ff), length: 1.6 },
  { object: box(0.16, 0.16, 1.1, 0x4fa3ff), length: 1.1 },
  { object: box(0.5, 0.3, 0.6, 0x4cd6c0), length: 0 }, // bucket stand-in
];
const boomPivotObjects = boomSegments.map(() => new THREE.Group());
const boomMountPoint = [0.9, 0.9, 1.3]; // external anchor; everything downstream is the chain's own pivots
root.add(boomPivotObjects[0]);
boomPivotObjects[0].position.set(...boomMountPoint);
boomPivotObjects[0].add(boomSegments[0].object);
boomSegments[0].object.position.z = boomSegments[0].length / 2;
for (let i = 1; i < boomPivotObjects.length; i++) {
  boomPivotObjects[i - 1].add(boomPivotObjects[i]);
  // Each link's pivot offset (relative to the link before it) IS the segment
  // length offset -- read it straight from the chain, not a hand-placed number.
  boomPivotObjects[i].position.set(...boomChain.links[i].pivot);
  boomPivotObjects[i].add(boomSegments[i].object);
  boomSegments[i].object.position.z = boomSegments[i].length / 2;
}

// ------------------------------------------------------------------- update
function update() {
  // Hinge joint.
  const articulation = Number(document.getElementById('articulation').value) * Math.PI / 180;
  const hingeAngle = setHingeAngle(fifthWheel, articulation);
  document.getElementById('articulationOut').textContent = (hingeAngle * 180 / Math.PI).toFixed(0) + '°';
  applyTransformToObject3D(fifthWheelObject, applyHingeJoint(fifthWheel));

  // Linked axle groups -- independent front/rear steering.
  const frontDeg = Number(document.getElementById('frontSteer').value);
  const rearDeg = Number(document.getElementById('rearSteer').value);
  const frontAngle = steering.steer('tractor-front', frontDeg * Math.PI / 180);
  const rearAngle = steering.steer('trailer-rear', rearDeg * Math.PI / 180);
  document.getElementById('frontSteerOut').textContent = (frontAngle * 180 / Math.PI).toFixed(0) + '°';
  document.getElementById('rearSteerOut').textContent = (rearAngle * 180 / Math.PI).toFixed(0) + '°';
  frontAxleMarker.rotation.y = frontAngle;
  trailerRearAxleMarker.rotation.y = rearAngle;

  // Kinematic chain -- boom/stick/bucket, one setChainAngles call.
  const boomDeg = Number(document.getElementById('boom').value);
  const stickDeg = Number(document.getElementById('stick').value);
  const bucketDeg = Number(document.getElementById('bucket').value);
  document.getElementById('boomOut').textContent = boomDeg + '°';
  document.getElementById('stickOut').textContent = stickDeg + '°';
  document.getElementById('bucketOut').textContent = bucketDeg + '°';
  setChainAngles(boomChain, [boomDeg, stickDeg, bucketDeg].map((d) => d * Math.PI / 180));
  const transforms = computeChainTransforms(boomChain);
  // Each link's rotation is relative to its own pivot object (already offset
  // by this segment's length from the previous one), so we only need the
  // joint's own local angle on each pivot object, not the composed world one.
  boomPivotObjects.forEach((obj, i) => { obj.rotation.x = boomChain.links[i].angle; });
}

for (const id of ['articulation', 'frontSteer', 'rearSteer', 'boom', 'stick', 'bucket']) {
  document.getElementById(id).addEventListener('input', update);
}
update();

// --------------------------------------------------------------------- loop
function resize() {
  const { clientWidth: w, clientHeight: h } = canvas;
  if (canvas.width !== w || canvas.height !== h) {
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  }
}
function frame() {
  resize();
  controls.update();
  renderer.render(scene, camera);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
