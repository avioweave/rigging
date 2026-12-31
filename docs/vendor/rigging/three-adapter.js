// src/three-adapter.ts
function applyTransformToObject3D(object, transform) {
  object.position.set(...transform.position);
  object.quaternion.set(...transform.rotation);
  return object;
}
export {
  applyTransformToObject3D
};
//# sourceMappingURL=three-adapter.js.map