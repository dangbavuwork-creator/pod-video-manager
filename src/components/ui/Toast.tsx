import { useEffect } from 'react'
import { CheckCircle2, XCircle, AlertTriangle, Info, X } from 'lucide-react'
import { useUIStore, type Toast } from '@/stores/uiStore'
import { cn } from '@/utils'

const icons = {
  success: <CheckCircle2 className="w-4 h-4 text-emerald-400" />,
  error: <XCircle className="w-4 h-4 text-red-400" />,
  warning: <AlertTriangle className="w-4 h-4 text-amber-400" />,
  info: <Info className="w-4 h-4 text-blue-400" />,
}

const variantBorder = {
  success: 'border-emerald-500/20',
  error: 'border-red-500/20',
  warning: 'border-amber-500/20',
  info: 'border-blue-500/20',
}

const ToastItem = ({ toast }: { toast: Toast }) => {
  const removeToast = useUIStore((s) => s.removeToast)

  return (
    <div
      className={cn(
        'flex items-start gap-3 px-4 py-3 rounded-xl',
        'bg-zinc-900 border shadow-lg shadow-black/40',
        'animate-in slide-in-from-right-5 fade-in duration-200',
        variantBorder[toast.variant]
      )}
    >
      <span className="mt-0.5 shrink-0">{icons[toast.variant]}</span>
      <p className="text-sm text-zinc-200 flex-1">{toast.message}</p>
      <button
        onClick={() => removeToast(toast.id)}
        className="text-zinc-600 hover:text-zinc-400 transition-colors ml-1"
      >
        <X className="w-3.5 h-3.5" />
      </button>
    </div>
  )
}

export const ToastContainer = () => {
  const toasts = useUIStore((s) => s.toasts)

  return (
    <div className="fixed bottom-4 right-4 z-50 flex flex-col gap-2 w-80">
      {toasts.map((t) => (
        <ToastItem key={t.id} toast={t} />
      ))}
    </div>
  )
}
