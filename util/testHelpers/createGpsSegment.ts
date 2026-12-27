type Angle = [degrees: number, minutes: number, seconds: number];

// JPEG segment with Exif data containing only a location, for tests. Belongs
// directly after the first two bytes of a JPEG.
export function createGpsSegment(
  latitude: { reference: string; angle: Angle },
  longitude: { reference: string; angle: Angle },
  littleEndian = true,
) {
  const gpsIfd = 26;
  const angles = gpsIfd + 2 + 4 * 12 + 4;
  const tiff = new DataView(new ArrayBuffer(angles + 48));
  const setTag = (
    offset: number,
    tag: number,
    type: number,
    count: number,
    value: number | string,
  ) => {
    tiff.setUint16(offset, tag, littleEndian);
    tiff.setUint16(offset + 2, type, littleEndian);
    tiff.setUint32(offset + 4, count, littleEndian);
    if (typeof value === 'string') {
      tiff.setUint8(offset + 8, value.charCodeAt(0));
    } else {
      tiff.setUint32(offset + 8, value, littleEndian);
    }
  };

  tiff.setUint16(0, littleEndian ? 0x4949 : 0x4d4d);
  tiff.setUint16(2, 42, littleEndian);
  tiff.setUint32(4, 8, littleEndian);
  tiff.setUint16(8, 1, littleEndian);
  setTag(10, 0x8825, 4, 1, gpsIfd);

  tiff.setUint16(gpsIfd, 4, littleEndian);
  setTag(gpsIfd + 2, 1, 2, 2, latitude.reference);
  setTag(gpsIfd + 14, 2, 5, 3, angles);
  setTag(gpsIfd + 26, 3, 2, 2, longitude.reference);
  setTag(gpsIfd + 38, 4, 5, 3, angles + 24);
  [...latitude.angle, ...longitude.angle].forEach((value, i) => {
    tiff.setUint32(angles + i * 8, Math.round(value * 100), littleEndian);
    tiff.setUint32(angles + i * 8 + 4, 100, littleEndian);
  });

  const length = 2 + 6 + tiff.byteLength;
  return new Uint8Array([
    ...[0xff, 0xe1, length >> 8, length & 0xff],
    ...[0x45, 0x78, 0x69, 0x66, 0, 0],
    ...new Uint8Array(tiff.buffer),
  ]);
}
