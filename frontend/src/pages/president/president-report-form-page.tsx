import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import {
  Camera,
  CheckCircle2,
  Copy,
  Crosshair,
  ImagePlus,
  Loader2,
  MapPin,
  Megaphone,
  Trash2,
} from 'lucide-react'
import { toast } from 'sonner'
import type { Category, IncidentType } from '../../types'
import {
  fetchCategories,
  fetchIncidentTypes,
} from '../../services/catalogs.service'
import { useApiQuery } from '../../hooks/use-api-query'
import { getApiErrorMessage } from '../../services/api-client'
import {
  reverseGeocode,
  submitPresidentialReport,
  type CitizenReportResult,
} from '../../services/citizen.service'
import { formatDateTime } from '../../lib/format'
import { useAuth } from '../../contexts/auth-context'
import { LocationPicker } from '../../components/incidents/location-picker'
import { Button } from '../../components/ui/button'
import { Input } from '../../components/ui/input'
import { Textarea } from '../../components/ui/textarea'
import { Skeleton } from '../../components/ui/skeleton'
import { FormField } from '../../components/shared/form-field'

const DEFAULT_LATITUDE = -0.4625
const DEFAULT_LONGITUDE = -76.987

const MAX_PHOTOS = 5
const MAX_PHOTO_BYTES = 5 * 1024 * 1024
const ALLOWED_TYPES = ['image/jpeg', 'image/png', 'image/webp']

const urgencyLabels = ['Baja', 'Moderada', 'Media', 'Alta', 'Muy alta']

const reportSchema = z.object({
  categoryId: z.string().min(1, 'Seleccione una categoría'),
  incidentTypeId: z.string().optional(),
  title: z.string().min(3, 'Mínimo 3 caracteres').max(150),
  description: z
    .string()
    .min(10, 'Describa el problema (mínimo 10 caracteres)')
    .max(5000),
  problemType: z.string().max(80).optional(),
  perceivedUrgency: z.number().min(1).max(5),
  address: z.string().max(300).optional(),
  latitude: z.number().min(-90).max(90),
  longitude: z.number().min(-180).max(180),
})

type ReportForm = z.infer<typeof reportSchema>

interface PhotoPreview {
  file: File
  preview: string
}

export function PresidentReportFormPage() {
  const { user } = useAuth()
  const [result, setResult] = useState<CitizenReportResult | null>(null)
  const [photos, setPhotos] = useState<PhotoPreview[]>([])
  const [submitting, setSubmitting] = useState(false)
  const [locating, setLocating] = useState(false)

  const categories = useApiQuery(
    useCallback((signal: AbortSignal) => fetchCategories(signal), []),
    [],
  )

  const [incidentTypes, setIncidentTypes] = useState<IncidentType[]>([])
  const [selectedIncidentTypeId, setSelectedIncidentTypeId] = useState('')
  void selectedIncidentTypeId

  const {
    register,
    handleSubmit,
    setValue,
    watch,
    reset,
    formState: { errors },
  } = useForm<ReportForm>({
    resolver: zodResolver(reportSchema),
    defaultValues: {
      categoryId: '',
      incidentTypeId: '',
      title: '',
      description: '',
      problemType: '',
      perceivedUrgency: 1,
      address: '',
      latitude: DEFAULT_LATITUDE,
      longitude: DEFAULT_LONGITUDE,
    },
  })

  const categoryId = watch('categoryId')

  // Cargar tipos de incidencia cuando cambia la categoría
  useEffect(() => {
    if (!categoryId) {
      setIncidentTypes([])
      setSelectedIncidentTypeId('')
      setValue('incidentTypeId', '')
      return
    }
    void fetchIncidentTypes({ categoryId }, undefined).then((types) => {
      setIncidentTypes(types)
      if (types.length === 0) {
        setSelectedIncidentTypeId('')
        setValue('incidentTypeId', '')
      }
    })
  }, [categoryId, setValue])

  const updateLocation = async (lat: number, lng: number) => {
    setValue('latitude', Number(lat.toFixed(6)))
    setValue('longitude', Number(lng.toFixed(6)))
    try {
      const found = await reverseGeocode(lat, lng)
      if (found) setValue('address', found)
    } catch {
      // La dirección es opcional: si falla la geocodificación se conserva la actual.
    }
  }

  const useCurrentLocation = () => {
    if (!navigator.geolocation) {
      toast.error('Este dispositivo no soporta geolocalización')
      return
    }
    setLocating(true)
    navigator.geolocation.getCurrentPosition(
      (position) => {
        void updateLocation(position.coords.latitude, position.coords.longitude)
        toast.success('Ubicación actual obtenida')
        setLocating(false)
      },
      () => {
        toast.error(
          'No se pudo obtener la ubicación. Puede seleccionarla manualmente en el mapa.',
        )
        setLocating(false)
      },
      { timeout: 10000 },
    )
  }

  const addPhotos = (files: FileList | null) => {
    if (!files) return
    const next: PhotoPreview[] = []
    for (const file of Array.from(files)) {
      if (photos.length + next.length >= MAX_PHOTOS) {
        toast.error(`Máximo ${MAX_PHOTOS} fotografías`)
        break
      }
      if (!ALLOWED_TYPES.includes(file.type)) {
        toast.error(`${file.name}: solo se permiten imágenes JPG, PNG o WebP`)
        continue
      }
      if (file.size > MAX_PHOTO_BYTES) {
        toast.error(`${file.name}: supera el máximo de 5 MB`)
        continue
      }
      next.push({ file, preview: URL.createObjectURL(file) })
    }
    setPhotos((current) => [...current, ...next])
  }

  const removePhoto = (index: number) => {
    setPhotos((current) => {
      URL.revokeObjectURL(current[index].preview)
      return current.filter((_, position) => position !== index)
    })
  }

  const onSubmit = async (values: ReportForm) => {
    setSubmitting(true)
    try {
      const formData = new FormData()
      formData.append('title', values.title)
      formData.append('description', values.description)
      formData.append('categoryId', values.categoryId)
      if (values.incidentTypeId) {
        formData.append('incidentTypeId', values.incidentTypeId)
      }
      formData.append('latitude', String(values.latitude))
      formData.append('longitude', String(values.longitude))
      formData.append('perceivedUrgency', String(values.perceivedUrgency))
      if (values.problemType) formData.append('problemType', values.problemType)
      if (values.address) formData.append('address', values.address)
      photos.forEach((photo) => formData.append('photos', photo.file))

      const created = await submitPresidentialReport(formData)
      photos.forEach((photo) => URL.revokeObjectURL(photo.preview))
      setPhotos([])
      reset()
      setResult(created)
      window.scrollTo({ top: 0, behavior: 'smooth' })
    } catch (error) {
      toast.error(getApiErrorMessage(error))
    } finally {
      setSubmitting(false)
    }
  }

  if (result) {
    return (
      <div className="mx-auto max-w-2xl">
        <div className="rounded-xl border border-emerald-200 bg-white p-8 text-center shadow-sm">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-emerald-50 text-emerald-600">
            <CheckCircle2 className="h-7 w-7" />
          </div>
          <h1 className="mt-4 text-xl font-bold text-slate-800">
            ¡Reporte registrado!
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            El reporte fue enviado al municipio. Guarde el código de
            seguimiento:
          </p>
          <div className="mx-auto mt-4 flex max-w-sm items-center justify-center gap-2 rounded-lg border border-dashed border-brand-300 bg-brand-50 px-4 py-3">
            <span className="font-mono text-lg font-bold tracking-wider text-brand-900">
              {result.trackingCode}
            </span>
            <button
              className="rounded-md p-1.5 text-brand-700 hover:bg-brand-100"
              onClick={() => {
                void navigator.clipboard?.writeText(result.trackingCode)
                toast.success('Código copiado')
              }}
              aria-label="Copiar código"
            >
              <Copy className="h-4 w-4" />
            </button>
          </div>
          <dl className="mx-auto mt-5 grid max-w-sm grid-cols-2 gap-2 text-left text-xs">
            <div className="rounded-lg bg-slate-50 px-3 py-2">
              <dt className="text-[10px] uppercase tracking-wide text-slate-400">
                Fecha de registro
              </dt>
              <dd className="font-medium text-slate-700">
                {formatDateTime(result.createdAt)}
              </dd>
            </div>
            <div className="rounded-lg bg-slate-50 px-3 py-2">
              <dt className="text-[10px] uppercase tracking-wide text-slate-400">
                Código interno
              </dt>
              <dd className="font-mono font-medium text-slate-700">
                {result.incidentCode}
              </dd>
            </div>
          </dl>
          {result.emergencyWarning && (
            <div className="mx-auto mt-4 max-w-sm rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-left text-[11px] leading-5 text-red-700">
              <strong className="font-semibold">Advertencia de seguridad:</strong>{' '}
              {result.emergencyWarning}
            </div>
          )}
          <div className="mt-6 flex flex-wrap justify-center gap-2">
            <Link to="/presidente">
              <Button variant="outline">Volver a mis reportes</Button>
            </Link>
            <Button onClick={() => setResult(null)}>Reportar otra incidencia</Button>
          </div>
        </div>
      </div>
    )
  }

  const activeBarrio = user?.barrio?.name ?? '(sin barrio asignado)'

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="mx-auto max-w-2xl space-y-4" noValidate>
      <div className="text-center">
        <h1 className="text-2xl font-bold text-slate-800">Reportar una incidencia</h1>
        <p className="mt-1 text-sm text-slate-500">
          Reporte como presidente del barrio{' '}
          <span className="font-semibold text-brand-800">{activeBarrio}</span>
          .
        </p>
      </div>

      <Section letter="A" title="Categoría de incidencia" icon={Megaphone}>
        {categories.loading ? (
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
            {Array.from({ length: 6 }).map((_, index) => (
              <Skeleton key={index} className="h-14 w-full" />
            ))}
          </div>
        ) : categories.error ? (
          <p className="text-xs text-red-600">
            No se pudieron cargar las categorías: {categories.error}
          </p>
        ) : (
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
            {(categories.data ?? [])
              .filter((category: Category) => category.active)
              .map((category) => (
                <button
                  key={category.id}
                  type="button"
                  onClick={() =>
                    setValue('categoryId', category.id, { shouldValidate: true })
                  }
                  className={`flex items-center gap-2 rounded-lg border px-3 py-2.5 text-left text-xs font-medium transition-all ${
                    categoryId === category.id
                      ? 'border-brand-600 bg-brand-50 text-brand-900 ring-1 ring-brand-600'
                      : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300 hover:bg-slate-50'
                  }`}
                >
                  <span
                    className="h-2.5 w-2.5 shrink-0 rounded-full"
                    style={{ backgroundColor: category.color }}
                  />
                  <span className="truncate">{category.name}</span>
                </button>
              ))}
          </div>
        )}
        {errors.categoryId && (
          <p className="text-[11px] text-red-600">{errors.categoryId.message}</p>
        )}
      </Section>

      {/* Selector de tipo de incidencia (subcategoría) */}
      {categoryId && (
        <Section letter="A1" title="Tipo de incidencia" icon={Megaphone}>
          {incidentTypes.length === 0 && categoryId ? (
            <p className="text-xs text-slate-500">
              No hay tipos de incidencia definidos para esta categoría.
            </p>
          ) : (
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
              {incidentTypes.map((type) => (
                <button
                  key={type.id}
                  type="button"
                  onClick={() => {
                    setSelectedIncidentTypeId(type.id)
                    setValue('incidentTypeId', type.id, { shouldValidate: true })
                  }}
                  className={`flex items-center gap-2 rounded-lg border px-3 py-2.5 text-left text-xs font-medium transition-all ${
                    selectedIncidentTypeId === type.id
                      ? 'border-brand-600 bg-brand-50 text-brand-900 ring-1 ring-brand-600'
                      : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300 hover:bg-slate-50'
                  }`}
                >
                  <span className="truncate">{type.name}</span>
                </button>
              ))}
            </div>
          )}
        </Section>
      )}

      <Section letter="B" title="Descripción del problema" icon={Megaphone}>
        <div className="space-y-3">
          <FormField label="Título de la incidencia" htmlFor="title" error={errors.title?.message}>
            <Input id="title" placeholder="Ej. Señal de tránsito dañada en la Av. Amazonas" {...register('title')} />
          </FormField>
          <FormField label="Descripción detallada" htmlFor="description" error={errors.description?.message}>
            <Textarea
              id="description"
              rows={4}
              placeholder="¿Qué ocurre?, ¿desde cuándo?, ¿a quién afecta?"
              {...register('description')}
            />
          </FormField>
          <FormField label="Tipo de problema (opcional)" htmlFor="problemType" error={errors.problemType?.message}>
            <Input id="problemType" placeholder="Ej. fuga, bache, señal caída, basura acumulada" {...register('problemType')} />
          </FormField>
          <div>
            <p className="mb-1 text-xs font-medium text-slate-600">
              Nivel de urgencia percibido
            </p>
            <div className="flex flex-wrap gap-1.5">
              {urgencyLabels.map((label, index) => {
                const value = index + 1
                const urgency = watch('perceivedUrgency')
                return (
                  <button
                    key={label}
                    type="button"
                    onClick={() => setValue('perceivedUrgency', value)}
                    className={`rounded-full border px-3 py-1 text-[11px] font-medium transition-colors ${
                      urgency === value
                        ? 'border-brand-700 bg-brand-800 text-white'
                        : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                    }`}
                  >
                    {label}
                  </button>
                )
              })}
            </div>
          </div>
        </div>
      </Section>

      <Section letter="C" title="Ubicación geográfica" icon={MapPin}>
        <div className="space-y-2">
          <div className="flex items-center justify-between gap-2">
            <p className="text-[11px] text-slate-500">
              Toca el mapa para ajustar el marcador o usa tu ubicación actual.
            </p>
            <Button type="button" variant="outline" size="sm" onClick={useCurrentLocation} disabled={locating}>
              {locating ? <Loader2 className="animate-spin" /> : <Crosshair />} Mi ubicación
            </Button>
          </div>
          <LocationPicker
            latitude={watch('latitude')}
            longitude={watch('longitude')}
            onChange={(lat, lng) => void updateLocation(lat, lng)}
          />
          <FormField
            label="Dirección aproximada (opcional)"
            htmlFor="address"
            hint={`Coordenadas: ${watch('latitude').toFixed(5)}, ${watch('longitude').toFixed(5)} · La dirección se completa automáticamente al mover el marcador`}
            error={errors.address?.message}
          >
            <Input id="address" placeholder="Se completa automáticamente" {...register('address')} />
          </FormField>
        </div>
      </Section>

      <Section letter="D" title="Evidencias fotográficas" icon={Camera}>
        <div className="space-y-2">
          <div className="flex flex-wrap gap-2">
            <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-600 hover:bg-slate-50">
              <Camera className="h-3.5 w-3.5" /> Tomar foto
              <input
                type="file"
                accept="image/*"
                capture="environment"
                className="hidden"
                onChange={(event) => {
                  addPhotos(event.target.files)
                  event.target.value = ''
                }}
              />
            </label>
            <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-600 hover:bg-slate-50">
              <ImagePlus className="h-3.5 w-3.5" /> Desde galería
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp"
                multiple
                className="hidden"
                onChange={(event) => {
                  addPhotos(event.target.files)
                  event.target.value = ''
                }}
              />
            </label>
          </div>
          <p className="text-[11px] text-slate-400">
            Máximo {MAX_PHOTOS} imágenes · JPG, PNG o WebP · hasta 5 MB cada una
          </p>
          {photos.length > 0 && (
            <div className="grid grid-cols-3 gap-2 sm:grid-cols-5">
              {photos.map((photo, index) => (
                <div key={photo.preview} className="group relative overflow-hidden rounded-lg border border-slate-200">
                  <img src={photo.preview} alt={`Evidencia ${index + 1}`} className="h-20 w-full object-cover" />
                  <button
                    type="button"
                    onClick={() => removePhoto(index)}
                    className="absolute right-1 top-1 rounded-md bg-slate-900/70 p-1 text-white opacity-90 hover:bg-red-600"
                    aria-label="Quitar foto"
                  >
                    <Trash2 className="h-3 w-3" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </Section>

      <div className="flex flex-col items-center gap-2 pb-6">
        <Button type="submit" size="lg" className="w-full max-w-sm" disabled={submitting}>
          {submitting && <Loader2 className="animate-spin" />}
          Enviar reporte
        </Button>
        <p className="max-w-sm text-center text-[11px] leading-4 text-slate-400">
          El reporte queda registrado a nombre del presidente del barrio y se
          procesa para atender la incidencia reportada.
        </p>
      </div>
    </form>
  )
}

function Section({
  letter,
  title,
  icon: Icon,
  children,
}: {
  letter: string
  title: string
  icon: typeof Megaphone
  children: React.ReactNode
}) {
  return (
    <section className="rounded-xl border border-slate-200/80 bg-white p-5 shadow-sm">
      <div className="mb-3 flex items-center gap-2.5">
        <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-brand-900 text-[11px] font-bold text-white">
          {letter}
        </span>
        <h2 className="flex items-center gap-1.5 text-sm font-semibold text-slate-800">
          <Icon className="h-4 w-4 text-brand-600" /> {title}
        </h2>
      </div>
      {children}
    </section>
  )
}
