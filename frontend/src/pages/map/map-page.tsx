import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  CircleMarker,
  MapContainer,
  Popup,
  TileLayer,
  Tooltip,
  useMapEvents,
} from 'react-leaflet'
import { Layers, Loader2, MapPinOff, SlidersHorizontal } from 'lucide-react'
import { fetchIncidentMapMarkers } from '../../services/incidents.service'
import {
  fetchCategories,
  fetchDepartments,
} from '../../services/catalogs.service'
import { getApiErrorMessage } from '../../services/api-client'
import { formatDateTime } from '../../lib/format'
import { priorityMeta, statusMeta } from '../../lib/labels'
import { clusterMarkers } from '../../lib/clustering'
import type {
  Category,
  Department,
  IncidentStatus,
  MapMarker,
  Priority,
} from '../../types'
import { Select } from '../../components/ui/select'
import { Button } from '../../components/ui/button'

const ORELLANA_CENTER: [number, number] = [-0.4625, -76.987]

const statusColors: Record<IncidentStatus, string> = {
  EN_VERIFICACION: '#3b82f6',
  EN_ATENCION: '#f59e0b',
  SOLUCIONADA: '#14b8a6',
  REQUIERE_NUEVA_VERIFICACION: '#f97316',
  CERRADA: '#10b981',
  RECHAZADA: '#f43f5e',
}

const priorityRadius: Record<Priority, number> = {
  P1: 13,
  P2: 11,
  P3: 9,
  P4: 7,
}

const statuses: IncidentStatus[] = [ 'EN_VERIFICACION', 'REQUIERE_NUEVA_VERIFICACION', 'CERRADA', 'RECHAZADA',
]
const priorities: Priority[] = ['P1', 'P2', 'P3', 'P4']

function priorityOf(marker: MapMarker): Priority {
  return marker.validatedPriority ?? marker.suggestedPriority ?? 'P4'
}

function MapContent({ markers }: { markers: MapMarker[] }) {
  const map = useMapEvents({
    zoomend: () => setZoom(map.getZoom()),
  })
  const [zoom, setZoom] = useState(map.getZoom())
  const clusters = useMemo(
    () => clusterMarkers(markers, zoom),
    [markers, zoom],
  )

  return (
    <>
      {clusters.map((cluster) => {
        if (cluster.items.length === 1) {
          const item = cluster.items[0]
          return (
            <CircleMarker
              key={item.id}
              center={[item.latitude, item.longitude]}
              radius={priorityRadius[priorityOf(item)]}
              pathOptions={{
                color: '#ffffff',
                weight: 2,
                fillColor: statusColors[item.status],
                fillOpacity: 0.92,
              }}
            >
              <Popup>
                <div className="min-w-52 space-y-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-[11px] font-bold text-brand-800">
                      {item.code}
                    </span>
                    <span
                      className="rounded-full px-1.5 py-0.5 text-[9px] font-bold text-white"
                      style={{ backgroundColor: statusColors[item.status] }}
                    >
                      {statusMeta[item.status].label}
                    </span>
                  </div>
                  <p className="text-xs font-semibold text-slate-800">
                    {item.title}
                  </p>
                  <p className="text-[11px] text-slate-500">
                    {item.category.name}
                    {item.department ? ` · ${item.department.name}` : ''}
                  </p>
                  <p className="text-[11px] text-slate-500">
                    {item.address ?? 'Sin dirección registrada'}
                  </p>
                  <div className="flex items-center justify-between pt-1">
                    <span className="text-[10px] text-slate-400">
                      {formatDateTime(item.createdAt)}
                    </span>
                    <Link
                      to={`/admin/incidencias/${item.id}`}
                      className="text-[11px] font-semibold text-brand-600 hover:underline"
                    >
                      Ver detalle
                    </Link>
                  </div>
                </div>
              </Popup>
            </CircleMarker>
          )
        }

        return (
          <CircleMarker
            key={cluster.key}
            center={[cluster.latitude, cluster.longitude]}
            radius={Math.min(26, 12 + Math.log2(cluster.items.length) * 4)}
            pathOptions={{
              color: '#ffffff',
              weight: 2,
              fillColor: '#0b2545',
              fillOpacity: 0.88,
            }}
            eventHandlers={{
              click: () =>
                map.setView(
                  [cluster.latitude, cluster.longitude],
                  Math.min(18, zoom + 2),
                ),
            }}
          >
            <Tooltip
              permanent
              direction="center"
              className="cluster-count"
              opacity={1}
            >
              {cluster.items.length}
            </Tooltip>
            <Popup>
              <div className="w-56 space-y-1.5">
                <p className="text-[11px] font-semibold text-slate-700">
                  {cluster.items.length} incidencias en esta zona
                </p>
                <ul className="max-h-48 space-y-1 overflow-y-auto">
                  {cluster.items.slice(0, 12).map((item) => (
                    <li key={item.id} className="flex items-start gap-1.5">
                      <span
                        className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full"
                        style={{ backgroundColor: statusColors[item.status] }}
                      />
                      <Link
                        to={`/admin/incidencias/${item.id}`}
                        className="text-[11px] leading-4 text-slate-600 hover:text-brand-700 hover:underline"
                      >
                        <span className="font-mono text-[10px] text-slate-400">
                          {item.code}
                        </span>{' '}
                        {item.title}
                      </Link>
                    </li>
                  ))}
                </ul>
                {cluster.items.length > 12 && (
                  <p className="text-[10px] text-slate-400">
                    y {cluster.items.length - 12} más…
                  </p>
                )}
                <button
                  className="text-[11px] font-semibold text-brand-600 hover:underline"
                  onClick={() =>
                    map.setView(
                      [cluster.latitude, cluster.longitude],
                      Math.min(18, zoom + 2),
                    )
                  }
                >
                  Acercar a la zona
                </button>
              </div>
            </Popup>
          </CircleMarker>
        )
      })}
    </>
  )
}

export function MapPage() {
  const [markers, setMarkers] = useState<MapMarker[]>([])
  const [categories, setCategories] = useState<Category[]>([])
  const [departments, setDepartments] = useState<Department[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [filters, setFilters] = useState<{
    status?: IncidentStatus
    priority?: Priority
    categoryId?: string
    departmentId?: string
  }>({})

  useEffect(() => {
    const controller = new AbortController()
    void fetchCategories(controller.signal)
      .then(setCategories)
      .catch(() => undefined)
    void fetchDepartments(controller.signal)
      .then(setDepartments)
      .catch(() => undefined)
    return () => controller.abort()
  }, [])

  useEffect(() => {
    const controller = new AbortController()
    setLoading(true)
    setError(null)
    fetchIncidentMapMarkers(filters, controller.signal)
      .then(setMarkers)
      .catch((cause: unknown) => {
        if (!controller.signal.aborted) setError(getApiErrorMessage(cause))
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false)
      })
    return () => controller.abort()
  }, [filters])

  const countsByStatus = useMemo(() => {
    const counts: Record<IncidentStatus, number> = {      EN_VERIFICACION: 0, EN_ATENCION: 0, SOLUCIONADA: 0, REQUIERE_NUEVA_VERIFICACION: 0, CERRADA: 0, RECHAZADA: 0,
    }
    for (const marker of markers) counts[marker.status] = (counts[marker.status] ?? 0) + 1
    return counts
  }, [markers])

  const activeFilters = Object.values(filters).filter(Boolean).length

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-2">
        <div>
          <h1 className="flex items-center gap-2 text-xl font-bold text-slate-800">
            <Layers className="h-5 w-5 text-brand-700" /> Mapa de incidencias
          </h1>
          <p className="mt-0.5 text-xs text-slate-500">
            Vista geográfica de todas las incidencias registradas · marcadores
            por prioridad, color por estado y agrupación por zona.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="rounded-full border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-medium text-slate-600">
            {markers.length} en el mapa
          </span>
          {statuses.map((status) => (
            <span
              key={status}
              className="flex items-center gap-1 rounded-full border border-slate-200 bg-white px-2 py-1 text-[10px] text-slate-500"
            >
              <span
                className="h-1.5 w-1.5 rounded-full"
                style={{ backgroundColor: statusColors[status] }}
              />
              {statusMeta[status].label} · {countsByStatus[status]}
            </span>
          ))}
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2 rounded-xl border border-slate-200/80 bg-white p-3 shadow-sm">
        <span className="flex items-center gap-1 text-[11px] font-semibold uppercase tracking-wide text-slate-400">
          <SlidersHorizontal className="h-3.5 w-3.5" /> Filtros
        </span>
        <Select
          className="w-40"
          value={filters.status ?? ''}
          onChange={(event) =>
            setFilters((current) => ({
              ...current,
              status: (event.target.value || undefined) as
                | IncidentStatus
                | undefined,
            }))
          }
        >
          <option value="">Todos los estados</option>
          {statuses.map((status) => (
            <option key={status} value={status}>
              {statusMeta[status].label}
            </option>
          ))}
        </Select>
        <Select
          className="w-40"
          value={filters.priority ?? ''}
          onChange={(event) =>
            setFilters((current) => ({
              ...current,
              priority: (event.target.value || undefined) as
                | Priority
                | undefined,
            }))
          }
        >
          <option value="">Todas las prioridades</option>
          {priorities.map((priority) => (
            <option key={priority} value={priority}>
              {priorityMeta[priority].label}
            </option>
          ))}
        </Select>
        <Select
          className="w-48"
          value={filters.categoryId ?? ''}
          onChange={(event) =>
            setFilters((current) => ({
              ...current,
              categoryId: event.target.value || undefined,
            }))
          }
        >
          <option value="">Todas las categorías</option>
          {categories.map((category) => (
            <option key={category.id} value={category.id}>
              {category.name}
            </option>
          ))}
        </Select>
        <Select
          className="w-48"
          value={filters.departmentId ?? ''}
          onChange={(event) =>
            setFilters((current) => ({
              ...current,
              departmentId: event.target.value || undefined,
            }))
          }
        >
          <option value="">Todas las dependencias</option>
          {departments.map((department) => (
            <option key={department.id} value={department.id}>
              {department.name}
            </option>
          ))}
        </Select>
        {activeFilters > 0 && (
          <Button variant="ghost" size="sm" onClick={() => setFilters({})}>
            Limpiar filtros ({activeFilters})
          </Button>
        )}
      </div>

      <div className="relative overflow-hidden rounded-xl border border-slate-200/80 bg-white shadow-sm">
        <MapContainer
          center={ORELLANA_CENTER}
          zoom={13}
          scrollWheelZoom
          className="h-[calc(100vh-22rem)] min-h-[440px] w-full"
        >
          <TileLayer
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
            url="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
          />
          <MapContent markers={markers} />
        </MapContainer>

        <div className="pointer-events-none absolute bottom-4 left-4 z-[500] space-y-1.5 rounded-lg border border-slate-200 bg-white/95 px-3 py-2 shadow">
          <p className="text-[10px] font-semibold uppercase tracking-wide text-slate-400">
            Leyenda
          </p>
          <div className="flex flex-wrap gap-x-3 gap-y-1">
            {statuses.map((status) => (
              <span
                key={status}
                className="flex items-center gap-1 text-[10px] text-slate-600"
              >
                <span
                  className="h-2 w-2 rounded-full"
                  style={{ backgroundColor: statusColors[status] }}
                />
                {statusMeta[status].label}
              </span>
            ))}
          </div>
          <div className="flex items-center gap-2 border-t border-slate-100 pt-1.5">
            {priorities.map((priority) => (
              <span
                key={priority}
                className="flex items-center gap-1 text-[10px] text-slate-500"
              >
                <span
                  className="rounded-full border border-slate-400 bg-slate-200"
                  style={{
                    width: priorityRadius[priority] / 1.6,
                    height: priorityRadius[priority] / 1.6,
                  }}
                />
                {priority}
              </span>
            ))}
            <span className="text-[10px] text-slate-400">
              tamaño = prioridad
            </span>
          </div>
        </div>

        {loading && (
          <div className="absolute inset-0 z-[600] flex items-center justify-center bg-white/60 backdrop-blur-[1px]">
            <Loader2 className="h-6 w-6 animate-spin text-brand-600" />
          </div>
        )}
        {!loading && error && (
          <div className="absolute inset-x-4 top-4 z-[600] rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
            {error}
          </div>
        )}
        {!loading && !error && markers.length === 0 && (
          <div className="pointer-events-none absolute inset-0 z-[600] flex flex-col items-center justify-center gap-2 bg-white/50">
            <MapPinOff className="h-8 w-8 text-slate-300" />
            <p className="text-xs text-slate-500">
              No hay incidencias que coincidan con los filtros.
            </p>
          </div>
        )}
      </div>
      <p className="text-[11px] leading-4 text-slate-400">
        Los marcadores cercanos se agrupan automáticamente y se separan al
        acercar el mapa. Haz clic en un marcador para ver el resumen y abrir el
        detalle de la incidencia.
      </p>
    </div>
  )
}
