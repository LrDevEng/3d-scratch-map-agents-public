import type { DiaryImage } from '../migrations/00004-createTableDiaryImages';
import type { Journey } from '../migrations/00002-createTableJourneys';

export type LocatedPhoto = Pick<DiaryImage, 'id' | 'imageUrl'> & {
  longitude: number;
  latitude: number;
  journeyId: Journey['id'];
  journeyTitle: Journey['title'];
  countryAdm0A3: Journey['countryAdm0A3'];
};

export type PhotoPin = {
  key: string;
  longitude: number;
  latitude: number;
  photos: LocatedPhoto[];
};

// One pin for all photos taken at the same (approximate) location
export function getPhotoPins(photos: LocatedPhoto[]): PhotoPin[] {
  const pins = new Map<string, PhotoPin>();
  for (const photo of photos) {
    const { longitude, latitude } = photo;
    const key = `${longitude},${latitude}`;
    const pin = pins.get(key);
    if (pin) {
      pin.photos.push(photo);
    } else {
      pins.set(key, { key, longitude, latitude, photos: [photo] });
    }
  }
  return [...pins.values()];
}

// Same convention as the country geometries: longitude 0 faces the camera
export function getGlobePosition(
  longitude: number,
  latitude: number,
  radius: number,
): [x: number, y: number, z: number] {
  const lambda = (longitude * Math.PI) / 180;
  const phi = (latitude * Math.PI) / 180;
  return [
    radius * Math.cos(phi) * Math.sin(lambda),
    radius * Math.sin(phi),
    radius * Math.cos(phi) * Math.cos(lambda),
  ];
}
