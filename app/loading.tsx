export default function Loading() {
  return (
    <div className="container page loading-state" role="status">
      <div className="loading-line" />
      <div className="loading-grid">
        {[1, 2, 3, 4].map((n) => (
          <div key={n} className="loading-photo" />
        ))}
      </div>
      <p>Finding the good things…</p>
    </div>
  );
}
