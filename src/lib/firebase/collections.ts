import {
  collection,
  doc,
  CollectionReference,
  DocumentReference,
  FirestoreDataConverter,
  QueryDocumentSnapshot,
  Timestamp,
} from 'firebase/firestore'
import { db } from './config'
import type { Task, User, KpiDaily, KpiMonthly } from '@/types'

// ============================================================
// COLLECTION NAMES
// ============================================================

export const COLLECTIONS = {
  USERS: 'users',
  TASKS: 'tasks',
  ARCHIVED: 'archived_tasks',
  KPI_DAILY: 'kpi_daily',
  KPI_MONTHLY: 'kpi_monthly',
} as const

// ============================================================
// DATA CONVERTERS
// Convert Firestore Timestamps to JS Dates automatically
// ============================================================

const toDate = (val: unknown): Date => {
  if (val instanceof Timestamp) return val.toDate()
  if (val instanceof Date) return val
  return new Date()
}

export const userConverter: FirestoreDataConverter<User> = {
  toFirestore(user: User) {
    return {
      name: user.name,
      email: user.email,
      role: user.role,
      avatar: user.avatar ?? null,
      isOnline: user.isOnline ?? false,
      lastSeen: user.lastSeen ?? null,
      createdAt: user.createdAt,
    }
  },
  fromFirestore(snapshot: QueryDocumentSnapshot): User {
    const d = snapshot.data()
    return {
      uid: snapshot.id,
      name: d.name,
      email: d.email,
      role: d.role,
      avatar: d.avatar ?? undefined,
      isOnline: d.isOnline ?? false,
      lastSeen: d.lastSeen ? toDate(d.lastSeen) : undefined,
      createdAt: toDate(d.createdAt),
    }
  },
}

export const taskConverter: FirestoreDataConverter<Task> = {
  toFirestore(task: Task) {
    return {
      sellerId: task.sellerId,
      sellerName: task.sellerName,
      priority: task.priority,
      status: task.status,
      quantity: task.quantity,
      image: task.image ?? null,
      note: task.note ?? null,
      channel: task.channel ?? null,
      supporter: task.supporter ?? null,
      assignedTo: task.assignedTo ?? null,
      assignedName: task.assignedName ?? null,
      done: task.done,
      createdAt: task.createdAt,
      completedAt: task.completedAt ?? null,
      archived: task.archived ?? false,
    }
  },
  fromFirestore(snapshot: QueryDocumentSnapshot): Task {
    const d = snapshot.data()
    return {
      id: snapshot.id,
      sellerId: d.sellerId,
      sellerName: d.sellerName,
      priority: d.priority,
      status: d.status,
      quantity: d.quantity,
      image: d.image ?? undefined,
      note: d.note ?? undefined,
      channel: d.channel ?? undefined,
      supporter: d.supporter ?? undefined,
      assignedTo: d.assignedTo ?? undefined,
      assignedName: d.assignedName ?? undefined,
      done: d.done ?? false,
      createdAt: toDate(d.createdAt),
      completedAt: d.completedAt ? toDate(d.completedAt) : undefined,
      archived: d.archived ?? false,
    }
  },
}

export const kpiDailyConverter: FirestoreDataConverter<KpiDaily> = {
  toFirestore(kpi: KpiDaily) {
    return {
      date: kpi.date,
      userId: kpi.userId,
      userName: kpi.userName,
      videos: kpi.videos,
      tasks: kpi.tasks,
    }
  },
  fromFirestore(snapshot: QueryDocumentSnapshot): KpiDaily {
    const d = snapshot.data()
    return {
      id: snapshot.id,
      date: d.date,
      userId: d.userId,
      userName: d.userName,
      videos: d.videos ?? 0,
      tasks: d.tasks ?? 0,
    }
  },
}

export const kpiMonthlyConverter: FirestoreDataConverter<KpiMonthly> = {
  toFirestore(kpi: KpiMonthly) {
    return {
      month: kpi.month,
      userId: kpi.userId,
      userName: kpi.userName,
      videos: kpi.videos,
      tasks: kpi.tasks,
    }
  },
  fromFirestore(snapshot: QueryDocumentSnapshot): KpiMonthly {
    const d = snapshot.data()
    return {
      id: snapshot.id,
      month: d.month,
      userId: d.userId,
      userName: d.userName,
      videos: d.videos ?? 0,
      tasks: d.tasks ?? 0,
    }
  },
}

// ============================================================
// TYPED COLLECTION REFERENCES
// ============================================================

export const usersRef = (): CollectionReference<User> =>
  collection(db, COLLECTIONS.USERS).withConverter(userConverter)

export const tasksRef = (): CollectionReference<Task> =>
  collection(db, COLLECTIONS.TASKS).withConverter(taskConverter)

export const archivedRef = (): CollectionReference<Task> =>
  collection(db, COLLECTIONS.ARCHIVED).withConverter(taskConverter)

export const kpiDailyRef = (): CollectionReference<KpiDaily> =>
  collection(db, COLLECTIONS.KPI_DAILY).withConverter(kpiDailyConverter)

export const kpiMonthlyRef = (): CollectionReference<KpiMonthly> =>
  collection(db, COLLECTIONS.KPI_MONTHLY).withConverter(kpiMonthlyConverter)

export const userDocRef = (uid: string): DocumentReference<User> =>
  doc(db, COLLECTIONS.USERS, uid).withConverter(userConverter)

export const taskDocRef = (taskId: string): DocumentReference<Task> =>
  doc(db, COLLECTIONS.TASKS, taskId).withConverter(taskConverter)
