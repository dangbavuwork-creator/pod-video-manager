import { create } from 'zustand'
import type { Task } from '@/types'

interface MediaTaskStore {
  allTasks:    Task[]
  waitingTasks: Task[]
  myTasksLoading:      boolean
  waitingTasksLoading: boolean

  setAllTasks:            (tasks: Task[]) => void
  setWaitingTasks:        (tasks: Task[]) => void
  setMyTasksLoading:      (v: boolean) => void
  setWaitingTasksLoading: (v: boolean) => void
}

export const useMediaTaskStore = create<MediaTaskStore>((set) => ({
  allTasks:    [],
  waitingTasks: [],
  myTasksLoading:      true,
  waitingTasksLoading: true,

  setAllTasks:            (tasks) => set({ allTasks: tasks }),
  setWaitingTasks:        (tasks) => set({ waitingTasks: tasks }),
  setMyTasksLoading:      (v)     => set({ myTasksLoading: v }),
  setWaitingTasksLoading: (v)     => set({ waitingTasksLoading: v }),
}))
