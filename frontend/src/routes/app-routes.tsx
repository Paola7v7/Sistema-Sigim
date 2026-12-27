import { createBrowserRouter, Navigate, Outlet, useLocation } from 'react-router-dom'
import { AuthProvider, useAuth } from '../contexts/auth-context'
import { AdminLayout } from '../layouts/admin-layout'
import { PresidentLayout } from '../layouts/president-layout'
import { TecnicoLayout } from '../layouts/tecnico-layout'
import { LoginPage } from '../pages/auth/login-page'
import { DashboardPage } from '../pages/dashboard/dashboard-page'
import { IncidentsPage } from '../pages/incidents/incidents-page'
import { IncidentDetailPage } from '../pages/incidents/incident-detail-page'
import { ReportsPage } from '../pages/reports/reports-page'
import { MapPage } from '../pages/map/map-page'
import { CategoriesPage } from '../pages/categories/categories-page'
import { BarriosPage } from '../pages/barrios/barrios-page'
import { DepartmentsPage } from '../pages/departments/departments-page'
import { UsersPage } from '../pages/users/users-page'
import { SettingsPage } from '../pages/settings/settings-page'
import { PresidentReportsPage } from '../pages/president/president-reports-page'
import { PresidentReportFormPage } from '../pages/president/president-report-form-page'
import { PresidentsPage } from '../pages/president/presidents-page'
import { TecnicoAssignmentsPage } from '../pages/tecnico/tecnico-assignments-page'
import { TecnicoIncidentDetailPage } from '../pages/tecnico/tecnico-incident-detail-page'
import { NotFoundPage } from '../pages/not-found-page'

function RootProviders() {
  return (
    <AuthProvider>
      <Outlet />
    </AuthProvider>
  )
}

const ROLE_HOME: Record<string, string> = {
  PRESIDENTE_BARRIO: '/presidente',
  ENCARGADO: '/admin',
  TECNICO: '/tecnico',
  ADMIN: '/admin',
}

function homeFor(role?: string) {
  return (role && ROLE_HOME[role]) || '/admin'
}

function RequireAuth() {
  const { isAuthenticated } = useAuth()
  const location = useLocation()
  if (!isAuthenticated) {
    return <Navigate to="/login" replace state={{ from: location.pathname }} />
  }
  return <Outlet />
}

function RoleScope({ allow }: { allow: string[] }) {
  const { user } = useAuth()
  const role = user?.role || ''
  if (!allow.includes(role)) {
    return <Navigate to={homeFor(role)} replace />
  }
  return <Outlet />
}

export const router = createBrowserRouter([
  {
    element: <RootProviders />,
    children: [
      { path: '/', element: <Navigate to="/login" replace /> },
      { path: '/login', element: <LoginPage /> },
      {
        element: <RequireAuth />,
        children: [
          {
            element: <RoleScope allow={['ADMIN', 'ENCARGADO']} />,
            children: [
              {
                path: '/admin',
                element: <AdminLayout />,
                children: [
                  { index: true, element: <DashboardPage /> },
                  { path: 'incidencias', element: <IncidentsPage /> },
                  { path: 'incidencias/:id', element: <IncidentDetailPage /> },
                  { path: 'reportes', element: <ReportsPage /> },
                  { path: 'mapa', element: <MapPage /> },
                  { path: 'categorias', element: <CategoriesPage /> },
                  { path: 'barrios', element: <BarriosPage /> },
                  { path: 'presidentes', element: <PresidentsPage /> },
                  { path: 'dependencias', element: <DepartmentsPage /> },
                  { path: 'usuarios', element: <UsersPage /> },
                  { path: 'configuracion', element: <SettingsPage /> },
                ],
              },
              { path: '/encargado', element: <Navigate to="/admin" replace /> },
            ],
          },
          {
            element: <RoleScope allow={['TECNICO']} />,
            children: [
              {
                path: '/tecnico',
                element: <TecnicoLayout />,
                children: [
                  { index: true, element: <TecnicoAssignmentsPage /> },
                  { path: 'incidencias/:id', element: <TecnicoIncidentDetailPage /> },
                ],
              },
            ],
          },
          {
            element: <RoleScope allow={['PRESIDENTE_BARRIO']} />,
            children: [
              {
                path: '/presidente',
                element: <PresidentLayout />,
                children: [
                  { index: true, element: <PresidentReportsPage /> },
                  { path: 'reportar', element: <PresidentReportFormPage /> },
                ],
              },
            ],
          },
        ],
      },
      { path: '*', element: <NotFoundPage /> },
    ],
  },
])
