import { useEffect, useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { Loader2 } from 'lucide-react'
import { toast } from 'sonner'
import type { Barrio } from '../../types'
import { createBarrio, updateBarrio } from '../../services/barrios.service'
import { getApiErrorMessage } from '../../services/api-client'
import { Button } from '../../components/ui/button'
import { Dialog } from '../../components/ui/dialog'
import { Input } from '../../components/ui/input'
import { FormField } from '../../components/shared/form-field'

const barrioSchema = z.object({
  name: z.string().min(3, 'Mínimo 3 caracteres').max(120),
})

type BarrioForm = z.infer<typeof barrioSchema>

interface BarrioFormDialogProps {
  open: boolean
  onClose: () => void
  barrio: Barrio | null
  onSaved: () => void
}

export function BarrioFormDialog({
  open,
  onClose,
  barrio,
  onSaved,
}: BarrioFormDialogProps) {
  const isEdit = Boolean(barrio)
  const [submitting, setSubmitting] = useState(false)

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<BarrioForm>({
    resolver: zodResolver(barrioSchema),
    defaultValues: { name: '' },
  })

  useEffect(() => {
    if (!open) return
    reset({ name: barrio?.name ?? '' })
  }, [open, barrio, reset])

  const onSubmit = async (values: BarrioForm) => {
    setSubmitting(true)
    try {
      if (barrio) {
        await updateBarrio(barrio.id, values)
        toast.success('Barrio actualizado')
      } else {
        await createBarrio(values)
        toast.success('Barrio creado')
      }
      onSaved()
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
      title={isEdit ? 'Editar barrio' : 'Nuevo barrio'}
      description={
        isEdit
          ? 'Actualice el nombre del barrio.'
          : 'Registre un barrio. Luego asigne su presidente desde Usuarios.'
      }
      footer={
        <>
          <Button variant="outline" onClick={onClose} disabled={submitting}>
            Cancelar
          </Button>
          <Button onClick={handleSubmit(onSubmit)} disabled={submitting}>
            {submitting && <Loader2 className="animate-spin" />}
            {isEdit ? 'Guardar cambios' : 'Crear barrio'}
          </Button>
        </>
      }
    >
      <form onSubmit={handleSubmit(onSubmit)} noValidate>
        <FormField label="Nombre del barrio" htmlFor="name" error={errors.name?.message}>
          <Input id="name" placeholder="Ej. Central" {...register('name')} />
        </FormField>
      </form>
    </Dialog>
  )
}
