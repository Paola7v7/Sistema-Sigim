import { cn } from '../../lib/utils'

interface InstitutionalLogoProps {
  className?: string
  /** The artwork is white/yellow/green: wrap it in a brand plaque on light backgrounds. */
  onLight?: boolean
  alt?: string
}

export function InstitutionalLogo({
  className,
  onLight = false,
  alt = 'GAD Municipal Francisco de Orellana',
}: InstitutionalLogoProps) {
  const image = (
    <img
      src="/logo.svg"
      alt={alt}
      className={cn('w-auto object-contain', className)}
    />
  )
  if (!onLight) return image
  return (
    <span className="inline-flex items-center rounded-lg bg-brand-900 px-3 py-1.5">
      {image}
    </span>
  )
}
