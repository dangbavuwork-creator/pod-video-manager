import { useEffect, useState } from 'react'
import {
  BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid,
} from 'recharts'
import { ListTodo, Zap, CheckCircle2, Users, Download, Video, Clock } from 'lucide-react'
import { AppShell } from '@/components/layout/AppShell'
import { StatCard } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { subscribeKpiToday } from '@/lib/firebase/kpiService'
import { getKpiDailyRange, getKpiMonthlyForYear, getTopMedia } from '@/lib/firebase/kpiService'
import { subscribeAllTasks } from '@/lib/firebase/taskService'
import { subscribeOnlineUsers } from '@/lib/firebase/userService'
import { exportKpiToExcel } from '@/utils'
import { format, subDays } from 'date-fns'
import type { KpiDaily, KpiMonthly, Task } from '@/types'

const CustomTooltip = ({ active, payload, label }: any) => {
  if (!active || !payload?.length) return null
  return (
    <div className="bg-zinc-900 border border-zinc-800 rounded-lg px-3 py-2 text-xs">
      <p className="text-zinc-400 mb-1">{label}</p>
      {payload.map((p: any) => (
        <p key={p.name} style={{ color: p.color }}>{p.name}: <strong>{p.value}</strong></p>
      ))}
    </div>
  )
}

export const AdminDashboard = () => {
  const [kpiToday,    setKpiToday]    = useState<KpiDaily[]>([])
  const [allTasks,    setAllTasks]    = useState<Task[]>([])
  const [dailyChart,  setDailyChart]  = useState<{ date: string; videos: number }[]>([])
  const [monthlyChart,setMonthlyChart] = useState<{ month: string; videos: number }[]>([])
  const [topMedia,    setTopMedia]    = useState<KpiMonthly[]>([])
  const [onlineCount, setOnlineCount] = useState(0)
  const [exporting,   setExporting]   = useState(false)

  useEffect(() => {
    // Realtime: KPI table hôm nay
    const unsubKpi = subscribeKpiToday(setKpiToday)

    // Realtime: tất cả tasks (để tính stat cards)
    const unsubTasks = subscribeAllTasks({}, setAllTasks)

    // Realtime: media online
    const unsubOnline = subscribeOnlineUsers('media', (count) => setOnlineCount(count))

    // One-time: charts (không cần realtime)
    const today        = format(new Date(), 'yyyy-MM-dd')
    const thirtyDaysAgo = format(subDays(new Date(), 29), 'yyyy-MM-dd')
    const year         = format(new Date(), 'yyyy')

    getKpiDailyRange(thirtyDaysAgo, today).then(data => {
      const map = new Map<string, number>()
      data.forEach(r => map.set(r.date, (map.get(r.date) ?? 0) + r.videos))
      setDailyChart(
        [...map.entries()]
          .map(([date, videos]) => ({ date: date.slice(5), videos }))
          .sort((a, b) => a.date.localeCompare(b.date))
      )
    })

    getKpiMonthlyForYear(year).then(data => {
      const map = new Map<string, number>()
      data.forEach(r => map.set(r.month, (map.get(r.month) ?? 0) + r.videos))
      setMonthlyChart(
        [...map.entries()]
          .map(([month, videos]) => ({ month: month.slice(5), videos }))
          .sort((a, b) => a.month.localeCompare(b.month))
      )
    })

    getTopMedia().then(setTopMedia)

    return () => { unsubKpi(); unsubTasks(); unsubOnline() }
  }, [])

  // Stats từ realtime tasks
  const stats = {
    total:     allTasks.length,
    urgent:    allTasks.filter(t => t.priority === 'GẤP' && t.status !== 'Completed').length,
    waiting:   allTasks.filter(t => t.status === 'Waiting').length,
    doing:     allTasks.filter(t => t.status === 'Doing').length,
    completed: allTasks.filter(t => t.status === 'Completed').length,
  }

  const todayTotals = kpiToday.reduce(
    (acc, r) => ({ videos: acc.videos + r.videos, tasks: acc.tasks + r.tasks }),
    { videos: 0, tasks: 0 }
  )

  const handleExport = async () => {
    setExporting(true)
    try {
      const today        = format(new Date(), 'yyyy-MM-dd')
      const thirtyDaysAgo = format(subDays(new Date(), 29), 'yyyy-MM-dd')
      const [daily, monthly] = await Promise.all([
        getKpiDailyRange(thirtyDaysAgo, today),
        getKpiMonthlyForYear(format(new Date(), 'yyyy')),
      ])
      exportKpiToExcel(daily, monthly)
    } finally {
      setExporting(false)
    }
  }

  return (
    <AppShell
      header={
        <div className="flex items-center justify-between w-full">
          <div>
            <h1 className="text-sm font-semibold text-zinc-200">Admin Dashboard</h1>
            <div className="flex items-center gap-1.5 mt-0.5">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
              <span className="text-xs text-zinc-600">Realtime</span>
            </div>
          </div>
          <Button variant="secondary" size="sm" icon={<Download size={14} />} loading={exporting} onClick={handleExport}>
            Xuất Excel
          </Button>
        </div>
      }
    >
      <div className="flex flex-col gap-6 max-w-6xl">
        {/* Stat cards — realtime từ tasks */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
          <StatCard label="Tổng task"      value={stats.total}          icon={<ListTodo size={17} />} />
          <StatCard label="Task GẤP"       value={stats.urgent}         icon={<Zap size={17} />}       color="red" />
          <StatCard label="Chờ nhận"       value={stats.waiting}        icon={<Clock size={17} />} />
          <StatCard label="Đang làm"       value={stats.doing}          icon={<Video size={17} />}     color="orange" />
          <StatCard label="Hoàn thành"     value={stats.completed}      icon={<CheckCircle2 size={17} />} color="green" />
          <StatCard label="Media online"   value={onlineCount}          icon={<Users size={17} />}     color="blue" />
        </div>

        {/* Today video/task totals */}
        <div className="grid grid-cols-2 gap-3">
          <StatCard label="Video hôm nay" value={todayTotals.videos} icon={<Video size={17} />}    color="blue" />
          <StatCard label="Task hôm nay"  value={todayTotals.tasks}  icon={<CheckCircle2 size={17} />} color="green" />
        </div>

        {/* Charts */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-5">
            <h3 className="text-xs font-medium text-zinc-400 uppercase tracking-wide mb-4">Video 30 ngày qua</h3>
            <ResponsiveContainer width="100%" height={180}>
              <BarChart data={dailyChart} margin={{ top: 0, right: 0, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#27272a" />
                <XAxis dataKey="date" tick={{ fontSize: 10, fill: '#52525b' }} tickLine={false} axisLine={false} interval="preserveStartEnd" />
                <YAxis tick={{ fontSize: 10, fill: '#52525b' }} tickLine={false} axisLine={false} />
                <Tooltip content={<CustomTooltip />} />
                <Bar dataKey="videos" fill="#4f46e5" radius={[3, 3, 0, 0]} name="Videos" />
              </BarChart>
            </ResponsiveContainer>
          </div>

          <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-5">
            <h3 className="text-xs font-medium text-zinc-400 uppercase tracking-wide mb-4">Video theo tháng</h3>
            <ResponsiveContainer width="100%" height={180}>
              <BarChart data={monthlyChart} margin={{ top: 0, right: 0, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#27272a" />
                <XAxis dataKey="month" tick={{ fontSize: 10, fill: '#52525b' }} tickLine={false} axisLine={false} />
                <YAxis tick={{ fontSize: 10, fill: '#52525b' }} tickLine={false} axisLine={false} />
                <Tooltip content={<CustomTooltip />} />
                <Bar dataKey="videos" fill="#10b981" radius={[3, 3, 0, 0]} name="Videos" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* KPI table + Top Media */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {/* Realtime KPI hôm nay */}
          <div className="bg-zinc-900 border border-zinc-800 rounded-xl overflow-hidden">
            <div className="px-5 py-4 border-b border-zinc-800 flex items-center justify-between">
              <h3 className="text-xs font-medium text-zinc-400 uppercase tracking-wide">KPI hôm nay</h3>
              <div className="flex items-center gap-1.5">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                <span className="text-[10px] text-zinc-600">Live</span>
              </div>
            </div>
            <table className="w-full">
              <thead>
                <tr className="border-b border-zinc-800">
                  <th className="px-5 py-2.5 text-left text-[10px] font-medium text-zinc-600 uppercase">Media</th>
                  <th className="px-4 py-2.5 text-right text-[10px] font-medium text-zinc-600 uppercase">Video</th>
                  <th className="px-5 py-2.5 text-right text-[10px] font-medium text-zinc-600 uppercase">Task</th>
                </tr>
              </thead>
              <tbody>
                {kpiToday.length === 0 ? (
                  <tr><td colSpan={3} className="px-5 py-8 text-center text-xs text-zinc-600">Chưa có dữ liệu hôm nay</td></tr>
                ) : kpiToday.map(row => (
                  <tr key={row.id} className="border-b border-zinc-800/60 hover:bg-zinc-800/30 transition-colors">
                    <td className="px-5 py-3 text-sm text-zinc-300">{row.userName}</td>
                    <td className="px-4 py-3 text-right text-sm font-semibold text-indigo-400">{row.videos}</td>
                    <td className="px-5 py-3 text-right text-sm text-zinc-400">{row.tasks}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Top Media */}
          <div className="bg-zinc-900 border border-zinc-800 rounded-xl overflow-hidden">
            <div className="px-5 py-4 border-b border-zinc-800">
              <h3 className="text-xs font-medium text-zinc-400 uppercase tracking-wide">Top Media tháng này</h3>
            </div>
            <div className="p-4 flex flex-col gap-3">
              {topMedia.slice(0, 5).map((row, i) => (
                <div key={row.id} className="flex items-center gap-3">
                  <span className={`text-xs font-bold w-5 text-center ${
                    i === 0 ? 'text-amber-400' : i === 1 ? 'text-zinc-400' : i === 2 ? 'text-amber-700' : 'text-zinc-600'
                  }`}>{i + 1}</span>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm text-zinc-300 truncate">{row.userName}</p>
                    <div className="h-1.5 bg-zinc-800 rounded-full mt-1 overflow-hidden">
                      <div
                        className="h-full bg-indigo-500 rounded-full transition-all duration-500"
                        style={{ width: `${Math.min((row.videos / (topMedia[0]?.videos || 1)) * 100, 100)}%` }}
                      />
                    </div>
                  </div>
                  <span className="text-sm font-semibold text-indigo-400 shrink-0">{row.videos}</span>
                </div>
              ))}
              {topMedia.length === 0 && (
                <p className="text-xs text-zinc-600 text-center py-4">Chưa có dữ liệu tháng này</p>
              )}
            </div>
          </div>
        </div>
      </div>
    </AppShell>
  )
}
