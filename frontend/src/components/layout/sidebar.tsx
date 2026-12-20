import { NavLink } from 'react-router-dom'
import {
  BarChart3,
  Building2,
  ClipboardList,
  LayoutDashboard,
  Map,
  MapPinned,
  Settings,
  Tags,
  Users,
  X,
  type LucideIcon,
} from 'lucide-react'
import { institution } from '../../config/institution'
import { cn } from '../../lib/utils'
import { InstitutionalLogo } from '../brand/institutional-logo'

interface NavItem {
  to: string
  label: string
  icon: LucideIcon
  end?: boolean
}

const sections: Array<{ title: string; items: NavItem[] }> = [
  {
    title: 'Operación',
    items: [
      { to: '/admin', label: 'Dashboard', icon: LayoutDashboard, end: true },
      { to: '/admin/incidencias', label: 'Incidencias', icon: ClipboardList },
      { to: '/admin/mapa', label: 'Mapa de incidencias', icon: Map },
    ],
  },
  {
    title: 'Análisis',
    items: [{ to: '/admin/reportes', label: 'Reportes', icon: BarChart3 }],
  },
  {
    title: 'Administración',
    items: [
      { to: '/admin/categorias', label: 'Categorías', icon: Tags },
      { to: '/admin/barrios', label: 'Barrios', icon: MapPinned },
      { to: '/admin/dependencias', label: 'Dependencias', icon: Building2 },
      { to: '/admin/usuarios', label: 'Usuarios', icon: Users },
      { to: '/admin/configuracion', label: 'Configuración', icon: Settings },
    ],
  },
]

interface SidebarProps {
  open: boolean
  onClose: () => void
}

export function Sidebar({ open, onClose }: SidebarProps) {
  return (
    <>
      {open && (
        <div
          className="fixed inset-0 z-30 bg-slate-900/50 backdrop-blur-[2px] lg:hidden"
          onClick={onClose}
          aria-hidden="true"
        />
      )}
      <aside
        className={cn(
          'fixed inset-y-0 left-0 z-40 flex w-64 flex-col bg-brand-900 text-brand-100 transition-transform duration-200 lg:static lg:translate-x-0',
          open ? 'translate-x-0' : '-translate-x-full',
        )}
      >
        <div className="flex items-center gap-3 border-b border-white/10 px-5 py-4">
          <div className="min-w-0 flex-1">
            <InstitutionalLogo className="h-9 max-w-full" />
            <p className="mt-1.5 truncate text-[10px] uppercase tracking-wider text-brand-200">
              {institution.systemName} · Incidencias
            </p>
          </div>
          <button
            className="rounded-md p-1 text-brand-200 hover:bg-white/10 hover:text-white lg:hidden"
            onClick={onClose}
            aria-label="Cerrar menú"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <nav className="flex-1 space-y-5 overflow-y-auto px-3 py-5 scrollbar-thin">
          {sections.map((section) => (
            <div key={section.title}>
              <p className="px-3 pb-1.5 text-[10px] font-semibold uppercase tracking-widest text-brand-300/80">
                {section.title}
              </p>
              <ul className="space-y-0.5">
                {section.items.map((item) => (
                  <li key={item.to}>
                    <NavLink
                      to={item.to}
                      end={item.end}
                      onClick={onClose}
                      className={({ isActive }) =>
                        cn(
                          'group flex items-center gap-3 rounded-lg px-3 py-2 text-[13px] font-medium transition-colors',
                          isActive
                            ? 'bg-white/12 text-white shadow-[inset_3px_0_0_0_var(--color-accent-500)]'
                            : 'text-brand-100/85 hover:bg-white/8 hover:text-white',
                        )
                      }
                    >
                      <item.icon className="h-4 w-4 shrink-0 opacity-90" />
                      <span className="truncate">{item.label}</span>
                    </NavLink>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </nav>

        <div className="border-t border-white/10 p-3">
          <p className="px-3 py-2 text-[10px] leading-4 text-brand-300/70">
            {institution.entityName}
          </p>
        </div>
      </aside>
    </>
  )
}
