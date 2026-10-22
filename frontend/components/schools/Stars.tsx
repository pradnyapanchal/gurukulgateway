const STAR = 'M12 2.5l2.9 6 6.6.9-4.8 4.6 1.2 6.5L12 17.3l-5.9 3.2 1.2-6.5L2.5 9.4l6.6-.9Z'

function Row({ color }: Readonly<{ color: string }>) {
  return (
    <span className="flex gap-0.5" style={{ color }}>
      {Array.from({ length: 5 }, (_, i) => (
        <svg key={i} className="h-[18px] w-[18px] shrink-0" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d={STAR} /></svg>
      ))}
    </span>
  )
}

/** Five stars, partly filled to match the rating. */
export default function Stars({ rating }: Readonly<{ rating: number }>) {
  return (
    <span className="relative inline-flex" role="img" aria-label={`${rating} out of 5`}>
      <Row color="#d9dde8" />
      <span className="absolute inset-y-0 left-0 overflow-hidden" style={{ width: `${(rating / 5) * 100}%` }}>
        <Row color="#f59e0b" />
      </span>
    </span>
  )
}
