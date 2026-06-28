// ============================================================
// ENUMS
// ============================================================

export type UserRole = 'admin' | 'seller' | 'media'

export type TaskStatus = 'Waiting' | 'Doing' | 'Completed'

export type TaskPriority = 'GẤP' | 'NORMAL' | 'NONE'

// ============================================================
// USERS
// ============================================================

export interface User {
  uid: string
  name: string
  email: string
  role: UserRole
  avatar?: string
  isOnline?: boolean
  lastSeen?: Date
  createdAt: Date
}

// ============================================================
// TASKS
// ============================================================

export interface Task {
  id: string
  // Seller info
  sellerId: string
  sellerName: string
  // Task details
  priority: TaskPriority
  status: TaskStatus
  quantity: number
  image?: string          // Cloudinary URL
  note?: string
  channel?: string
  supporter?: string
  // Assignment
  assignedTo?: string     // Media uid
  assignedName?: string
  done: boolean
  // Timestamps
  createdAt: Date
  completedAt?: Date
  // Archive flag
  archived?: boolean
}

export interface CreateTaskInput {
  priority: TaskPriority
  quantity: number
  image?: string
  note?: string
  channel?: string
  supporter?: string
}

// ============================================================
// KPI
// ============================================================

export interface KpiDaily {
  id: string              // Format: "2026-06-18_uid123"
  date: string            // "2026-06-18"
  userId: string
  userName: string
  videos: number          // = sum of quantity of completed tasks
  tasks: number           // = count of completed tasks
}

export interface KpiMonthly {
  id: string              // Format: "2026-06_uid123"
  month: string           // "2026-06"
  userId: string
  userName: string
  videos: number
  tasks: number
}

// ============================================================
// FILTERS
// ============================================================

export interface TaskFilters {
  date?: string
  sellerId?: string
  priority?: TaskPriority | 'all'
  status?: TaskStatus | 'all'
  mediaId?: string
  channel?: string
  search?: string
}

// ============================================================
// EXPORT
// ============================================================

export interface ExportOptions {
  range: 'day' | 'week' | 'month'
  groupBy: 'media' | 'seller'
  date?: string
  month?: string
}

export interface ExportRow {
  media?: string
  seller?: string
  tasks: number
  videos: number
  date?: string
  month?: string
}

// ============================================================
// DASHBOARD STATS
// ============================================================

export interface AdminStats {
  totalTasks: number
  urgentTasks: number
  normalTasks: number
  doingTasks: number
  completedTasks: number
  onlineMedia: number
}

// ============================================================
// AUTH
// ============================================================

export interface AuthState {
  user: User | null
  loading: boolean
  error: string | null
}

// ============================================================
// ORDER SCHEDULE (Admin cấu hình khung giờ order)
// ============================================================

export interface OrderShift {
  enabled: boolean
  start: string   // "08:00"
  end: string     // "11:30"
  label: string   // "Ca sáng"
}

export interface OrderSchedule {
  id: string
  shifts: OrderShift[]
  updatedAt?: Date
}

// ============================================================
// URGENT REQUEST (Seller xin mở order ngoài giờ)
// ============================================================

export type UrgentRequestStatus = 'pending' | 'approved' | 'rejected' | 'expired'

export interface UrgentRequest {
  id: string
  sellerId: string
  sellerName: string
  reason?: string
  status: UrgentRequestStatus
  createdAt: Date
  approvedAt?: Date
  expiresAt?: Date   // approvedAt + 10 phút
}
