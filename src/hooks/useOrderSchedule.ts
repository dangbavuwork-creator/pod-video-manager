import { useEffect, useState, useCallback } from 'react'
import {
  subscribeSchedule, subscribeMyUrgentRequest,
  subscribePendingRequests, isOrderOpen, isRequestValid,
  createUrgentRequest, approveUrgentRequest, rejectUrgentRequest,
} from '@/lib/firebase/scheduleService'
import { useCurrentUser } from './useAuth'
import { useUIStore } from '@/stores/uiStore'
import type { OrderSchedule, UrgentRequest } from '@/types'
import { DEFAULT_SCHEDULE } from '@/lib/firebase/scheduleService'

// ============================================================
// useOrderSchedule — realtime schedule + check open
// Dùng ở Seller pages
// ============================================================

export const useOrderSchedule = () => {
  const user = useCurrentUser()
  const addToast = useUIStore(s => s.addToast)

  const [schedule,      setSchedule]      = useState<OrderSchedule>({ id: 'config', ...DEFAULT_SCHEDULE })
  const [myRequest,     setMyRequest]     = useState<UrgentRequest | null>(null)
  const [orderOpen,     setOrderOpen]     = useState(false)
  const [submitting,    setSubmitting]    = useState(false)
  // Countdown timer state (seconds left)
  const [secondsLeft,   setSecondsLeft]   = useState<number | null>(null)

  // Realtime schedule
  useEffect(() => {
    const unsub = subscribeSchedule(s => {
      setSchedule(s)
      setOrderOpen(isOrderOpen(s))
    })
    return () => unsub()
  }, [])

  // Realtime seller's urgent request
  useEffect(() => {
    if (!user?.uid) return
    const unsub = subscribeMyUrgentRequest(user.uid, req => {
      setMyRequest(req)
    })
    return () => unsub()
  }, [user?.uid])

  // Check every 30s nếu order vừa đóng/mở
  useEffect(() => {
    const timer = setInterval(() => {
      setOrderOpen(isOrderOpen(schedule))
    }, 30_000)
    return () => clearInterval(timer)
  }, [schedule])

  // Countdown timer khi có approved request
  useEffect(() => {
    if (!myRequest || myRequest.status !== 'approved' || !myRequest.expiresAt) {
      setSecondsLeft(null)
      return
    }
    const tick = () => {
      const left = Math.max(0, Math.floor((myRequest.expiresAt!.getTime() - Date.now()) / 1000))
      setSecondsLeft(left)
      if (left === 0) setSecondsLeft(null)
    }
    tick()
    const interval = setInterval(tick, 1000)
    return () => clearInterval(interval)
  }, [myRequest])

  // Derived: seller có được order không?
  const canOrder = orderOpen || isRequestValid(myRequest)

  const submitUrgentRequest = useCallback(async (reason?: string) => {
    if (!user) return
    // Nếu đã có pending request thì không gửi thêm
    if (myRequest?.status === 'pending') {
      addToast('Bạn đã có request đang chờ duyệt', 'warning')
      return
    }
    setSubmitting(true)
    try {
      await createUrgentRequest(user.uid, user.name, reason)
      addToast('Đã gửi yêu cầu mở order khẩn cấp!', 'success')
    } catch {
      addToast('Gửi yêu cầu thất bại', 'error')
    } finally {
      setSubmitting(false)
    }
  }, [user, myRequest, addToast])

  return {
    schedule,
    orderOpen,
    canOrder,
    myRequest,
    secondsLeft,
    submitting,
    submitUrgentRequest,
  }
}

// ============================================================
// useAdminRequests — Admin xem và xử lý urgent requests
// ============================================================

export const useAdminRequests = () => {
  const addToast = useUIStore(s => s.addToast)
  const [requests,  setRequests]  = useState<UrgentRequest[]>([])
  const [approving, setApproving] = useState<string | null>(null)

  useEffect(() => {
    const unsub = subscribePendingRequests(setRequests)
    return () => unsub()
  }, [])

  const approve = useCallback(async (requestId: string, sellerName: string) => {
    setApproving(requestId)
    try {
      await approveUrgentRequest(requestId)
      addToast(`Đã mở order 10 phút cho ${sellerName}`, 'success')
    } catch {
      addToast('Duyệt thất bại', 'error')
    } finally {
      setApproving(null)
    }
  }, [addToast])

  const reject = useCallback(async (requestId: string) => {
    try {
      await rejectUrgentRequest(requestId)
      addToast('Đã từ chối yêu cầu', 'info')
    } catch {
      addToast('Từ chối thất bại', 'error')
    }
  }, [addToast])

  return { requests, approving, approve, reject }
}
