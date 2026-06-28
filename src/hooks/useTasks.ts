import { useEffect, useState, useRef } from 'react'
import { useMutation } from '@tanstack/react-query'
import { useCurrentUser } from './useAuth'
import { useUIStore } from '@/stores/uiStore'
import {
  createTask,
  acceptTask,
  completeTask,
  subscribeAvailableTasks,
  subscribeMyTasks,
  subscribeSellerTasks,
  subscribeAllTasks,
  subscribeSellerTasksByStatus,
} from '@/lib/firebase/taskService'
import type { Task, CreateTaskInput, TaskFilters } from '@/types'

// useAvailableTasks đã chuyển sang useMediaTasks.ts (store-based)
// Import từ @/hooks/useMediaTasks thay thế

// useMyTasks đã chuyển sang useMediaTasks.ts (store-based)

// ============================================================
// REALTIME — Seller's tasks (dashboard overview)
// ============================================================

export const useSellerTasks = () => {
  const user = useCurrentUser()
  const [tasks, setTasks]   = useState<Task[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (!user?.uid) return
    const unsub = subscribeSellerTasks(user.uid, (data) => {
      setTasks(data)
      setLoading(false)
    })
    return () => unsub()
  }, [user?.uid])

  return { tasks, loading }
}

// ============================================================
// REALTIME — Seller tasks filtered by status (SellerTasksPage)
// ============================================================

export const useSellerTasksByStatus = (status: string) => {
  const user = useCurrentUser()
  const [tasks, setTasks]   = useState<Task[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (!user?.uid) return
    setLoading(true)
    const unsub = subscribeSellerTasksByStatus(
      user.uid,
      status === 'all' ? null : status,
      (data) => {
        setTasks(data)
        setLoading(false)
      }
    )
    return () => unsub()
  }, [user?.uid, status])

  return { tasks, loading }
}

// ============================================================
// REALTIME — Admin: all tasks with filters
// ============================================================

export const useAdminTasksRealtime = (filters: TaskFilters) => {
  const [tasks, setTasks]   = useState<Task[]>([])
  const [loading, setLoading] = useState(true)
  // Serialize filters to detect changes
  const filtersKey = JSON.stringify(filters)

  useEffect(() => {
    setLoading(true)
    const unsub = subscribeAllTasks(filters, (data) => {
      setTasks(data)
      setLoading(false)
    })
    return () => unsub()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filtersKey])

  return { tasks, loading }
}

// ============================================================
// MUTATIONS
// ============================================================

export const useCreateTask = () => {
  const user     = useCurrentUser()
  const addToast = useUIStore(s => s.addToast)

  return useMutation({
    mutationFn: (input: CreateTaskInput) => {
      if (!user) throw new Error('Not authenticated')
      return createTask(user.uid, user.name, input)
    },
    onSuccess: () => addToast('Task đã được tạo thành công!', 'success'),
    onError:   () => addToast('Tạo task thất bại', 'error'),
  })
}

export const useAcceptTask = () => {
  const user     = useCurrentUser()
  const addToast = useUIStore(s => s.addToast)

  return useMutation({
    mutationFn: (taskId: string) => {
      if (!user) throw new Error('Not authenticated')
      return acceptTask(taskId, user.uid, user.name)
    },
    onSuccess: () => addToast('Đã nhận task!', 'success'),
    onError: (err: unknown) => {
      const msg = err instanceof Error ? err.message : String(err)
      console.error('[acceptTask]', msg)
      if (msg.includes('permission'))
        addToast('Không có quyền nhận task này', 'error')
      else
        addToast('Nhận task thất bại: ' + msg, 'error')
    },
  })
}

export const useCompleteTask = () => {
  const user     = useCurrentUser()
  const addToast = useUIStore(s => s.addToast)

  return useMutation({
    mutationFn: ({ taskId, quantity }: { taskId: string; quantity: number }) => {
      if (!user) throw new Error('Not authenticated')
      return completeTask(taskId, user.uid, user.name, quantity)
    },
    onSuccess: () => addToast('Task hoàn thành! KPI đã được cập nhật.', 'success'),
    onError: (err: unknown) => {
      const msg = err instanceof Error ? err.message : String(err)
      console.error('[completeTask]', msg)
      if (msg.includes('permission'))
        addToast('Không có quyền: kiểm tra Firestore Rules', 'error')
      else
        addToast('Hoàn thành task thất bại: ' + msg, 'error')
    },
  })
}

// ============================================================
// CLIENT-SIDE FILTER (dùng cho search không cần re-query)
// ============================================================

export const filterTasks = (tasks: Task[], filters: TaskFilters): Task[] => {
  let result = [...tasks]

  if (filters.status && filters.status !== 'all')
    result = result.filter(t => t.status === filters.status)

  if (filters.priority && filters.priority !== 'all')
    result = result.filter(t => t.priority === filters.priority)

  if (filters.search) {
    const q = filters.search.toLowerCase()
    result = result.filter(t =>
      t.sellerName.toLowerCase().includes(q) ||
      t.note?.toLowerCase().includes(q) ||
      t.channel?.toLowerCase().includes(q)
    )
  }

  if (filters.channel)
    result = result.filter(t => t.channel === filters.channel)

  return result
}
