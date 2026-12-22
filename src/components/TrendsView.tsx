import { useMemo, useState } from 'react'
import { Sun, Moon, Heart, Activity } from 'lucide-react'
import {
  ResponsiveContainer,
  LineChart,
  Line,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ReferenceLine,
  AreaChart,
  Area,
} from 'recharts'
import type { AppSettings, BPReading, DateRangeKey, PeriodSlot } from '../types/bp'
import { PERIOD_LABELS } from '../types/bp'
import {
  BP_CATEGORIES,
  BP_CATEGORY_ORDER,
  classifyBP,
  compute722Summary,
  computeAverages,
  filterReadingsByRange,
  formatShortDate,
  formatTime,
} from '../utils/bp'
import { StatusBadge } from './StatusBadge'

interface TrendsViewProps {
  readings: BPReading[]
  settings: AppSettings
}

const RANGE_OPTIONS: { key: DateRangeKey; label: string }[] = [
  { key: '7d', label: '7 天' },
  { key: '14d', label: '14 天' },
  { key: '30d', label: '30 天' },
  { key: '90d', label: '90 天' },
  { key: 'all', label: '全部' },
]

export function TrendsView({ readings, settings }: TrendsViewProps) {
  const [range, setRange] = useState<DateRangeKey>('14d')
  const [period, setPeriod] = useState<PeriodSlot | 'all'>('all')

  const scoped = useMemo(() => {
    const byRange = filterReadingsByRange(readings, range)
    const filtered = period === 'all' ? byRange : byRange.filter((r) => r.period === period)
    return [...filtered].sort(
      (a, b) => new Date(a.measuredAt).getTime() - new Date(b.measuredAt).getTime(),
    )
  }, [readings, range, period])

  const avg = useMemo(
    () => computeAverages(scoped, settings.targetSystolic, settings.targetDiastolic),
    [scoped, settings.targetSystolic, settings.targetDiastolic],
  )

  const morningAvg = useMemo(() => {
    const pool = filterReadingsByRange(readings, range).filter((r) => r.period === 'morning')
    return computeAverages(pool, settings.targetSystolic, settings.targetDiastolic)
  }, [readings, range, settings.targetSystolic, settings.targetDiastolic])

  const eveningAvg = useMemo(() => {
    const pool = filterReadingsByRange(readings, range).filter((r) => r.period === 'evening')
    return computeAverages(pool, settings.targetSystolic, settings.targetDiastolic)
  }, [readings, range, settings.targetSystolic, settings.targetDiastolic])

  const summary722 = useMemo(
    () => compute722Summary(readings, settings.targetSystolic, settings.targetDiastolic),
    [readings, settings.targetSystolic, settings.targetDiastolic],
  )

  const lineData = useMemo(
    () =>
      scoped.map((r) => ({
        shortDate: formatShortDate(r.measuredAt),
        fullLabel: `${formatShortDate(r.measuredAt)} ${formatTime(r.measuredAt)}`,
        periodLabel: PERIOD_LABELS[r.period],
        systolic: r.systolic,
        diastolic: r.diastolic,
        pulse: r.pulse ?? undefined,
        modeLabel: r.mode === '722' ? '722 平均' : '單次',
      })),
    [scoped],
  )

  const pulseData = useMemo(
    () => lineData.filter((d) => typeof d.pulse === 'number'),
    [lineData],
  )

  const distribution = useMemo(() => {
    const counts = new Map<string, number>()
    for (const key of BP_CATEGORY_ORDER) counts.set(key, 0)
    for (const r of scoped) {
      const k = classifyBP(r.systolic, r.diastolic).key
      counts.set(k, (counts.get(k) ?? 0) + 1)
    }
    return BP_CATEGORY_ORDER.map((key) => {
      const count = counts.get(key) ?? 0
      const pct = scoped.length > 0 ? Math.round((count / scoped.length) * 100) : 0
      return {
        ...BP_CATEGORIES[key],
        count,
        pct,
      }
    })
  }, [scoped])

  const compareData = useMemo(() => {
    const rows = []
    if (morningAvg) {
      rows.push({
        name: '早晨平均',
        systolic: morningAvg.systolic,
        diastolic: morningAvg.diastolic,
      })
    }
    if (eveningAvg) {
      rows.push({
        name: '晚間平均',
        systolic: eveningAvg.systolic,
        diastolic: eveningAvg.diastolic,
      })
    }
    return rows
  }, [morningAvg, eveningAvg])

  const extremes = useMemo(() => {
    if (scoped.length === 0) return null
    let maxSys = scoped[0]
    let minSys = scoped[0]
    for (const r of scoped) {
      if (r.systolic > maxSys.systolic) maxSys = r
      if (r.systolic < minSys.systolic) minSys = r
    }
    return { maxSys, minSys }
  }, [scoped])

  return (
    <div className="animate-fade-up space-y-5">
      {/* Controls bar */}
      <div className="card-surface rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex flex-wrap rounded-xl bg-surface-muted p-1 border border-border-subtle">
          {RANGE_OPTIONS.map((opt) => (
            <button
              key={opt.key}
              type="button"
              onClick={() => setRange(opt.key)}
              className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-colors ${
                range === opt.key
                  ? 'bg-surface text-brand shadow-xs'
                  : 'text-ink-secondary hover:text-ink'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>

        <div className="inline-flex rounded-xl bg-surface-muted p-1 border border-border-subtle">
          {(
            [
              ['all', '全部時段'],
              ['morning', '早晨'],
              ['evening', '晚間'],
            ] as const
          ).map(([key, label]) => (
            <button
              key={key}
              type="button"
              onClick={() => setPeriod(key)}
              className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-colors ${
                period === key
                  ? 'bg-surface text-brand shadow-xs'
                  : 'text-ink-secondary hover:text-ink'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {scoped.length === 0 ? (
        <div className="card-surface rounded-2xl p-12 text-center text-sm text-ink-muted">
          所選時間與時段範圍內尚無足夠的量測紀錄。
        </div>
      ) : (
        <>
          {/* Summary Metrics Strip */}
          {avg && extremes && (
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
              <div className="card-surface rounded-2xl p-4">
                <div className="text-xs text-ink-muted">區間平均血壓</div>
                <div className="mt-2 flex items-baseline gap-1 tabular-nums">
                  <span className="text-2xl font-bold text-ink">{avg.systolic}</span>
                  <span className="text-ink-muted">/</span>
                  <span className="text-2xl font-bold text-ink">{avg.diastolic}</span>
                </div>
                <div className="mt-2">
                  <StatusBadge category={avg.category} compact />
                </div>
              </div>

              <div className="card-surface rounded-2xl p-4">
                <div className="text-xs text-ink-muted">目標達標率</div>
                <div className="mt-2 text-2xl font-bold tabular-nums text-brand">
                  {avg.targetRate}%
                </div>
                <div className="mt-1 text-[11px] text-ink-muted tabular-nums">
                  標準 &lt;{settings.targetSystolic}/{settings.targetDiastolic} · 共 {avg.count} 筆
                </div>
              </div>

              <div className="card-surface rounded-2xl p-4">
                <div className="text-xs text-ink-muted">最高 / 最低收縮壓</div>
                <div className="mt-2 text-xl font-bold tabular-nums text-ink">
                  {extremes.maxSys.systolic}{' '}
                  <span className="text-sm font-normal text-ink-muted">/ {extremes.minSys.systolic}</span>
                </div>
                <div className="mt-1 text-[11px] text-ink-muted tabular-nums">
                  {formatShortDate(extremes.maxSys.measuredAt)} · {formatShortDate(extremes.minSys.measuredAt)}
                </div>
              </div>

              <div className="card-surface rounded-2xl p-4">
                <div className="text-xs text-ink-muted">平均脈搏 / 脈壓差</div>
                <div className="mt-2 flex items-baseline gap-2 tabular-nums">
                  <span className="text-2xl font-bold text-ink">{avg.pulse ?? '—'}</span>
                  <span className="text-xs text-ink-muted">bpm</span>
                </div>
                <div className="mt-1 text-[11px] text-ink-muted tabular-nums">
                  平均脈壓差 {avg.pulsePressure} mmHg
                </div>
              </div>
            </div>
          )}

          {/* Main BP Trend Line Chart */}
          <section className="card-surface rounded-2xl p-5">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
              <div className="flex items-center gap-2">
                <Activity className="h-4 w-4 text-brand" />
                <h2 className="text-sm font-semibold text-ink">收縮壓 / 舒張壓變化趨勢</h2>
              </div>
              <div className="flex items-center gap-3 text-[11px] text-ink-muted">
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-2 w-2 rounded-full bg-brand" />
                  收縮壓
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-2 w-2 rounded-full bg-[#6CA89C]" />
                  舒張壓
                </span>
              </div>
            </div>

            <div className="h-[280px] w-full">
              {lineData.length >= 2 ? (
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={lineData} margin={{ top: 10, right: 38, left: -16, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#E9EDE9" vertical={false} />
                    <XAxis
                      dataKey="shortDate"
                      tick={{ fontSize: 11, fill: '#76857E' }}
                      axisLine={false}
                      tickLine={false}
                      minTickGap={20}
                    />
                    <YAxis
                      domain={[55, (max: number) => Math.max(155, Math.ceil((max + 10) / 10) * 10)]}
                      tick={{ fontSize: 11, fill: '#76857E' }}
                      axisLine={false}
                      tickLine={false}
                    />
                    <Tooltip
                      content={({ active, payload }) => {
                        if (!active || !payload || !payload.length) return null
                        const d = payload[0].payload
                        return (
                          <div className="rounded-xl bg-surface px-3 py-2 shadow-lg border border-border-subtle text-xs">
                            <div className="text-ink-muted tabular-nums">
                              {d.fullLabel} · {d.periodLabel}
                            </div>
                            <div className="mt-1 text-sm font-bold tabular-nums text-ink">
                              {d.systolic} / {d.diastolic}{' '}
                              <span className="text-[11px] font-normal text-ink-muted">mmHg</span>
                            </div>
                            <div className="mt-0.5 text-[11px] text-ink-secondary">
                              {d.modeLabel}
                              {d.pulse ? ` · 脈搏 ${d.pulse} bpm` : ''}
                            </div>
                          </div>
                        )
                      }}
                    />
                    <ReferenceLine
                      y={settings.targetSystolic}
                      stroke="#C45819"
                      strokeDasharray="4 4"
                      strokeOpacity={0.6}
                      label={{
                        value: `${settings.targetSystolic}`,
                        position: 'right',
                        fontSize: 10,
                        fill: '#C45819',
                      }}
                    />
                    <ReferenceLine
                      y={settings.targetDiastolic}
                      stroke="#1F8558"
                      strokeDasharray="4 4"
                      strokeOpacity={0.55}
                      label={{
                        value: `${settings.targetDiastolic}`,
                        position: 'right',
                        fontSize: 10,
                        fill: '#1F8558',
                      }}
                    />
                    <Line
                      type="monotone"
                      dataKey="systolic"
                      stroke="#1E6F64"
                      strokeWidth={2.5}
                      dot={{ r: 3.5, fill: '#FFFFFF', stroke: '#1E6F64', strokeWidth: 2 }}
                      activeDot={{ r: 5.5, fill: '#1E6F64' }}
                    />
                    <Line
                      type="monotone"
                      dataKey="diastolic"
                      stroke="#6CA89C"
                      strokeWidth={2.2}
                      dot={{ r: 3, fill: '#FFFFFF', stroke: '#6CA89C', strokeWidth: 2 }}
                      activeDot={{ r: 5, fill: '#6CA89C' }}
                    />
                  </LineChart>
                </ResponsiveContainer>
              ) : (
                <div className="h-full flex items-center justify-center text-sm text-ink-muted">
                  至少需要 2 筆紀錄才能顯示折線圖。
                </div>
              )}
            </div>
          </section>

          {/* Two-column Analytics: Category Distribution & Morning vs Evening */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {/* Distribution */}
            <section className="card-surface rounded-2xl p-5 space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-semibold text-ink">血壓分級分佈</h2>
                <span className="text-xs text-ink-muted tabular-nums">共 {scoped.length} 筆</span>
              </div>

              {/* Stacked proportional bar */}
              <div className="flex h-3.5 w-full rounded-full overflow-hidden bg-surface-muted">
                {distribution
                  .filter((d) => d.count > 0)
                  .map((d) => (
                    <div
                      key={d.key}
                      style={{ width: `${(d.count / scoped.length) * 100}%`, backgroundColor: d.color }}
                      title={`${d.label}: ${d.count} 筆 (${d.pct}%)`}
                      className="h-full transition-all duration-500"
                    />
                  ))}
              </div>

              <div className="space-y-2.5">
                {distribution.map((d) => (
                  <div key={d.key} className="flex items-center gap-3 text-xs">
                    <span
                      className="h-2.5 w-2.5 rounded-full shrink-0"
                      style={{ backgroundColor: d.color }}
                    />
                    <span className="w-24 text-ink-secondary font-medium shrink-0">{d.label}</span>
                    <div className="flex-1 h-2 rounded-full bg-surface-muted overflow-hidden">
                      <div
                        className="h-full rounded-full transition-all duration-500"
                        style={{
                          width: `${d.pct}%`,
                          backgroundColor: d.color,
                        }}
                      />
                    </div>
                    <span className="w-20 text-right tabular-nums text-ink-secondary shrink-0 whitespace-nowrap">
                      {d.count} 筆 ({d.pct}%)
                    </span>
                  </div>
                ))}
              </div>
            </section>

            {/* Morning vs Evening Comparison */}
            <section className="card-surface rounded-2xl p-5 space-y-4">
              <h2 className="text-sm font-semibold text-ink">早晚血壓平均對比</h2>

              <div className="grid grid-cols-2 gap-3">
                <div className="rounded-xl bg-canvas/70 border border-border-subtle p-3.5">
                  <div className="flex items-center gap-1.5 text-xs text-ink-muted">
                    <Sun className="h-3.5 w-3.5 text-bp-elevated" />
                    早晨平均
                  </div>
                  {morningAvg ? (
                    <>
                      <div className="mt-1.5 text-xl font-bold tabular-nums text-ink">
                        {morningAvg.systolic} / {morningAvg.diastolic}
                      </div>
                      <div className="mt-1 text-[11px] text-ink-muted tabular-nums">
                        {morningAvg.count} 筆 · 脈搏 {morningAvg.pulse ?? '—'}
                      </div>
                    </>
                  ) : (
                    <div className="mt-2 text-xs text-ink-muted">無資料</div>
                  )}
                </div>

                <div className="rounded-xl bg-canvas/70 border border-border-subtle p-3.5">
                  <div className="flex items-center gap-1.5 text-xs text-ink-muted">
                    <Moon className="h-3.5 w-3.5 text-bp-low" />
                    晚間平均
                  </div>
                  {eveningAvg ? (
                    <>
                      <div className="mt-1.5 text-xl font-bold tabular-nums text-ink">
                        {eveningAvg.systolic} / {eveningAvg.diastolic}
                      </div>
                      <div className="mt-1 text-[11px] text-ink-muted tabular-nums">
                        {eveningAvg.count} 筆 · 脈搏 {eveningAvg.pulse ?? '—'}
                      </div>
                    </>
                  ) : (
                    <div className="mt-2 text-xs text-ink-muted">無資料</div>
                  )}
                </div>
              </div>

              {compareData.length > 0 && (
                <div className="h-[150px] w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={compareData} margin={{ top: 6, right: 12, left: -20, bottom: 0 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#E9EDE9" vertical={false} />
                      <XAxis
                        dataKey="name"
                        tick={{ fontSize: 11, fill: '#4E5D56' }}
                        axisLine={false}
                        tickLine={false}
                      />
                      <YAxis
                        domain={[50, 160]}
                        tick={{ fontSize: 11, fill: '#76857E' }}
                        axisLine={false}
                        tickLine={false}
                      />
                      <Tooltip
                        formatter={(val, name) => [`${val} mmHg`, name === 'systolic' ? '收縮壓' : '舒張壓']}
                        contentStyle={{
                          borderRadius: 12,
                          borderColor: '#E3E8E5',
                          fontSize: 12,
                        }}
                      />
                      <Bar dataKey="systolic" fill="#1E6F64" radius={[6, 6, 0, 0]} maxBarSize={36} />
                      <Bar dataKey="diastolic" fill="#6CA89C" radius={[6, 6, 0, 0]} maxBarSize={36} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              )}
            </section>
          </div>

          {/* 722 Summary Matrix Table */}
          <section className="card-surface rounded-2xl p-5 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-sm font-semibold text-ink">近 7 天 722 週期平均摘要</h2>
              {summary722.overallAverage && (
                <div className="flex items-center gap-2 text-xs">
                  <span className="text-ink-muted">整體平均</span>
                  <span className="font-bold tabular-nums text-ink">
                    {summary722.overallAverage.systolic} / {summary722.overallAverage.diastolic} mmHg
                  </span>
                  <StatusBadge category={summary722.overallAverage.category} compact />
                </div>
              )}
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-xs text-left border-collapse min-w-[420px]">
                <thead>
                  <tr className="border-b border-border-subtle text-ink-muted">
                    <th className="py-2 pr-3 font-medium">日期</th>
                    <th className="py-2 px-3 font-medium">早晨（起床後）</th>
                    <th className="py-2 px-3 font-medium">晚間（睡前）</th>
                    <th className="py-2 pl-3 font-medium text-right">完成度</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border-subtle">
                  {summary722.days.map((day) => {
                    const count =
                      (day.morning !== 'none' ? 1 : 0) + (day.evening !== 'none' ? 1 : 0)
                    return (
                      <tr key={day.dateKey}>
                        <td className="py-2.5 pr-3 font-medium text-ink tabular-nums">
                          {day.isToday ? `今天 (${day.label})` : `${day.label}（週${day.weekday}）`}
                        </td>
                        <td className="py-2.5 px-3 tabular-nums">
                          {day.morningAvg ? (
                            <span className="inline-flex items-center gap-1.5">
                              <span className="font-semibold text-ink">
                                {day.morningAvg.systolic}/{day.morningAvg.diastolic}
                              </span>
                              <span className="text-[10px] text-brand">
                                {day.morning === '722' ? '722' : '單次'}
                              </span>
                            </span>
                          ) : (
                            <span className="text-ink-muted">—</span>
                          )}
                        </td>
                        <td className="py-2.5 px-3 tabular-nums">
                          {day.eveningAvg ? (
                            <span className="inline-flex items-center gap-1.5">
                              <span className="font-semibold text-ink">
                                {day.eveningAvg.systolic}/{day.eveningAvg.diastolic}
                              </span>
                              <span className="text-[10px] text-brand">
                                {day.evening === '722' ? '722' : '單次'}
                              </span>
                            </span>
                          ) : (
                            <span className="text-ink-muted">—</span>
                          )}
                        </td>
                        <td className="py-2.5 pl-3 text-right tabular-nums text-ink-secondary">
                          {count}/2
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          </section>

          {/* Pulse Trend Chart */}
          {pulseData.length >= 2 && (
            <section className="card-surface rounded-2xl p-5">
              <div className="flex items-center gap-2 mb-4">
                <Heart className="h-4 w-4 text-bp-stage2" />
                <h2 className="text-sm font-semibold text-ink">脈搏變化趨勢（bpm）</h2>
              </div>
              <div className="h-[190px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={pulseData} margin={{ top: 8, right: 16, left: -16, bottom: 0 }}>
                    <defs>
                      <linearGradient id="pulseFill" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#B93838" stopOpacity={0.18} />
                        <stop offset="95%" stopColor="#B93838" stopOpacity={0.01} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="#E9EDE9" vertical={false} />
                    <XAxis
                      dataKey="shortDate"
                      tick={{ fontSize: 11, fill: '#76857E' }}
                      axisLine={false}
                      tickLine={false}
                      minTickGap={20}
                    />
                    <YAxis
                      domain={[45, (max: number) => Math.max(100, Math.ceil((max + 8) / 10) * 10)]}
                      tick={{ fontSize: 11, fill: '#76857E' }}
                      axisLine={false}
                      tickLine={false}
                    />
                    <Tooltip
                      formatter={(val) => [`${val} bpm`, '脈搏']}
                      contentStyle={{
                        borderRadius: 12,
                        borderColor: '#E3E8E5',
                        fontSize: 12,
                      }}
                    />
                    <Area
                      type="monotone"
                      dataKey="pulse"
                      stroke="#B93838"
                      strokeWidth={2}
                      fill="url(#pulseFill)"
                      dot={{ r: 3, fill: '#FFFFFF', stroke: '#B93838', strokeWidth: 1.8 }}
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </section>
          )}
        </>
      )}
    </div>
  )
}
