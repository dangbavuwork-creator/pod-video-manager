import {
  query, where, getDocs, limit,
  onSnapshot, collection, doc, getDoc,
  type QuerySnapshot, type DocumentData,
} from 'firebase/firestore'
import { db } from './config'
import { COLLECTIONS } from './collections'
import type { KpiDaily, KpiMonthly } from '@/types'
import { format } from 'date-fns'

// ─── helpers ─────────────────────────────────────────────────
const toDate = (v: unknown): Date => {
  if (v && typeof (v as any).toDate === 'function') return (v as any).toDate()
  if (v instanceof Date) return v
  return new Date()
}

const docToKpiDaily = (id: string, d: DocumentData): KpiDaily => ({
  id,
  date:     d['date']     ?? '',
  userId:   d['userId']   ?? '',
  userName: d['userName'] ?? '',
  videos:   d['videos']   ?? 0,
  tasks:    d['tasks']    ?? 0,
})

const docToKpiMonthly = (id: string, d: DocumentData): KpiMonthly => ({
  id,
  month:    d['month']    ?? '',
  userId:   d['userId']   ?? '',
  userName: d['userName'] ?? '',
  videos:   d['videos']   ?? 0,
  tasks:    d['tasks']    ?? 0,
})

// ============================================================
// GET KPI DAILY RANGE — chỉ where('date') range
// ============================================================
export const getKpiDailyRange = async (
  startDate: string,
  endDate: string
): Promise<KpiDaily[]> => {
  const col = collection(db, COLLECTIONS.KPI_DAILY)
  // Range query trên cùng field = ok, không cần composite index
  const q   = query(
    col,
    where('date', '>=', startDate),
    where('date', '<=', endDate),
    limit(500)
  )
  const snap = await getDocs(q)
  const data = snap.docs.map(d => docToKpiDaily(d.id, d.data()))
  data.sort((a, b) => a.date.localeCompare(b.date))
  return data
}

// ============================================================
// GET KPI MONTHLY FOR YEAR
// ============================================================
export const getKpiMonthlyForYear = async (year: string): Promise<KpiMonthly[]> => {
  const col = collection(db, COLLECTIONS.KPI_MONTHLY)
  const q   = query(
    col,
    where('month', '>=', `${year}-01`),
    where('month', '<=', `${year}-12`),
    limit(200)
  )
  const snap = await getDocs(q)
  const data = snap.docs.map(d => docToKpiMonthly(d.id, d.data()))
  data.sort((a, b) => a.month.localeCompare(b.month))
  return data
}

// ============================================================
// GET TOP MEDIA — chỉ where('month') — sort client-side
// ============================================================
export const getTopMedia = async (month?: string): Promise<KpiMonthly[]> => {
  const targetMonth = month ?? format(new Date(), 'yyyy-MM')
  const col = collection(db, COLLECTIONS.KPI_MONTHLY)
  const q   = query(col, where('month', '==', targetMonth), limit(50))
  const snap = await getDocs(q)
  const data = snap.docs.map(d => docToKpiMonthly(d.id, d.data()))
  data.sort((a, b) => b.videos - a.videos)
  return data.slice(0, 10)
}

// ============================================================
// REALTIME — Today's KPI (Admin dashboard)
// Chỉ where('date') — không cần index
// ============================================================
export const subscribeKpiToday = (callback: (kpi: KpiDaily[]) => void) => {
  const today = format(new Date(), 'yyyy-MM-dd')
  const col   = collection(db, COLLECTIONS.KPI_DAILY)
  const q     = query(col, where('date', '==', today), limit(50))
  return onSnapshot(q,
    (snap: QuerySnapshot<DocumentData>) => {
      const data = snap.docs.map(d => docToKpiDaily(d.id, d.data()))
      data.sort((a, b) => b.videos - a.videos)
      callback(data)
    },
    (err) => console.error('[subscribeKpiToday]', err.message)
  )
}

// ============================================================
// GET MEDIA KPI MONTHLY — đọc theo doc ID trực tiếp
// Không cần query phức tạp, không cần index
// ============================================================
export const getMediaKpiMonthly = async (
  userId: string,
  months: string[]
): Promise<KpiMonthly[]> => {
  const snaps = await Promise.all(
    months.map(month => getDoc(doc(db, COLLECTIONS.KPI_MONTHLY, `${month}_${userId}`)))
  )
  return months.map((month, i) => {
    const snap = snaps[i]
    if (snap.exists()) return docToKpiMonthly(snap.id, snap.data())
    return { id: `${month}_${userId}`, month, userId, userName: '', videos: 0, tasks: 0 }
  })
}

// ============================================================
// REALTIME — Media KPI monthly (subscribe từng doc theo ID)
// ============================================================
export const subscribeMediaKpiMonthly = (
  userId: string,
  months: string[],
  callback: (data: KpiMonthly[]) => void
) => {
  const cache = new Map<string, KpiMonthly>()
  const unsubs: (() => void)[] = []

  const notify = () => {
    const result = months.map(month => {
      const id = `${month}_${userId}`
      return cache.get(id) ?? { id, month, userId, userName: '', videos: 0, tasks: 0 }
    })
    callback(result)
  }

  months.forEach(month => {
    const id  = `${month}_${userId}`
    const ref = doc(db, COLLECTIONS.KPI_MONTHLY, id)
    const unsub = onSnapshot(ref, snap => {
      cache.set(id, snap.exists()
        ? docToKpiMonthly(snap.id, snap.data())
        : { id, month, userId, userName: '', videos: 0, tasks: 0 }
      )
      notify()
    })
    unsubs.push(unsub)
  })

  return () => unsubs.forEach(u => u())
}

// ============================================================
// REALTIME — Media KPI daily (chỉ where userId)
// ============================================================
export const subscribeMediaKpiDaily = (
  userId: string,
  callback: (data: KpiDaily[]) => void
) => {
  const col = collection(db, COLLECTIONS.KPI_DAILY)
  const q   = query(col, where('userId', '==', userId), limit(60))
  return onSnapshot(q,
    (snap: QuerySnapshot<DocumentData>) => {
      const data = snap.docs.map(d => docToKpiDaily(d.id, d.data()))
      data.sort((a, b) => b.date.localeCompare(a.date))
      callback(data)
    },
    (err) => console.error('[subscribeMediaKpiDaily]', err.message)
  )
}

// ============================================================
// EXPORT
// ============================================================
export const getKpiForExport = async (options: {
  type: 'daily' | 'monthly'
  start: string
  end: string
}): Promise<(KpiDaily | KpiMonthly)[]> => {
  if (options.type === 'daily') return getKpiDailyRange(options.start, options.end)
  return getKpiMonthlyForYear(options.start.slice(0, 4))
}
