'use client';

import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import type { GlobeShareResponseBodyCud } from '../api/globeShare/route';
import { Setting, useSettings } from '../stores/useSettings';

type Props = {
  shareToken: string | undefined;
};

export default function ShareGlobe({ shareToken }: Props) {
  const router = useRouter();
  const setting = useSettings((state) => state.setting);
  const [loading, setLoading] = useState(false);
  // Only known in the browser
  const [origin, setOrigin] = useState('');
  useEffect(() => setOrigin(window.location.origin), []);

  if (setting !== Setting.overview) return null;

  const link = `${origin}/share/${shareToken}`;

  async function updateLink(method: 'POST' | 'DELETE') {
    setLoading(true);
    const response = await fetch('/api/globeShare', { method });
    const responseBody: GlobeShareResponseBodyCud = await response.json();
    if ('error' in responseBody) {
      toast.error('Error: Could not update your link.');
    }
    setLoading(false);
    router.refresh();
  }

  return (
    <section className="mb-8">
      <h3>Share your globe</h3>
      <p className="mt-2 max-w-sm text-sm">
        {shareToken
          ? 'Your link is active. Anyone who has it'
          : 'Create a link for friends without an account. Anyone who has it'}{' '}
        can see your first name and the countries you have visited, but no
        journeys, photos or wishes.
      </p>
      {shareToken ? (
        <>
          <input
            className="input input-bordered mt-4 w-full"
            aria-label="Link to your globe"
            readOnly
            value={link}
            onFocus={(event) => event.currentTarget.select()}
            data-test-id="share-globe-link"
          />
          <div className="mt-4 flex gap-4">
            <button
              className="btn btn-primary flex-1"
              onClick={async () => {
                try {
                  await navigator.clipboard.writeText(link);
                  toast.success('Success: Link copied.');
                } catch {
                  // Not allowed, or not available without https
                  toast.error('Error: Please copy the link from the field.');
                }
              }}
            >
              Copy link
            </button>
            <button
              className="btn flex-1"
              disabled={loading}
              onClick={async () => await updateLink('DELETE')}
              data-test-id="share-globe-stop"
            >
              Stop sharing
            </button>
          </div>
        </>
      ) : (
        <button
          className="btn btn-primary mt-4 w-full"
          disabled={loading}
          onClick={async () => await updateLink('POST')}
          data-test-id="share-globe-create"
        >
          Create link
        </button>
      )}
    </section>
  );
}
