import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom'
import { ClipboardList, LogOut, PlusCircle } from 'lucide-react'
import { useAuth } from '../contexts/auth-context'
import { institution } from '../config/institution'
import { cn } from '../lib/utils'
import { InstitutionalLogo } from '../components/brand/institutional-logo'
import { Button } from '../components/ui/button'

const navItems = [
  { to: '/presidente', label: 'Mis reportes', icon: ClipboardList, end: true },
  { to: '/presidente/reportar', label: 'Nuevo reporte', icon: PlusCircle },
]

export function PresidentLayout() {
  const { user, logout } = useAuth()
  const navigate = useNavigate()

  return (
    <div className="flex min-h-screen flex-col bg-canvas">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex h-16 w-full max-w-6xl items-center gap-3 px-4 sm:px-6">
          <Link to="/presidente" className="flex items-center gap-3">
            <InstitutionalLogo onLight className="h-7" />
            <div className="leading-tight">
              <p className="text-sm font-bold text-brand-900">
                {institution.systemName}
              </p>
              <p className="hidden text-[11px] text-slate-500 sm:block">
                Portal del presidente de barrio
              </p>
            </div>
          </Link>
          <nav className="ml-auto flex items-center gap-1">
            {navItems.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                className={({ isActive }) =>
                  cn(
                    'flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium transition-colors',
                    isActive
                      ? 'bg-brand-50 text-brand-800'
                      : 'text-slate-600 hover:bg-slate-100',
                  )
                }
              >
                <item.icon className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">{item.label}</span>
              </NavLink>
            ))}
          </nav>
          <div className="ml-2 flex items-center gap-2 border-l border-slate-200 pl-3">
            <div className="hidden text-right leading-tight sm:block">
              <p className="text-xs font-semibold text-slate-700">
                {user?.fullName}
              </p>
              <p className="text-[10px] text-slate-500">
                {user?.barrio ? `Barrio ${user.barrio.name}` : 'Sin barrio asignado'}
              </p>
            </div>
            <Button
              variant="ghost"
              size="icon"
              className="h-8 w-8 text-slate-500"
              aria-label="Cerrar sesión"
              onClick={() => {
                logout()
                navigate('/login')
              }}
            >
              <LogOut />
            </Button>
          </div>
        </div>
      </header>
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 sm:px-6">
        <Outlet />
      </main>
      <footer className="border-t border-slate-200 bg-white py-4 text-center text-[11px] text-slate-400">
        {institution.entityName} · {institution.city}, {institution.province} ·{' '}
        {institution.country}
      </footer>
    </div>
  )
}
