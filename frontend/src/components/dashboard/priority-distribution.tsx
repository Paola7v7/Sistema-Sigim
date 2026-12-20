import type { Priority } from '../../types'
import { priorityMeta } from '../../lib/labels'
import { formatPercent } from '../../lib/format'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../ui/card'

const order: Priority[] = ['P1', 'P2', 'P3', 'P4']

export function PriorityDistribution({
  counts,
}: {
  counts: Record<Priority, number> | null
}) {
  const total = counts ? order.reduce((sum, key) => sum + counts[key], 0) : 0

  return (
    <Card>
      <CardHeader>
        <CardTitle>Distribución por prioridad</CardTitle>
        <CardDescription>P1 crítica · P2 alta · P3 media · P4 baja</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {order.map((priority) => {
          const meta = priorityMeta[priority]
          const value = counts?.[priority] ?? 0
          const ratio = total > 0 ? value / total : 0
          return (
            <div key={priority}>
              <div className="mb-1 flex items-center justify-between text-[11px]">
                <span className="font-medium text-slate-600">{meta.label}</span>
                <span className="text-slate-400">
                  {formatPercent(value, total)} · {value}
                </span>
              </div>
              <div className="h-2 overflow-hidden rounded-full bg-slate-100">
                <div
                  className="h-full rounded-full transition-all"
                  style={{ width: `${ratio * 100}%`, backgroundColor: meta.color }}
                />
              </div>
            </div>
          )
        })}
      </CardContent>
    </Card>
  )
}
