import { useEffect, useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { Crosshair, Loader2 } from 'lucide-react'
import { toast } from 'sonner'
import type { Category, IncidentDetail, IncidentType } from '../../types'
import {
  createIncident,
  updateIncident,
} from '../../services/incidents.service'
import { fetchIncidentTypes } from '../../services/catalogs.service'
import { getApiErrorMessage } from '../../services/api-client'
import { Button } from '../../components/ui/button'
import { Dialog } from '../../components/ui/dialog'
import { Input } from '../../components/ui/input'
import { Select } from '../../components/ui/select'
import { Textarea } from '../../components/ui/textarea'
import { FormField } from '../../components/shared/form-field'
import { LocationPicker } from '../../components/incidents/location-picker'

const DEFAULT_LATITUDE = -0.4625
const DEFAULT_LONGITUDE = -76.987

const incidentSchema = z.object({
  title: z.string().min(3, 'Mínimo 3 caracteres').max(150),
  description: z.string().min(10, 'Describa el problema (mínimo 10 caracteres)').max(5000),
  categoryId: z.string().min(1, 'Seleccione una categoría'),
  incidentTypeId: z.string().optional(),
  address: z.string().max(300).optional(),
  latitude: z.number().min(-90).max(90),
  longitude: z.number().min(-180).max(180),
})

type IncidentForm = z.infer<typeof incidentSchema>

interface IncidentFormDialogProps {
  open: boolean
  onClose: () => void
  incident?: IncidentDetail | null
  categories: Category[]
  onSaved: (id?: string) => void
}

export function IncidentFormDialog({
  open,
  onClose,
  incident,
  categories,
  onSaved,
}: IncidentFormDialogProps) {
  const isEdit = Boolean(incident)
  const [submitting, setSubmitting] = useState(false)
  const [incidentTypes, setIncidentTypes] = useState<IncidentType[]>([])
  const [selectedIncidentTypeId, setSelectedIncidentTypeId] = useState('')
  void selectedIncidentTypeId

  const {
    register,
    handleSubmit,
    reset,
    setValue,
    watch,
    formState: { errors },
  } = useForm<IncidentForm>({
    resolver: zodResolver(incidentSchema),
    defaultValues: {
      title: '',
      description: '',
      categoryId: '',
      incidentTypeId: '',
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

  useEffect(() => {
    if (!open) return
    reset(
      incident
        ? {
            title: incident.title,
            description: incident.description,
            categoryId: incident.category.id,
            incidentTypeId: incident.incidentType?.id ?? '',
            address: incident.address ?? '',
            latitude: incident.latitude,
            longitude: incident.longitude,
          }
        : {
            title: '',
            description: '',
            categoryId: '',
            incidentTypeId: '',
            address: '',
            latitude: DEFAULT_LATITUDE,
            longitude: DEFAULT_LONGITUDE,
          },
    )
  }, [open, incident, reset])

  const latitude = watch('latitude')
  const longitude = watch('longitude')

  const useCurrentLocation = () => {
    if (!navigator.geolocation) {
      toast.error('Este dispositivo no soporta geolocalización')
      return
    }
    navigator.geolocation.getCurrentPosition(
      (position) => {
        setValue('latitude', Number(position.coords.latitude.toFixed(6)))
        setValue('longitude', Number(position.coords.longitude.toFixed(6)))
        toast.success('Ubicación actual aplicada')
      },
      () => toast.error('No se pudo obtener la ubicación. Selecciónela en el mapa.'),
    )
  }

  const onSubmit = async (values: IncidentForm) => {
    setSubmitting(true)
    try {
      if (incident) {
        await updateIncident(incident.id, values)
        toast.success('Incidencia actualizada')
        onSaved(incident.id)
      } else {
        const created = await createIncident(values)
        toast.success(`Incidencia ${created.code} registrada`)
        onSaved(created.id)
      }
      onClose()
    } catch (error) {
      toast.error(getApiErrorMessage(error))
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <Dialog
      open={open}
      onClose={onClose}
      className="max-w-2xl"
      title={isEdit ? 'Editar incidencia' : 'Nueva incidencia'}
      description="Registro de una incidencia por parte de un funcionario municipal."
      footer={
        <>
          <Button variant="outline" onClick={onClose} disabled={submitting}>
            Cancelar
          </Button>
          <Button onClick={handleSubmit(onSubmit)} disabled={submitting}>
            {submitting && <Loader2 className="animate-spin" />}
            {isEdit ? 'Guardar cambios' : 'Registrar incidencia'}
          </Button>
        </>
      }
    >
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-3" noValidate>
        <FormField label="Título" htmlFor="inc-title" error={errors.title?.message}>
          <Input id="inc-title" {...register('title')} />
        </FormField>
        <FormField label="Descripción" htmlFor="inc-desc" error={errors.description?.message}>
          <Textarea id="inc-desc" rows={3} {...register('description')} />
        </FormField>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <FormField label="Categoría" htmlFor="inc-cat" error={errors.categoryId?.message}>
            <Select id="inc-cat" {...register('categoryId')}>
              <option value="">Seleccione…</option>
              {categories.map((category) => (
                <option key={category.id} value={category.id}>
                  {category.name}
                </option>
              ))}
            </Select>
          </FormField>
          <FormField label="Dirección (opcional)" htmlFor="inc-address" error={errors.address?.message}>
            <Input id="inc-address" placeholder="Calle, sector…" {...register('address')} />
          </FormField>
        </div>

        {/* Selector de tipo de incidencia */}
        {categoryId && (
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <FormField label="Tipo de incidencia" htmlFor="inc-type" error={errors.incidentTypeId?.message}>
              <Select id="inc-type" {...register('incidentTypeId')}>
                <option value="">Seleccione un tipo…</option>
                {incidentTypes.map((type) => (
                  <option key={type.id} value={type.id}>
                    {type.name}
                  </option>
                ))}
              </Select>
              {incidentTypes.length === 0 && (
                <p className="text-[11px] text-slate-500 mt-1">
                  No hay tipos definidos para esta categoría.
                </p>
              )}
            </FormField>
          </div>
        )}

        <div className="space-y-1.5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-600">
              Ubicación en el mapa
            </span>
            <Button type="button" variant="outline" size="sm" onClick={useCurrentLocation}>
              <Crosshair /> Usar mi ubicación
            </Button>
          </div>
          <LocationPicker
            latitude={latitude}
            longitude={longitude}
            onChange={(lat, lng) => {
              setValue('latitude', Number(lat.toFixed(6)))
              setValue('longitude', Number(lng.toFixed(6)))
            }}
          />
          <p className="text-[11px] text-slate-400">
            Haga clic en el mapa para ajustar el marcador · Lat {latitude.toFixed(5)},{' '}
            Lng {longitude.toFixed(5)}
          </p>
        </div>
      </form>
    </Dialog>
  )
}
