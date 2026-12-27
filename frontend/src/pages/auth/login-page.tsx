import { useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import {
  AlertCircle,
  Eye,
  EyeOff,
  ListChecks,
  Loader2,
  Lock,
  Mail,
  Map,
  Megaphone,
  ShieldCheck,
} from 'lucide-react'
import { useAuth } from '../../contexts/auth-context'
import { authStorage } from '../../lib/auth-storage'
import { getApiErrorMessage } from '../../services/api-client'
import { institution } from '../../config/institution'
import { InstitutionalLogo } from '../../components/brand/institutional-logo'
import { SigimMark } from '../../components/brand/sigim-mark'
import { Button } from '../../components/ui/button'
import { Input } from '../../components/ui/input'
import { Label } from '../../components/ui/label'

const loginSchema = z.object({
  email: z.string().email('Ingrese un correo electrónico válido'),
  password: z.string().min(6, 'La contraseña es obligatoria'),
})

type LoginForm = z.infer<typeof loginSchema>

const highlights = [
  { icon: Megaphone, text: 'Reportes de incidencias por barrio' },
  { icon: ListChecks, text: 'Clasificación y priorización automática' },
  { icon: Map, text: 'Seguimiento hasta la resolución' },
]

export function LoginPage() {
  const { login } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const [serverError, setServerError] = useState<string | null>(null)
  const [showPassword, setShowPassword] = useState(false)

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginForm>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: '', password: '' },
  })

  const onSubmit = async (values: LoginForm) => {
    setServerError(null)
    try {
      await login(values.email, values.password)
      const from = (location.state as { from?: string } | null)?.from
      const stored = authStorage.getUser()
      const role = stored?.role
      const home = role === 'PRESIDENTE_BARRIO'
        ? '/presidente'
        : role === 'TECNICO'
          ? '/tecnico'
          : '/admin'
      navigate(from && from.startsWith(home) ? from : home, {
        replace: true,
      })
    } catch (error) {
      setServerError(getApiErrorMessage(error))
    }
  }

  return (
    <div className="flex min-h-screen bg-canvas">
      {/* Panel institucional */}
      <div className="relative hidden w-1/2 overflow-hidden bg-brand-900 text-white lg:block">
        <div aria-hidden className="pointer-events-none absolute inset-0">
          <div className="absolute -right-28 -top-28 h-96 w-96 rounded-full border border-white/10" />
          <div className="absolute -right-12 -top-12 h-64 w-64 rounded-full border border-white/10" />
          <div className="absolute -bottom-40 -left-24 h-[28rem] w-[28rem] rounded-full bg-brand-800/70 blur-3xl" />
          <div className="absolute inset-0 bg-[linear-gradient(135deg,transparent_0%,rgba(255,255,255,0.05)_100%)]" />
        </div>

        <div className="relative flex h-full flex-col justify-between p-10 pb-4 xl:p-14 xl:pb-6">
          <header className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-accent-500 text-brand-950 shadow-lg shadow-black/25">
              <SigimMark className="h-6 w-6" />
            </div>
            <div className="leading-tight">
              <p className="text-base font-bold tracking-wide">
                {institution.systemName}
              </p>
              <p className="text-[11px] uppercase tracking-widest text-brand-200">
                {institution.entityShortName}
              </p>
            </div>
          </header>

          <div className="max-w-md">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/5 px-3 py-1 text-[11px] font-medium uppercase tracking-wider text-brand-100">
              <ShieldCheck className="h-3.5 w-3.5 text-accent-400" />
              Plataforma institucional
            </span>
            <h1 className="mt-5 text-3xl font-bold leading-tight xl:text-4xl">
              {institution.systemFullName}
            </h1>
            <p className="mt-4 text-sm leading-6 text-brand-100/80">
              Reporta, clasifica, prioriza y da seguimiento a las incidencias de
              la ciudad hasta su resolución.
            </p>
            <ul className="mt-8 space-y-3">
              {highlights.map((item) => (
                <li
                  key={item.text}
                  className="flex items-center gap-3 text-sm text-brand-100/90"
                >
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-white/8 text-accent-400">
                    <item.icon className="h-4 w-4" />
                  </span>
                  {item.text}
                </li>
              ))}
            </ul>
          </div>

          <footer className="flex items-center gap-3 text-[11px] leading-5 text-brand-300">
            <InstitutionalLogo className="h-7 max-w-[130px]" />
            <p>
              {institution.entityName}
              <br />
              {institution.city}, {institution.province} · {institution.country}
            </p>
          </footer>
        </div>
      </div>

      {/* Formulario */}
      <div className="flex w-full items-center justify-center px-4 py-10 lg:w-1/2">
        <div className="w-full max-w-sm">
          <div className="mb-8 flex items-center gap-3 lg:hidden">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-brand-900 text-accent-400">
              <SigimMark className="h-5 w-5" />
            </div>
            <p className="text-sm font-bold text-brand-900">
              {institution.systemName}
            </p>
          </div>

          <div className="mb-8">
            <h2 className="text-2xl font-bold text-slate-800">Iniciar sesión</h2>
            <p className="mt-1 text-sm text-slate-500">
              Acceso a {institution.systemName} para funcionarios municipales y
              presidentes de barrio.
            </p>
          </div>

          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
            <div className="space-y-1.5">
              <Label htmlFor="email">Correo electrónico</Label>
              <div className="relative">
                <Mail className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <Input
                  id="email"
                  type="email"
                  autoComplete="email"
                  placeholder="usuario@orellana.gob.ec"
                  className="pl-9"
                  {...register('email')}
                />
              </div>
              {errors.email && (
                <p className="text-[11px] text-red-600">{errors.email.message}</p>
              )}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="password">Contraseña</Label>
              <div className="relative">
                <Lock className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <Input
                  id="password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  placeholder="••••••••"
                  className="pl-9 pr-9"
                  {...register('password')}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((visible) => !visible)}
                  className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-1 text-slate-400 hover:text-slate-600"
                  aria-label={showPassword ? 'Ocultar contraseña' : 'Mostrar contraseña'}
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
              {errors.password && (
                <p className="text-[11px] text-red-600">
                  {errors.password.message}
                </p>
              )}
            </div>

            {serverError && (
              <div
                role="alert"
                className="flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700"
              >
                <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                <span>{serverError}</span>
              </div>
            )}

            <Button type="submit" className="w-full" disabled={isSubmitting}>
              {isSubmitting && <Loader2 className="animate-spin" />}
              Ingresar al sistema
            </Button>
          </form>

          <div className="mt-8 border-t border-slate-200 pt-5">
            <p className="text-center text-[11px] leading-4 text-slate-400">
              Los reportes de incidencias los registran los presidentes de
              barrio desde su portal. El acceso es personal e institucional.
            </p>
          </div>
        </div>
      </div>
    </div>
  )
}
