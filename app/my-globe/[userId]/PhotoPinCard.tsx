import Image from 'next/image';
import Link from 'next/link';
import { useState } from 'react';
import type { PhotoPin } from '../../../util/photoPins';

type Props = {
  pin: PhotoPin;
  userId: string;
  onClose: () => void;
};

export default function PhotoPinCard({ pin, userId, onClose }: Props) {
  const [index, setIndex] = useState(0);
  const count = pin.photos.length;
  const photo = pin.photos[index % count];

  if (!photo) return null;

  return (
    <div
      className="pointer-events-auto flex w-full max-w-md items-center rounded-xl border border-white bg-base-100 p-3"
      data-test-id="photo-pin-card"
    >
      <Image
        className="h-16 w-16 shrink-0 rounded-lg object-cover"
        src={photo.imageUrl}
        alt={`From ${photo.journeyTitle}`}
        height={128}
        width={128}
      />
      <div className="mx-3 min-w-0 grow">
        <h3 className="truncate" aria-live="polite">
          {photo.journeyTitle}
        </h3>
        {count > 1 && (
          <button
            className="text-sm underline"
            onClick={() => setIndex((prev) => (prev + 1) % count)}
          >
            Photo {index + 1} of {count}, show next
          </button>
        )}
      </div>
      <Link
        className="btn btn-primary"
        href={`/my-globe/${userId}/${photo.countryAdm0A3.toLowerCase()}/${photo.journeyId}`}
        onClick={onClose}
      >
        Open
      </Link>
      <button
        className="btn btn-circle btn-ghost btn-sm ml-2"
        aria-label="Close photo"
        onClick={onClose}
      >
        ✕
      </button>
    </div>
  );
}
