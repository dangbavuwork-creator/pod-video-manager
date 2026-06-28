import { cn } from '@/utils'
import type { InputHTMLAttributes, SelectHTMLAttributes, TextareaHTMLAttributes, ReactNode } from 'react'

// ============================================================
// INPUT
// ============================================================

interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  label?: string
  error?: string
  icon?: ReactNode
}

export const Input = ({ label, error, icon, className, ...props }: InputProps) => (
  <div className="flex flex-col gap-1.5">
    {label && (
      <label className="text-xs font-medium text-zinc-400 uppercase tracking-wide">
        {label}
      </label>
    )}
    <div className="relative">
      {icon && (
        <span className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-500">
          {icon}
        </span>
      )}
      <input
        {...props}
        className={cn(
          'w-full h-9 bg-zinc-900 border border-zinc-800 rounded-lg text-sm text-zinc-100',
          'placeholder:text-zinc-600 focus:outline-none focus:border-indigo-500',
          'transition-colors',
          icon ? 'pl-9 pr-3' : 'px-3',
          error && 'border-red-500/60',
          className
        )}
      />
    </div>
    {error && <p className="text-xs text-red-400">{error}</p>}
  </div>
)

// ============================================================
// TEXTAREA
// ============================================================

interface TextareaProps extends TextareaHTMLAttributes<HTMLTextAreaElement> {
  label?: string
  error?: string
}

export const Textarea = ({ label, error, className, ...props }: TextareaProps) => (
  <div className="flex flex-col gap-1.5">
    {label && (
      <label className="text-xs font-medium text-zinc-400 uppercase tracking-wide">
        {label}
      </label>
    )}
    <textarea
      {...props}
      className={cn(
        'w-full bg-zinc-900 border border-zinc-800 rounded-lg text-sm text-zinc-100',
        'placeholder:text-zinc-600 focus:outline-none focus:border-indigo-500',
        'transition-colors px-3 py-2 resize-none',
        error && 'border-red-500/60',
        className
      )}
    />
    {error && <p className="text-xs text-red-400">{error}</p>}
  </div>
)

// ============================================================
// SELECT
// ============================================================

interface SelectProps extends SelectHTMLAttributes<HTMLSelectElement> {
  label?: string
  error?: string
  options: { value: string; label: string }[]
}

export const Select = ({ label, error, options, className, ...props }: SelectProps) => (
  <div className="flex flex-col gap-1.5">
    {label && (
      <label className="text-xs font-medium text-zinc-400 uppercase tracking-wide">
        {label}
      </label>
    )}
    <select
      {...props}
      className={cn(
        'w-full h-9 bg-zinc-900 border border-zinc-800 rounded-lg text-sm text-zinc-100',
        'focus:outline-none focus:border-indigo-500 transition-colors px-3',
        'appearance-none cursor-pointer',
        error && 'border-red-500/60',
        className
      )}
    >
      {options.map((o) => (
        <option key={o.value} value={o.value}>
          {o.label}
        </option>
      ))}
    </select>
    {error && <p className="text-xs text-red-400">{error}</p>}
  </div>
)
