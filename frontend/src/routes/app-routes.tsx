import { createBrowserRouter, Navigate, Outlet, useLocation } from 'react-router-dom'
import { AuthProvider, useAuth } from '../contexts/auth-context'
import { AdminLayout } from '../layouts/admin-layout'
import { PresidentLayout } from '../layouts/president-layout'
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
import { NotFoundPage } from '../pages/not-found-page'

function RootProviders() {
  return (
    <AuthProvider>
      <Outlet />
    </AuthProvider>
  )
}

const PRESIDENT_ROLE = 'PRESIDENTE_BARRIO'

function RequireAuth() {
  const { isAuthenticated } = useAuth()
  const location = useLocation()

  if (!isAuthenticated) {
    return <Navigate to="/login" replace state={{ from: location.pathname }} />
  }
  return <Outlet />
}

/** Keeps presidents inside their portal and staff inside the admin panel. */
function RoleScope({ scope }: { scope: 'admin' | 'president' }) {
  const { user } = useAuth()
  const isPresident = user?.role === PRESIDENT_ROLE
  if (scope === 'admin' && isPresident) {
    return <Navigate to="/presidente" replace />
  }
  if (scope === 'president' && !isPresident) {
    return <Navigate to="/admin" replace />
  }
  return <Outlet />
}

export const router = createBrowserRouter([
  {
    element: <RootProviders />,
    children: [
      { path: '/', element: <Navigate to="/admin" replace /> },
      { path: '/login', element: <LoginPage /> },
      {
        element: <RequireAuth />,
        children: [
          {
            element: <RoleScope scope="admin" />,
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
                  { path: 'dependencias', element: <DepartmentsPage /> },
                  { path: 'usuarios', element: <UsersPage /> },
                  { path: 'configuracion', element: <SettingsPage /> },
                ],
              },
            ],
          },
          {
            element: <RoleScope scope="president" />,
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
