import { useState, useMemo } from 'react'
import { Search, ListTodo } from 'lucide-react'
import { AppShell } from '@/components/layout/AppShell'
import { TaskCard } from '@/features/tasks/components/TaskCard'
import { Select } from '@/components/ui/Input'
import { useAdminTasksRealtime } from '@/hooks/useTasks'
import { cn } from '@/utils'
import type { TaskFilters } from '@/types'

export const AdminTasksPage = () => {
  const [status,   setStatus]   = useState<string>('all')
  const [priority, setPriority] = useState<string>('all')
  const [search,   setSearch]   = useState('')

  // Realtime listener — tự động cập nhật khi Firestore thay đổi
  const filters: TaskFilters = {
    status:   status   as TaskFilters['status'],
    priority: priority as TaskFilters['priority'],
    search,
  }
  const { tasks, loading } = useAdminTasksRealtime(filters)

  return (
    <AppShell
      header={
        <div className="flex items-center justify-between w-full gap-3">
          <div className="flex items-center gap-2">
            <h1 className="text-sm font-semibold text-zinc-200">Tất cả Task</h1>
            {!loading && (
              <span className="px-2 py-0.5 rounded-full bg-zinc-800 text-zinc-500 text-xs">
                {tasks.length}
              </span>
            )}
          </div>
          <div className="flex items-center gap-2">
            {/* Search */}
            <div className="relative">
              <Search size={13} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-zinc-600" />
              <input
                value={search}
                onChange={e => setSearch(e.target.value)}
                placeholder="Tìm seller, note, kênh..."
                className={cn(
                  'h-8 pl-8 pr-3 w-52 bg-zinc-900 border border-zinc-800 rounded-lg',
                  'text-xs text-zinc-300 placeholder:text-zinc-600',
                  'focus:outline-none focus:border-indigo-500 transition-colors'
                )}
              />
            </div>
            <Select
              options={[
                { value: 'all',       label: 'Tất cả trạng thái' },
                { value: 'Waiting',   label: 'Chờ nhận' },
                { value: 'Doing',     label: 'Đang làm' },
                { value: 'Completed', label: 'Hoàn thành' },
              ]}
              value={status}
              onChange={e => setStatus(e.target.value)}
              className="w-44"
            />
            <Select
              options={[
                { value: 'all',    label: 'Tất cả độ ưu tiên' },
                { value: 'GẤP',   label: '🔴 GẤP' },
                { value: 'NORMAL', label: '🔵 NORMAL' },
                { value: 'NONE',   label: '⚪ NONE' },
              ]}
              value={priority}
              onChange={e => setPriority(e.target.value)}
              className="w-44"
            />
          </div>
        </div>
      }
    >
      <div className="flex flex-col gap-4">
        {/* Live indicator */}
        <div className="flex items-center gap-1.5">
          <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
          <span className="text-xs text-zinc-600">Realtime — tự động cập nhật</span>
        </div>

        {loading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
            {Array.from({ length: 8 }).map((_, i) => (
              <div key={i} className="h-52 rounded-xl bg-zinc-900 border border-zinc-800 animate-pulse" />
            ))}
          </div>
        ) : tasks.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-64 gap-3">
            <ListTodo size={36} className="text-zinc-800" />
            <p className="text-sm text-zinc-600">
              {search ? `Không tìm thấy kết quả cho "${search}"` : 'Chưa có task nào'}
            </p>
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
