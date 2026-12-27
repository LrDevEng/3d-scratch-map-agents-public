import Link from 'next/link';

export default function SharedGlobeNotFound() {
  return (
    <div className="flex h-full flex-col items-center justify-center bg-[#0f0f0f] px-4 text-center">
      <h1>This globe is not available</h1>
      <p className="mt-4">
        The link is wrong or its owner has stopped sharing.
      </p>
      <Link className="btn btn-primary mt-8" href="/">
        Go to Terra Scratch
      </Link>
    </div>
  );
}
