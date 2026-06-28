import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { PlusCircle, ArrowLeft } from 'lucide-react'
import { AppShell } from '@/components/layout/AppShell'
import { Button } from '@/components/ui/Button'
import { Input, Textarea, Select } from '@/components/ui/Input'
import { ImageUploader } from '@/components/ui/ImageUploader'
import { OrderLockedOverlay, OrderCountdownBanner } from '@/components/ui/OrderLockedOverlay'
import { useCreateTask } from '@/hooks/useTasks'
import { useOrderSchedule } from '@/hooks/useOrderSchedule'
import type { TaskPriority, CreateTaskInput } from '@/types'

const PRIORITY_OPTIONS = [
  { value: 'NONE',   label: 'NONE — Bình thường' },
  { value: 'NORMAL', label: 'NORMAL — Ưu tiên' },
  { value: 'GẤP',   label: 'GẤP — Khẩn cấp' },
]

const DEFAULT_FORM: CreateTaskInput = {
  priority: 'NONE',
  quantity: 1,
  image:    undefined,
  note:     '',
  channel:  '',
  supporter: '',
}

export const CreateOrderPage = () => {
  const navigate = useNavigate()
  const { mutate: createTask, isPending } = useCreateTask()
  const {
    schedule, canOrder, orderOpen, myRequest,
    secondsLeft, submitting, submitUrgentRequest,
  } = useOrderSchedule()

  const [form,   setForm]   = useState<CreateTaskInput>(DEFAULT_FORM)
  const [errors, setErrors] = useState<Partial<Record<keyof CreateTaskInput, string>>>({})

  const set = <K extends keyof CreateTaskInput>(key: K, val: CreateTaskInput[K]) =>
    setForm(f => ({ ...f, [key]: val }))

  const validate = (): boolean => {
    const errs: typeof errors = {}
    if (!form.quantity || form.quantity < 1) errs.quantity = 'Phải lớn hơn 0'
    if (form.quantity > 999)                errs.quantity = 'Tối đa 999 video'
    setErrors(errs)
    return Object.keys(errs).length === 0
  }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!validate()) return
    createTask(form, { onSuccess: () => navigate('/seller/tasks') })
  }

  return (
    <AppShell
      header={
        <div className="flex items-center justify-between w-full gap-3">
          <div className="flex items-center gap-2">
            <Button variant="ghost" size="sm" icon={<ArrowLeft size={15} />} onClick={() => navigate(-1)} />
            <h1 className="text-sm font-semibold text-zinc-200">Tạo Order mới</h1>
          </div>
          {/* Countdown banner nếu đang trong cửa sổ khẩn */}
          {!orderOpen && secondsLeft !== null && secondsLeft > 0 && (
            <OrderCountdownBanner secondsLeft={secondsLeft} />
          )}
        </div>
      }
    >
      {/* Overlay khóa nếu không trong giờ order */}
      {!canOrder && (
        <OrderLockedOverlay
          schedule={schedule}
          myRequest={myRequest}
          secondsLeft={secondsLeft}
          submitting={submitting}
          onSubmitUrgent={submitUrgentRequest}
        />
      )}

      <div className="max-w-xl mx-auto">
        <form onSubmit={handleSubmit} className="flex flex-col gap-6">
          <Select
            label="Mức độ ưu tiên"
            options={PRIORITY_OPTIONS}
            value={form.priority}
            onChange={e => set('priority', e.target.value as TaskPriority)}
          />
          {form.priority === 'GẤP' && (
            <p className="text-xs text-red-400 -mt-4">
              ⚡ Task GẤP sẽ hiển thị đầu tiên trong danh sách Media
            </p>
          )}

          <div>
            <label className="text-xs font-medium text-zinc-400 uppercase tracking-wide block mb-1.5">
              Ảnh sản phẩm
            </label>
            <ImageUploader value={form.image} onChange={url => set('image', url)} />
          </div>

          <Input
            label="Số lượng video"
            type="number" min={1} max={999}
            value={form.quantity}
            onChange={e => set('quantity', parseInt(e.target.value) || 1)}
            error={errors.quantity}
          />
          <Input
            label="Kênh"
            placeholder="Tên kênh YouTube / TikTok..."
            value={form.channel}
            onChange={e => set('channel', e.target.value)}
          />
          <Input
            label="Người support"
            placeholder="Tên người support..."
            value={form.supporter}
            onChange={e => set('supporter', e.target.value)}
          />
          <Textarea
            label="Ghi chú"
            placeholder="Mô tả yêu cầu, style video, brief..."
            value={form.note}
            onChange={e => set('note', e.target.value)}
            rows={4}
          />

          <div className="flex gap-3 pt-2">
            <Button type="button" variant="secondary" onClick={() => navigate(-1)} className="flex-1">Hủy</Button>
            <Button type="submit" loading={isPending} icon={<PlusCircle size={15} />} className="flex-1">
              Tạo Order
            </Button>
          </div>
        </form>
      </div>
    </AppShell>
  )
}
