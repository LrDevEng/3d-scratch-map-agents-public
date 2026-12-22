'use client';

import Image from 'next/image';
import { useRouter } from 'next/navigation';
import React, { useEffect, useState } from 'react';
import type { Journey } from '../../../../../migrations/00002-createTableJourneys';
import type { Diary } from '../../../../../migrations/00003-createTableDiaries';
import type { DiaryImage } from '../../../../../migrations/00004-createTableDiaryImages';
import type { Like } from '../../../../../migrations/00006-createTableDiaryImageLikes';
import type { UserComment } from '../../../../../migrations/00007-createTableComments';
import AddButton from '../../../../components/AddButton';
import BackButton from '../../../../components/BackButton';
import CloseButton from '../../../../components/CloseButton';
import HorizontalDivider from '../../../../components/HorizontalDivider';
import LoadingRing from '../../../../components/LoadingRing';
import DiaryForm from './DiaryForm';
import DiaryView from './DiaryView';

type Props = {
  journey: Journey;
  diaries: Diary[];
  diaryImages: DiaryImage[];
  diaryComments: UserComment[];
  diaryImageLikes: Like[];
  country: string;
  globeUserId: string;
  currentUserId: number;
  personalGlobe: boolean;
};

type ShowDiaryForm = {
  show: boolean;
  diaryToEdit: Diary | undefined;
};

export default function JourneyDetailedView({
  journey,
  diaries,
  diaryImages,
  diaryComments,
  diaryImageLikes,
  country,
  globeUserId,
  currentUserId,
  personalGlobe,
}: Props) {
  const router = useRouter();

  const [showDiaryForm, setShowDiaryForm] = useState<ShowDiaryForm>({
    show: false,
    diaryToEdit: undefined,
  });
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    setLoading(false);
  }, [diaries]);

  return (
    <div className="relative mx-4 h-fit w-full min-w-0 sm:mx-8">
      <div className="sticky top-0 z-40 w-fit pb-2 pt-4 lg:static lg:pl-2 lg:pt-6">
        <CloseButton
          className="btn btn-circle border-none bg-black/60 hover:bg-black/60 lg:bg-transparent lg:hover:bg-transparent"
          aria-label="Back to globe"
          onClick={() => router.push(`/my-globe/${globeUserId}`)}
        />
      </div>
      <div className="mt-2 w-full pb-4 lg:mt-24 lg:pb-0">
        <div className="relative">
          <div className="absolute z-0 h-full w-full rounded-2xl opacity-60">
            {journey.imageUrl ? (
              <Image
                className="rounded-2xl object-cover"
                src={journey.imageUrl}
                alt="logo"
                fill={true}
                sizes="(max-width: 50vw)"
              />
            ) : (
              <Image
                className="rounded-2xl object-cover"
                src="/images/logo-terra-scratch-4.png"
                alt="logo"
                fill={true}
                sizes="(max-width: 50vw)"
              />
            )}
          </div>
          <div className="relative z-10 flex w-full items-center justify-center bg-black bg-opacity-50">
            <div className="absolute left-0 top-0">
              <div className="pl-2">
                <BackButton
                  data-test-id="go-back-to-journey-button"
                  onClick={() =>
                    router.replace(`/my-globe/${globeUserId}/${country}`)
                  }
                />
              </div>
            </div>
            <h1
              className="min-h-12 min-w-0 break-words px-14 text-center leading-[3rem] max-sm:text-2xl max-sm:leading-[3rem]"
              data-test-id="journey-details-title"
            >
              {journey.title}
            </h1>
          </div>
          <div className="relative z-10 flex flex-wrap justify-between gap-x-4 bg-black bg-opacity-50 px-4 pt-2">
            <div>From: {journey.dateStart.toDateString()}</div>
            <div>To: {journey.dateEnd.toDateString()}</div>
          </div>
          <div className="relative z-10">
            <HorizontalDivider />
          </div>
          <div className="relative z-10 flex bg-black bg-opacity-50 pb-4 pt-4">
            <div className="mx-4 min-w-0 break-words sm:mx-8 sm:text-justify">
              {journey.summary}
            </div>
          </div>
        </div>
        <h2 className="mt-8 text-center">Diaries</h2>
        <div className="flex items-center">
          <HorizontalDivider />
          {personalGlobe && (
            <AddButton
              data-test-id="add-diary-button"
              open={showDiaryForm.show}
              disabled={loading}
              onClick={() =>
                setShowDiaryForm((prev) => ({
                  show: !prev.show,
                  diaryToEdit: undefined,
                }))
              }
            />
          )}
          <HorizontalDivider />
        </div>

        {loading && (
          <div className="w-full flex justify-center">
            <LoadingRing />
          </div>
        )}

        {showDiaryForm.show && personalGlobe && !loading && (
          <div className="flex justify-center">
            <DiaryForm
              journeyId={journey.id}
              diary={showDiaryForm.diaryToEdit}
              diaryImageUrls={diaryImages
                .filter(
                  (diaryImage) =>
                    diaryImage.diaryId === showDiaryForm.diaryToEdit?.id,
                )
                .map((diaryImage) => diaryImage.imageUrl)}
              onSubmit={() => {
                setLoading(true);
                setShowDiaryForm((prev) => ({
                  show: !prev.show,
                  diaryToEdit: undefined,
                }));
              }}
              onDelete={() => {
                setLoading(true);
                setShowDiaryForm((prev) => ({
                  show: !prev.show,
                  diaryToEdit: undefined,
                }));
              }}
            />
          </div>
        )}

        {!showDiaryForm.show &&
          personalGlobe &&
          diaries.length === 0 &&
          !loading && (
            <div className="mt-4">
              <svg
                className="mx-auto"
                xmlns="http://www.w3.org/2000/svg"
                width="32"
                height="32"
                viewBox="0 0 24 24"
                fill="none"
                stroke="#ffffff"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="M12 19V6M5 12l7-7 7 7" />
              </svg>
              <h3 className="mt-2 text-center">
                Create your first diary entry here.
              </h3>
            </div>
          )}

        {!showDiaryForm.show &&
          !loading &&
          diaries.map((diary) => {
            return (
              <div key={`diary-${diary.id}`}>
                <DiaryView
                  journeyUserId={journey.userId}
                  currentUserId={currentUserId}
                  diary={diary}
                  diaryImages={diaryImages.filter(
                    (diaryImage) => diaryImage.diaryId === diary.id,
                  )}
                  diaryComments={diaryComments.filter(
                    (diaryComment) => diaryComment.diaryId === diary.id,
                  )}
                  diaryImageLikes={diaryImageLikes}
                  personalGlobe={personalGlobe}
                  onEdit={() =>
                    setShowDiaryForm((prev) => ({
                      show: !prev.show,
                      diaryToEdit: diary,
                    }))
                  }
                />
              </div>
            );
          })}
      </div>
    </div>
  );
}
