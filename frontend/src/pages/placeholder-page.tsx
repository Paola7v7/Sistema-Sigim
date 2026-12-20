import type { LucideIcon } from 'lucide-react'
import { Link } from 'react-router-dom'
import { ArrowLeft, Hammer } from 'lucide-react'
import { Badge } from '../components/ui/badge'
import { Card, CardContent } from '../components/ui/card'

interface PlaceholderPageProps {
  title: string
  description: string
  phase: string
  icon?: LucideIcon
  children?: React.ReactNode
}

/**
 * Honest placeholder for modules scheduled in a later phase.
 * No simulated functionality, no dead buttons: it states the real status.
 */
export function PlaceholderPage({
  title,
  description,
  phase,
  icon: Icon = Hammer,
  children,
}: PlaceholderPageProps) {
  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center gap-3">
        <h1 className="text-xl font-bold text-slate-800">{title}</h1>
        <Badge variant="muted">{phase}</Badge>
      </div>
      <Card>
        <CardContent className="flex flex-col items-center gap-3 py-14 text-center">
          <div className="flex h-12 w-12 items-center justify-center rounded-full bg-brand-50 text-brand-700">
            <Icon className="h-6 w-6" />
          </div>
          <p className="max-w-lg text-sm leading-6 text-slate-600">
            {description}
          </p>
          {children}
          <Link
            to="/admin"
            className="mt-2 inline-flex items-center gap-1.5 text-xs font-medium text-brand-700 hover:underline"
          >
            <ArrowLeft className="h-3.5 w-3.5" /> Volver al dashboard
          </Link>
        </CardContent>
      </Card>
    </div>
  )
}
