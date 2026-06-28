import { cn } from '@/utils'
import type { ReactNode } from 'react'

// ============================================================
// CARD
// ============================================================

interface CardProps {
  children: ReactNode
  className?: string
  onClick?: () => void
}

export const Card = ({ children, className, onClick }: CardProps) => (
  <div
    onClick={onClick}
    className={cn(
      'bg-zinc-900 border border-zinc-800 rounded-xl',
      onClick && 'cursor-pointer hover:border-zinc-700 transition-colors',
      className
    )}
  >
    {children}
  </div>
)

// ============================================================
// STAT CARD (Admin Dashboard)
// ============================================================

interface StatCardProps {
  label: string
  value: number | string
  icon: ReactNode
  trend?: { value: number; positive: boolean }
  color?: 'default' | 'red' | 'blue' | 'green' | 'orange'
  className?: string
}

const colorMap = {
  default: { bg: 'bg-zinc-800', text: 'text-zinc-400', icon: 'text-zinc-400' },
  red: { bg: 'bg-red-500/10', text: 'text-red-400', icon: 'text-red-400' },
  blue: { bg: 'bg-blue-500/10', text: 'text-blue-400', icon: 'text-blue-400' },
  green: { bg: 'bg-emerald-500/10', text: 'text-emerald-400', icon: 'text-emerald-400' },
  orange: { bg: 'bg-orange-500/10', text: 'text-orange-400', icon: 'text-orange-400' },
}

export const StatCard = ({
  label,
  value,
  icon,
  trend,
  color = 'default',
  className,
}: StatCardProps) => {
  const c = colorMap[color]
  return (
    <Card className={cn('p-5', className)}>
      <div className="flex items-start justify-between gap-3">
        <div className="flex flex-col gap-1">
          <p className="text-xs font-medium text-zinc-500 uppercase tracking-wide">{label}</p>
          <p className="text-2xl font-semibold text-zinc-100">{value}</p>
          {trend && (
            <p
              className={cn(
                'text-xs font-medium',
                trend.positive ? 'text-emerald-400' : 'text-red-400'
              )}
            >
              {trend.positive ? '+' : '-'}{trend.value}% so với hôm qua
            </p>
          )}
        </div>
        <div className={cn('p-2.5 rounded-lg', c.bg)}>
          <span className={c.icon}>{icon}</span>
        </div>
      </div>
    </Card>
  )
}
