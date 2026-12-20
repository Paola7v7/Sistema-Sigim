interface SigimMarkProps {
  className?: string
  title?: string
}

/**
 * SIGIM brand mark: a location pin with a check, meaning
 * "barrio incident resolved". Drawn with currentColor so it adapts
 * to any container (accent tile, sidebar, topbar).
 */
export function SigimMark({ className, title = 'SIGIM' }: SigimMarkProps) {
  return (
    <svg
      viewBox="0 0 32 32"
      fill="none"
      role="img"
      aria-label={title}
      className={className}
    >
      <path
        d="M16 2.75c-5.66 0-10.25 4.59-10.25 10.25 0 3.95 2.83 8.52 5.5 11.88 1.65 2.07 3.28 3.79 4.24 4.75.28.28.74.28 1.02 0 .96-.96 2.59-2.68 4.24-4.75 2.67-3.36 5.5-7.93 5.5-11.88C26.25 7.34 21.66 2.75 16 2.75Z"
        fill="currentColor"
        fillOpacity="0.14"
        stroke="currentColor"
        strokeWidth="2.1"
        strokeLinejoin="round"
      />
      <path
        d="m11.9 13.2 2.9 2.9 5.6-5.6"
        stroke="currentColor"
        strokeWidth="2.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  )
}
