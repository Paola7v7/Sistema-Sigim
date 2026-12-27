import { Link } from 'react-router-dom'
import { Compass } from 'lucide-react'
import { useAuth } from '../contexts/auth-context'

const ROLE_HOME: Record<string, string> = {
  PRESIDENTE_BARRIO: '/presidente',
  ENCARGADO: '/admin',
  TECNICO: '/tecnico',
  ADMIN: '/admin',
}

export function NotFoundPage() {
  const { user } = useAuth()
  const home = (user?.role && ROLE_HOME[user.role]) || '/admin'

  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-3 bg-canvas px-6 text-center">
      <Compass className="h-10 w-10 text-brand-600" />
      <h1 className="text-2xl font-bold text-slate-800">Página no encontrada</h1>
      <p className="max-w-md text-sm text-slate-500">
        La dirección que intentó abrir no existe en el sistema.
      </p>
      <Link
        to={home}
        className="mt-2 rounded-lg bg-brand-800 px-4 py-2 text-sm font-medium text-white hover:bg-brand-700"
      >
        Ir al dashboard
      </Link>
    </div>
  )
}
