import { useState } from 'react'
import { Lock, Clock, Zap, Send, CheckCircle2, Loader2, Timer } from 'lucide-react'
import { Button } from './Button'
import { cn } from '@/utils'
import type { OrderSchedule, UrgentRequest } from '@/types'
import { getNextShift } from '@/lib/firebase/scheduleService'

interface OrderLockedOverlayProps {
  schedule: OrderSchedule
  myRequest: UrgentRequest | null
  secondsLeft: number | null
  submitting: boolean
  onSubmitUrgent: (reason?: string) => void
}

export const OrderLockedOverlay = ({
  schedule,
  myRequest,
  secondsLeft,
  submitting,
  onSubmitUrgent,
}: OrderLockedOverlayProps) => {
  const [reason,      setReason]      = useState('')
  const [showForm,    setShowForm]    = useState(false)
  const nextShift = getNextShift(schedule)

  const isPending  = myRequest?.status === 'pending'
  const isRejected = myRequest?.status === 'rejected'

  const formatTime = (s: number) => {
    const m = Math.floor(s / 60)
    const sec = s % 60
    return `${m}:${String(sec).padStart(2, '0')}`
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4"
         style={{ backdropFilter: 'blur(8px)', background: 'rgba(9,9,11,0.85)' }}>

      <div className="w-full max-w-md">
        {/* Card */}
        <div className="bg-zinc-900 border border-zinc-800 rounded-2xl overflow-hidden shadow-2xl">

          {/* Header strip */}
          <div className="h-1 bg-gradient-to-r from-zinc-700 via-zinc-600 to-zinc-700" />

          <div className="p-8 flex flex-col items-center gap-6 text-center">
            {/* Icon */}
            <div className="w-16 h-16 rounded-2xl bg-zinc-800 border border-zinc-700 flex items-center justify-center">
              <Lock size={28} className="text-zinc-400" />
            </div>

            {/* Title */}
            <div>
              <h2 className="text-lg font-semibold text-zinc-100 mb-1">Hết giờ Order</h2>
              <p className="text-sm text-zinc-500">
                Hiện tại không trong khung giờ nhận order
              </p>
            </div>

            {/* Schedule display */}
            <div className="w-full bg-zinc-800/60 rounded-xl p-4 flex flex-col gap-2">
              <p className="text-xs font-medium text-zinc-500 uppercase tracking-wide mb-1">
                Khung giờ order hôm nay
              </p>
              {schedule.shifts.filter(s => s.enabled).map((s, i) => (
                <div key={i} className="flex items-center justify-between">
                  <span className="text-sm text-zinc-400">{s.label}</span>
                  <span className="text-sm font-medium text-zinc-200 font-mono">
                    {s.start} – {s.end}
                  </span>
                </div>
              ))}
              {nextShift && (
                <div className="mt-2 pt-2 border-t border-zinc-700 flex items-center justify-between">
                  <div className="flex items-center gap-1.5 text-xs text-zinc-600">
                    <Clock size={11} />
                    Ca tiếp theo
                  </div>
                  <span className="text-xs font-medium text-indigo-400">{nextShift.start}</span>
                </div>
              )}
            </div>

            {/* Urgent request section */}
            {isPending ? (
              <div className="w-full bg-amber-500/10 border border-amber-500/20 rounded-xl p-4 flex flex-col items-center gap-2">
                <Loader2 size={20} className="text-amber-400 animate-spin" />
                <p className="text-sm font-medium text-amber-400">Đang chờ Admin duyệt...</p>
                <p className="text-xs text-zinc-500">Admin sẽ mở order 10 phút cho bạn nếu được duyệt</p>
              </div>
            ) : isRejected ? (
              <div className="w-full bg-red-500/10 border border-red-500/20 rounded-xl p-4">
                <p className="text-sm text-red-400 font-medium">Yêu cầu đã bị từ chối</p>
                <p className="text-xs text-zinc-500 mt-1">Vui lòng đợi đến giờ order chính thức</p>
                <button
                  onClick={() => { setShowForm(true) }}
                  className="mt-3 text-xs text-zinc-500 hover:text-zinc-300 underline transition-colors"
                >
                  Gửi lại yêu cầu
                </button>
              </div>
            ) : showForm ? (
              <div className="w-full flex flex-col gap-3">
                <textarea
                  value={reason}
                  onChange={e => setReason(e.target.value)}
                  placeholder="Lý do cần order gấp (không bắt buộc)..."
                  rows={3}
                  className={cn(
                    'w-full bg-zinc-800 border border-zinc-700 rounded-xl px-3 py-2.5',
                    'text-sm text-zinc-200 placeholder:text-zinc-600 resize-none',
                    'focus:outline-none focus:border-indigo-500 transition-colors'
                  )}
                />
                <div className="flex gap-2">
                  <Button
                    variant="secondary"
                    size="sm"
                    className="flex-1"
                    onClick={() => setShowForm(false)}
                  >
                    Hủy
                  </Button>
                  <Button
                    size="sm"
                    className="flex-1"
                    loading={submitting}
                    icon={<Send size={13} />}
                    onClick={() => onSubmitUrgent(reason || undefined)}
                  >
                    Gửi yêu cầu
                  </Button>
                </div>
              </div>
            ) : (
              <Button
                variant="secondary"
                icon={<Zap size={15} className="text-amber-400" />}
                onClick={() => setShowForm(true)}
                className="w-full border-amber-500/20 hover:border-amber-500/40"
              >
                Yêu cầu mở order khẩn cấp
              </Button>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}

// ─── Countdown banner khi có approved request ─────────────────

interface OrderCountdownBannerProps {
  secondsLeft: number
}

export const OrderCountdownBanner = ({ secondsLeft }: OrderCountdownBannerProps) => {
  const m   = Math.floor(secondsLeft / 60)
  const sec = secondsLeft % 60
  const isUrgent = secondsLeft <= 60

  return (
    <div className={cn(
      'flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-medium',
      'border transition-colors',
      isUrgent
        ? 'bg-red-500/10 border-red-500/30 text-red-400'
        : 'bg-amber-500/10 border-amber-500/20 text-amber-400'
    )}>
      <Timer size={15} className={isUrgent ? 'animate-pulse' : ''} />
      <span>
        Cửa sổ khẩn cấp — còn{' '}
        <span className="font-mono font-bold">
          {m}:{String(sec).padStart(2, '0')}
        </span>
      </span>
      {isUrgent && <span className="text-xs animate-pulse">⚡ Sắp hết!</span>}
    </div>
  )
}
