import { cn, priorityConfig, statusConfig } from '@/utils'
import type { TaskPriority, TaskStatus } from '@/types'

interface PriorityBadgeProps {
  priority: TaskPriority
  className?: string
}

export const PriorityBadge = ({ priority, className }: PriorityBadgeProps) => {
  const config = priorityConfig[priority]
  return (
    <span
      className={cn(
        'inline-flex items-center px-2 py-0.5 rounded text-xs font-medium tracking-wide',
        config.badge,
        className
      )}
    >
      {config.label}
    </span>
  )
}

interface StatusBadgeProps {
  status: TaskStatus
  className?: string
}

export const StatusBadge = ({ status, className }: StatusBadgeProps) => {
  const config = statusConfig[status]
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 px-2 py-0.5 rounded text-xs font-medium',
        config.badge,
        className
      )}
    >
      <span className={cn('w-1.5 h-1.5 rounded-full', config.dot)} />
      {config.label}
    </span>
  )
}
