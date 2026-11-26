/** Placeholder lines shown while data is loading. */
export function Skeleton({ lines = 3 }: { lines?: number }) {
  return (
    <div role="status">
      <span className="visually-hidden">Yükleniyor</span>
      {Array.from({ length: lines }, (_, index) => (
        <span
          key={index}
          className="skeleton"
          aria-hidden="true"
          style={{ width: `${100 - (index % 3) * 20}%` }}
        />
      ))}
    </div>
  )
}
