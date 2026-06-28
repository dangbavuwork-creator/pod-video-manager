import { useEffect, useRef } from 'react'
import { useMediaTaskStore } from '@/stores/mediaTaskStore'
import { useCurrentUser } from './useAuth'
import { useUIStore } from '@/stores/uiStore'
import type { Task } from '@/types'

// ============================================================
// Đọc waitingTasks từ store (đã có listener rồi)
// Không tạo listener mới
// ============================================================

export const useTaskNotifications = () => {
  const user        = useCurrentUser()
  const addToast    = useUIStore(s => s.addToast)
  const waitingTasks = useMediaTaskStore(s => s.waitingTasks)

  const knownIds    = useRef<Set<string>>(new Set())
  const initialized = useRef(false)

  // Đếm badge cho sidebar
  const urgentCount  = waitingTasks.filter(t => t.priority === 'GẤP').length
  const waitingCount = waitingTasks.length

  useEffect(() => {
    if (user?.role !== 'media') return

    if (!initialized.current) {
      waitingTasks.forEach(t => knownIds.current.add(t.id))
      initialized.current = true
      return
    }

    // Phát hiện task mới
    const newTasks = waitingTasks.filter(t => !knownIds.current.has(t.id))
    newTasks.forEach(t => {
      knownIds.current.add(t.id)
      if (t.priority === 'GẤP') {
        addToast(`⚡ Task GẤP mới từ ${t.sellerName}!`, 'error', 6000)
      } else {
        addToast(`📋 Task mới từ ${t.sellerName}`, 'info', 4000)
      }
    })

    // Cleanup IDs đã biến mất
    const currentIds = new Set(waitingTasks.map(t => t.id))
    knownIds.current.forEach(id => {
      if (!currentIds.has(id)) knownIds.current.delete(id)
    })
  }, [waitingTasks, user?.role, addToast])

  return { urgentCount, waitingCount }
}
