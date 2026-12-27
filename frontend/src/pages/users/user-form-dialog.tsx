import { useEffect, useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { Loader2 } from 'lucide-react'
import { toast } from 'sonner'
import type { Barrio, President, Role, UserRow } from '../../types'
import type { DepartmentRow } from '../../services/catalogs.service'
import {
  createUser,
  updateUser,
  type UserInput,
} from '../../services/users.service'
import {} from '../../services/presidents.service'
import { getApiErrorMessage } from '../../services/api-client'
import { Button } from '../../components/ui/button'
import { Dialog } from '../../components/ui/dialog'
import { Input } from '../../components/ui/input'
import { Select } from '../../components/ui/select'
import { FormField } from '../../components/shared/form-field'

const baseSchema = {
  fullName: z.string().min(3, 'Ingrese el nombre completo'),
  email: z.string().email('Correo electrónico inválido'),
  phone: z.string().max(30, 'Máximo 30 caracteres').optional(),
  roleId: z.string().min(1, 'Seleccione un rol'),
  departmentId: z.string().optional(),
  barrioId: z.string().optional(),
  presidentId: z.string().optional(),
}

const createSchema = z.object({
  ...baseSchema,
  password: z.string().min(8, 'Mínimo 8 caracteres'),
})

const editSchema = z.object({
  ...baseSchema,
  password: z
    .string()
    .min(8, 'Mínimo 8 caracteres')
    .optional()
    .or(z.literal('')),
})

type CreateForm = z.infer<typeof createSchema>
type EditForm = z.infer<typeof editSchema>
type UserForm = CreateForm | EditForm

interface UserFormDialogProps {
  open: boolean
  onClose: () => void
  user: UserRow | null
  roles: Role[]
  departments: DepartmentRow[]
  barrios: Barrio[]
  presidents: President[]
  onSaved: () => void
}

export function UserFormDialog({
  open,
  onClose,
  user,
  roles,
  departments,
  barrios,
  presidents,
  onSaved,
}: UserFormDialogProps) {
  const isEdit = Boolean(user)
  const [submitting, setSubmitting] = useState(false)

  const {
    register,
    handleSubmit,
    reset,
    watch,
    formState: { errors },
  } = useForm<UserForm>({
    resolver: zodResolver(isEdit ? editSchema : createSchema),
    defaultValues: {
      fullName: '',
      email: '',
      password: '',
      phone: '',
      roleId: '',
      departmentId: '',
      barrioId: '',
      presidentId: '',
    },
  })

  const selectedRoleId = watch('roleId')
  const isPresidentRole =
    roles.find((role) => role.id === selectedRoleId)?.name ===
    'PRESIDENTE_BARRIO'

  useEffect(() => {
    if (!open) return
    reset(
      user
        ? {
            fullName: user.fullName,
            email: user.email,
            password: '',
            phone: user.phone ?? '',
            roleId: user.role.id,
            departmentId: user.department?.id ?? '',
            barrioId: user.barrio?.id ?? '',
            presidentId: user.president?.id ?? '',
          }
        : {
            fullName: '',
            email: '',
            password: '',
            phone: '',
            roleId: '',
            departmentId: '',
            barrioId: '',
            presidentId: '',
          },
    )
  }, [open, user, reset])

  const onSubmit = async (values: UserForm) => {
    setSubmitting(true)
    try {
      const payload: UserInput = {
        fullName: values.fullName,
        email: values.email,
        phone: values.phone || undefined,
        roleId: values.roleId,
        departmentId: values.departmentId || undefined,
        barrioId: isPresidentRole ? values.barrioId || undefined : undefined,
        presidentId: isPresidentRole ? values.presidentId || undefined : undefined,
        ...(values.password ? { password: values.password } : {}),
      }
      if (user) {
        await updateUser(user.id, payload)
        toast.success('Usuario actualizado')
      } else {
        await createUser(payload)
        toast.success('Usuario creado')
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
      title={isEdit ? 'Editar usuario' : 'Nuevo usuario'}
      description={
        isEdit
          ? 'Actualice los datos del funcionario. Deje la contraseña vacía para conservarla.'
          : 'Registre un funcionario municipal y asígnele rol y dependencia.'
      }
      footer={
        <>
          <Button variant="outline" onClick={onClose} disabled={submitting}>
            Cancelar
          </Button>
          <Button onClick={handleSubmit(onSubmit)} disabled={submitting}>
            {submitting && <Loader2 className="animate-spin" />}
            {isEdit ? 'Guardar cambios' : 'Crear usuario'}
          </Button>
        </>
      }
    >
      <form onSubmit={handleSubmit(onSubmit)} className="grid gap-3 sm:grid-cols-2" noValidate>
        <div className="sm:col-span-2">
          <FormField label="Nombre completo" htmlFor="fullName" error={errors.fullName?.message}>
            <Input id="fullName" placeholder="Nombre del funcionario" {...register('fullName')} />
          </FormField>
        </div>
        <FormField label="Correo electrónico" htmlFor="email" error={errors.email?.message}>
          <Input id="email" type="email" placeholder="usuario@orellana.gob.ec" {...register('email')} />
        </FormField>
        <FormField label="Teléfono" htmlFor="phone" error={errors.phone?.message}>
          <Input id="phone" placeholder="Opcional" {...register('phone')} />
        </FormField>
        <FormField
          label={isEdit ? 'Nueva contraseña' : 'Contraseña'}
          htmlFor="password"
          error={errors.password?.message}
          hint={isEdit ? 'Opcional · mínimo 8 caracteres' : 'Mínimo 8 caracteres'}
        >
          <Input id="password" type="password" autoComplete="new-password" {...register('password')} />
        </FormField>
        <FormField label="Rol" htmlFor="roleId" error={errors.roleId?.message}>
          <Select id="roleId" {...register('roleId')}>
            <option value="">Seleccione…</option>
            {roles.map((role) => (
              <option key={role.id} value={role.id}>
                {role.name}
              </option>
            ))}
          </Select>
        </FormField>
        <div className="sm:col-span-2">
          <FormField label="Dependencia" htmlFor="departmentId" error={errors.departmentId?.message}>
            <Select id="departmentId" {...register('departmentId')}>
              <option value="">Sin dependencia</option>
              {departments.map((department) => (
                <option key={department.id} value={department.id}>
                  {department.name}
                </option>
              ))}
            </Select>
          </FormField>
        </div>
        {isPresidentRole && (
          <>
            <div className="sm:col-span-2">
              <FormField
                label="Barrio a presidir"
                htmlFor="barrioId"
                error={errors.barrioId?.message}
                hint="Un barrio solo puede tener un presidente activo."
              >
                <Select id="barrioId" {...register('barrioId')}>
                  <option value="">Seleccione el barrio…</option>
                  {barrios
                    .filter((barrio) => barrio.active)
                    .map((barrio) => (
                      <option key={barrio.id} value={barrio.id}>
                        {barrio.name}
                        {barrio.president && barrio.president.id !== user?.id
                          ? ` (presidente: ${barrio.president.fullName})`
                          : ''}
                      </option>
                    ))}
                </Select>
              </FormField>
            </div>
            <div className="sm:col-span-2">
              <FormField
                label="Registro de presidente"
                htmlFor="presidentId"
                error={errors.presidentId?.message}
                hint="Vincule este usuario con un registro de presidente barrial existente."
              >
                <Select id="presidentId" {...register('presidentId')}>
                  <option value="">Sin registro de presidente</option>
                  {presidents
                    .filter((p) => p.active)
                    .map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.fullName}
                        {p.email ? ` (${p.email})` : ''}
                      </option>
                    ))}
                </Select>
              </FormField>
            </div>
          </>
        )}
      </form>
    </Dialog>
  )
}
