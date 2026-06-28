import { useEffect, useState } from 'react'
import { AppShell } from '@/components/layout/AppShell'
import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { getKpiDailyRange, getKpiMonthlyForYear } from '@/lib/firebase/kpiService'
import { exportKpiToExcel, groupKpiByUser } from '@/utils'
import { format, subDays, startOfWeek, endOfWeek } from 'date-fns'
import { Download, Loader2, Trophy } from 'lucide-react'
import type { KpiDaily, KpiMonthly } from '@/types'

type RangeType = 'today' | 'week' | 'month' | 'year'

export const AdminKpiPage = () => {
  const [range, setRange] = useState<RangeType>('month')
  const [daily, setDaily]     = useState<KpiDaily[]>([])
  const [monthly, setMonthly] = useState<KpiMonthly[]>([])
  const [loading, setLoading] = useState(false)
  const [exporting, setExporting] = useState(false)

  const load = async () => {
    setLoading(true)
    const today = format(new Date(), 'yyyy-MM-dd')
    const year  = format(new Date(), 'yyyy')

    let start = today
    let end   = today

    if (range === 'today') { start = today; end = today }
    else if (range === 'week') {
      start = format(startOfWeek(new Date(), { weekStartsOn: 1 }), 'yyyy-MM-dd')
      end   = format(endOfWeek(new Date(),   { weekStartsOn: 1 }), 'yyyy-MM-dd')
    }
    else if (range === 'month') {
      start = format(new Date(), 'yyyy-MM') + '-01'
      end   = today
    }
    else {
      start = `${year}-01-01`
      end   = today
    }

    const [d, m] = await Promise.all([
      getKpiDailyRange(start, end),
      getKpiMonthlyForYear(year),
    ])
    setDaily(d)
    setMonthly(m)
    setLoading(false)
  }

  useEffect(() => { load() }, [range])

  const handleExport = async () => {
    setExporting(true)
    await load()
    exportKpiToExcel(daily, monthly, `KPI_POD_${range}_${format(new Date(), 'yyyyMMdd')}.xlsx`)
    setExporting(false)
  }

  const leaderboard = groupKpiByUser(daily)

  const TABS: { value: RangeType; label: string }[] = [
    { value: 'today', label: 'Hôm nay' },
    { value: 'week',  label: 'Tuần này' },
    { value: 'month', label: 'Tháng này' },
    { value: 'year',  label: 'Năm nay' },
  ]

  return (
    <AppShell
      header={
        <div className="flex items-center justify-between w-full">
          <h1 className="text-sm font-semibold text-zinc-200">KPI & Báo cáo</h1>
          <Button size="sm" variant="secondary" icon={<Download size={14} />} loading={exporting} onClick={handleExport}>
            Xuất Excel
          </Button>
        </div>
      }
    >
      <div className="max-w-4xl flex flex-col gap-6">

        {/* Range tabs */}
        <div className="flex gap-1 p-1 bg-zinc-900 border border-zinc-800 rounded-xl w-fit">
          {TABS.map(t => (
            <button
              key={t.value}
              onClick={() => setRange(t.value)}
              className={`px-4 h-7 text-xs font-medium rounded-lg transition-colors ${
                range === t.value ? 'bg-indigo-600 text-white' : 'text-zinc-500 hover:text-zinc-300'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        {loading ? (
          <div className="flex justify-center py-16"><Loader2 className="w-5 h-5 animate-spin text-zinc-600" /></div>
        ) : (
          <>
            {/* Leaderboard */}
            <Card className="overflow-hidden">
              <div className="px-5 py-4 border-b border-zinc-800 flex items-center gap-2">
                <Trophy size={14} className="text-amber-400" />
                <h2 className="text-xs font-medium text-zinc-400 uppercase tracking-wide">Bảng xếp hạng Media</h2>
              </div>
              <table className="w-full">
                <thead>
                  <tr className="border-b border-zinc-800">
                    <th className="px-5 py-2.5 text-left text-[10px] font-medium text-zinc-600 uppercase w-10">#</th>
                    <th className="px-4 py-2.5 text-left text-[10px] font-medium text-zinc-600 uppercase">Media</th>
                    <th className="px-4 py-2.5 text-right text-[10px] font-medium text-zinc-600 uppercase">Video</th>
                    <th className="px-5 py-2.5 text-right text-[10px] font-medium text-zinc-600 uppercase">Task</th>
                  </tr>
                </thead>
                <tbody>
                  {leaderboard.length === 0 ? (
                    <tr><td colSpan={4} className="px-5 py-10 text-center text-sm text-zinc-600">Chưa có dữ liệu trong khoảng thời gian này</td></tr>
                  ) : leaderboard.map((row, i) => (
                    <tr key={row.userId} className="border-b border-zinc-800/60 hover:bg-zinc-800/20 transition-colors">
                      <td className="px-5 py-3">
                        <span className={`text-sm font-bold ${
                          i === 0 ? 'text-amber-400' : i === 1 ? 'text-zinc-300' : i === 2 ? 'text-amber-700' : 'text-zinc-600'
                        }`}>{i + 1}</span>
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2.5">
                          <div className="w-6 h-6 rounded-full bg-purple-600/20 border border-purple-600/30 flex items-center justify-center shrink-0">
                            <span className="text-[10px] font-medium text-purple-400">{row.userName.charAt(0).toUpperCase()}</span>
                          </div>
                          <span className="text-sm text-zinc-300">{row.userName}</span>
                        </div>
                      </td>
                      <td className="px-4 py-3 text-right">
                        <span className="text-sm font-semibold text-indigo-400">{row.videos}</span>
                      </td>
                      <td className="px-5 py-3 text-right text-sm text-zinc-400">{row.tasks}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </Card>

            {/* Monthly breakdown */}
            {monthly.length > 0 && (
              <Card className="overflow-hidden">
                <div className="px-5 py-4 border-b border-zinc-800">
                  <h2 className="text-xs font-medium text-zinc-400 uppercase tracking-wide">Chi tiết theo tháng</h2>
                </div>
                <table className="w-full">
                  <thead>
                    <tr className="border-b border-zinc-800">
                      <th className="px-5 py-2.5 text-left text-[10px] font-medium text-zinc-600 uppercase">Tháng</th>
                      <th className="px-4 py-2.5 text-left text-[10px] font-medium text-zinc-600 uppercase">Media</th>
                      <th className="px-4 py-2.5 text-right text-[10px] font-medium text-zinc-600 uppercase">Video</th>
                      <th className="px-5 py-2.5 text-right text-[10px] font-medium text-zinc-600 uppercase">Task</th>
                    </tr>
                  </thead>
                  <tbody>
                    {monthly.map(row => (
                      <tr key={row.id} className="border-b border-zinc-800/60 hover:bg-zinc-800/20 transition-colors">
                        <td className="px-5 py-3 text-sm text-zinc-500">{row.month}</td>
                        <td className="px-4 py-3 text-sm text-zinc-300">{row.userName}</td>
                        <td className="px-4 py-3 text-right text-sm font-medium text-indigo-400">{row.videos}</td>
                        <td className="px-5 py-3 text-right text-sm text-zinc-400">{row.tasks}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </Card>
            )}
          </>
        )}
      </div>
    </AppShell>
  )
}
