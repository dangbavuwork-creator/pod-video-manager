import { Zap, ListTodo } from 'lucide-react'
import { AppShell } from '@/components/layout/AppShell'
import { TaskCard } from '@/features/tasks/components/TaskCard'
import { useUrgentWaitingTasks } from '@/hooks/useMediaTasks'
import { useMediaTaskStore } from '@/stores/mediaTaskStore'

export const MediaUrgentPage = () => {
  const loading = useMediaTaskStore(s => s.waitingTasksLoading)
  const urgent  = useUrgentWaitingTasks()   // đọc từ store

  return (
    <AppShell
      header={
        <div className="flex items-center gap-2">
          <Zap size={15} className="text-red-400 fill-current" />
          <h1 className="text-sm font-semibold text-red-400">Task GẤP</h1>
          {urgent.length > 0 && (
            <span className="px-2 py-0.5 rounded-full bg-red-500/15 text-red-400 text-xs font-medium border border-red-500/20 animate-pulse">
              {urgent.length}
            </span>
          )}
          <div className="flex items-center gap-1.5 ml-2">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
            <span className="text-xs text-zinc-600">Realtime</span>
          </div>
        </div>
      }
    >
      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="h-52 rounded-xl bg-zinc-900 border border-zinc-800 animate-pulse" />
          ))}
        </div>
      ) : urgent.length === 0 ? (
        <div className="flex flex-col items-center justify-center h-64 gap-3 bg-zinc-900 border border-zinc-800 rounded-xl">
          <div className="w-12 h-12 rounded-full bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center">
            <ListTodo size={20} className="text-emerald-400" />
          </div>
          <p className="text-sm text-zinc-400 font-medium">Không có task GẤP</p>
          <p className="text-xs text-zinc-600">Tất cả task khẩn đã được xử lý 🎉</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {urgent.map(task => <TaskCard key={task.id} task={task} />)}
        </div>
      )}
    </AppShell>
  )
}
