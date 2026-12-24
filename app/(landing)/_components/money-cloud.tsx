import { cn } from '@/lib/utils'

// Where each note hangs while the cloud is still: x, y, tilt, delay in ms
const notes = [
  [44, 92, -14, 0],
  [72, 108, 10, 450],
  [98, 90, -6, 200],
  [124, 106, 16, 650],
  [150, 94, -12, 320],
] as const

/** The cloud holds its money until you point at it. Then it rains. */
export default function MoneyCloud({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 194 136"
      aria-hidden
      className={cn('group overflow-visible', className)}
    >
      {/* the whole area reacts, not only the painted parts */}
      <rect width="194" height="136" fill="transparent" />
      {notes.map(([x, y, tilt, delay]) => (
        <g key={x} transform={`translate(${x} ${y}) rotate(${tilt})`}>
          <g
            className="motion-safe:group-hover:animate-rain"
            style={{ animationDelay: `${delay}ms` }}
          >
            <rect
              x="-9"
              y="-5.5"
              width="18"
              height="11"
              rx="1.5"
              className="fill-primary"
            />
            <circle r="2.6" className="fill-white/80" />
          </g>
        </g>
      ))}
      <g className="fill-neutral-200 dark:fill-neutral-100">
        <circle cx="56" cy="56" r="26" />
        <circle cx="94" cy="38" r="33" />
        <circle cx="134" cy="52" r="28" />
        <rect x="30" y="46" width="132" height="36" rx="18" />
      </g>
      <g className="fill-neutral-900">
        <circle cx="82" cy="49" r="3" />
        <circle cx="108" cy="49" r="3" />
        <path d="M86 58h18a9 9 0 0 1-18 0Z" />
      </g>
    </svg>
  )
}
