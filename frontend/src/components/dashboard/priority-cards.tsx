import type { Priority } from '../../types'
import { priorityMeta } from '../../lib/labels'
import { Card, CardContent } from '../ui/card'
import { Skeleton } from '../ui/skeleton'

const priorities: Priority[] = ['P1', 'P2', 'P3', 'P4']

export function PriorityCards({
  counts,
}: {
  counts: Record<Priority, number> | null
}) {
  return (
    <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
      {priorities.map((priority) => {
        const meta = priorityMeta[priority]
        return (
          <Card key={priority} className="overflow-hidden">
            <div
              className="h-1 w-full"
              style={{ backgroundColor: meta.color }}
            />
            <CardContent className="flex items-center justify-between pt-3">
              <div>
                <p className="text-[11px] font-medium text-slate-500">
                  Prioridad {priority}
                </p>
                {counts === null ? (
                  <Skeleton className="mt-1.5 h-6 w-10" />
                ) : (
                  <p className="text-xl font-bold leading-none text-slate-800">
                    {counts[priority]}
                  </p>
                )}
              </div>
              <span
                className="rounded-md px-2 py-1 text-[10px] font-semibold uppercase tracking-wide"
                style={{
                  backgroundColor: `${meta.color}14`,
                  color: meta.color,
                }}
              >
                {priority === 'P1' ? 'Crítica' : priority === 'P2' ? 'Alta' : priority === 'P3' ? 'Media' : 'Baja'}
              </span>
            </CardContent>
          </Card>
        )
      })}
    </div>
  )
}
