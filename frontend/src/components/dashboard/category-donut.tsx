import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from 'recharts'
import type { CategorySlice } from '../../types'
import { formatPercent } from '../../lib/format'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../ui/card'

const fallbackColors = ['#1f5290', '#2d69ae', '#4f87c7', '#84acdb', '#b3cceb', '#d9e6f5']

export function CategoryDonut({ data }: { data: CategorySlice[] }) {
  const total = data.reduce((sum, slice) => sum + slice.count, 0)

  return (
    <Card>
      <CardHeader>
        <CardTitle>Incidencias por categoría</CardTitle>
        <CardDescription>Distribución porcentual del total</CardDescription>
      </CardHeader>
      <CardContent>
        {data.length === 0 ? (
          <p className="py-16 text-center text-xs text-slate-400">
            Sin datos para el período seleccionado.
          </p>
        ) : (
          <>
            <div className="relative h-44">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={data}
                    dataKey="count"
                    nameKey="name"
                    innerRadius={52}
                    outerRadius={78}
                    paddingAngle={2}
                    strokeWidth={0}
                  >
                    {data.map((slice, index) => (
                      <Cell
                        key={slice.id}
                        fill={slice.color || fallbackColors[index % fallbackColors.length]}
                      />
                    ))}
                  </Pie>
                  <Tooltip
                    contentStyle={{
                      borderRadius: 10,
                      border: '1px solid #e2e8f0',
                      fontSize: 12,
                    }}
                  />
                </PieChart>
              </ResponsiveContainer>
              <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
                <span className="text-xl font-bold text-slate-800">{total}</span>
                <span className="text-[10px] uppercase tracking-wide text-slate-400">
                  Total
                </span>
              </div>
            </div>
            <ul className="mt-2 space-y-1.5">
              {data.map((slice, index) => (
                <li
                  key={slice.id}
                  className="flex items-center gap-2 text-[11px] text-slate-600"
                >
                  <span
                    className="h-2.5 w-2.5 shrink-0 rounded-full"
                    style={{
                      backgroundColor:
                        slice.color || fallbackColors[index % fallbackColors.length],
                    }}
                  />
                  <span className="truncate">{slice.name}</span>
                  <span className="ml-auto font-semibold text-slate-700">
                    {formatPercent(slice.count, total)}
                  </span>
                </li>
              ))}
            </ul>
          </>
        )}
      </CardContent>
    </Card>
  )
}
