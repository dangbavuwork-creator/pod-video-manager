import { Outlet } from 'react-router-dom'
import { useMediaTasksInit } from '@/hooks/useMediaTasks'

// ============================================================
// MediaLayout — wrapper cho tất cả trang Media
// Khởi động 2 Firestore listeners duy nhất cho toàn bộ Media section
// Các trang con chỉ đọc từ Zustand store, không tự subscribe
// ============================================================

export const MediaLayout = () => {
  useMediaTasksInit()   // ← chỉ chạy 1 lần, cleanup khi rời Media section
  return <Outlet />
}
