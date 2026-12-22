'use client';

import Image from 'next/image';
import Link from 'next/link';
import React, { useState } from 'react';
import type { Journey } from '../../../../migrations/00002-createTableJourneys';
import EditButton from '../../../components/EditButton';
import HorizontalDivider from '../../../components/HorizontalDivider';

type Props = {
  journey: Journey;
  reverse?: boolean;
  selectedCountryAdm0A3: string;
  userId: string;
  personalGlobe: boolean;
  onEdit?: () => void;
};

export default function JourneyCardCompact({
  journey,
  selectedCountryAdm0A3,
  reverse = false,
  userId,
  personalGlobe,
  onEdit = () => {},
}: Props) {
  const flexDirection = reverse ? 'sm:flex-row-reverse' : 'sm:flex-row';
  const [linkHovered, setLinkHovered] = useState(false);
  const hoveredBorder = linkHovered
    ? 'border-2 border-[#66b14e]'
    : 'border-2 border-transparent';

  return (
    <div className="w-full">
      <div className="card my-8 w-full min-w-32 bg-neutral text-neutral-content">
        <div
          className={`card-body relative flex-row p-4 rounded-xl ${hoveredBorder}`}
        >
          <Link
            data-test-id={`journey-card-compact-${selectedCountryAdm0A3.toLowerCase()}-${journey.title}`}
            className={`flex min-w-0 flex-grow flex-col items-center gap-4 sm:gap-0 ${flexDirection}`}
            href={`/my-globe/${userId}/${selectedCountryAdm0A3.toLowerCase()}/${journey.id}`}
            onMouseOver={() => setLinkHovered(true)}
            onMouseOut={() => setLinkHovered(false)}
          >
            <div className="relative h-40 w-full shrink-0 rounded-xl sm:mr-8 sm:h-full sm:w-1/2 sm:shrink border-2 border-white">
              {journey.imageUrl ? (
                <Image
                  className="rounded-xl object-cover"
                  src={journey.imageUrl}
                  alt="journey title image"
                  fill={true}
                  sizes="(max-width: 400px)"
                />
              ) : (
                <Image
                  className="rounded-xl object-cover"
                  src="/images/logo-terra-scratch-4.png"
                  alt="journey title image"
                  fill={true}
                  sizes="(max-width: 400px)"
                />
              )}
            </div>
            <div className="w-full min-w-0 sm:mr-8 sm:w-1/2">
              <h3 className="break-words">{journey.title}</h3>
              <div className="mt-2 flex flex-wrap justify-between gap-x-4">
                <div>From: {journey.dateStart.toDateString()}</div>
                <div>To: {journey.dateEnd.toDateString()}</div>
              </div>
              <HorizontalDivider />
              <div className="mt-4 break-words text-left sm:text-justify">
                {journey.summary}
              </div>
            </div>
          </Link>

          {personalGlobe && (
            <EditButton
              className="absolute right-6 top-6 rounded-full bg-black/60 p-2 sm:static sm:self-center sm:bg-transparent sm:p-0"
              onClick={onEdit}
              data-test-id="edit-journey-button"
            />
          )}
        </div>
      </div>
    </div>
  );
}
