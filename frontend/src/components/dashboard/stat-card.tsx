import type { LucideIcon } from 'lucide-react'
import { Card, CardContent } from '../ui/card'
import { Skeleton } from '../ui/skeleton'

interface StatCardProps {
  title: string
  value: number | null
  icon: LucideIcon
  accent: string
  hint?: string
}

export function StatCard({ title, value, icon: Icon, accent, hint }: StatCardProps) {
  return (
    <Card>
      <CardContent className="flex items-start gap-4 pt-5">
        <div
          className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg"
          style={{ backgroundColor: `${accent}1a`, color: accent }}
        >
          <Icon className="h-5 w-5" />
        </div>
        <div className="min-w-0 flex-1">
          <p className="truncate text-xs font-medium text-slate-500">{title}</p>
          {value === null ? (
            <Skeleton className="mt-2 h-7 w-16" />
          ) : (
            <p className="mt-1 text-2xl font-bold leading-none text-slate-800">
              {new Intl.NumberFormat('es-EC').format(value)}
            </p>
          )}
          {hint && <p className="mt-1.5 truncate text-[11px] text-slate-400">{hint}</p>}
        </div>
      </CardContent>
    </Card>
  )
}
