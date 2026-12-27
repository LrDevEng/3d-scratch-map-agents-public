export type PhotoLocation = { longitude: number; latitude: number };

// The metadata is at the start of the file, before the image data
const maxHeaderBytes = 512 * 1024;

const markerApp1 = 0xffe1;
const markerStartOfScan = 0xffda;
const tagGpsInfo = 0x8825;

// Contents of the APP1 segments of a JPEG, which hold Exif and XMP metadata
async function readMetadataSegments(file: File): Promise<DataView[]> {
  if (file.type !== 'image/jpeg') return [];
  const header = new DataView(
    await file.slice(0, maxHeaderBytes).arrayBuffer(),
  );
  if (header.byteLength < 4 || header.getUint16(0) !== 0xffd8) return [];

  const segments = [];
  let offset = 2;
  while (offset + 4 <= header.byteLength) {
    const marker = header.getUint16(offset);
    // Length of the segment including the two bytes of the length itself
    const length = header.getUint16(offset + 2);
    if (marker < 0xff00 || marker === markerStartOfScan || length < 2) break;
    if (marker === markerApp1) {
      const end = Math.min(offset + 2 + length, header.byteLength);
      segments.push(
        new DataView(header.buffer, offset + 4, Math.max(0, end - offset - 4)),
      );
    }
    offset += 2 + length;
  }
  return segments;
}

function readTags(tiff: DataView, ifdOffset: number, littleEndian: boolean) {
  const tags = new Map<number, number>();
  const count = tiff.getUint16(ifdOffset, littleEndian);
  for (let i = 0; i < count; i++) {
    const entry = ifdOffset + 2 + i * 12;
    // Position of the entry's value, or of the pointer to the value
    tags.set(tiff.getUint16(entry, littleEndian), entry + 8);
  }
  return tags;
}

// https://www.cipa.jp/std/documents/e/DC-X008-Translation-2019-E.pdf (4.6.6)
function parseExifLocation(segment: DataView): PhotoLocation | null {
  // "Exif" followed by two zero bytes
  if (segment.getUint32(0) !== 0x45786966 || segment.getUint16(4) !== 0) {
    return null;
  }
  const tiff = new DataView(
    segment.buffer,
    segment.byteOffset + 6,
    segment.byteLength - 6,
  );
  // "II" stands for little endian (Intel), "MM" for big endian (Motorola)
  const littleEndian = tiff.getUint16(0) === 0x4949;

  const gpsPointer = readTags(
    tiff,
    tiff.getUint32(4, littleEndian),
    littleEndian,
  ).get(tagGpsInfo);
  if (gpsPointer === undefined) return null;
  const gpsTags = readTags(
    tiff,
    tiff.getUint32(gpsPointer, littleEndian),
    littleEndian,
  );

  // Degrees, minutes and seconds, each stored as a fraction
  const readAngle = (referenceTag: number, angleTag: number) => {
    const reference = gpsTags.get(referenceTag);
    const angle = gpsTags.get(angleTag);
    if (reference === undefined || angle === undefined) return NaN;
    const start = tiff.getUint32(angle, littleEndian);
    const [degrees, minutes, seconds] = [0, 8, 16].map((offset) => {
      const numerator = tiff.getUint32(start + offset, littleEndian);
      const denominator = tiff.getUint32(start + offset + 4, littleEndian);
      // Some cameras write 0/0 for unused seconds
      return numerator === 0 ? 0 : numerator / denominator;
    }) as [number, number, number];
    const isNegative = ['S', 'W'].includes(
      String.fromCharCode(tiff.getUint8(reference)),
    );
    return (degrees + minutes / 60 + seconds / 3600) * (isNegative ? -1 : 1);
  };
  const latitude = readAngle(1, 2);
  const longitude = readAngle(3, 4);

  if (
    !(Math.abs(latitude) <= 90 && Math.abs(longitude) <= 180) ||
    // Written by cameras that have no position yet
    (latitude === 0 && longitude === 0)
  ) {
    return null;
  }
  return { longitude, latitude };
}

// About 1 km, precise enough for a pin on the globe without giving away an
// address
function roundCoordinate(coordinate: number) {
  return Math.round(coordinate * 100) / 100;
}

// Reads where a photo was taken from its Exif data. Returns the approximate
// location, or null if there is none. Needs the original file, because
// shrinking a photo removes its metadata.
export async function readPhotoLocation(
  file: File,
): Promise<PhotoLocation | null> {
  try {
    for (const segment of await readMetadataSegments(file)) {
      if (segment.byteLength < 6) continue;
      const location = parseExifLocation(segment);
      if (location) {
        return {
          longitude: roundCoordinate(location.longitude),
          latitude: roundCoordinate(location.latitude),
        };
      }
    }
  } catch (error) {
    // Reading beyond the end of damaged metadata
    console.log('Error reading photo location: ', error);
  }
  return null;
}

// Whether a JPEG contains metadata, which can include the exact location
export async function hasPhotoMetadata(file: File) {
  return (await readMetadataSegments(file)).length > 0;
}
