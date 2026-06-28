import { NavLink, useNavigate } from 'react-router-dom'
import {
  LayoutDashboard, ListTodo, PlusCircle, BarChart3,
  Users, LogOut, ChevronLeft, Video,
  CheckSquare, Zap, Clock,
} from 'lucide-react'
import { useCurrentUser } from '@/hooks/useAuth'
import { useUIStore } from '@/stores/uiStore'
import { useTaskNotifications } from '@/hooks/useTaskNotifications'
import { logout } from '@/lib/firebase/authService'
import { cn } from '@/utils'

interface NavItem {
  label: string
  to: string
  icon: React.ReactNode
  roles: string[]
  badgeKey?: 'urgent' | 'waiting'
}

const NAV_ITEMS: NavItem[] = [
  // Admin
  { label: 'Dashboard',       to: '/admin',          icon: <LayoutDashboard size={17} />, roles: ['admin'] },
  { label: 'Tất cả Task',     to: '/admin/tasks',    icon: <ListTodo size={17} />,        roles: ['admin'] },
  { label: 'Quản lý User',    to: '/admin/users',    icon: <Users size={17} />,           roles: ['admin'] },
  { label: 'KPI & Báo cáo',  to: '/admin/kpi',      icon: <BarChart3 size={17} />,       roles: ['admin'] },
  { label: 'Khung giờ Order', to: '/admin/schedule', icon: <Clock size={17} />,           roles: ['admin'] },
  // Seller
  { label: 'Dashboard',     to: '/seller',        icon: <LayoutDashboard size={17} />, roles: ['seller'] },
  { label: 'Tạo Order',     to: '/seller/create', icon: <PlusCircle size={17} />,      roles: ['seller'] },
  { label: 'Task của tôi',  to: '/seller/tasks',  icon: <ListTodo size={17} />,        roles: ['seller'] },
  // Media
  { label: 'Dashboard',     to: '/media',           icon: <LayoutDashboard size={17} />, roles: ['media'], badgeKey: 'waiting' },
  { label: 'Task GẤP',      to: '/media/urgent',    icon: <Zap size={17} />,             roles: ['media'], badgeKey: 'urgent'  },
  { label: 'Task của tôi',  to: '/media/my-tasks',  icon: <CheckSquare size={17} />,     roles: ['media'] },
  { label: 'KPI cá nhân',   to: '/media/kpi',       icon: <BarChart3 size={17} />,       roles: ['media'] },
]

export const Sidebar = () => {
  const user                          = useCurrentUser()
  const { sidebarOpen, toggleSidebar } = useUIStore()
  const navigate                      = useNavigate()
  const addToast                      = useUIStore(s => s.addToast)
  const { urgentCount, waitingCount } = useTaskNotifications()

  const badges: Record<string, number> = {
    urgent:  urgentCount,
    waiting: waitingCount,
  }

  const filteredNav = NAV_ITEMS.filter(
    item => user?.role && item.roles.includes(user.role)
  )

  const handleLogout = async () => {
    try {
      await logout()
      navigate('/login')
    } catch {
      addToast('Đăng xuất thất bại', 'error')
    }
  }

  return (
    <aside
      className={cn(
        'flex flex-col h-screen bg-zinc-950 border-r border-zinc-800/60',
        'transition-all duration-200 shrink-0',
        sidebarOpen ? 'w-56' : 'w-[60px]'
      )}
    >
      {/* Logo */}
      <div className="flex items-center gap-3 px-4 h-14 border-b border-zinc-800/60">
        <div className="w-7 h-7 rounded-lg bg-indigo-600 flex items-center justify-center shrink-0">
          <Video size={14} className="text-white" />
        </div>
        {sidebarOpen && (
          <span className="text-sm font-semibold text-zinc-200 truncate">POD Manager</span>
        )}
      </div>

      {/* User info */}
      {sidebarOpen && user && (
        <div className="px-3 py-3 border-b border-zinc-800/60">
          <div className="flex items-center gap-2.5 px-2 py-2 rounded-lg bg-zinc-900">
            <div className="w-7 h-7 rounded-full bg-indigo-600/20 border border-indigo-600/30 flex items-center justify-center shrink-0">
              <span className="text-xs font-medium text-indigo-400">
                {user.name.charAt(0).toUpperCase()}
              </span>
            </div>
            <div className="min-w-0">
              <p className="text-xs font-medium text-zinc-300 truncate">{user.name}</p>
              <div className="flex items-center gap-1 mt-0.5">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
                <p className="text-[10px] text-zinc-600 capitalize">{user.role}</p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Nav */}
      <nav className="flex-1 px-2 py-3 flex flex-col gap-0.5 overflow-y-auto">
        {filteredNav.map(item => {
          const badgeCount = item.badgeKey ? badges[item.badgeKey] : 0
          return (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.to.split('/').length <= 2}
              className={({ isActive }) =>
                cn(
                  'flex items-center gap-3 px-3 h-9 rounded-lg text-sm transition-colors relative',
                  'hover:bg-zinc-800/60',
                  isActive
                    ? 'bg-indigo-600/15 text-indigo-400 font-medium'
                    : 'text-zinc-500 hover:text-zinc-300',
                  !sidebarOpen && 'justify-center px-0'
                )
              }
              title={!sidebarOpen ? item.label : undefined}
            >
              <span className="shrink-0 relative">
                {item.icon}
                {/* Badge khi sidebar thu gọn */}
                {!sidebarOpen && badgeCount > 0 && (
                  <span className={cn(
                    'absolute -top-1 -right-1 w-3.5 h-3.5 rounded-full flex items-center justify-center text-[9px] font-bold text-white',
                    item.badgeKey === 'urgent' ? 'bg-red-500' : 'bg-indigo-500'
                  )}>
                    {badgeCount > 9 ? '9+' : badgeCount}
                  </span>
                )}
              </span>

              {sidebarOpen && (
                <>
                  <span className="truncate flex-1">{item.label}</span>
                  {/* Badge khi sidebar mở */}
                  {badgeCount > 0 && (
                    <span className={cn(
                      'px-1.5 py-0.5 rounded-full text-[10px] font-bold text-white shrink-0',
                      item.badgeKey === 'urgent' ? 'bg-red-500' : 'bg-indigo-500'
                    )}>
                      {badgeCount > 99 ? '99+' : badgeCount}
                    </span>
                  )}
                </>
              )}
            </NavLink>
          )
        })}
      </nav>

      {/* Bottom actions */}
      <div className="px-2 py-3 border-t border-zinc-800/60 flex flex-col gap-0.5">
        <button
          onClick={toggleSidebar}
          className={cn(
            'flex items-center gap-3 px-3 h-9 rounded-lg text-sm',
            'text-zinc-600 hover:text-zinc-400 hover:bg-zinc-800/60 transition-colors',
            !sidebarOpen && 'justify-center px-0'
          )}
        >
          <ChevronLeft size={17} className={cn('transition-transform', !sidebarOpen && 'rotate-180')} />
          {sidebarOpen && 'Thu gọn'}
        </button>
        <button
          onClick={handleLogout}
          className={cn(
            'flex items-center gap-3 px-3 h-9 rounded-lg text-sm',
            'text-zinc-600 hover:text-red-400 hover:bg-red-500/10 transition-colors',
            !sidebarOpen && 'justify-center px-0'
          )}
          title="Đăng xuất"
        >
          <LogOut size={17} />
          {sidebarOpen && 'Đăng xuất'}
        </button>
      </div>
    </aside>
  )
}
