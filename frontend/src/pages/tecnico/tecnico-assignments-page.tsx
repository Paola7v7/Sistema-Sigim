import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Loader2, MapPin } from 'lucide-react'
import { apiClient } from '../../services/api-client'
import { Badge } from '../../components/ui/badge'
import { Card, CardContent, CardHeader, CardTitle } from '../../components/ui/card'

interface AssignmentItem {
  id: string
  status: string
  verificationExists?: boolean | null
  verificationNotes?: string | null
  resolutionStatus?: 'RESUELTA' | 'NO_RESUELTA' | 'SOLO_VERIFICADA' | null
  submittedAt?: string | null
  reviewNotes?: string | null
  incident: {
    id: string
    code: string
    title: string
    status: string
    address?: string | null
    createdAt: string
    category?: { name: string; color: string }
    originReport?: { barrio?: { name: string } | null } | null
  }
  department?: { name: string } | null
}

const resolutionLabels: Record<string, string> = {
  RESUELTA: 'Resuelta',
  NO_RESUELTA: 'No resuelta',
  SOLO_VERIFICADA: 'Solo verificada',
}

export function TecnicoAssignmentsPage() {
  const [items, setItems] = useState<AssignmentItem[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    apiClient.get<{ data: AssignmentItem[] }>('/incidents/my-assignments')
      .then((res) => setItems((res.data as any).data ?? []))
      .catch((e) => setError(e instanceof Error ? e.message : 'Error al cargar asignaciones'))
      .finally(() => setLoading(false))
  }, [])

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-xl font-bold text-slate-800">Mis asignaciones</h1>
        <p className="text-sm text-slate-500">Incidencias asignadas para verificación en territorio.</p>
      </div>

      {loading && <div className="flex items-center gap-2 text-sm text-slate-500"><Loader2 className="h-4 w-4 animate-spin" /> Cargando...</div>}
      {error && <p className="text-sm text-red-600">{error}</p>}

      {!loading && !error && items.length === 0 && (
        <Card><CardContent className="py-8 text-center text-sm text-slate-500">No tiene asignaciones activas.</CardContent></Card>
      )}

      <div className="grid gap-3">
        {items.map((a) => (
          <Card key={a.id}>
            <CardHeader className="pb-2">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <CardTitle className="text-base">
                    <Link to={`/tecnico/incidencias/${a.incident.id}`} className="text-brand-800 hover:underline">
                      {a.incident.code} — {a.incident.title}
                    </Link>
                  </CardTitle>
                  <p className="mt-1 text-xs text-slate-500 flex items-center gap-1">
                    <MapPin className="h-3 w-3" /> {a.incident.address || a.incident.originReport?.barrio?.name || 'Sin ubicación'}
                  </p>
                </div>
                <div className="flex gap-2">
                  <Badge>{a.incident.status}</Badge>
                  <Badge variant="muted">{a.status}</Badge>
                </div>
              </div>
            </CardHeader>
            <CardContent className="pt-0 text-xs text-slate-600">
              <div className="flex flex-wrap gap-3">
                <span>Categoría: {a.incident.category?.name ?? '-'}</span>
                {a.resolutionStatus && <span>Resultado: {resolutionLabels[a.resolutionStatus] ?? a.resolutionStatus}</span>}
                {a.submittedAt && <span>Enviada: {new Date(a.submittedAt).toLocaleString()}</span>}
                {a.reviewNotes && <span>Obs. revisión: {a.reviewNotes}</span>}
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  )
}
