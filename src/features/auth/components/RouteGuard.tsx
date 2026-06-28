import { Navigate, Outlet } from 'react-router-dom'
import { useAuthStore } from '@/stores/authStore'
import { useMediaTasksInit } from '@/hooks/useMediaTasks'
import type { UserRole } from '@/types'

const Spinner = () => (
  <div className="h-screen bg-zinc-950 flex items-center justify-center">
    <div className="w-5 h-5 border-2 border-indigo-600 border-t-transparent rounded-full animate-spin" />
  </div>
)

// ─── Generic guard ────────────────────────────────────────────

interface RouteGuardProps {
  allowedRoles: UserRole[]
}

export const RouteGuard = ({ allowedRoles }: RouteGuardProps) => {
  const { user, loading } = useAuthStore()

  if (loading) return <Spinner />
  if (!user)   return <Navigate to="/login" replace />

  if (!allowedRoles.includes(user.role)) {
    const home: Record<UserRole, string> = {
      admin:  '/admin',
      seller: '/seller',
      media:  '/media',
    }
    return <Navigate to={home[user.role] ?? '/login'} replace />
  }

  return <Outlet />
}

// ─── Media guard — khởi động listeners ngay trong guard ───────
// Tránh lồng Outlet trong Outlet

export const MediaRouteGuard = () => {
  const { user, loading } = useAuthStore()

  // Khởi động 2 Firestore listeners cho toàn bộ Media section
  // Hook tự check user.role bên trong nên an toàn khi gọi unconditionally
  useMediaTasksInit()

  if (loading) return <Spinner />
  if (!user)   return <Navigate to="/login" replace />

  if (user.role !== 'media') {
    const home: Record<UserRole, string> = {
      admin:  '/admin',
      seller: '/seller',
      media:  '/media',
    }
    return <Navigate to={home[user.role] ?? '/login'} replace />
  }

  return <Outlet />
}
