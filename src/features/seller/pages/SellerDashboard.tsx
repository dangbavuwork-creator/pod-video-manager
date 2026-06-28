import { useMemo } from 'react'
import { Link } from 'react-router-dom'
import { PlusCircle, ListTodo, Clock, CheckCircle2, Zap, Video, Lock } from 'lucide-react'
import { AppShell } from '@/components/layout/AppShell'
import { Button } from '@/components/ui/Button'
import { StatCard } from '@/components/ui/Card'
import { TaskCard } from '@/features/tasks/components/TaskCard'
import { OrderLockedOverlay, OrderCountdownBanner } from '@/components/ui/OrderLockedOverlay'
import { useSellerTasks } from '@/hooks/useTasks'
import { useOrderSchedule } from '@/hooks/useOrderSchedule'
import { useCurrentUser } from '@/hooks/useAuth'
import { cn } from '@/utils'

export const SellerDashboard = () => {
  const user = useCurrentUser()
  const { tasks, loading } = useSellerTasks()
  const {
    schedule, canOrder, orderOpen, myRequest,
    secondsLeft, submitting, submitUrgentRequest,
  } = useOrderSchedule()

  const stats = useMemo(() => ({
    total:       tasks.length,
    waiting:     tasks.filter(t => t.status === 'Waiting').length,
    doing:       tasks.filter(t => t.status === 'Doing').length,
    done:        tasks.filter(t => t.status === 'Completed').length,
    totalVideos: tasks.filter(t => t.status === 'Completed').reduce((s, t) => s + t.quantity, 0),
    urgent:      tasks.filter(t => t.priority === 'GẤP' && t.status !== 'Completed').length,
  }), [tasks])

  const recent = useMemo(() =>
    [...tasks]
      .sort((a, b) => {
        if (a.status === 'Completed' && b.status !== 'Completed') return 1
        if (a.status !== 'Completed' && b.status === 'Completed') return -1
        return b.createdAt.getTime() - a.createdAt.getTime()
      })
      .slice(0, 8),
    [tasks]
  )

  return (
    <AppShell
      header={
        <div className="flex items-center justify-between w-full gap-3">
          <div>
            <h1 className="text-sm font-semibold text-zinc-200">
              Xin chào, {user?.name} 👋
            </h1>
            <div className="flex items-center gap-1.5 mt-0.5">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
              <span className="text-xs text-zinc-600">Realtime</span>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {/* Countdown nếu đang trong cửa sổ khẩn */}
            {!orderOpen && secondsLeft !== null && secondsLeft > 0 && (
              <OrderCountdownBanner secondsLeft={secondsLeft} />
            )}

            {/* Nút tạo order — disabled nếu không trong giờ */}
            {canOrder ? (
              <Link to="/seller/create">
                <Button size="sm" icon={<PlusCircle size={15} />}>Tạo Order</Button>
              </Link>
            ) : (
              <Button
                size="sm"
                variant="secondary"
                icon={<Lock size={14} className="text-zinc-500" />}
                onClick={() => submitUrgentRequest()}
                loading={submitting}
                className="opacity-60"
              >
                Order bị khóa
              </Button>
            )}
          </div>
        </div>
      }
    >
      {/* Overlay nếu không trong giờ và nhấn Tạo Order */}
      {!canOrder && myRequest === null && false /* controlled by CreateOrderPage overlay */}

      <div className="flex flex-col gap-6 max-w-5xl">
        {/* Order status banner */}
        {!canOrder && (
          <div className="flex items-center gap-3 px-4 py-3 bg-zinc-900 border border-zinc-800 rounded-xl">
            <Lock size={15} className="text-zinc-500 shrink-0" />
            <div className="flex-1 min-w-0">
              <p className="text-sm text-zinc-400 font-medium">Ngoài giờ order</p>
              <p className="text-xs text-zinc-600">
                {schedule.shifts.filter(s => s.enabled).map(s => `${s.label}: ${s.start}–${s.end}`).join('  |  ')}
              </p>
            </div>
            {myRequest?.status === 'pending' ? (
              <span className="text-xs text-amber-400 shrink-0">Đang chờ duyệt...</span>
            ) : (
              <Button
                size="sm"
                variant="secondary"
                icon={<Zap size={13} className="text-amber-400" />}
                onClick={() => submitUrgentRequest()}
                loading={submitting}
              >
                Yêu cầu khẩn
              </Button>
            )}
          </div>
        )}

        {/* Stats */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
          <StatCard label="Tổng task"  value={stats.total}   icon={<ListTodo size={17} />} />
          <StatCard label="Chờ nhận"   value={stats.waiting} icon={<Clock size={17} />} />
          <StatCard label="Đang làm"   value={stats.doing}   icon={<Video size={17} />}       color="orange" />
          <StatCard label="Hoàn thành" value={stats.done}    icon={<CheckCircle2 size={17} />} color="green" />
          <StatCard label="Task GẤP"   value={stats.urgent}  icon={<Zap size={17} />}          color="red" />
        </div>

        {/* Recent tasks */}
        <div>
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-sm font-medium text-zinc-400">Task gần đây</h2>
            <Link to="/seller/tasks" className="text-xs text-indigo-400 hover:text-indigo-300 transition-colors">
              Xem tất cả →
            </Link>
          </div>

          {loading ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
              {Array.from({ length: 4 }).map((_, i) => (
                <div key={i} className="h-48 rounded-xl bg-zinc-900 border border-zinc-800 animate-pulse" />
              ))}
            </div>
          ) : tasks.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-48 gap-3 bg-zinc-900 border border-zinc-800 rounded-xl">
              <ListTodo size={32} className="text-zinc-800" />
              <p className="text-sm text-zinc-600">Chưa có task nào</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
              {recent.map(task => (
                <TaskCard key={task.id} task={task} showActions={false} />
              ))}
            </div>
          )}
        </div>
      </div>
    </AppShell>
  )
}
