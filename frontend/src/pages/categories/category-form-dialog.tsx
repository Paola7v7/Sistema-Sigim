import { useEffect, useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { Loader2 } from 'lucide-react'
import { toast } from 'sonner'
import type { Category } from '../../types'
import {
  createCategory,
  updateCategory,
} from '../../services/catalogs.service'
import { getApiErrorMessage } from '../../services/api-client'
import { Button } from '../../components/ui/button'
import { Dialog } from '../../components/ui/dialog'
import { Input } from '../../components/ui/input'
import { Textarea } from '../../components/ui/textarea'
import { FormField } from '../../components/shared/form-field'

const categorySchema = z.object({
  name: z.string().min(3, 'Mínimo 3 caracteres').max(80),
  description: z.string().max(300).optional(),
  color: z.string().regex(/^#[0-9a-fA-F]{6}$/, 'Color hexadecimal inválido'),
  icon: z.string().max(60).optional(),
})

type CategoryForm = z.infer<typeof categorySchema>

interface CategoryFormDialogProps {
  open: boolean
  onClose: () => void
  category: Category | null
  onSaved: () => void
}

export function CategoryFormDialog({
  open,
  onClose,
  category,
  onSaved,
}: CategoryFormDialogProps) {
  const [submitting, setSubmitting] = useState(false)
  const {
    register,
    handleSubmit,
    reset,
    setValue,
    watch,
    formState: { errors },
  } = useForm<CategoryForm>({
    resolver: zodResolver(categorySchema),
    defaultValues: { name: '', description: '', color: '#1f5290', icon: '' },
  })

  useEffect(() => {
    if (!open) return
    reset(
      category
        ? {
            name: category.name,
            description: '',
            color: category.color,
            icon: '',
          }
        : { name: '', description: '', color: '#1f5290', icon: '' },
    )
  }, [open, category, reset])

  const color = watch('color')

  const onSubmit = async (values: CategoryForm) => {
    setSubmitting(true)
    try {
      if (category) {
        await updateCategory(category.id, values)
        toast.success('Categoría actualizada')
      } else {
        await createCategory(values)
        toast.success('Categoría creada')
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
      title={category ? 'Editar categoría' : 'Nueva categoría'}
      footer={
        <>
          <Button variant="outline" onClick={onClose} disabled={submitting}>
            Cancelar
          </Button>
          <Button onClick={handleSubmit(onSubmit)} disabled={submitting}>
            {submitting && <Loader2 className="animate-spin" />}
            {category ? 'Guardar cambios' : 'Crear categoría'}
          </Button>
        </>
      }
    >
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-3" noValidate>
        <FormField label="Nombre" htmlFor="cat-name" error={errors.name?.message}>
          <Input id="cat-name" {...register('name')} />
        </FormField>
        <FormField label="Descripción" htmlFor="cat-desc" error={errors.description?.message}>
          <Textarea id="cat-desc" rows={2} {...register('description')} />
        </FormField>
        <div className="grid grid-cols-2 gap-3">
          <FormField label="Color" htmlFor="cat-color" error={errors.color?.message}>
            <div className="flex items-center gap-2">
              <input
                type="color"
                aria-label="Selector de color"
                className="h-9 w-10 cursor-pointer rounded-lg border border-slate-300 bg-white p-1"
                value={color}
                onChange={(event) => setValue('color', event.target.value)}
              />
              <Input id="cat-color" {...register('color')} />
            </div>
          </FormField>
          <FormField
            label="Icono"
            htmlFor="cat-icon"
            hint="Nombre Lucide (ej. zap)"
            error={errors.icon?.message}
          >
            <Input id="cat-icon" placeholder="zap" {...register('icon')} />
          </FormField>
        </div>
      </form>
    </Dialog>
  )
}
