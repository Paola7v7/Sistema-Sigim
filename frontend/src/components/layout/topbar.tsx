import { useCallback, useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  AlertTriangle,
  ArrowRightLeft,
  Bell,
  CheckCheck,
  ChevronDown,
  CircleCheck,
  ClipboardCheck,
  ClipboardList,
  LogOut,
  Menu,
  RefreshCw,
  UserPlus,
  type LucideIcon,
} from 'lucide-react'
import { formatDistanceToNow } from 'date-fns'
import { es } from 'date-fns/locale'
import { cn } from '../../lib/utils'
import { useAuth } from '../../contexts/auth-context'
import {
  fetchNotifications,
  markAllNotificationsRead,
  markNotificationRead,
} from '../../services/notifications.service'
import type { AppNotification, NotificationType } from '../../types'

interface TopbarProps {
  onOpenMenu: () => void
}

function initials(fullName: string): string {
  return fullName
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join('')
}

function relativeTime(iso: string): string {
  const date = new Date(iso)
  return Number.isNaN(date.getTime())
    ? ''
    : formatDistanceToNow(date, { addSuffix: true, locale: es })
}

const notificationIcon: Record<NotificationType, LucideIcon> = {
  NUEVO_REPORTE_CIUDADANO: ClipboardList,
  INCIDENCIA_CRITICA: AlertTriangle,
  PENDIENTE_VALIDACION: ClipboardCheck,
  PRIORIDAD_MODIFICADA: RefreshCw,
  NUEVA_ASIGNACION: UserPlus,
  CAMBIO_ESTADO: ArrowRightLeft,
  INCIDENCIA_ATENDIDA: CircleCheck,
  VERIFICACION_ENVIADA: ClipboardCheck,
  VERIFICACION_APROBADA: CircleCheck,
  VERIFICACION_RECHAZADA: AlertTriangle,
  NUEVA_VERIFICACION_SOLICITADA: RefreshCw,
  INCIDENCIA_CERRADA: CheckCheck,
}

export function Topbar({ onOpenMenu }: TopbarProps) {
  const { user, logout } = useAuth()
  const navigate = useNavigate()
  const [profileOpen, setProfileOpen] = useState(false)
  const [notificationsOpen, setNotificationsOpen] = useState(false)
  const [notifications, setNotifications] = useState<AppNotification[]>([])
  const [unreadCount, setUnreadCount] = useState(0)
  const containerRef = useRef<HTMLDivElement>(null)

  const loadNotifications = useCallback(async () => {
    try {
      const result = await fetchNotifications({ pageSize: 8 })
      setNotifications(result.data)
      setUnreadCount(result.meta.unreadCount)
    } catch {
      // La campana es auxiliar: un fallo de red no debe romper la sesión.
    }
  }, [])

  useEffect(() => {
    void loadNotifications()
    const timer = setInterval(() => void loadNotifications(), 60_000)
    return () => clearInterval(timer)
  }, [loadNotifications])

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target as Node)
      ) {
        setProfileOpen(false)
        setNotificationsOpen(false)
      }
    }
    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

  async function openNotification(notification: AppNotification) {
    if (!notification.readAt) {
      try {
        await markNotificationRead(notification.id)
        setNotifications((current) =>
          current.map((item) =>
            item.id === notification.id
              ? { ...item, readAt: new Date().toISOString() }
              : item,
          ),
        )
        setUnreadCount((count) => Math.max(0, count - 1))
      } catch {
        // Se mantiene la notificación como no leída si el servidor falla.
      }
    }
    setNotificationsOpen(false)
    if (notification.incidentId) {
      const role = user?.role || ''
      const base = role === 'TECNICO' ? '/tecnico' : '/admin'
      navigate(`${base}/incidencias/${notification.incidentId}`)
    }
  }

  async function markAllRead() {
    try {
      await markAllNotificationsRead()
      const now = new Date().toISOString()
      setNotifications((current) =>
        current.map((item) => ({ ...item, readAt: item.readAt ?? now })),
      )
      setUnreadCount(0)
    } catch {
      // Silencioso: el usuario puede reintentar.
    }
  }

  return (
    <header className="sticky top-0 z-20 flex h-14 items-center gap-3 border-b border-slate-200 bg-white/95 px-4 backdrop-blur sm:px-6">
      <button
        className="rounded-md p-2 text-slate-500 hover:bg-slate-100 hover:text-slate-800 lg:hidden"
        onClick={onOpenMenu}
        aria-label="Abrir menú"
      >
        <Menu className="h-5 w-5" />
      </button>

      <div className="hidden flex-col leading-tight sm:flex">
        <span className="text-[13px] font-semibold text-slate-800">
          Panel administrativo municipal
        </span>
        <span className="text-[11px] text-slate-500">
          Gestión integral de incidencias ciudadanas
        </span>
      </div>

      <div ref={containerRef} className="ml-auto flex items-center gap-1.5">
        <div className="relative">
          <button
            className={cn(
              'relative rounded-full p-2 text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-800',
              notificationsOpen && 'bg-slate-100 text-slate-800',
            )}
            onClick={() => {
              if (!notificationsOpen) void loadNotifications()
              setNotificationsOpen((open) => !open)
              setProfileOpen(false)
            }}
            aria-label={`Notificaciones${unreadCount > 0 ? ` (${unreadCount} sin leer)` : ''}`}
          >
            <Bell className="h-[18px] w-[18px]" />
            {unreadCount > 0 && (
              <span className="absolute -right-0.5 -top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full border-2 border-white bg-red-500 px-0.5 text-[9px] font-bold leading-none text-white">
                {unreadCount > 9 ? '9+' : unreadCount}
              </span>
            )}
          </button>
          {notificationsOpen && (
            <div className="absolute right-0 mt-2 w-96 max-w-[calc(100vw-2rem)] overflow-hidden rounded-xl border border-slate-200 bg-white shadow-lg">
              <div className="flex items-center justify-between border-b border-slate-100 px-4 py-2.5">
                <p className="text-sm font-semibold text-slate-800">
                  Notificaciones
                  {unreadCount > 0 && (
                    <span className="ml-1.5 rounded-full bg-red-100 px-1.5 py-0.5 text-[10px] font-bold text-red-700">
                      {unreadCount}
                    </span>
                  )}
                </p>
                <button
                  className="flex items-center gap-1 rounded-md px-1.5 py-1 text-[11px] font-medium text-brand-700 hover:bg-brand-50 disabled:opacity-40"
                  onClick={() => void markAllRead()}
                  disabled={unreadCount === 0}
                >
                  <CheckCheck className="h-3.5 w-3.5" /> Marcar todas
                </button>
              </div>
              <div className="max-h-80 overflow-y-auto">
                {notifications.length === 0 ? (
                  <p className="px-4 py-8 text-center text-xs text-slate-400">
                    No hay notificaciones por ahora.
                  </p>
                ) : (
                  <ul className="divide-y divide-slate-100">
                    {notifications.map((notification) => {
                      const Icon = notificationIcon[notification.type]
                      return (
                        <li key={notification.id}>
                          <button
                            className={cn(
                              'flex w-full gap-2.5 px-4 py-2.5 text-left transition-colors hover:bg-slate-50',
                              !notification.readAt && 'bg-brand-50/40',
                            )}
                            onClick={() => void openNotification(notification)}
                          >
                            <span
                              className={cn(
                                'mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full',
                                notification.type === 'INCIDENCIA_CRITICA'
                                  ? 'bg-red-100 text-red-600'
                                  : notification.type === 'INCIDENCIA_ATENDIDA'
                                    ? 'bg-emerald-100 text-emerald-600'
                                    : 'bg-brand-100 text-brand-700',
                              )}
                            >
                              <Icon className="h-3.5 w-3.5" />
                            </span>
                            <span className="min-w-0 flex-1">
                              <span className="flex items-center gap-1.5">
                                <span
                                  className={cn(
                                    'truncate text-xs',
                                    notification.readAt
                                      ? 'font-medium text-slate-600'
                                      : 'font-semibold text-slate-800',
                                  )}
                                >
                                  {notification.title}
                                </span>
                                {!notification.readAt && (
                                  <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-brand-500" />
                                )}
                              </span>
                              <span className="mt-0.5 line-clamp-2 block text-[11px] leading-4 text-slate-500">
                                {notification.message}
                              </span>
                              <span className="mt-0.5 block text-[10px] text-slate-400">
                                {relativeTime(notification.createdAt)}
                              </span>
                            </span>
                          </button>
                        </li>
                      )
                    })}
                  </ul>
                )}
              </div>
            </div>
          )}
        </div>

        <div className="mx-1 h-6 w-px bg-slate-200" />

        <div className="relative">
          <button
            className={cn(
              'flex items-center gap-2 rounded-full py-1 pl-1 pr-2 transition-colors hover:bg-slate-100',
              profileOpen && 'bg-slate-100',
            )}
            onClick={() => {
              setProfileOpen((open) => !open)
              setNotificationsOpen(false)
            }}
            aria-label="Menú de perfil"
          >
            <span className="flex h-8 w-8 items-center justify-center rounded-full bg-brand-800 text-xs font-semibold text-white">
              {user ? initials(user.fullName) : '?'}
            </span>
            <span className="hidden text-left leading-tight md:block">
              <span className="block max-w-40 truncate text-[12px] font-semibold text-slate-800">
                {user?.fullName ?? 'Sin sesión'}
              </span>
              <span className="block text-[10px] capitalize text-slate-500">
                {user?.role?.toLowerCase() ?? ''}
                {user?.department ? ` · ${user.department}` : ''}
              </span>
            </span>
            <ChevronDown className="hidden h-3.5 w-3.5 text-slate-400 md:block" />
          </button>
          {profileOpen && (
            <div className="absolute right-0 mt-2 w-60 overflow-hidden rounded-xl border border-slate-200 bg-white shadow-lg">
              <div className="border-b border-slate-100 px-4 py-3">
                <p className="truncate text-sm font-semibold text-slate-800">
                  {user?.fullName}
                </p>
                <p className="truncate text-[11px] text-slate-500">
                  {user?.email}
                </p>
              </div>
              <div className="p-1.5">
                <button
                  className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-sm text-red-600 hover:bg-red-50"
                  onClick={logout}
                >
                  <LogOut className="h-4 w-4" /> Cerrar sesión
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </header>
  )
}
