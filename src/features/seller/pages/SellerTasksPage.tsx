import { useState } from 'react'
import { Link } from 'react-router-dom'
import { PlusCircle, ListTodo } from 'lucide-react'
import { AppShell } from '@/components/layout/AppShell'
import { Button } from '@/components/ui/Button'
import { TaskCard } from '@/features/tasks/components/TaskCard'
import { useSellerTasksByStatus } from '@/hooks/useTasks'
import { cn } from '@/utils'

type Tab = 'all' | 'Waiting' | 'Doing' | 'Completed'

const TABS: { value: Tab; label: string }[] = [
  { value: 'all',       label: 'Tất cả' },
  { value: 'Waiting',   label: 'Chờ nhận' },
  { value: 'Doing',     label: 'Đang làm' },
  { value: 'Completed', label: 'Hoàn thành' },
]

export const SellerTasksPage = () => {
  const [tab, setTab] = useState<Tab>('all')
  // Mỗi tab dùng listener riêng — realtime theo từng status
  const { tasks, loading } = useSellerTasksByStatus(tab)

  return (
    <AppShell
      header={
        <div className="flex items-center justify-between w-full">
          <div className="flex items-center gap-2">
            <h1 className="text-sm font-semibold text-zinc-200">Task của tôi</h1>
            {!loading && (
              <span className="px-2 py-0.5 rounded-full bg-zinc-800 text-zinc-500 text-xs">{tasks.length}</span>
            )}
          </div>
          <Link to="/seller/create">
            <Button size="sm" icon={<PlusCircle size={14} />}>Tạo Order</Button>
          </Link>
        </div>
      }
    >
      <div className="flex flex-col gap-5">
        {/* Live indicator */}
        <div className="flex items-center gap-2">
          <div className="flex gap-1 p-1 bg-zinc-900 border border-zinc-800 rounded-xl">
            {TABS.map(t => (
              <button
                key={t.value}
                onClick={() => setTab(t.value)}
                className={cn(
                  'px-4 h-7 text-xs font-medium rounded-lg transition-colors',
                  tab === t.value ? 'bg-indigo-600 text-white' : 'text-zinc-500 hover:text-zinc-300'
                )}
              >
                {t.label}
              </button>
            ))}
          </div>
          <div className="flex items-center gap-1.5 ml-2">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
            <span className="text-xs text-zinc-600">Realtime</span>
          </div>
        </div>

        {loading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="h-52 rounded-xl bg-zinc-900 border border-zinc-800 animate-pulse" />
            ))}
          </div>
        ) : tasks.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-56 gap-3 bg-zinc-900 border border-zinc-800 rounded-xl">
            <ListTodo size={32} className="text-zinc-800" />
            <p className="text-sm text-zinc-600">Chưa có task nào</p>
            <Link to="/seller/create">
              <Button size="sm" variant="secondary" icon={<PlusCircle size={13} />}>Tạo Order mới</Button>
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
            {tasks.map(task => (
              <TaskCard key={task.id} task={task} showActions={false} />
            ))}
          </div>
        )}
      </div>
    </AppShell>
  )
}
