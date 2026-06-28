import {
  addDoc,
  updateDoc,
  doc,
  query,
  where,
  limit,
  getDocs,
  onSnapshot,
  serverTimestamp,
  writeBatch,
  increment,
  getDoc,
  collection,
  type QueryDocumentSnapshot,
  type DocumentData,
  type QuerySnapshot,
} from 'firebase/firestore'
import { db } from './config'
import { tasksRef, taskDocRef, COLLECTIONS } from './collections'
import type { Task, CreateTaskInput, TaskFilters, KpiDaily, KpiMonthly } from '@/types'
import { format } from 'date-fns'

const PAGE_SIZE = 50

// ─── helpers ─────────────────────────────────────────────────
const toDate = (v: unknown): Date => {
  if (v && typeof (v as any).toDate === 'function') return (v as any).toDate()
  if (v instanceof Date) return v
  return new Date()
}

const docToTask = (id: string, data: DocumentData): Task => ({
  id,
  sellerId:     data['sellerId']    ?? '',
  sellerName:   data['sellerName']  ?? '',
  priority:     data['priority']    ?? 'NONE',
  status:       data['status']      ?? 'Waiting',
  quantity:     data['quantity']    ?? 0,
  image:        data['image']       ?? undefined,
  note:         data['note']        ?? undefined,
  channel:      data['channel']     ?? undefined,
  supporter:    data['supporter']   ?? undefined,
  assignedTo:   data['assignedTo']  ?? undefined,
  assignedName: data['assignedName'] ?? undefined,
  done:         data['done']        ?? false,
  createdAt:    toDate(data['createdAt']),
  completedAt:  data['completedAt'] ? toDate(data['completedAt']) : undefined,
  archived:     data['archived']    ?? false,
})

const sortByCreatedDesc = (a: Task, b: Task) =>
  b.createdAt.getTime() - a.createdAt.getTime()

const kpiDailyId   = (uid: string, date: string)  => `${date}_${uid}`
const kpiMonthlyId = (uid: string, month: string) => `${month}_${uid}`

// ============================================================
// CREATE TASK
// ============================================================
export const createTask = async (
  sellerId: string,
  sellerName: string,
  input: CreateTaskInput
): Promise<string> => {
  const ref  = tasksRef()
  const data: DocumentData = {
    sellerId,
    sellerName,
    priority:     input.priority,
    status:       'Waiting',
    quantity:     input.quantity,
    image:        input.image     ?? null,
    note:         input.note      ?? null,
    channel:      input.channel   ?? null,
    supporter:    input.supporter ?? null,
    assignedTo:   null,
    assignedName: null,
    done:         false,
    createdAt:    serverTimestamp(),
    completedAt:  null,
    archived:     false,
  }
  const docRef = await addDoc(ref, data)
  return docRef.id
}

// ============================================================
// ACCEPT TASK
// ============================================================
export const acceptTask = async (
  taskId: string,
  mediaId: string,
  mediaName: string
) => {
  await updateDoc(doc(db, COLLECTIONS.TASKS, taskId), {
    assignedTo:   mediaId,
    assignedName: mediaName,
    status:       'Doing',
  })
}

// ============================================================
// COMPLETE TASK
// ============================================================
export const completeTask = async (
  taskId: string,
  mediaId: string,
  mediaName: string,
  quantity: number
) => {
  const now    = new Date()
  const date   = format(now, 'yyyy-MM-dd')
  const month  = format(now, 'yyyy-MM')
  const dId    = kpiDailyId(mediaId, date)
  const mId    = kpiMonthlyId(mediaId, month)

  const dailyRef   = doc(db, COLLECTIONS.KPI_DAILY, dId)
  const monthlyRef = doc(db, COLLECTIONS.KPI_MONTHLY, mId)
  const [dailySnap, monthlySnap] = await Promise.all([
    getDoc(dailyRef),
    getDoc(monthlyRef),
  ])

  const batch = writeBatch(db)

  batch.update(doc(db, COLLECTIONS.TASKS, taskId), {
    status:      'Completed',
    done:        true,
    completedAt: serverTimestamp(),
  })

  if (dailySnap.exists()) {
    batch.update(dailyRef, { videos: increment(quantity), tasks: increment(1) })
  } else {
    const d: Omit<KpiDaily, 'id'> = { date, userId: mediaId, userName: mediaName, videos: quantity, tasks: 1 }
    batch.set(dailyRef, d)
  }

  if (monthlySnap.exists()) {
    batch.update(monthlyRef, { videos: increment(quantity), tasks: increment(1) })
  } else {
    const m: Omit<KpiMonthly, 'id'> = { month, userId: mediaId, userName: mediaName, videos: quantity, tasks: 1 }
    batch.set(monthlyRef, m)
  }

  await batch.commit()
}

// ============================================================
// REALTIME — Admin: tất cả task (subscribeAllTasks)
// Không dùng orderBy → không cần composite index
// ============================================================
export const subscribeAllTasks = (
  filters: TaskFilters,
  callback: (tasks: Task[]) => void
) => {
  const col = collection(db, COLLECTIONS.TASKS)
  const constraints: any[] = [where('archived', '==', false)]

  // Chỉ thêm 1 where filter tại 1 thời điểm để tránh cần composite index
  // Ưu tiên: status > priority > sellerId > mediaId
  if (filters.status && filters.status !== 'all')
    constraints.push(where('status', '==', filters.status))
  else if (filters.priority && filters.priority !== 'all')
    constraints.push(where('priority', '==', filters.priority))
  else if (filters.sellerId)
    constraints.push(where('sellerId', '==', filters.sellerId))
  else if (filters.mediaId)
    constraints.push(where('assignedTo', '==', filters.mediaId))

  constraints.push(limit(200))

  const q = query(col, ...constraints)
  return onSnapshot(q,
    (snap: QuerySnapshot<DocumentData>) => {
      let tasks = snap.docs.map(d => docToTask(d.id, d.data()))

      // Filter thêm ở client-side
      if (filters.status && filters.status !== 'all')
        tasks = tasks.filter(t => t.status === filters.status)
      if (filters.priority && filters.priority !== 'all')
        tasks = tasks.filter(t => t.priority === filters.priority)
      if (filters.sellerId)
        tasks = tasks.filter(t => t.sellerId === filters.sellerId)
      if (filters.mediaId)
        tasks = tasks.filter(t => t.assignedTo === filters.mediaId)
      if (filters.search) {
        const q = filters.search.toLowerCase()
        tasks = tasks.filter(t =>
          t.sellerName.toLowerCase().includes(q) ||
          t.note?.toLowerCase().includes(q) ||
          t.channel?.toLowerCase().includes(q)
        )
      }

      // Sort client-side
      tasks.sort(sortByCreatedDesc)
      callback(tasks)
    },
    (err) => console.error('[subscribeAllTasks]', err.message)
  )
}

// ============================================================
// REALTIME — Waiting tasks (Media board)
// ============================================================
export const subscribeAvailableTasks = (callback: (tasks: Task[]) => void) => {
  const col = collection(db, COLLECTIONS.TASKS)
  const q   = query(
    col,
    where('status',   '==', 'Waiting'),
    where('archived', '==', false),
    limit(100)
  )
  return onSnapshot(q,
    (snap: QuerySnapshot<DocumentData>) => {
      const tasks = snap.docs.map(d => docToTask(d.id, d.data()))
      const order: Record<string, number> = { 'GẤP': 0, NORMAL: 1, NONE: 2 }
      tasks.sort((a, b) => {
        const pd = (order[a.priority] ?? 2) - (order[b.priority] ?? 2)
        return pd !== 0 ? pd : sortByCreatedDesc(a, b)
      })
      callback(tasks)
    },
    (err) => console.error('[subscribeAvailableTasks]', err.message)
  )
}

// ============================================================
// REALTIME — My tasks (Media)
// ============================================================
export const subscribeMyTasks = (
  mediaId: string,
  callback: (tasks: Task[]) => void
) => {
  const col = collection(db, COLLECTIONS.TASKS)
  const q   = query(
    col,
    where('assignedTo', '==', mediaId),
    where('archived',   '==', false),
    limit(100)
  )
  return onSnapshot(q,
    (snap: QuerySnapshot<DocumentData>) => {
      const tasks = snap.docs.map(d => docToTask(d.id, d.data()))
      tasks.sort(sortByCreatedDesc)
      callback(tasks)
    },
    (err) => console.error('[subscribeMyTasks]', err.message)
  )
}

// ============================================================
// REALTIME — Seller tasks
// ============================================================
export const subscribeSellerTasks = (
  sellerId: string,
  callback: (tasks: Task[]) => void
) => {
  const col = collection(db, COLLECTIONS.TASKS)
  const q   = query(
    col,
    where('sellerId', '==', sellerId),
    where('archived', '==', false),
    limit(100)
  )
  return onSnapshot(q,
    (snap: QuerySnapshot<DocumentData>) => {
      const tasks = snap.docs.map(d => docToTask(d.id, d.data()))
      tasks.sort(sortByCreatedDesc)
      callback(tasks)
    },
    (err) => console.error('[subscribeSellerTasks]', err.message)
  )
}

// ============================================================
// REALTIME — Seller tasks by status
// ============================================================
export const subscribeSellerTasksByStatus = (
  sellerId: string,
  status: string | null,
  callback: (tasks: Task[]) => void
) => {
  const col = collection(db, COLLECTIONS.TASKS)
  // Nếu có status filter: dùng sellerId + status (2 where trên cùng document, ok)
  // Nếu không: chỉ dùng sellerId
  const constraints: any[] = [where('sellerId', '==', sellerId)]
  if (status && status !== 'all')
    constraints.push(where('status', '==', status))
  constraints.push(where('archived', '==', false))
  constraints.push(limit(100))

  const q = query(col, ...constraints)
  return onSnapshot(q,
    (snap: QuerySnapshot<DocumentData>) => {
      const tasks = snap.docs.map(d => docToTask(d.id, d.data()))
      tasks.sort(sortByCreatedDesc)
      callback(tasks)
    },
    (err) => {
      console.error('[subscribeSellerTasksByStatus]', err.message)
      // Fallback: query chỉ sellerId rồi filter client-side
      const fallbackQ = query(col, where('sellerId', '==', sellerId), limit(100))
      onSnapshot(fallbackQ, (snap2: QuerySnapshot<DocumentData>) => {
        let tasks = snap2.docs.map(d => docToTask(d.id, d.data()))
        if (status && status !== 'all')
          tasks = tasks.filter(t => t.status === status)
        tasks = tasks.filter(t => !t.archived)
        tasks.sort(sortByCreatedDesc)
        callback(tasks)
      })
    }
  )
}

// ============================================================
// ARCHIVE OLD TASKS
// ============================================================
export const archiveOldTasks = async (): Promise<number> => {
  const sevenDaysAgo = new Date()
  sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7)

  const col  = collection(db, COLLECTIONS.TASKS)
  const snap = await getDocs(query(
    col,
    where('archived', '==', false),
    limit(100)
  ))
  if (snap.empty) return 0

  // Filter client-side
  const toArchive = snap.docs.filter(d => {
    const created = toDate(d.data()['createdAt'])
    return created < sevenDaysAgo
  })
  if (toArchive.length === 0) return 0

  const batch = writeBatch(db)
  toArchive.forEach(d => {
    batch.set(doc(db, COLLECTIONS.ARCHIVED, d.id), { ...d.data(), archived: true })
    batch.update(doc(db, COLLECTIONS.TASKS, d.id), { archived: true })
  })
  await batch.commit()
  return toArchive.length
}

export const getTask = async (taskId: string): Promise<Task | null> => {
  const snap = await getDoc(taskDocRef(taskId))
  return snap.exists() ? snap.data() : null
}

// Keep for paginated fallback (admin)
export const getTasksPaginated = async (
  filters: TaskFilters,
  cursor?: QueryDocumentSnapshot<Task>
): Promise<{ tasks: Task[]; lastDoc: QueryDocumentSnapshot<Task> | null }> => {
  const col = collection(db, COLLECTIONS.TASKS)
  const constraints: any[] = [where('archived', '==', false)]

  if (filters.status && filters.status !== 'all')
    constraints.push(where('status', '==', filters.status))
  else if (filters.sellerId)
    constraints.push(where('sellerId', '==', filters.sellerId))

  constraints.push(limit(PAGE_SIZE))

  const snap  = await getDocs(query(col, ...constraints))
  let tasks = snap.docs.map(d => docToTask(d.id, d.data()))

  // Client-side filters
  if (filters.priority && filters.priority !== 'all')
    tasks = tasks.filter(t => t.priority === filters.priority)
  if (filters.search) {
    const sq = filters.search.toLowerCase()
    tasks = tasks.filter(t =>
      t.sellerName.toLowerCase().includes(sq) ||
      t.note?.toLowerCase().includes(sq) ||
      t.channel?.toLowerCase().includes(sq)
    )
  }
  tasks.sort(sortByCreatedDesc)

  return { tasks, lastDoc: null }
}
