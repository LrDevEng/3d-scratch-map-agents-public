'use client';

import { useRouter } from 'next/navigation';
import { useTransition } from 'react';
import toast from 'react-hot-toast';
import { globeColors } from '../../../../util/globeColors';

type Props = {
  countryAdm0A3: string;
  wished: boolean;
};

export default function WishButton({ countryAdm0A3, wished }: Props) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  async function toggleWish() {
    const response = await fetch(`/api/wishes/${countryAdm0A3}`, {
      method: wished ? 'DELETE' : 'PUT',
    });
    if (!response.ok) {
      toast.error('Error: Could not update your wish list.');
    }
    // Keeps the button disabled until the globe and this page are updated
    startTransition(() => router.refresh());
  }

  return (
    <button
      className="btn btn-sm my-4 border-white/50 bg-base-100"
      disabled={isPending}
      aria-pressed={wished}
      onClick={toggleWish}
      data-test-id="wish-button"
    >
      <svg
        xmlns="http://www.w3.org/2000/svg"
        width="20"
        height="20"
        viewBox="0 0 24 24"
        fill={wished ? globeColors.wished : 'none'}
        stroke={wished ? globeColors.wished : '#ffffff'}
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" />
      </svg>
      {wished ? 'On your wish list' : 'Add to wish list'}
    </button>
  );
}
