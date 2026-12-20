import { useState } from 'react'
import { Outlet } from 'react-router-dom'
import { Sidebar } from '../components/layout/sidebar'
import { Topbar } from '../components/layout/topbar'

export function AdminLayout() {
  const [sidebarOpen, setSidebarOpen] = useState(false)

  return (
    <div className="flex min-h-screen bg-canvas">
      <Sidebar open={sidebarOpen} onClose={() => setSidebarOpen(false)} />
      <div className="flex min-w-0 flex-1 flex-col">
        <Topbar onOpenMenu={() => setSidebarOpen(true)} />
        <main className="flex-1 px-4 py-6 sm:px-6 lg:px-8">
          <div className="mx-auto w-full max-w-7xl">
            <Outlet />
          </div>
        </main>
        <footer className="border-t border-slate-200/70 px-6 py-3 text-center text-[11px] text-slate-400">
          SIGIM · Sistema Integral de Gestión de Incidencias Municipales ·
          GAD Municipal Francisco de Orellana
        </footer>
      </div>
    </div>
  )
}
