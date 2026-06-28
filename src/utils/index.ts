import { type ClassValue, clsx } from 'clsx'
import { twMerge } from 'tailwind-merge'
import { format, formatDistanceToNow, isToday, isYesterday } from 'date-fns'
import { vi } from 'date-fns/locale'
import * as XLSX from 'xlsx'
import type { TaskPriority, TaskStatus, KpiDaily, KpiMonthly } from '@/types'

// ============================================================
// CN — Tailwind class merger
// ============================================================

export const cn = (...inputs: ClassValue[]) => twMerge(clsx(inputs))

// ============================================================
// DATE FORMATTERS
// ============================================================

export const formatDate = (date: Date | undefined): string => {
  if (!date) return '—'
  if (isToday(date)) return `Hôm nay ${format(date, 'HH:mm')}`
  if (isYesterday(date)) return `Hôm qua ${format(date, 'HH:mm')}`
  return format(date, 'dd/MM/yyyy HH:mm')
}

export const formatShortDate = (date: Date | undefined): string => {
  if (!date) return '—'
  return format(date, 'dd/MM')
}

export const formatRelative = (date: Date | undefined): string => {
  if (!date) return '—'
  return formatDistanceToNow(date, { addSuffix: true, locale: vi })
}

export const formatMonth = (date: Date): string => format(date, 'yyyy-MM')
export const formatDay = (date: Date): string => format(date, 'yyyy-MM-dd')

// ============================================================
// CLOUDINARY URL TRANSFORMER (inlined here to avoid circular import)
// ============================================================

export const getOptimizedUrl = (
  url: string,
  options: { width?: number; height?: number; quality?: number } = {}
): string => {
  const { width = 400, height = 300, quality = 80 } = options
  return url.replace(
    '/upload/',
    `/upload/w_${width},h_${height},c_fill,q_${quality},f_auto/`
  )
}

// ============================================================
// PRIORITY & STATUS CONFIGS
// ============================================================

export const priorityConfig: Record<TaskPriority, { label: string; color: string; badge: string }> = {
  'GẤP': {
    label: 'GẤP',
    color: 'text-red-500',
    badge: 'bg-red-500/10 text-red-500 border border-red-500/20',
  },
  'NORMAL': {
    label: 'NORMAL',
    color: 'text-blue-500',
    badge: 'bg-blue-500/10 text-blue-500 border border-blue-500/20',
  },
  'NONE': {
    label: 'NONE',
    color: 'text-zinc-400',
    badge: 'bg-zinc-500/10 text-zinc-400 border border-zinc-500/20',
  },
}

export const statusConfig: Record<TaskStatus, { label: string; badge: string; dot: string }> = {
  Waiting: {
    label: 'Chờ nhận',
    badge: 'bg-zinc-500/10 text-zinc-400 border border-zinc-500/20',
    dot: 'bg-zinc-400',
  },
  Doing: {
    label: 'Đang làm',
    badge: 'bg-orange-500/10 text-orange-400 border border-orange-500/20',
    dot: 'bg-orange-400',
  },
  Completed: {
    label: 'Hoàn thành',
    badge: 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20',
    dot: 'bg-emerald-400',
  },
}

// ============================================================
// EXPORT EXCEL
// ============================================================

export const exportKpiToExcel = (
  dailyData: KpiDaily[],
  monthlyData: KpiMonthly[],
  filename?: string
) => {
  const wb = XLSX.utils.book_new()

  const dailyRows = dailyData.map((r) => ({
    'Ngày': r.date,
    'Tên Media': r.userName,
    'Video hoàn thành': r.videos,
    'Task hoàn thành': r.tasks,
  }))
  const ws1 = XLSX.utils.json_to_sheet(dailyRows)
  ws1['!cols'] = [{ wch: 14 }, { wch: 20 }, { wch: 18 }, { wch: 18 }]
  XLSX.utils.book_append_sheet(wb, ws1, 'KPI Theo Ngày')

  const monthlyRows = monthlyData.map((r) => ({
    'Tháng': r.month,
    'Tên Media': r.userName,
    'Video hoàn thành': r.videos,
    'Task hoàn thành': r.tasks,
  }))
  const ws2 = XLSX.utils.json_to_sheet(monthlyRows)
  ws2['!cols'] = [{ wch: 10 }, { wch: 20 }, { wch: 18 }, { wch: 18 }]
  XLSX.utils.book_append_sheet(wb, ws2, 'KPI Theo Tháng')

  const name = filename ?? `KPI_POD_${format(new Date(), 'yyyyMMdd_HHmm')}.xlsx`
  XLSX.writeFile(wb, name)
}

// ============================================================
// HELPERS
// ============================================================

export const truncate = (str: string | undefined, max: number): string => {
  if (!str) return '—'
  return str.length > max ? str.slice(0, max) + '…' : str
}

export const getLastNMonths = (n: number): string[] => {
  const months: string[] = []
  const now = new Date()
  for (let i = 0; i < n; i++) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1)
    months.push(format(d, 'yyyy-MM'))
  }
  return months.reverse()
}

export const groupKpiByUser = (
  data: KpiDaily[]
): { userId: string; userName: string; videos: number; tasks: number }[] => {
  const map = new Map<string, { userId: string; userName: string; videos: number; tasks: number }>()
  for (const row of data) {
    const existing = map.get(row.userId)
    if (existing) {
      existing.videos += row.videos
      existing.tasks += row.tasks
    } else {
      map.set(row.userId, {
        userId: row.userId,
        userName: row.userName,
        videos: row.videos,
        tasks: row.tasks,
      })
    }
  }
  return [...map.values()].sort((a, b) => b.videos - a.videos)
}
