import { AlertCircle, Inbox, RefreshCw } from 'lucide-react'
import { Button } from '../ui/button'

export function ErrorState({
  title = 'No se pudieron cargar los datos',
  message,
  onRetry,
}: {
  title?: string
  message: string
  onRetry?: () => void
}) {
  return (
    <div className="flex flex-col items-center justify-center gap-3 rounded-xl border border-red-200 bg-red-50/60 px-6 py-10 text-center">
      <AlertCircle className="h-8 w-8 text-red-500" />
      <div>
        <p className="text-sm font-semibold text-red-800">{title}</p>
        <p className="mx-auto mt-1 max-w-md text-xs leading-5 text-red-700/80">
          {message}
        </p>
      </div>
      {onRetry && (
        <Button variant="outline" size="sm" onClick={onRetry}>
          <RefreshCw /> Reintentar
        </Button>
      )}
    </div>
  )
}

export function EmptyState({
  title,
  message,
}: {
  title: string
  message: string
}) {
  return (
    <div className="flex flex-col items-center justify-center gap-3 rounded-xl border border-dashed border-slate-300 bg-white px-6 py-10 text-center">
      <Inbox className="h-8 w-8 text-slate-400" />
      <div>
        <p className="text-sm font-semibold text-slate-700">{title}</p>
        <p className="mx-auto mt-1 max-w-md text-xs leading-5 text-slate-500">
          {message}
        </p>
      </div>
    </div>
  )
}
