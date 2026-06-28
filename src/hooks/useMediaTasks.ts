import { useEffect, useMemo } from 'react'
import {
  collection, query, where, limit, onSnapshot,
  type QuerySnapshot, type DocumentData,
} from 'firebase/firestore'
import { db } from '@/lib/firebase/config'
import { COLLECTIONS } from '@/lib/firebase/collections'
import { useMediaTaskStore } from '@/stores/mediaTaskStore'
import { useCurrentUser } from './useAuth'
import type { Task } from '@/types'

// ─── Helper: Firestore Timestamp → Date ──────────────────────
const toDate = (v: unknown): Date => {
  if (v && typeof (v as any).toDate === 'function') return (v as any).toDate()
  if (v instanceof Date) return v
  return new Date()
}

// ─── Helper: raw Firestore doc → Task ────────────────────────
const docToTask = (id: string, data: DocumentData): Task => ({
  id,
  sellerId:    data['sellerId']    ?? '',
  sellerName:  data['sellerName']  ?? '',
  priority:    data['priority']    ?? 'NONE',
  status:      data['status']      ?? 'Waiting',
  quantity:    data['quantity']    ?? 0,
  image:       data['image']       ?? undefined,
  note:        data['note']        ?? undefined,
  channel:     data['channel']     ?? undefined,
  supporter:   data['supporter']   ?? undefined,
  assignedTo:  data['assignedTo']  ?? undefined,
  assignedName: data['assignedName'] ?? undefined,
  done:        data['done']        ?? false,
  createdAt:   toDate(data['createdAt']),
  completedAt: data['completedAt'] ? toDate(data['completedAt']) : undefined,
  archived:    data['archived']    ?? false,
})

// ============================================================
// useMediaTasksInit — gọi 1 lần trong MediaRouteGuard
// 2 queries ĐƠN GIẢN: không dùng orderBy → không cần composite index
// Sort hoàn toàn ở client-side
// ============================================================

export const useMediaTasksInit = () => {
  const user = useCurrentUser()
  const {
    setAllTasks, setWaitingTasks,
    setMyTasksLoading, setWaitingTasksLoading,
  } = useMediaTaskStore()

  useEffect(() => {
    if (!user?.uid || user.role !== 'media') return

    const tasksCol = collection(db, COLLECTIONS.TASKS)

    // ── Listener 1: My tasks (assignedTo == me, not archived) ──
    // Chỉ 2 where fields — không cần index
    const myQ = query(
      tasksCol,
      where('assignedTo', '==', user.uid),
      where('archived',   '==', false),
      limit(100)
    )

    const unsubMy = onSnapshot(
      myQ,
      (snap: QuerySnapshot<DocumentData>) => {
        const tasks = snap.docs
          .map(d => docToTask(d.id, d.data()))
          // Sort mới nhất lên đầu
          .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime())
        setAllTasks(tasks)
        setMyTasksLoading(false)
      },
      (err) => {
        console.error('[myTasks listener]', err.message)
        setMyTasksLoading(false)
      }
    )

    // ── Listener 2: Waiting tasks (task board) ──────────────────
    // Chỉ 2 where fields — không cần index
    const waitQ = query(
      tasksCol,
      where('status',   '==', 'Waiting'),
      where('archived', '==', false),
      limit(100)
    )

    const unsubWait = onSnapshot(
      waitQ,
      (snap: QuerySnapshot<DocumentData>) => {
        const priorityOrder: Record<string, number> = { 'GẤP': 0, NORMAL: 1, NONE: 2 }
        const tasks = snap.docs
          .map(d => docToTask(d.id, d.data()))
          .sort((a, b) => {
            const pd = (priorityOrder[a.priority] ?? 2) - (priorityOrder[b.priority] ?? 2)
            return pd !== 0 ? pd : b.createdAt.getTime() - a.createdAt.getTime()
          })
        setWaitingTasks(tasks)
        setWaitingTasksLoading(false)
      },
      (err) => {
        console.error('[waitingTasks listener]', err.message)
        setWaitingTasksLoading(false)
      }
    )

    return () => {
      unsubMy()
      unsubWait()
      // Reset store khi logout / rời Media section
      setAllTasks([])
      setWaitingTasks([])
      setMyTasksLoading(true)
      setWaitingTasksLoading(true)
    }
  // user.uid và user.role là primitives — safe deps
  }, [user?.uid, user?.role]) // eslint-disable-line react-hooks/exhaustive-deps
}

// ============================================================
// Hooks đọc từ store — dùng useMemo để tránh tạo array mới mỗi render
// Đây là nguyên nhân "Maximum update depth exceeded":
// selector trả về .filter() → object mới mỗi lần → re-render vô hạn
// useMemo chỉ recompute khi allTasks/waitingTasks thực sự thay đổi
// ============================================================

export const useWaitingTasks = () => {
  const tasks   = useMediaTaskStore(s => s.waitingTasks)
  const loading = useMediaTaskStore(s => s.waitingTasksLoading)
  return { tasks, loading }
}

export const useMyTasks = () => {
  const tasks   = useMediaTaskStore(s => s.allTasks)
  const loading = useMediaTaskStore(s => s.myTasksLoading)
  return { tasks, loading }
}

export const useDoingTasks = () => {
  const allTasks = useMediaTaskStore(s => s.allTasks)
  return useMemo(
    () => allTasks.filter(t => t.status === 'Doing'),
    [allTasks]
  )
}

export const useCompletedTasks = () => {
  const allTasks = useMediaTaskStore(s => s.allTasks)
  return useMemo(
    () => allTasks.filter(t => t.status === 'Completed'),
    [allTasks]
  )
}

export const useUrgentWaitingTasks = () => {
  const waitingTasks = useMediaTaskStore(s => s.waitingTasks)
  return useMemo(
    () => waitingTasks.filter(t => t.priority === 'GẤP'),
    [waitingTasks]
  )
}
