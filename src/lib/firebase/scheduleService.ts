import {
  doc, getDoc, setDoc, onSnapshot,
  addDoc, updateDoc, collection,
  query, where, limit,
  serverTimestamp, Timestamp,
} from 'firebase/firestore'
import { db } from './config'
import type { OrderSchedule, OrderShift, UrgentRequest, UrgentRequestStatus } from '@/types'

const SCHEDULE_DOC  = 'config/order_schedule'
const URGENT_COL    = 'urgent_requests'

// ─── Converter helpers ───────────────────────────────────────

const toDate = (v: unknown): Date =>
  v instanceof Timestamp ? v.toDate() : v instanceof Date ? v : new Date()

// ============================================================
// ORDER SCHEDULE
// ============================================================

export const DEFAULT_SCHEDULE: Omit<OrderSchedule, 'id'> = {
  shifts: [
    { label: 'Ca sáng',  enabled: true, start: '08:00', end: '11:30' },
    { label: 'Ca chiều', enabled: true, start: '13:30', end: '17:00' },
  ],
}

export const getSchedule = async (): Promise<OrderSchedule> => {
  const ref  = doc(db, SCHEDULE_DOC)
  const snap = await getDoc(ref)
  if (!snap.exists()) return { id: 'config', ...DEFAULT_SCHEDULE }
  const d = snap.data()
  return {
    id:        'config',
    shifts:    d.shifts ?? DEFAULT_SCHEDULE.shifts,
    updatedAt: d.updatedAt ? toDate(d.updatedAt) : undefined,
  }
}

export const saveSchedule = async (shifts: OrderShift[]): Promise<void> => {
  const ref = doc(db, SCHEDULE_DOC)
  await setDoc(ref, { shifts, updatedAt: serverTimestamp() }, { merge: true })
}

// Realtime listener cho schedule
export const subscribeSchedule = (cb: (s: OrderSchedule) => void) => {
  const ref = doc(db, SCHEDULE_DOC)
  return onSnapshot(ref, (snap) => {
    if (!snap.exists()) { cb({ id: 'config', ...DEFAULT_SCHEDULE }); return }
    const d = snap.data()
    cb({
      id:        'config',
      shifts:    d.shifts ?? DEFAULT_SCHEDULE.shifts,
      updatedAt: d.updatedAt ? toDate(d.updatedAt) : undefined,
    })
  })
}

// ============================================================
// CHECK IF ORDER IS OPEN (chạy client-side theo giờ hiện tại)
// ============================================================

export const isOrderOpen = (schedule: OrderSchedule): boolean => {
  const now    = new Date()
  const hhmm   = `${String(now.getHours()).padStart(2,'0')}:${String(now.getMinutes()).padStart(2,'0')}`
  return schedule.shifts.some(s => s.enabled && hhmm >= s.start && hhmm < s.end)
}

// Trả về ca hiện tại (nếu đang trong giờ)
export const getCurrentShift = (schedule: OrderSchedule): OrderShift | null => {
  const now  = new Date()
  const hhmm = `${String(now.getHours()).padStart(2,'0')}:${String(now.getMinutes()).padStart(2,'0')}`
  return schedule.shifts.find(s => s.enabled && hhmm >= s.start && hhmm < s.end) ?? null
}

// Trả về ca tiếp theo
export const getNextShift = (schedule: OrderSchedule): OrderShift | null => {
  const now  = new Date()
  const hhmm = `${String(now.getHours()).padStart(2,'0')}:${String(now.getMinutes()).padStart(2,'0')}`
  return schedule.shifts
    .filter(s => s.enabled && s.start > hhmm)
    .sort((a, b) => a.start.localeCompare(b.start))[0] ?? null
}

// ============================================================
// URGENT REQUEST
// ============================================================

export const createUrgentRequest = async (
  sellerId: string,
  sellerName: string,
  reason?: string
): Promise<string> => {
  const col = collection(db, URGENT_COL)
  const ref = await addDoc(col, {
    sellerId,
    sellerName,
    reason:    reason ?? null,
    status:    'pending' as UrgentRequestStatus,
    createdAt: serverTimestamp(),
    approvedAt: null,
    expiresAt:  null,
  })
  return ref.id
}

export const approveUrgentRequest = async (requestId: string): Promise<void> => {
  const now       = new Date()
  const expiresAt = new Date(now.getTime() + 10 * 60 * 1000)  // +10 phút
  const ref       = doc(db, URGENT_COL, requestId)
  await updateDoc(ref, {
    status:     'approved' as UrgentRequestStatus,
    approvedAt: serverTimestamp(),
    expiresAt,   // lưu plain Date — converter sẽ handle
  })
}

export const rejectUrgentRequest = async (requestId: string): Promise<void> => {
  const ref = doc(db, URGENT_COL, requestId)
  await updateDoc(ref, { status: 'rejected' as UrgentRequestStatus })
}

// Realtime listener — pending requests (Admin xem)
export const subscribePendingRequests = (cb: (reqs: UrgentRequest[]) => void) => {
  const col = collection(db, URGENT_COL)
  // Chỉ 1 where field → không cần composite index
  const q = query(
    col,
    where('status', '==', 'pending'),
    limit(20)
  )
  return onSnapshot(q, (snap) => {
    const reqs = snap.docs.map(d => {
      const data = d.data()
      return {
        id:         d.id,
        sellerId:   data.sellerId,
        sellerName: data.sellerName,
        reason:     data.reason ?? undefined,
        status:     data.status,
        createdAt:  toDate(data.createdAt),
        approvedAt: data.approvedAt ? toDate(data.approvedAt) : undefined,
        expiresAt:  data.expiresAt  ? toDate(data.expiresAt)  : undefined,
      } satisfies UrgentRequest
    })
    // Sort client-side: cũ nhất lên đầu
    reqs.sort((a, b) => a.createdAt.getTime() - b.createdAt.getTime())
    cb(reqs)
  })
}

// Realtime listener — seller's own latest request
export const subscribeMyUrgentRequest = (
  sellerId: string,
  cb: (req: UrgentRequest | null) => void
) => {
  const col = collection(db, URGENT_COL)
  // Chỉ where sellerId — không kết hợp orderBy → không cần composite index
  const q = query(
    col,
    where('sellerId', '==', sellerId),
    limit(10)
  )
  return onSnapshot(q, (snap) => {
    if (snap.empty) { cb(null); return }

    const reqs = snap.docs.map(d => {
      const data = d.data()
      return {
        id:         d.id,
        sellerId:   data.sellerId,
        sellerName: data.sellerName,
        reason:     data.reason ?? undefined,
        status:     data.status,
        createdAt:  toDate(data.createdAt),
        approvedAt: data.approvedAt ? toDate(data.approvedAt) : undefined,
        expiresAt:  data.expiresAt  ? toDate(data.expiresAt)  : undefined,
      } as UrgentRequest
    })

    // Sort client-side: mới nhất lên đầu, lấy cái đầu tiên
    reqs.sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime())
    cb(reqs[0])
  })
}

// Check if an approved request is still valid (chưa hết 10 phút)
export const isRequestValid = (req: UrgentRequest | null): boolean => {
  if (!req || req.status !== 'approved') return false
  if (!req.expiresAt) return false
  return new Date() < req.expiresAt
}
