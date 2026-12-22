'use client';

import { usePathname } from 'next/navigation';
import { useEffect, useState } from 'react';

type Props = {
  children: React.ReactNode;
  showIndicator: boolean;
};

// Navigation links: in a row from the md breakpoint up, behind a menu button
// that opens a list below the navigation bar on smaller screens
export default function NavMenu({ children, showIndicator }: Props) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);

  // Close the menu after navigating
  useEffect(() => {
    setOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false);
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [open]);

  return (
    <>
      <button
        className="relative order-last ml-2 flex h-11 w-11 items-center justify-center md:hidden"
        type="button"
        aria-label={open ? 'Close menu' : 'Open menu'}
        aria-expanded={open}
        aria-controls="nav-menu"
        onClick={() => setOpen((prev) => !prev)}
        data-test-id="nav-bar-menu-button"
      >
        <svg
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
          <path d={open ? 'M18 6L6 18M6 6l12 12' : 'M3 12h18M3 6h18M3 18h18'} />
        </svg>
        {showIndicator && !open && (
          <div className="absolute right-0 top-0 h-3 w-3 rounded-full bg-[#66b14e]" />
        )}
      </button>
      <div
        id="nav-menu"
        className={`${open ? 'flex' : 'hidden'} absolute inset-x-0 top-full flex-col items-start border-b-2 border-[#424242] bg-black py-2 md:static md:flex md:flex-row md:items-center md:border-b-0 md:py-0`}
      >
        {children}
      </div>
    </>
  );
}
