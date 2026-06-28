import type { ReactNode } from 'react'
import { Sidebar } from './Sidebar'

interface AppShellProps {
  children: ReactNode
  header?: ReactNode
}

export const AppShell = ({ children, header }: AppShellProps) => {
  return (
    <div className="flex h-screen bg-zinc-950 text-zinc-200 overflow-hidden">
      <Sidebar />
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        {header && (
          <header className="h-14 border-b border-zinc-800/60 px-6 flex items-center shrink-0 bg-zinc-950/80 backdrop-blur-sm">
            {header}
          </header>
        )}
        <main className="flex-1 overflow-y-auto p-6">
          {children}
        </main>
      </div>
    </div>
  )
}
