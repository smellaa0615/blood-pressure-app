import { useMemo, useState } from 'react'
import {
  Plus,
  Heart,
  Sun,
  Moon,
  ArrowRight,
  Sparkles,
  Check,
  TrendingUp,
  Info,
  X,
} from 'lucide-react'
import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ReferenceLine,
} from 'recharts'
import type { AppSettings, BPReading, DateRangeKey } from '../types/bp'
import { ARM_LABELS, PERIOD_LABELS } from '../types/bp'
import {
  classifyBP,
  compute722Summary,
  computeAverages,
  filterReadingsByRange,
  formatFullDate,
  formatShortDate,
  formatTime,
  sortReadingsDesc,
} from '../utils/bp'
import { StatusBadge } from './StatusBadge'
import { ReadingRow } from './ReadingRow'

interface OverviewViewProps {
  readings: BPReading[]
  settings: AppSettings
  isDemo: boolean
  onDismissDemoBanner: () => void
  onClearDemo: () => void
  onOpenAdd: (mode?: 'single' | '722') => void
  onEditReading: (reading: BPReading) => void
  onOpenTrends: () => void
  onOpenHistory: () => void
  onOpenGuide: () => void
}

export function OverviewView({
  readings,
  settings,
  isDemo,
  onDismissDemoBanner,
  onClearDemo,
  onOpenAdd,
  onEditReading,
  onOpenTrends,
  onOpenHistory,
  onOpenGuide,
}: OverviewViewProps) {
  const [chartRange, setChartRange] = useState<DateRangeKey>('7d')

  const sortedDesc = useMemo(() => sortReadingsDesc(readings), [readings])
  const latest = sortedDesc[0] ?? null
  const last7Readings = useMemo(
    () => filterReadingsByRange(readings, '7d'),
    [readings],
  )
  const avg7 = useMemo(
    () => computeAverages(last7Readings, settings.targetSystolic, settings.targetDiastolic),
    [last7Readings, settings.targetSystolic, settings.targetDiastolic],
  )
  const summary722 = useMemo(
    () => compute722Summary(readings, settings.targetSystolic, settings.targetDiastolic),
    [readings, settings.targetSystolic, settings.targetDiastolic],
  )

  const chartData = useMemo(() => {
    const filtered = filterReadingsByRange(readings, chartRange)
    return [...filtered]
      .sort((a, b) => new Date(a.measuredAt).getTime() - new Date(b.measuredAt).getTime())
      .map((r) => ({
        id: r.id,
        label: `${formatShortDate(r.measuredAt)} ${formatTime(r.measuredAt)}`,
        shortDate: formatShortDate(r.measuredAt),
        systolic: r.systolic,
        diastolic: r.diastolic,
        pulse: r.pulse ?? undefined,
        period: PERIOD_LABELS[r.period],
        mode: r.mode === '722' ? '722 平均' : '單次',
      }))
  }, [readings, chartRange])

  const recentList = sortedDesc.slice(0, 5)

  // Clean empty state when user has cleared all records
  if (readings.length === 0) {
    return (
      <div className="animate-fade-up space-y-6">
        <div className="card-surface rounded-2xl px-6 py-14 text-center max-w-xl mx-auto">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-brand-soft text-brand">
            <Heart className="h-7 w-7" />
          </div>
          <h2 className="mt-5 text-xl font-semibold text-ink">開始記錄您的居家血壓</h2>
          <p className="mt-2 text-sm text-ink-secondary leading-relaxed max-w-sm mx-auto">
            所有資料皆安心儲存在您的裝置本機，無需登入帳號。建議依照 722 原則，早晚各量兩次自動計算平均值。
          </p>
          <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={() => onOpenAdd('722')}
              className="inline-flex items-center gap-2 rounded-xl bg-brand px-5 py-2.5 text-sm font-semibold text-white hover:bg-brand-hover transition-colors shadow-sm"
            >
              <Plus className="h-4 w-4" />
              新增 722 紀錄
            </button>
            <button
              type="button"
              onClick={() => onOpenAdd('single')}
              className="inline-flex items-center gap-2 rounded-xl bg-surface-muted px-4 py-2.5 text-sm font-medium text-ink-secondary hover:bg-border-subtle/70 transition-colors"
            >
              單次快速紀錄
            </button>
          </div>
          <button
            type="button"
            onClick={onOpenGuide}
            className="mt-6 inline-flex items-center gap-1 text-xs font-medium text-brand hover:underline"
          >
            <Info className="h-3.5 w-3.5" />
            了解台灣居家血壓標準與 722 原則
          </button>
        </div>
      </div>
    )
  }

  const latestCat = latest ? classifyBP(latest.systolic, latest.diastolic) : null
  const sysDiff = latest && avg7 ? latest.systolic - avg7.systolic : null
  const diaDiff = latest && avg7 ? latest.diastolic - avg7.diastolic : null
  const completionPct = Math.round((summary722.completedSlots / summary722.totalSlots) * 100)

  return (
    <div className="animate-fade-up space-y-5">
      {/* Subtle Demo Data Banner */}
      {isDemo && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-brand-soft/75 border border-brand/20 px-4 py-3 text-sm">
          <div className="flex items-center gap-2.5 min-w-0">
            <Sparkles className="h-4 w-4 text-brand shrink-0" />
            <span className="text-brand-ink text-xs sm:text-sm leading-snug">
              目前顯示<strong>示範資料</strong>，方便您先預覽趨勢圖表、722 進度與回診報表。
            </span>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={onClearDemo}
              className="rounded-lg bg-brand px-3 py-1.5 text-xs font-semibold text-white hover:bg-brand-hover transition-colors"
            >
              清除並開始記錄
            </button>
            <button
              type="button"
              onClick={onDismissDemoBanner}
              className="flex h-7 w-7 items-center justify-center rounded-lg text-brand-ink/70 hover:bg-brand/10 hover:text-brand-ink transition-colors"
              aria-label="關閉提示"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}

      {/* Hero Grid: Latest Reading + 7-Day Average */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* Latest Reading Card */}
        {latest && latestCat && (
          <section className="lg:col-span-7 card-surface rounded-2xl p-5 sm:p-6 flex flex-col justify-between gap-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs font-medium text-ink-muted">
                  <span className="whitespace-nowrap">最新量測</span>
                  <span className="hidden sm:inline" aria-hidden="true">·</span>
                  <span className="tabular-nums whitespace-nowrap">
                    {formatFullDate(latest.measuredAt)} {formatTime(latest.measuredAt)}
                  </span>
                </div>
                <div className="mt-3 flex flex-wrap items-baseline gap-2 tabular-nums">
                  <span className="text-4xl sm:text-5xl font-bold tracking-tight text-ink leading-none">
                    {latest.systolic}
                  </span>
                  <span className="text-2xl sm:text-3xl font-light text-ink-muted">/</span>
                  <span className="text-4xl sm:text-5xl font-bold tracking-tight text-ink leading-none">
                    {latest.diastolic}
                  </span>
                  <span className="text-sm font-medium text-ink-muted ml-1">mmHg</span>
                </div>
              </div>
              <div className="flex flex-col items-end gap-2">
                <StatusBadge category={latestCat} size="md" />
                <button
                  type="button"
                  onClick={() => onEditReading(latest)}
                  className="text-[11px] font-medium text-ink-muted hover:text-brand transition-colors"
                >
                  編輯紀錄
                </button>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-3.5 border-t border-border-subtle">
              <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-ink-secondary">
                {latest.pulse != null && (
                  <span className="inline-flex items-center gap-1.5 tabular-nums">
                    <Heart className="h-3.5 w-3.5 text-bp-stage2" />
                    脈搏 <strong className="text-ink">{latest.pulse}</strong> bpm
                  </span>
                )}
                <span>
                  {PERIOD_LABELS[latest.period]} · {ARM_LABELS[latest.arm]}
                </span>
                {latest.mode === '722' && (
                  <span className="rounded-full bg-brand-soft px-2 py-0.5 text-[11px] font-semibold text-brand-ink">
                    722 雙次平均
                  </span>
                )}
              </div>

              {sysDiff !== null && diaDiff !== null && last7Readings.length > 1 && (
                <div className="text-xs text-ink-muted tabular-nums">
                  較 7 日平均{' '}
                  <span className={sysDiff <= 0 ? 'text-bp-normal font-medium' : 'text-bp-stage1 font-medium'}>
                    {sysDiff > 0 ? `+${sysDiff}` : sysDiff} / {diaDiff > 0 ? `+${diaDiff}` : diaDiff}
                  </span>
                </div>
              )}
            </div>
          </section>
        )}

        {/* 7-Day Average Summary */}
        <section className="lg:col-span-5 card-surface rounded-2xl p-5 sm:p-6 flex flex-col justify-between gap-4">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-ink">近 7 天平均統計</h2>
            <button
              type="button"
              onClick={onOpenGuide}
              className="inline-flex items-center gap-1 text-[11px] font-medium text-ink-muted hover:text-brand transition-colors"
            >
              <Info className="h-3.5 w-3.5" />
              目標 &lt;{settings.targetSystolic}/{settings.targetDiastolic}
            </button>
          </div>

          {avg7 ? (
            <>
              <div className="grid grid-cols-3 gap-3">
                <div>
                  <div className="text-[11px] text-ink-muted">平均收縮壓</div>
                  <div className="mt-1 text-2xl font-bold tabular-nums text-ink leading-none">
                    {avg7.systolic}
                  </div>
                </div>
                <div>
                  <div className="text-[11px] text-ink-muted">平均舒張壓</div>
                  <div className="mt-1 text-2xl font-bold tabular-nums text-ink leading-none">
                    {avg7.diastolic}
                  </div>
                </div>
                <div>
                  <div className="text-[11px] text-ink-muted">平均脈搏</div>
                  <div className="mt-1 text-2xl font-bold tabular-nums text-ink leading-none">
                    {avg7.pulse ?? '—'}
                  </div>
                </div>
              </div>

              <div className="space-y-1.5 pt-2 border-t border-border-subtle">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-ink-secondary">
                    目標達標率（共 {avg7.count} 筆）
                  </span>
                  <span className="font-semibold tabular-nums text-brand">
                    {avg7.targetRate}%
                  </span>
                </div>
                <div className="h-2 w-full rounded-full bg-surface-muted overflow-hidden">
                  <div
                    className="h-full rounded-full bg-brand transition-all duration-500"
                    style={{ width: `${avg7.targetRate}%` }}
                  />
                </div>
                <div className="flex items-center justify-between text-[11px] text-ink-muted pt-0.5">
                  <span>平均脈壓差 {avg7.pulsePressure} mmHg</span>
                  <StatusBadge category={avg7.category} compact />
                </div>
              </div>
            </>
          ) : (
            <p className="text-sm text-ink-muted py-4">近 7 天尚無量測紀錄。</p>
          )}
        </section>
      </div>

      {/* 722 Progress Tracker Card */}
      <section className="card-surface rounded-2xl p-5">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-sm font-semibold text-ink">722 量測進度（近 7 天）</h2>
              <span className="rounded-full bg-brand-soft px-2 py-0.5 text-[11px] font-semibold tabular-nums text-brand-ink">
                {summary722.completedSlots} / {summary722.totalSlots} 時段（{completionPct}%）
              </span>
            </div>
            <p className="mt-0.5 text-xs text-ink-muted">
              深綠勾號代表完成 722 雙次平均；淺綠圓點為單次紀錄。
            </p>
          </div>
          <button
            type="button"
            onClick={() => onOpenAdd('722')}
            className="inline-flex items-center gap-1.5 rounded-xl bg-brand-soft px-3.5 py-2 text-xs font-semibold text-brand-ink hover:bg-brand/15 transition-colors"
          >
            <Plus className="h-3.5 w-3.5" />
            立即做 722 量測
          </button>
        </div>

        <div className="overflow-x-auto -mx-1 px-1">
          <div className="grid grid-cols-7 gap-2 min-w-[440px]">
            {summary722.days.map((day) => (
              <div
                key={day.dateKey}
                className={`rounded-xl border p-2.5 text-center transition-colors ${
                  day.isToday
                    ? 'border-brand/40 bg-brand-soft/35'
                    : 'border-border-subtle bg-canvas/55'
                }`}
              >
                <div className="text-[11px] font-medium text-ink-secondary tabular-nums">
                  {day.isToday ? '今天' : day.label}
                </div>
                <div className="text-[10px] text-ink-muted">週{day.weekday}</div>

                <div className="mt-2.5 space-y-2">
                  {/* Morning slot */}
                  <div
                    className="flex flex-col items-center gap-0.5"
                    title={
                      day.morningAvg
                        ? `早晨平均 ${day.morningAvg.systolic}/${day.morningAvg.diastolic}`
                        : '早晨尚未量測'
                    }
                  >
                    <div
                      className={`flex h-6 w-6 items-center justify-center rounded-full border ${
                        day.morning === '722'
                          ? 'bg-brand border-brand text-white'
                          : day.morning === 'single'
                            ? 'bg-brand-soft border-brand/40 text-brand'
                            : 'border-dashed border-border-strong text-ink-muted/45 bg-surface'
                      }`}
                    >
                      {day.morning === '722' ? (
                        <Check className="h-3.5 w-3.5 stroke-[2.5]" />
                      ) : (
                        <Sun className="h-3 w-3" />
                      )}
                    </div>
                    <span className="text-[10px] text-ink-muted">早</span>
                  </div>

                  {/* Evening slot */}
                  <div
                    className="flex flex-col items-center gap-0.5"
                    title={
                      day.eveningAvg
                        ? `晚間平均 ${day.eveningAvg.systolic}/${day.eveningAvg.diastolic}`
                        : '晚間尚未量測'
                    }
                  >
                    <div
                      className={`flex h-6 w-6 items-center justify-center rounded-full border ${
                        day.evening === '722'
                          ? 'bg-brand border-brand text-white'
                          : day.evening === 'single'
                            ? 'bg-brand-soft border-brand/40 text-brand'
                            : 'border-dashed border-border-strong text-ink-muted/45 bg-surface'
                      }`}
                    >
                      {day.evening === '722' ? (
                        <Check className="h-3.5 w-3.5 stroke-[2.5]" />
                      ) : (
                        <Moon className="h-3 w-3" />
                      )}
                    </div>
                    <span className="text-[10px] text-ink-muted">晚</span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Quick Trend Chart + Recent Entries */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-4">
        {/* Mini Trend Chart */}
        <section className="xl:col-span-7 card-surface rounded-2xl p-5 flex flex-col">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
            <div className="flex items-center gap-2">
              <TrendingUp className="h-4 w-4 text-brand" />
              <h2 className="text-sm font-semibold text-ink">血壓趨勢</h2>
            </div>
            <div className="flex items-center gap-2">
              <div className="inline-flex rounded-lg bg-surface-muted p-0.5 border border-border-subtle">
                {(['7d', '14d', '30d'] as DateRangeKey[]).map((key) => (
                  <button
                    key={key}
                    type="button"
                    onClick={() => setChartRange(key)}
                    className={`rounded-md px-2.5 py-1 text-[11px] font-medium transition-colors ${
                      chartRange === key
                        ? 'bg-surface text-brand shadow-xs'
                        : 'text-ink-secondary hover:text-ink'
                    }`}
                  >
                    {key === '7d' ? '7天' : key === '14d' ? '14天' : '30天'}
                  </button>
                ))}
              </div>
              <button
                type="button"
                onClick={onOpenTrends}
                className="inline-flex items-center gap-1 text-xs font-medium text-brand hover:underline"
              >
                詳細分析
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>

          <div className="h-[235px] w-full">
            {chartData.length >= 2 ? (
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={chartData} margin={{ top: 8, right: 12, left: -18, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E9EDE9" vertical={false} />
                  <XAxis
                    dataKey="shortDate"
                    tick={{ fontSize: 11, fill: '#76857E' }}
                    axisLine={false}
                    tickLine={false}
                    minTickGap={16}
                  />
                  <YAxis
                    domain={[55, (dataMax: number) => Math.max(155, Math.ceil((dataMax + 10) / 10) * 10)]}
                    tick={{ fontSize: 11, fill: '#76857E' }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <Tooltip
                    content={({ active, payload }) => {
                      if (!active || !payload || payload.length === 0) return null
                      const d = payload[0].payload
                      return (
                        <div className="rounded-xl bg-surface px-3 py-2 shadow-lg border border-border-subtle text-xs">
                          <div className="font-medium text-ink-secondary tabular-nums">
                            {d.label} · {d.period}
                          </div>
                          <div className="mt-1 font-bold text-sm tabular-nums text-ink">
                            {d.systolic} / {d.diastolic}{' '}
                            <span className="text-[11px] font-normal text-ink-muted">mmHg</span>
                          </div>
                          <div className="mt-0.5 text-[11px] text-ink-muted">
                            {d.mode}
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
                    strokeOpacity={0.55}
                  />
                  <ReferenceLine
                    y={settings.targetDiastolic}
                    stroke="#1F8558"
                    strokeDasharray="4 4"
                    strokeOpacity={0.5}
                  />
                  <Line
                    type="monotone"
                    dataKey="systolic"
                    name="收縮壓"
                    stroke="#1E6F64"
                    strokeWidth={2.4}
                    dot={{ r: 3.5, fill: '#FFFFFF', stroke: '#1E6F64', strokeWidth: 2 }}
                    activeDot={{ r: 5, fill: '#1E6F64' }}
                  />
                  <Line
                    type="monotone"
                    dataKey="diastolic"
                    name="舒張壓"
                    stroke="#6CA89C"
                    strokeWidth={2.1}
                    dot={{ r: 3, fill: '#FFFFFF', stroke: '#6CA89C', strokeWidth: 2 }}
                    activeDot={{ r: 5, fill: '#6CA89C' }}
                  />
                </LineChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-full flex items-center justify-center text-sm text-ink-muted">
                至少需要 2 筆紀錄即可繪製趨勢線圖。
              </div>
            )}
          </div>

          <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-ink-muted">
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full bg-brand" />
              收縮壓
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full bg-[#6CA89C]" />
              舒張壓
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-px w-4 border-t border-dashed border-bp-stage1" />
              目標收縮壓 {settings.targetSystolic}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-px w-4 border-t border-dashed border-bp-normal" />
              目標舒張壓 {settings.targetDiastolic}
            </span>
          </div>
        </section>

        {/* Recent Entries */}
        <section className="xl:col-span-5 card-surface rounded-2xl overflow-hidden flex flex-col">
          <div className="flex items-center justify-between px-4 py-3.5 border-b border-border-subtle">
            <h2 className="text-sm font-semibold text-ink">近期紀錄</h2>
            <button
              type="button"
              onClick={onOpenHistory}
              className="inline-flex items-center gap-1 text-xs font-medium text-brand hover:underline"
            >
              查看全部（{readings.length}）
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
          <div className="divide-y divide-border-subtle flex-1">
            {recentList.map((r) => (
              <ReadingRow key={r.id} reading={r} onSelect={onEditReading} compact />
            ))}
          </div>
        </section>
      </div>
    </div>
  )
}
