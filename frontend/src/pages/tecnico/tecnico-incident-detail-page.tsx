import { useEffect, useState } from 'react'
import { useParams } from 'react-router-dom'
import { Loader2, Paperclip } from 'lucide-react'
import { toast } from 'sonner'
import { apiClient, getApiErrorMessage } from '../../services/api-client'
import { formatDate } from '../../lib/format'
import { statusMeta } from '../../lib/labels'
import { Button } from '../../components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '../../components/ui/card'
import { Label } from '../../components/ui/label'
import { Textarea } from '../../components/ui/textarea'
import { Badge } from '../../components/ui/badge'

type ResolutionStatus = 'RESUELTA' | 'NO_RESUELTA' | 'SOLO_VERIFICADA'

export function TecnicoIncidentDetailPage() {
  const { id } = useParams<{ id: string }>()
  const [incident, setIncident] = useState<any>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [obs, setObs] = useState('')
  const [exists, setExists] = useState('true')
  const [resolutionStatus, setResolutionStatus] = useState<ResolutionStatus>('RESUELTA')
  const [saving, setSaving] = useState(false)
  const [msg, setMsg] = useState<string | null>(null)
  const [validationObs, setValidationObs] = useState('')

  const load = () => {
    if (!id) return
    setLoading(true)
    apiClient.get<{ data: any }>(`/incidents/${id}`)
      .then((r) => setIncident((r.data as any).data ?? r.data))
      .catch((e) => setError(e instanceof Error ? e.message : 'Error'))
      .finally(() => setLoading(false))
  }
  useEffect(load, [id])

  const myAssignment = incident?.assignments?.find((a: any) => a.active)

  const viewEvidence = async (evidenceId: string) => {
    if (!id) return
    try {
      const response = await apiClient.get(`/incidents/${id}/evidence/${evidenceId}/file`, { responseType: 'blob' })
      const url = URL.createObjectURL(response.data as Blob)
      window.open(url, '_blank', 'noopener')
      setTimeout(() => URL.revokeObjectURL(url), 60_000)
    } catch (error) {
      toast.error(getApiErrorMessage(error))
    }
  }

  const submitValidation = async (isValid: boolean) => {
    if (!id) return
    setSaving(true); setMsg(null)
    try {
      await apiClient.post(`/incidents/${id}/technical-validation`, {
        isValid,
        observation: validationObs || undefined,
      })
      setMsg(isValid ? 'Incidencia validada. Pasó a En atención.' : 'Incidencia rechazada.')
      setValidationObs('')
      load()
    } catch (e: any) {
      setMsg(getApiErrorMessage(e))
    } finally {
      setSaving(false)
    }
  }

  const submit = async () => {
    if (!id || !myAssignment) return
    setSaving(true); setMsg(null)
    try {
      await apiClient.post(`/incidents/${id}/assignments/${myAssignment.id}/verification`, {
        exists: exists === 'true',
        resolutionStatus,
        observations: obs || undefined,
      })
      setMsg(resolutionStatus === 'RESUELTA' ? 'Solución registrada. Queda pendiente de revisión del encargado.' : 'Se registró que requiere nueva verificación.')
      setObs('')
      load()
    } catch (e: any) {
      setMsg(getApiErrorMessage(e))
    } finally {
      setSaving(false)
    }
  }

  if (loading) return <div className="flex items-center gap-2 text-sm text-slate-500"><Loader2 className="h-4 w-4 animate-spin" /> Cargando...</div>
  if (error) return <p className="text-sm text-red-600">{error}</p>
  if (!incident) return null

  const statusLabel = (statusMeta as any)[incident.status]?.label ?? incident.status

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-xl font-bold text-slate-800">{incident.code} — {incident.title}</h1>
        <div className="mt-1 flex gap-2"><Badge>{statusLabel}</Badge><Badge variant="muted">{incident.category?.name}</Badge></div>
      </div>

      <Card>
        <CardHeader><CardTitle className="text-base">Detalle</CardTitle></CardHeader>
        <CardContent className="space-y-2 text-sm text-slate-700">
          <p><span className="font-medium">Descripción:</span> {incident.description}</p>
          <p><span className="font-medium">Dirección:</span> {incident.address || '-'}</p>
          <p><span className="font-medium">Barrio:</span> {incident.originReport?.barrio?.name || '-'}</p>
          <p><span className="font-medium">Prioridad:</span> {incident.validatedPriority || incident.suggestedPriority || '-'}</p>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base"><Paperclip className="h-4 w-4 text-slate-500" /> Evidencias</CardTitle>
        </CardHeader>
        <CardContent>
          {!incident.evidence?.length ? (
            <p className="text-sm text-slate-500">Sin evidencias adjuntas.</p>
          ) : (
            <ul className="divide-y divide-slate-100">
              {incident.evidence.map((item: any) => (
                <li key={item.id} className="flex items-center gap-2 py-2 text-sm text-slate-700">
                  <span className="min-w-0 flex-1 truncate">{item.originalName} — {Math.round((item.sizeBytes ?? 0) / 1024)} KB — {formatDate(item.createdAt)}</span>
                  <Button variant="outline" size="sm" onClick={() => viewEvidence(item.id)}>Ver</Button>
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>

      {incident.status === 'EN_VERIFICACION' && (
        <Card>
          <CardHeader><CardTitle className="text-base">Validación técnica</CardTitle></CardHeader>
          <CardContent className="space-y-3">
            <p className="text-xs text-slate-500">Verifica si la incidencia existe y procede. Si no procede, la justificación es obligatoria.</p>
            <div className="space-y-1">
              <Label>Observación / justificación</Label>
              <Textarea value={validationObs} onChange={(e) => setValidationObs(e.target.value)} placeholder="Describe la verificación realizada..." />
            </div>
            <div className="flex gap-2">
              <Button onClick={() => submitValidation(true)} disabled={saving}>{saving ? 'Guardando...' : 'Validar (pasa a En atención)'}</Button>
              <Button variant="destructive" onClick={() => submitValidation(false)} disabled={saving || validationObs.trim().length < 3}>Rechazar</Button>
            </div>
            {msg && <p className="text-sm text-slate-600">{msg}</p>}
          </CardContent>
        </Card>
      )}

      {(incident.status === 'EN_ATENCION' || incident.status === 'REQUIERE_NUEVA_VERIFICACION') && (
        <Card>
          <CardHeader><CardTitle className="text-base">Registrar resultado de intervención</CardTitle></CardHeader>
          <CardContent className="space-y-3">
            {!myAssignment && <p className="text-sm text-slate-500">No se encontró una asignación activa propia.</p>}
            {myAssignment && (
              <>
                <div className="space-y-1">
                  <Label>¿La incidencia existe en territorio?</Label>
                  <select className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm" value={exists} onChange={(e) => setExists(e.target.value)}>
                    <option value="true">Sí, existe</option>
                    <option value="false">No, no existe</option>
                  </select>
                </div>
                <div className="space-y-1">
                  <Label>Resultado de la atención</Label>
                  <select className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm" value={resolutionStatus} onChange={(e) => setResolutionStatus(e.target.value as ResolutionStatus)}>
                    <option value="RESUELTA">Resuelta</option>
                    <option value="NO_RESUELTA">No resuelta</option>
                    <option value="SOLO_VERIFICADA">Solo verificada</option>
                  </select>
                </div>
                <div className="space-y-1">
                  <Label>Observaciones / motivo</Label>
                  <Textarea value={obs} onChange={(e) => setObs(e.target.value)} placeholder="Describe el trabajo realizado, la solución aplicada o por qué no se pudo resolver..." />
                </div>
                {resolutionStatus !== 'RESUELTA' && <p className="text-xs text-amber-700">Si no queda resuelta, la justificación es obligatoria y la incidencia pasará a Requiere nueva verificación.</p>}
                <Button onClick={submit} disabled={saving || (resolutionStatus !== 'RESUELTA' && obs.trim().length < 3)}>{saving ? 'Enviando...' : 'Enviar resultado'}</Button>
                {msg && <p className="text-sm text-slate-600">{msg}</p>}
              </>
            )}
          </CardContent>
        </Card>
      )}

      <Card>
        <CardHeader><CardTitle className="text-base">Historial de estados</CardTitle></CardHeader>
        <CardContent>
          <ul className="space-y-2 text-sm">
            {(incident.statusHistory || []).map((h: any) => (
              <li key={h.id} className="border-b border-slate-100 pb-2">
                <div className="flex justify-between gap-2">
                  <span className="font-medium">{(statusMeta as any)[h.fromStatus]?.label || h.fromStatus || '—'} → {(statusMeta as any)[h.toStatus]?.label || h.toStatus}</span>
                  <span className="text-xs text-slate-500">{new Date(h.changedAt).toLocaleString()}</span>
                </div>
                <div className="text-xs text-slate-500">{h.changedBy?.fullName || 'Sistema'} {h.changedBy?.role?.name ? `(${h.changedBy.role.name})` : ''}</div>
                {h.observation && <div className="text-xs text-slate-600">{h.observation}</div>}
              </li>
            ))}
          </ul>
        </CardContent>
      </Card>
    </div>
  )
}
