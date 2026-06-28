import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { useEffect } from 'react'

import { useAuthInit } from '@/hooks/useAuth'
import { useUIStore } from '@/stores/uiStore'
import { RouteGuard, MediaRouteGuard } from '@/features/auth/components/RouteGuard'
import { ToastContainer } from '@/components/ui/Toast'

// Auth
import { LoginPage } from '@/features/auth/pages/LoginPage'

// Admin
import { AdminDashboard }  from '@/features/admin/pages/AdminDashboard'
import { AdminTasksPage }  from '@/features/admin/pages/AdminTasksPage'
import { AdminUsersPage }  from '@/features/admin/pages/AdminUsersPage'
import { AdminKpiPage }    from '@/features/admin/pages/AdminKpiPage'
import { AdminSchedulePage } from '@/features/admin/pages/AdminSchedulePage'

// Seller
import { SellerDashboard } from '@/features/seller/pages/SellerDashboard'
import { CreateOrderPage } from '@/features/seller/pages/CreateOrderPage'
import { SellerTasksPage } from '@/features/seller/pages/SellerTasksPage'

// Media
import { MediaDashboard }  from '@/features/media/pages/MediaDashboard'
import { MediaUrgentPage } from '@/features/media/pages/MediaUrgentPage'
import { MyTasksPage }     from '@/features/media/pages/MyTasksPage'
import { MediaKpiPage }    from '@/features/media/pages/MediaKpiPage'

const queryClient = new QueryClient({
  defaultOptions: { queries: { staleTime: 30_000, retry: 1 } },
})

const AppInner = () => {
  useAuthInit()
  const { darkMode } = useUIStore()

  useEffect(() => {
    document.documentElement.classList.toggle('dark', darkMode)
  }, [darkMode])

  return (
    <>
      <Routes>
        {/* Public */}
        <Route path="/login" element={<LoginPage />} />

        {/* Admin */}
        <Route element={<RouteGuard allowedRoles={['admin']} />}>
          <Route path="/admin"          element={<AdminDashboard />} />
          <Route path="/admin/tasks"    element={<AdminTasksPage />} />
          <Route path="/admin/users"    element={<AdminUsersPage />} />
          <Route path="/admin/kpi"      element={<AdminKpiPage />} />
          <Route path="/admin/schedule" element={<AdminSchedulePage />} />
        </Route>

        {/* Seller */}
        <Route element={<RouteGuard allowedRoles={['seller']} />}>
          <Route path="/seller"         element={<SellerDashboard />} />
          <Route path="/seller/create"  element={<CreateOrderPage />} />
          <Route path="/seller/tasks"   element={<SellerTasksPage />} />
        </Route>

        {/* Media — MediaRouteGuard khởi động listeners + render Outlet */}
        <Route element={<MediaRouteGuard />}>
          <Route path="/media"          element={<MediaDashboard />} />
          <Route path="/media/urgent"   element={<MediaUrgentPage />} />
          <Route path="/media/my-tasks" element={<MyTasksPage />} />
          <Route path="/media/kpi"      element={<MediaKpiPage />} />
        </Route>

        {/* Fallback */}
        <Route path="/"  element={<Navigate to="/login" replace />} />
        <Route path="*"  element={<Navigate to="/login" replace />} />
      </Routes>

      <ToastContainer />
    </>
  )
}

const App = () => (
  <QueryClientProvider client={queryClient}>
    <BrowserRouter>
      <AppInner />
    </BrowserRouter>
  </QueryClientProvider>
)

export default App
