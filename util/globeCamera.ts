// Vertical field of view of the camera in degrees
export const cameraFov = 75;
export const defaultCameraDistance = 5;

const globeRadius = 2.03;
// Share of the canvas width that the globe may fill
const maxGlobeFill = 0.9;
// Width of the hero text and its distance to the camera
const heroTextWidth = 4.8;
const heroTextDistance = 2.5;

const tanHalfFov = Math.tan(((cameraFov / 2) * Math.PI) / 180);

// Camera distance at which the whole globe is visible: the default distance,
// or further away if the canvas is too narrow for it (phones in portrait)
export function getGlobeCameraDistance(aspect: number) {
  if (!Number.isFinite(aspect) || aspect <= 0) return defaultCameraDistance;
  const halfHorizontalFov = Math.atan(tanHalfFov * aspect);
  return Math.max(
    defaultCameraDistance,
    globeRadius / Math.sin(halfHorizontalFov * maxGlobeFill),
  );
}

// Scale at which the hero text fits the canvas width, never enlarged
export function getHeroTextScale(aspect: number) {
  if (!Number.isFinite(aspect) || aspect <= 0) return 1;
  const visibleWidth = 2 * heroTextDistance * tanHalfFov * aspect;
  return Math.min(1, visibleWidth / heroTextWidth);
}
