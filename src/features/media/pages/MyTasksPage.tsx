import { useMemo, useState, useEffect } from 'react'
import { CheckCircle2, Clock, Video } from 'lucide-react'
import { AppShell } from '@/components/layout/AppShell'
import { TaskCard } from '@/features/tasks/components/TaskCard'
import { StatCard } from '@/components/ui/Card'
import { useDoingTasks, useCompletedTasks } from '@/hooks/useMediaTasks'
import { useMediaTaskStore } from '@/stores/mediaTaskStore'
import { cn } from '@/utils'

type Tab = 'doing' | 'completed'

export const MyTasksPage = () => {
  const loading   = useMediaTaskStore(s => s.myTasksLoading)
  const doing     = useDoingTasks()
  const completed = useCompletedTasks()
  const totalVids = useMemo(() => completed.reduce((s, t) => s + t.quantity, 0), [completed])

  const [tab, setTab] = useState<Tab>('doing')

  // Khi doing list trở thành rỗng (vừa done xong task cuối)
  // → tự động chuyển sang tab completed
  useEffect(() => {
    if (!loading && doing.length === 0 && completed.length > 0) {
      setTab('completed')
    }
  }, [doing.length, completed.length, loading])

  const shown = tab === 'doing' ? doing : completed

  return (
    <AppShell
      header={
        <div className="flex items-center justify-between w-full">
          <div>
            <h1 className="text-sm font-semibold text-zinc-200">Task của tôi</h1>
            <div className="flex items-center gap-1.5 mt-0.5">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
              <span className="text-xs text-zinc-600">Realtime — cập nhật tức thì</span>
            </div>
          </div>
        </div>
      }
    >
      <div className="flex flex-col gap-5 max-w-5xl">

        {/* Stats */}
        <div className="grid grid-cols-3 gap-3">
          <StatCard label="Đang làm"   value={doing.length}    icon={<Clock size={17} />}        color="orange" />
          <StatCard label="Hoàn thành" value={completed.length} icon={<CheckCircle2 size={17} />} color="green" />
          <StatCard label="Video done" value={totalVids}        icon={<Video size={17} />}         color="blue" />
        </div>

        {/* Tabs */}
        <div className="flex gap-1 p-1 bg-zinc-900 border border-zinc-800 rounded-xl w-fit">
          <TabBtn
            active={tab === 'doing'}
            onClick={() => setTab('doing')}
            icon={<Clock size={13} />}
            label="Đang làm"
            count={doing.length}
            activeClass="bg-orange-500/20 text-orange-400"
          />
          <TabBtn
            active={tab === 'completed'}
            onClick={() => setTab('completed')}
            icon={<CheckCircle2 size={13} />}
            label="Hoàn thành"
            count={completed.length}
            activeClass="bg-emerald-500/20 text-emerald-400"
          />
        </div>

        {/* Content */}
        {loading ? (
          <SkeletonGrid />
        ) : shown.length === 0 ? (
          <EmptyState tab={tab} />
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
            {shown.map(task => (
              <TaskCard
                key={task.id}
                task={task}
                showActions={tab === 'doing'}
              />
            ))}
          </div>
        )}

      </div>
    </AppShell>
  )
}

// ─── Sub-components ────────────────────────────────────────────

const TabBtn = ({
  active, onClick, icon, label, count, activeClass,
}: {
  active: boolean
  onClick: () => void
  icon: React.ReactNode
  label: string
  count: number
  activeClass: string
}) => (
  <button
    onClick={onClick}
    className={cn(
      'flex items-center gap-1.5 px-4 h-7 text-xs font-medium rounded-lg transition-all',
      active ? activeClass : 'text-zinc-500 hover:text-zinc-300'
    )}
  >
    {icon}
    {label}
    <span className={cn(
      'px-1.5 py-0.5 rounded-full text-[10px] font-bold',
      active ? 'bg-white/15' : 'bg-zinc-800 text-zinc-600'
    )}>
      {count}
    </span>
  </button>
)

const SkeletonGrid = () => (
  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
    {Array.from({ length: 4 }).map((_, i) => (
      <div key={i} className="h-52 rounded-xl bg-zinc-900 border border-zinc-800 animate-pulse" />
    ))}
  </div>
)

const EmptyState = ({ tab }: { tab: Tab }) => (
  <div className="flex flex-col items-center justify-center h-56 gap-3 bg-zinc-900 border border-zinc-800 rounded-xl">
    <div className={cn(
      'w-12 h-12 rounded-full flex items-center justify-center',
      tab === 'doing'
        ? 'bg-orange-500/10 border border-orange-500/20'
        : 'bg-emerald-500/10 border border-emerald-500/20'
    )}>
      {tab === 'doing'
        ? <Clock size={20} className="text-orange-400" />
        : <CheckCircle2 size={20} className="text-emerald-400" />}
    </div>
    <p className="text-sm text-zinc-400 font-medium">
      {tab === 'doing' ? 'Không còn task đang làm' : 'Chưa có task hoàn thành'}
    </p>
    <p className="text-xs text-zinc-600">
      {tab === 'doing' ? 'Vào Dashboard để nhận task mới' : 'Hoàn thành task để xem tại đây'}
    </p>
  </div>
)
