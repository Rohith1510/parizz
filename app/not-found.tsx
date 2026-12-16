import Link from 'next/link';
export default function NotFound() {
  return (
    <div className="container page empty-state">
      <h1>This find slipped away.</h1>
      <p>It may have been removed or is waiting for a review.</p>
      <Link className="btn primary" href="/discover">
        Browse all gifts
      </Link>
    </div>
  );
}
