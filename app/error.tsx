'use client';
export default function ErrorPage({ reset }: { reset: () => void }) {
  return (
    <div className="container page empty-state">
      <h1>A little hiccup.</h1>
      <p>We couldn’t load this page. Give it another try.</p>
      <button className="btn primary" onClick={reset}>
        Try again
      </button>
    </div>
  );
}
