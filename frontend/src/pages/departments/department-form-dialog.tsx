import { useEffect, useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { Loader2 } from 'lucide-react'
import { toast } from 'sonner'
import type { DepartmentRow } from '../../services/catalogs.service'
import {
  createDepartment,
  updateDepartment,
} from '../../services/catalogs.service'
import { getApiErrorMessage } from '../../services/api-client'
import { Button } from '../../components/ui/button'
import { Dialog } from '../../components/ui/dialog'
import { Input } from '../../components/ui/input'
import { Textarea } from '../../components/ui/textarea'
import { FormField } from '../../components/shared/form-field'

const departmentSchema = z.object({
  name: z.string().min(3, 'Mínimo 3 caracteres').max(120),
  description: z.string().max(300).optional(),
  contactName: z.string().max(120).optional(),
  email: z
    .string()
    .email('Correo inválido')
    .optional()
    .or(z.literal('')),
  phone: z.string().max(30).optional(),
})

type DepartmentForm = z.infer<typeof departmentSchema>

interface DepartmentFormDialogProps {
  open: boolean
  onClose: () => void
  department: DepartmentRow | null
  onSaved: () => void
}

export function DepartmentFormDialog({
  open,
  onClose,
  department,
  onSaved,
}: DepartmentFormDialogProps) {
  const [submitting, setSubmitting] = useState(false)
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<DepartmentForm>({
    resolver: zodResolver(departmentSchema),
    defaultValues: {
      name: '',
      description: '',
      contactName: '',
      email: '',
      phone: '',
    },
  })

  useEffect(() => {
    if (!open) return
    reset(
      department
        ? {
            name: department.name,
            description: '',
            contactName: department.contactName ?? '',
            email: department.email ?? '',
            phone: department.phone ?? '',
          }
        : { name: '', description: '', contactName: '', email: '', phone: '' },
    )
  }, [open, department, reset])

  const onSubmit = async (values: DepartmentForm) => {
    setSubmitting(true)
    try {
      const payload = { ...values, email: values.email || undefined }
      if (department) {
        await updateDepartment(department.id, payload)
        toast.success('Dependencia actualizada')
      } else {
        await createDepartment(payload)
        toast.success('Dependencia creada')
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
      title={department ? 'Editar dependencia' : 'Nueva dependencia'}
      footer={
        <>
          <Button variant="outline" onClick={onClose} disabled={submitting}>
            Cancelar
          </Button>
          <Button onClick={handleSubmit(onSubmit)} disabled={submitting}>
            {submitting && <Loader2 className="animate-spin" />}
            {department ? 'Guardar cambios' : 'Crear dependencia'}
          </Button>
        </>
      }
    >
      <form onSubmit={handleSubmit(onSubmit)} className="grid gap-3 sm:grid-cols-2" noValidate>
        <div className="sm:col-span-2">
          <FormField label="Nombre" htmlFor="dep-name" error={errors.name?.message}>
            <Input id="dep-name" {...register('name')} />
          </FormField>
        </div>
        <div className="sm:col-span-2">
          <FormField label="Descripción" htmlFor="dep-desc" error={errors.description?.message}>
            <Textarea id="dep-desc" rows={2} {...register('description')} />
          </FormField>
        </div>
        <FormField label="Responsable" htmlFor="dep-contact" error={errors.contactName?.message}>
          <Input id="dep-contact" {...register('contactName')} />
        </FormField>
        <FormField label="Teléfono" htmlFor="dep-phone" error={errors.phone?.message}>
          <Input id="dep-phone" {...register('phone')} />
        </FormField>
        <div className="sm:col-span-2">
          <FormField label="Correo" htmlFor="dep-email" error={errors.email?.message}>
            <Input id="dep-email" type="email" {...register('email')} />
          </FormField>
        </div>
      </form>
    </Dialog>
  )
}
