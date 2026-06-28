import { create } from 'zustand'
import { persist, createJSONStorage } from 'zustand/middleware'

export type ToastVariant = 'success' | 'error' | 'warning' | 'info'

export interface Toast {
  id: string
  message: string
  variant: ToastVariant
  duration?: number
}

interface UIStore {
  darkMode: boolean
  sidebarOpen: boolean
  toasts: Toast[]
  toggleDarkMode: () => void
  setDarkMode: (val: boolean) => void
  toggleSidebar: () => void
  addToast: (message: string, variant?: ToastVariant, duration?: number) => void
  removeToast: (id: string) => void
}

export const useUIStore = create<UIStore>()(
  persist(
    (set, get) => ({
      darkMode: true,
      sidebarOpen: true,
      toasts: [],

      toggleDarkMode: () => {
        const next = !get().darkMode
        set({ darkMode: next })
        document.documentElement.classList.toggle('dark', next)
      },

      setDarkMode: (val: boolean) => {
        set({ darkMode: val })
        document.documentElement.classList.toggle('dark', val)
      },

      toggleSidebar: () =>
        set((s) => ({ sidebarOpen: !s.sidebarOpen })),

      addToast: (message: string, variant: ToastVariant = 'info', duration = 3500) => {
        const id = `toast-${Date.now()}-${Math.random()}`
        set((s) => ({ toasts: [...s.toasts, { id, message, variant, duration }] }))
        setTimeout(() => get().removeToast(id), duration)
      },

      removeToast: (id: string) =>
        set((s) => ({ toasts: s.toasts.filter((t) => t.id !== id) })),
    }),
    {
      name: 'pod-ui',
      storage: createJSONStorage(() => localStorage),
      partialState: (state: UIStore) => ({ darkMode: state.darkMode }),
    } as Parameters<typeof persist<UIStore>>[1]
  )
)
