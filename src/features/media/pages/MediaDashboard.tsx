import { useState, useMemo } from 'react'
import { Search, Zap, ListTodo } from 'lucide-react'
import { AppShell } from '@/components/layout/AppShell'
import { TaskCard } from '@/features/tasks/components/TaskCard'
import { StatCard } from '@/components/ui/Card'
import { useWaitingTasks } from '@/hooks/useMediaTasks'
import { filterTasks } from '@/hooks/useTasks'
import { cn } from '@/utils'

export const MediaDashboard = () => {
  const { tasks, loading } = useWaitingTasks()   // đọc từ store
  const [search, setSearch] = useState('')

  const filtered = useMemo(() => {
    if (!search) return tasks
    return filterTasks(tasks, { search })
  }, [tasks, search])

  const urgentTasks = useMemo(() => filtered.filter(t => t.priority === 'GẤP'),  [filtered])
  const normalTasks = useMemo(() => filtered.filter(t => t.priority !== 'GẤP'),  [filtered])

  return (
    <AppShell
      header={
        <div className="flex items-center justify-between w-full gap-4">
          <div>
            <h1 className="text-sm font-semibold text-zinc-200">Task Board</h1>
            <div className="flex items-center gap-1.5 mt-0.5">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
              <span className="text-xs text-zinc-600">Realtime</span>
            </div>
          </div>
          <div className="relative">
            <Search size={13} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-zinc-600" />
            <input
              type="text"
              placeholder="Tìm seller, note, kênh..."
              value={search}
              onChange={e => setSearch(e.target.value)}
              className={cn(
                'h-8 pl-8 pr-3 w-60 bg-zinc-900 border border-zinc-800 rounded-lg',
                'text-xs text-zinc-300 placeholder:text-zinc-600',
                'focus:outline-none focus:border-indigo-500 transition-colors'
              )}
            />
          </div>
        </div>
      }
    >
      <div className="flex flex-col gap-5 max-w-6xl">
        {/* Stats */}
        {!loading && (
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
            <StatCard label="Chờ nhận"  value={tasks.filter(t => t.status === 'Waiting').length} icon={<ListTodo size={17} />} />
            <StatCard label="Task GẤP"  value={urgentTasks.length} icon={<Zap size={17} />}     color={urgentTasks.length > 0 ? 'red' : 'default'} />
            <StatCard label="Tổng"      value={tasks.length}       icon={<ListTodo size={17} />} color="blue" />
          </div>
        )}

        {loading ? (
          <LoadingGrid />
        ) : filtered.length === 0 ? (
          <EmptyState search={search} />
        ) : (
          <div className="flex flex-col gap-8">
            {urgentTasks.length > 0 && (
              <section>
                <div className="flex items-center gap-2 mb-4">
                  <Zap size={15} className="text-red-400 fill-current" />
                  <h2 className="text-sm font-semibold text-red-400">Task Gấp ({urgentTasks.length})</h2>
                  <div className="flex-1 h-px bg-red-500/20" />
                  <span className="text-[10px] text-red-500/60 animate-pulse">● LIVE</span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
                  {urgentTasks.map(task => <TaskCard key={task.id} task={task} />)}
                </div>
              </section>
            )}
            {normalTasks.length > 0 && (
              <section>
                <div className="flex items-center gap-2 mb-4">
                  <ListTodo size={15} className="text-zinc-500" />
                  <h2 className="text-sm font-medium text-zinc-500">Task thường ({normalTasks.length})</h2>
                  <div className="flex-1 h-px bg-zinc-800" />
                  <span className="text-[10px] text-zinc-700 animate-pulse">● LIVE</span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
                  {normalTasks.map(task => <TaskCard key={task.id} task={task} />)}
                </div>
              </section>
            )}
          </div>
        )}
      </div>
    </AppShell>
  )
}

const LoadingGrid = () => (
  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
    {Array.from({ length: 8 }).map((_, i) => (
      <div key={i} className="h-64 rounded-xl bg-zinc-900 border border-zinc-800 animate-pulse" />
    ))}
  </div>
)

const EmptyState = ({ search }: { search: string }) => (
  <div className="flex flex-col items-center justify-center h-64 gap-3 bg-zinc-900 border border-zinc-800 rounded-xl">
    <div className="w-12 h-12 rounded-full bg-zinc-800 flex items-center justify-center">
      <ListTodo size={20} className="text-zinc-600" />
    </div>
    <p className="text-sm text-zinc-600">
      {search ? `Không tìm thấy task nào cho "${search}"` : 'Chưa có task nào đang chờ'}
    </p>
  </div>
)
