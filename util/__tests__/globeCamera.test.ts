import { expect, test } from '@jest/globals';
import {
  defaultCameraDistance,
  getGlobeCameraDistance,
  getHeroTextScale,
} from '../globeCamera';

test('keeps the default camera distance on wide canvases', () => {
  expect(getGlobeCameraDistance(16 / 9)).toBe(defaultCameraDistance);
  expect(getGlobeCameraDistance(1)).toBe(defaultCameraDistance);
});

test('moves the camera back on portrait phones until the globe fits', () => {
  const aspect = 390 / 676;
  const distance = getGlobeCameraDistance(aspect);
  expect(distance).toBeGreaterThan(defaultCameraDistance);

  // Angle between the view direction and the edge of the globe, compared to
  // half the horizontal field of view (75 degrees vertically)
  const globeAngle = Math.asin(2 / distance);
  const halfFov = Math.atan(Math.tan((37.5 * Math.PI) / 180) * aspect);
  expect(globeAngle).toBeLessThan(halfFov);
});

test('shrinks the hero text on narrow canvases only', () => {
  expect(getHeroTextScale(16 / 9)).toBe(1);
  expect(getHeroTextScale(1)).toBeCloseTo(0.8, 1);
});

test('falls back to the defaults while the canvas has no size', () => {
  expect(getGlobeCameraDistance(NaN)).toBe(defaultCameraDistance);
  expect(getGlobeCameraDistance(0)).toBe(defaultCameraDistance);
  expect(getHeroTextScale(NaN)).toBe(1);
});
