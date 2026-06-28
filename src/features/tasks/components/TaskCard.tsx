import { useState } from 'react'
import { User, Hash, MessageSquare, Tv2, UserCheck, Clock, CheckCircle2, Zap } from 'lucide-react'
import { PriorityBadge, StatusBadge } from '@/components/ui/Badge'
import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { useAcceptTask, useCompleteTask } from '@/hooks/useTasks'
import { useCurrentUser } from '@/hooks/useAuth'
import { getOptimizedUrl, formatDate, cn, truncate } from '@/utils'
import type { Task } from '@/types'

interface TaskCardProps {
  task: Task
  showActions?: boolean
  variant?: 'default' | 'compact'
}

export const TaskCard = ({ task, showActions = true, variant = 'default' }: TaskCardProps) => {
  const user = useCurrentUser()
  const { mutate: accept,   isPending: accepting }  = useAcceptTask()
  const { mutate: complete, isPending: completing } = useCompleteTask()
  const [imageError, setImageError] = useState(false)

  const isMedia     = user?.role === 'media'
  const isUrgent    = task.priority === 'GẤP'

  // Chỉ hiện "Nhận task" khi: là Media, task đang Waiting, chưa có ai nhận
  const canAccept   = isMedia
    && task.status === 'Waiting'
    && !task.assignedTo

  // Chỉ hiện "Done" khi: là Media, task đang Doing, đúng task của mình, chưa done
  const canComplete = isMedia
    && task.status === 'Doing'
    && task.assignedTo === user?.uid
    && !task.done

  const handleAccept = () => {
    if (accepting) return
    accept(task.id)
  }

  const handleComplete = () => {
    if (completing) return
    complete({ taskId: task.id, quantity: task.quantity })
  }

  return (
    <Card
      className={cn(
        'overflow-hidden transition-all duration-200',
        isUrgent && 'border-red-500/30 shadow-sm shadow-red-500/10',
        task.status === 'Completed' && 'opacity-60',
        canAccept && 'hover:border-zinc-700',
      )}
    >
      {/* Urgent top bar */}
      {isUrgent && (
        <div className="h-0.5 bg-gradient-to-r from-red-500 to-red-600" />
      )}

      {/* Product image */}
      {task.image && !imageError && variant === 'default' && (
        <div className="relative h-36 bg-zinc-800 overflow-hidden">
          <img
            src={getOptimizedUrl(task.image, { width: 600, height: 280 })}
            alt="Product"
            className="w-full h-full object-cover"
            onError={() => setImageError(true)}
          />
          {isUrgent && (
            <div className="absolute top-2 left-2 flex items-center gap-1 px-2 py-0.5 rounded-md bg-red-500 text-white text-[10px] font-bold">
              <Zap size={9} className="fill-current" /> GẤP
            </div>
          )}
          {task.status === 'Completed' && (
            <div className="absolute inset-0 bg-zinc-900/50 flex items-center justify-center">
              <CheckCircle2 size={28} className="text-emerald-400 drop-shadow" />
            </div>
          )}
        </div>
      )}

      <div className="p-4 flex flex-col gap-3">
        {/* Header */}
        <div className="flex items-start justify-between gap-2">
          <div className="flex items-center gap-1.5 flex-wrap">
            <PriorityBadge priority={task.priority} />
            <StatusBadge   status={task.status} />
          </div>
          <span className="text-[10px] text-zinc-600 shrink-0 font-mono">
            #{task.id.slice(-6).toUpperCase()}
          </span>
        </div>

        {/* Meta grid */}
        <div className="grid grid-cols-2 gap-x-4 gap-y-2">
          <MetaItem icon={<User size={11} />}       label="Seller"    value={task.sellerName} />
          <MetaItem icon={<Hash size={11} />}       label="Số lượng"  value={`${task.quantity} video`} />
          {task.channel && (
            <MetaItem icon={<Tv2 size={11} />}     label="Kênh"      value={task.channel} />
          )}
          {task.supporter && (
            <MetaItem icon={<UserCheck size={11} />} label="Support" value={task.supporter} />
          )}
          {task.assignedName && (
            <MetaItem icon={<UserCheck size={11} />} label="Media"   value={task.assignedName} />
          )}
        </div>

        {/* Note */}
        {task.note && (
          <div className="flex items-start gap-2 text-xs text-zinc-500 bg-zinc-800/50 rounded-lg px-3 py-2">
            <MessageSquare size={11} className="mt-0.5 shrink-0 text-zinc-600" />
            <span className="leading-relaxed">{truncate(task.note, 120)}</span>
          </div>
        )}

        {/* Footer */}
        <div className="flex items-center justify-between gap-2 pt-0.5">
          <div className="flex items-center gap-1 text-[10px] text-zinc-600">
            <Clock size={10} />
            {formatDate(task.createdAt)}
          </div>

          {showActions && (
            <div className="flex gap-1.5">
              {canAccept && (
                <Button
                  size="sm"
                  variant="secondary"
                  loading={accepting}
                  onClick={handleAccept}
                >
                  Nhận task
                </Button>
              )}
              {canComplete && (
                <Button
                  size="sm"
                  variant="success"
                  loading={completing}
                  icon={<CheckCircle2 size={13} />}
                  onClick={handleComplete}
                >
                  Done
                </Button>
              )}
            </div>
          )}
        </div>
      </div>
    </Card>
  )
}

const MetaItem = ({
  icon, label, value,
}: {
  icon: React.ReactNode
  label: string
  value: string
}) => (
  <div className="flex flex-col gap-0.5 min-w-0">
    <div className="flex items-center gap-1 text-[10px] text-zinc-600 uppercase tracking-wide">
      {icon}
      {label}
    </div>
    <p className="text-xs text-zinc-300 truncate font-medium">{value}</p>
  </div>
)
