// The header covers the top of the canvas and a caption covers a corner.
// Shift the picture instead of the camera, so that the subject sits in the middle of the free area.
//   inset: header height in px   side: share of the width to move left   lift: share of the height to move up   amount: 0 to 1
export function frameCamera(camera, { w, h, inset = 0, side = 0, lift = 0, amount = 1 }) {
  camera.aspect = w / h;
  if (amount > 0.001) camera.setViewOffset(w, h, side * w * amount, (lift * h - inset / 2) * amount, w, h);
  else { if (camera.view) camera.clearViewOffset(); camera.updateProjectionMatrix(); }
}
