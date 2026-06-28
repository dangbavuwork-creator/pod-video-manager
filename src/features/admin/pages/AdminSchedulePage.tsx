import { useEffect, useState } from 'react'
import { Clock, Save, CheckCircle2, Zap, X, User } from 'lucide-react'
import { AppShell } from '@/components/layout/AppShell'
import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { getSchedule, saveSchedule } from '@/lib/firebase/scheduleService'
import { useAdminRequests } from '@/hooks/useOrderSchedule'
import { useUIStore } from '@/stores/uiStore'
import { cn, formatDate } from '@/utils'
import type { OrderShift } from '@/types'

export const AdminSchedulePage = () => {
  const addToast = useUIStore(s => s.addToast)
  const [shifts,  setShifts]  = useState<OrderShift[]>([])
  const [saving,  setSaving]  = useState(false)
  const [loading, setLoading] = useState(true)

  const { requests, approving, approve, reject } = useAdminRequests()

  useEffect(() => {
    getSchedule().then(s => {
      setShifts(s.shifts)
      setLoading(false)
    })
  }, [])

  const updateShift = (idx: number, key: keyof OrderShift, val: string | boolean) => {
    setShifts(prev => prev.map((s, i) => i === idx ? { ...s, [key]: val } : s))
  }

  const handleSave = async () => {
    // Validate: end > start
    for (const s of shifts) {
      if (s.enabled && s.start >= s.end) {
        addToast(`${s.label}: Giờ kết thúc phải sau giờ bắt đầu`, 'error')
        return
      }
    }
    setSaving(true)
    try {
      await saveSchedule(shifts)
      addToast('Đã lưu cài đặt khung giờ!', 'success')
    } catch {
      addToast('Lưu thất bại', 'error')
    } finally {
      setSaving(false)
    }
  }

  return (
    <AppShell
      header={
        <div className="flex items-center justify-between w-full">
          <div className="flex items-center gap-2">
            <Clock size={16} className="text-zinc-400" />
            <h1 className="text-sm font-semibold text-zinc-200">Cài đặt Khung giờ Order</h1>
          </div>
          <Button size="sm" icon={<Save size={14} />} loading={saving} onClick={handleSave}>
            Lưu cài đặt
          </Button>
        </div>
      }
    >
      <div className="max-w-2xl flex flex-col gap-6">

        {/* Schedule settings */}
        <Card className="p-6">
          <h2 className="text-xs font-medium text-zinc-500 uppercase tracking-wide mb-5">
            Khung giờ nhận order
          </h2>

          {loading ? (
            <div className="flex flex-col gap-4">
              {[0, 1].map(i => (
                <div key={i} className="h-16 rounded-xl bg-zinc-800 animate-pulse" />
              ))}
            </div>
          ) : (
            <div className="flex flex-col gap-4">
              {shifts.map((shift, idx) => (
                <div
                  key={idx}
                  className={cn(
                    'flex items-center gap-4 p-4 rounded-xl border transition-colors',
                    shift.enabled
                      ? 'bg-indigo-500/5 border-indigo-500/20'
                      : 'bg-zinc-800/40 border-zinc-800'
                  )}
                >
                  {/* Toggle */}
                  <button
                    onClick={() => updateShift(idx, 'enabled', !shift.enabled)}
                    className={cn(
                      'w-9 h-5 rounded-full transition-colors shrink-0 relative',
                      shift.enabled ? 'bg-indigo-600' : 'bg-zinc-700'
                    )}
                  >
                    <span className={cn(
                      'absolute top-0.5 w-4 h-4 rounded-full bg-white shadow transition-all',
                      shift.enabled ? 'left-4' : 'left-0.5'
                    )} />
                  </button>

                  {/* Label */}
                  <span className={cn(
                    'text-sm font-medium w-20 shrink-0',
                    shift.enabled ? 'text-zinc-200' : 'text-zinc-600'
                  )}>
                    {shift.label}
                  </span>

                  {/* Time inputs */}
                  <div className="flex items-center gap-2 flex-1">
                    <input
                      type="time"
                      value={shift.start}
                      onChange={e => updateShift(idx, 'start', e.target.value)}
                      disabled={!shift.enabled}
                      className={cn(
                        'h-8 px-2 bg-zinc-900 border border-zinc-700 rounded-lg text-sm font-mono',
                        'focus:outline-none focus:border-indigo-500 transition-colors',
                        !shift.enabled && 'opacity-40 cursor-not-allowed'
                      )}
                    />
                    <span className="text-zinc-600 text-xs">đến</span>
                    <input
                      type="time"
                      value={shift.end}
                      onChange={e => updateShift(idx, 'end', e.target.value)}
                      disabled={!shift.enabled}
                      className={cn(
                        'h-8 px-2 bg-zinc-900 border border-zinc-700 rounded-lg text-sm font-mono',
                        'focus:outline-none focus:border-indigo-500 transition-colors',
                        !shift.enabled && 'opacity-40 cursor-not-allowed'
                      )}
                    />
                  </div>

                  {shift.enabled && (
                    <span className="text-[10px] text-indigo-400 shrink-0 font-medium">ACTIVE</span>
                  )}
                </div>
              ))}
            </div>
          )}

          <p className="text-xs text-zinc-600 mt-4">
            Ngoài khung giờ này, Seller sẽ thấy màn hình khóa và có thể gửi yêu cầu mở khẩn cấp.
          </p>
        </Card>

        {/* Urgent requests panel */}
        <Card className="overflow-hidden">
          <div className="px-5 py-4 border-b border-zinc-800 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Zap size={14} className="text-amber-400" />
              <h2 className="text-xs font-medium text-zinc-400 uppercase tracking-wide">
                Yêu cầu mở order khẩn
              </h2>
            </div>
            {requests.length > 0 && (
              <span className="px-2 py-0.5 rounded-full bg-amber-500/10 border border-amber-500/20 text-amber-400 text-xs font-medium">
                {requests.length} đang chờ
              </span>
            )}
          </div>

          {requests.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-10 gap-2">
              <CheckCircle2 size={24} className="text-zinc-800" />
              <p className="text-sm text-zinc-600">Không có yêu cầu nào đang chờ</p>
            </div>
          ) : (
            <div className="divide-y divide-zinc-800/60">
              {requests.map(req => (
                <div key={req.id} className="px-5 py-4 flex items-start gap-4">
                  {/* Avatar */}
                  <div className="w-8 h-8 rounded-full bg-teal-600/20 border border-teal-600/30 flex items-center justify-center shrink-0">
                    <span className="text-xs font-medium text-teal-400">
                      {req.sellerName.charAt(0).toUpperCase()}
                    </span>
                  </div>

                  {/* Info */}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-medium text-zinc-300">{req.sellerName}</span>
                      <span className="text-[10px] text-zinc-600">{formatDate(req.createdAt)}</span>
                    </div>
                    {req.reason && (
                      <p className="text-xs text-zinc-500 mt-0.5 italic">"{req.reason}"</p>
                    )}
                    <p className="text-[10px] text-zinc-600 mt-1">
                      Nếu duyệt → mở 10 phút cho seller này
                    </p>
                  </div>

                  {/* Actions */}
                  <div className="flex gap-2 shrink-0">
                    <Button
                      size="sm"
                      variant="ghost"
                      icon={<X size={13} />}
                      onClick={() => reject(req.id)}
                      className="text-red-400 hover:bg-red-500/10"
                    >
                      Từ chối
                    </Button>
                    <Button
                      size="sm"
                      variant="success"
                      icon={<CheckCircle2 size={13} />}
                      loading={approving === req.id}
                      onClick={() => approve(req.id, req.sellerName)}
                    >
                      Duyệt (10p)
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </Card>

        {/* Info box */}
        <div className="px-4 py-3 bg-zinc-900 border border-zinc-800 rounded-xl">
          <p className="text-xs text-zinc-500 leading-relaxed">
            <span className="text-zinc-400 font-medium">Lưu ý: </span>
            Thay đổi khung giờ có hiệu lực ngay lập tức với tất cả Seller.
            Khi duyệt yêu cầu khẩn, Seller có đúng <strong className="text-zinc-300">10 phút</strong> để tạo order.
            Sau 10 phút cửa sổ tự đóng.
          </p>
        </div>
      </div>
    </AppShell>
  )
}
