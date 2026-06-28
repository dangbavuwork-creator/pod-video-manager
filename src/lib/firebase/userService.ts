import {
  getDocs, getDoc, query, where,
  onSnapshot, updateDoc, doc, collection, limit,
  type QuerySnapshot, type DocumentData,
} from 'firebase/firestore'
import { db } from './config'
import { COLLECTIONS, userDocRef } from './collections'
import type { User, UserRole } from '@/types'

// ─── helper ──────────────────────────────────────────────────
const toDate = (v: unknown): Date => {
  if (v && typeof (v as any).toDate === 'function') return (v as any).toDate()
  if (v instanceof Date) return v
  return new Date()
}

const docToUser = (id: string, d: DocumentData): User => ({
  uid:       id,
  name:      d['name']      ?? '',
  email:     d['email']     ?? '',
  role:      d['role']      ?? 'media',
  avatar:    d['avatar']    ?? undefined,
  isOnline:  d['isOnline']  ?? false,
  lastSeen:  d['lastSeen']  ? toDate(d['lastSeen']) : undefined,
  createdAt: toDate(d['createdAt']),
})

// ============================================================
// GET ALL USERS — chỉ getDocs toàn collection, sort client-side
// ============================================================
export const getAllUsers = async (): Promise<User[]> => {
  const col  = collection(db, COLLECTIONS.USERS)
  const snap = await getDocs(query(col, limit(200)))
  const users = snap.docs.map(d => docToUser(d.id, d.data()))
  users.sort((a, b) => a.name.localeCompare(b.name, 'vi'))
  return users
}

// ============================================================
// GET USERS BY ROLE — chỉ where('role'), sort client-side
// ============================================================
export const getUsersByRole = async (role: UserRole): Promise<User[]> => {
  const col  = collection(db, COLLECTIONS.USERS)
  const q    = query(col, where('role', '==', role), limit(100))
  const snap = await getDocs(q)
  const users = snap.docs.map(d => docToUser(d.id, d.data()))
  users.sort((a, b) => a.name.localeCompare(b.name, 'vi'))
  return users
}

// ============================================================
// REALTIME — Online users (chỉ where role + isOnline)
// 2 where fields trên 2 field khác nhau cần index
// → dùng chỉ where('role'), filter isOnline client-side
// ============================================================
export const subscribeOnlineUsers = (
  role: UserRole,
  callback: (count: number, users: User[]) => void
) => {
  const col = collection(db, COLLECTIONS.USERS)
  const q   = query(col, where('role', '==', role), limit(100))
  return onSnapshot(q,
    (snap: QuerySnapshot<DocumentData>) => {
      const all    = snap.docs.map(d => docToUser(d.id, d.data()))
      const online = all.filter(u => u.isOnline)
      callback(online.length, online)
    },
    (err) => console.error('[subscribeOnlineUsers]', err.message)
  )
}

// ============================================================
// UPDATE USER PROFILE
// ============================================================
export const updateUserProfile = async (
  uid: string,
  data: Partial<Pick<User, 'name' | 'avatar' | 'role'>>
) => {
  await updateDoc(doc(db, COLLECTIONS.USERS, uid), data)
}

// ============================================================
// GET SINGLE USER
// ============================================================
export const getUser = async (uid: string): Promise<User | null> => {
  const ref  = userDocRef(uid)
  const snap = await getDoc(ref)
  if (!snap.exists()) return null
  return snap.data()
}
