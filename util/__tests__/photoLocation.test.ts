/**
 * @jest-environment node
 */
import { expect, test } from '@jest/globals';
import { hasPhotoMetadata, readPhotoLocation } from '../photoLocation';
import { createGpsSegment } from '../testHelpers/createGpsSegment';

const start = [0xff, 0xd8];
// Segment that cameras write before the Exif data
const jfif = [0xff, 0xe0, 0, 4, 1, 2];
const imageData = [0xff, 0xda, 0, 2, 9, 9, 9];

function createJpeg(...parts: Iterable<number>[]) {
  return new File(
    [new Uint8Array([start, ...parts, imageData].flatMap((part) => [...part]))],
    'photo.jpg',
    { type: 'image/jpeg' },
  );
}

const sydney = [
  { reference: 'S', angle: [33, 51, 25.2] },
  { reference: 'E', angle: [151, 12, 57] },
] satisfies Parameters<typeof createGpsSegment> extends [
  infer A,
  infer B,
  ...unknown[],
]
  ? [A, B]
  : never;

test('readPhotoLocation reads and rounds the location', async () => {
  for (const littleEndian of [true, false]) {
    const segment = createGpsSegment(sydney[0], sydney[1], littleEndian);
    const photo = createJpeg(jfif, segment);
    expect(await readPhotoLocation(photo)).toEqual({
      latitude: -33.86,
      longitude: 151.22,
    });
    expect(await hasPhotoMetadata(photo)).toBe(true);
  }

  expect(
    await readPhotoLocation(
      createJpeg(
        createGpsSegment(
          { reference: 'N', angle: [40, 42.5, 0] },
          { reference: 'W', angle: [74, 0.36, 0] },
        ),
      ),
    ),
  ).toEqual({ latitude: 40.71, longitude: -74.01 });
});

test('readPhotoLocation ignores missing, invalid and damaged locations', async () => {
  const photo = createJpeg(jfif);
  expect(await readPhotoLocation(photo)).toBeNull();
  expect(await hasPhotoMetadata(photo)).toBe(false);

  // No position yet, and a latitude that does not exist
  for (const degrees of [0, 95]) {
    const segment = createGpsSegment(
      { reference: 'N', angle: [degrees, 0, 0] },
      { reference: 'E', angle: [0, 0, 0] },
    );
    expect(await readPhotoLocation(createJpeg(segment))).toBeNull();
  }

  // Every way of cutting off the file ends without an error
  const segment = createGpsSegment(sydney[0], sydney[1]);
  for (let length = 0; length < segment.length; length += 5) {
    const damaged = new File(
      [new Uint8Array(start), segment.slice(0, length)],
      'photo.jpg',
      { type: 'image/jpeg' },
    );
    expect(await readPhotoLocation(damaged)).toBeNull();
  }

  const png = new File([segment], 'photo.png', { type: 'image/png' });
  expect(await readPhotoLocation(png)).toBeNull();
});
