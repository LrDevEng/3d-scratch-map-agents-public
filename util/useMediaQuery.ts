import { useCallback, useSyncExternalStore } from 'react';

// Matches Tailwind's `max-lg` variant: phones and tablets, where the globe and
// the content next to it do not fit side by side
export const compactLayoutQuery = '(width < 1024px)';

export function useMediaQuery(query: string) {
  const subscribe = useCallback(
    (onChange: () => void) => {
      const mediaQueryList = window.matchMedia(query);
      mediaQueryList.addEventListener('change', onChange);
      return () => mediaQueryList.removeEventListener('change', onChange);
    },
    [query],
  );

  return useSyncExternalStore(
    subscribe,
    () => window.matchMedia(query).matches,
    () => false,
  );
}
