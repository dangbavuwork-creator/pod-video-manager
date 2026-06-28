import { useEffect, useState } from 'react'
import {
  BarChart, Bar, XAxis, YAxis, Tooltip,
  ResponsiveContainer, CartesianGrid,
} from 'recharts'
import { AppShell } from '@/components/layout/AppShell'
import { StatCard } from '@/components/ui/Card'
import {
  subscribeMediaKpiMonthly,
  subscribeMediaKpiDaily,
} from '@/lib/firebase/kpiService'
import { useCurrentUser } from '@/hooks/useAuth'
import { getLastNMonths } from '@/utils'
import { Video, CheckSquare, TrendingUp } from 'lucide-react'
import type { KpiMonthly, KpiDaily } from '@/types'

const CustomTooltip = ({ active, payload, label }: any) => {
  if (!active || !payload?.length) return null
  return (
    <div className="bg-zinc-900 border border-zinc-800 rounded-lg px-3 py-2 text-xs shadow-xl">
      <p className="text-zinc-400 mb-1">Tháng {label}</p>
      {payload.map((p: any) => (
        <p key={p.name} style={{ color: p.color }}>
          {p.name}: <strong>{p.value}</strong>
        </p>
      ))}
    </div>
  )
}

export const MediaKpiPage = () => {
  const user = useCurrentUser()

  const [monthlyData, setMonthlyData] = useState<KpiMonthly[]>([])
  const [dailyData,   setDailyData]   = useState<KpiDaily[]>([])
  const [loadingMonthly, setLoadingMonthly] = useState(true)
  const [loadingDaily,   setLoadingDaily]   = useState(true)

  const months = getLastNMonths(6)

  useEffect(() => {
    if (!user?.uid) return

    // Realtime monthly KPI — cập nhật ngay khi Done
    const unsubMonthly = subscribeMediaKpiMonthly(user.uid, months, data => {
      setMonthlyData(data)
      setLoadingMonthly(false)
    })

    // Realtime daily KPI — 30 ngày gần nhất
    const unsubDaily = subscribeMediaKpiDaily(user.uid, data => {
      setDailyData(data)
      setLoadingDaily(false)
    })

    return () => {
      unsubMonthly()
      unsubDaily()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.uid])

  const loading = loadingMonthly || loadingDaily

  // Tính stats
  const thisMonthStr  = months[months.length - 1]
  const thisMonthData = monthlyData.find(r => r.month === thisMonthStr)

  const totalVideos6M = monthlyData.reduce((s, r) => s + r.videos, 0)
  const totalTasks6M  = monthlyData.reduce((s, r) => s + r.tasks,  0)

  // Today KPI từ daily data
  const todayStr  = new Date().toISOString().slice(0, 10)
  const todayData = dailyData.find(r => r.date === todayStr)

  // Chart data
  const chartData = monthlyData.map(r => ({
    month: r.month.slice(5),
    Video: r.videos,
    Task:  r.tasks,
  }))

  // Daily chart (30 ngày, đảo ngược cho chronological)
  const dailyChartData = [...dailyData]
    .sort((a, b) => a.date.localeCompare(b.date))
    .map(r => ({ date: r.date.slice(5), Video: r.videos, Task: r.tasks }))

  if (loading) {
    return (
      <AppShell header={<h1 className="text-sm font-semibold text-zinc-200">KPI cá nhân</h1>}>
        <div className="flex flex-col gap-4 max-w-3xl animate-pulse">
          <div className="grid grid-cols-3 gap-3">
            {[0,1,2].map(i => <div key={i} className="h-24 rounded-xl bg-zinc-900 border border-zinc-800" />)}
          </div>
          <div className="h-64 rounded-xl bg-zinc-900 border border-zinc-800" />
          <div className="h-48 rounded-xl bg-zinc-900 border border-zinc-800" />
        </div>
      </AppShell>
    )
  }

  return (
    <AppShell
      header={
        <div>
          <h1 className="text-sm font-semibold text-zinc-200">KPI cá nhân</h1>
          <div className="flex items-center gap-1.5 mt-0.5">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
            <span className="text-xs text-zinc-600">Realtime — cập nhật ngay khi Done</span>
          </div>
        </div>
      }
    >
      <div className="max-w-3xl flex flex-col gap-6">

        {/* Stats row 1 — hôm nay */}
        <div>
          <p className="text-xs text-zinc-600 uppercase tracking-wide font-medium mb-3">Hôm nay</p>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
            <StatCard
              label="Video hôm nay"
              value={todayData?.videos ?? 0}
              icon={<Video size={17} />}
              color="blue"
            />
            <StatCard
              label="Task hôm nay"
              value={todayData?.tasks ?? 0}
              icon={<CheckSquare size={17} />}
              color="green"
            />
            <StatCard
              label="Video tháng này"
              value={thisMonthData?.videos ?? 0}
              icon={<TrendingUp size={17} />}
              color="orange"
            />
          </div>
        </div>

        {/* Stats row 2 — 6 tháng */}
        <div>
          <p className="text-xs text-zinc-600 uppercase tracking-wide font-medium mb-3">6 tháng gần nhất</p>
          <div className="grid grid-cols-2 gap-3">
            <StatCard
              label="Tổng video"
              value={totalVideos6M}
              icon={<Video size={17} />}
              color="blue"
            />
            <StatCard
              label="Tổng task"
              value={totalTasks6M}
              icon={<CheckSquare size={17} />}
            />
          </div>
        </div>

        {/* Monthly bar chart */}
        <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-5">
          <h3 className="text-xs font-medium text-zinc-400 uppercase tracking-wide mb-5">
            Video & Task theo tháng
          </h3>
          {chartData.every(r => r.Video === 0 && r.Task === 0) ? (
            <div className="flex items-center justify-center h-40 text-sm text-zinc-600">
              Chưa có dữ liệu trong 6 tháng qua
            </div>
          ) : (
            <ResponsiveContainer width="100%" height={200}>
              <BarChart data={chartData} margin={{ top: 0, right: 0, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#27272a" />
                <XAxis
                  dataKey="month"
                  tick={{ fontSize: 11, fill: '#52525b' }}
                  tickLine={false}
                  axisLine={false}
                />
                <YAxis
                  tick={{ fontSize: 11, fill: '#52525b' }}
                  tickLine={false}
                  axisLine={false}
                />
                <Tooltip content={<CustomTooltip />} />
                <Bar dataKey="Video" fill="#4f46e5" radius={[3, 3, 0, 0]} />
                <Bar dataKey="Task"  fill="#10b981" radius={[3, 3, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          )}
        </div>

        {/* Daily chart — 30 ngày */}
        {dailyChartData.length > 0 && (
          <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-5">
            <h3 className="text-xs font-medium text-zinc-400 uppercase tracking-wide mb-5">
              Video 30 ngày gần nhất
            </h3>
            <ResponsiveContainer width="100%" height={160}>
              <BarChart data={dailyChartData} margin={{ top: 0, right: 0, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#27272a" />
                <XAxis
                  dataKey="date"
                  tick={{ fontSize: 9, fill: '#52525b' }}
                  tickLine={false}
                  axisLine={false}
                  interval="preserveStartEnd"
                />
                <YAxis
                  tick={{ fontSize: 10, fill: '#52525b' }}
                  tickLine={false}
                  axisLine={false}
                />
                <Tooltip content={<CustomTooltip />} />
                <Bar dataKey="Video" fill="#4f46e5" radius={[2, 2, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}

        {/* Monthly breakdown table */}
        <div className="bg-zinc-900 border border-zinc-800 rounded-xl overflow-hidden">
          <div className="px-5 py-4 border-b border-zinc-800">
            <h3 className="text-xs font-medium text-zinc-400 uppercase tracking-wide">
              Chi tiết theo tháng
            </h3>
          </div>
          <table className="w-full">
            <thead>
              <tr className="border-b border-zinc-800">
                <th className="px-5 py-2.5 text-left   text-[10px] font-medium text-zinc-600 uppercase">Tháng</th>
                <th className="px-4 py-2.5 text-right  text-[10px] font-medium text-zinc-600 uppercase">Video</th>
                <th className="px-5 py-2.5 text-right  text-[10px] font-medium text-zinc-600 uppercase">Task</th>
              </tr>
            </thead>
            <tbody>
              {[...monthlyData].reverse().map(row => (
                <tr
                  key={row.id}
                  className={`border-b border-zinc-800/60 transition-colors
                    ${row.month === thisMonthStr
                      ? 'bg-indigo-500/5'
                      : 'hover:bg-zinc-800/20'}`}
                >
                  <td className="px-5 py-3">
                    <div className="flex items-center gap-2">
                      <span className="text-sm text-zinc-400">{row.month}</span>
                      {row.month === thisMonthStr && (
                        <span className="text-[10px] px-1.5 py-0.5 rounded bg-indigo-500/20 text-indigo-400 font-medium">
                          Tháng này
                        </span>
                      )}
                    </div>
                  </td>
                  <td className="px-4 py-3 text-right text-sm font-semibold text-indigo-400">
                    {row.videos}
                  </td>
                  <td className="px-5 py-3 text-right text-sm text-zinc-400">
                    {row.tasks}
                  </td>
                </tr>
              ))}
              {/* Totals row */}
              <tr className="bg-zinc-800/40">
                <td className="px-5 py-3 text-xs font-semibold text-zinc-400 uppercase">Tổng 6 tháng</td>
                <td className="px-4 py-3 text-right text-sm font-bold text-indigo-400">{totalVideos6M}</td>
                <td className="px-5 py-3 text-right text-sm font-bold text-zinc-300">{totalTasks6M}</td>
              </tr>
            </tbody>
          </table>
        </div>

      </div>
    </AppShell>
  )
}
