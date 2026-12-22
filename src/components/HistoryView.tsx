import { useMemo, useState } from 'react'
import { Search, Plus, SlidersHorizontal, X } from 'lucide-react'
import type {
  BPCategoryKey,
  BPReading,
  DateRangeKey,
  PeriodSlot,
} from '../types/bp'
import { PERIOD_LABELS } from '../types/bp'
import {
  BP_CATEGORIES,
  BP_CATEGORY_ORDER,
  classifyBP,
  filterReadingsByRange,
  formatDateWithWeekday,
  formatLocalDateKey,
  sortReadingsDesc,
} from '../utils/bp'
import { ReadingRow } from './ReadingRow'

interface HistoryViewProps {
  readings: BPReading[]
  onEditReading: (reading: BPReading) => void
  onOpenAdd: (mode?: 'single' | '722') => void
}

export function HistoryView({
  readings,
  onEditReading,
  onOpenAdd,
}: HistoryViewProps) {
  const [search, setSearch] = useState('')
  const [range, setRange] = useState<DateRangeKey>('all')
  const [periodFilter, setPeriodFilter] = useState<PeriodSlot | 'all'>('all')
  const [modeFilter, setModeFilter] = useState<'all' | '722' | 'single'>('all')
  const [categoryFilter, setCategoryFilter] = useState<BPCategoryKey | 'all'>('all')
  const [showFilters, setShowFilters] = useState(false)

  const filtered = useMemo(() => {
    const byRange = filterReadingsByRange(readings, range)
    const q = search.trim().toLowerCase()
    const list = byRange.filter((r) => {
      if (periodFilter !== 'all' && r.period !== periodFilter) return false
      if (modeFilter !== 'all' && r.mode !== modeFilter) return false
      if (categoryFilter !== 'all' && classifyBP(r.systolic, r.diastolic).key !== categoryFilter) {
        return false
      }
      if (q) {
        const hay = [
          r.note,
          ...r.tags,
          `${r.systolic}/${r.diastolic}`,
          PERIOD_LABELS[r.period],
          classifyBP(r.systolic, r.diastolic).label,
        ]
          .join(' ')
          .toLowerCase()
        if (!hay.includes(q)) return false
      }
      return true
    })
    return sortReadingsDesc(list)
  }, [readings, range, search, periodFilter, modeFilter, categoryFilter])

  const grouped = useMemo(() => {
    const map = new Map<string, BPReading[]>()
    for (const r of filtered) {
      const key = formatLocalDateKey(r.measuredAt)
      const list = map.get(key)
      if (list) list.push(r)
      else map.set(key, [r])
    }
    return Array.from(map.entries())
  }, [filtered])

  const activeFilterCount =
    (range !== 'all' ? 1 : 0) +
    (periodFilter !== 'all' ? 1 : 0) +
    (modeFilter !== 'all' ? 1 : 0) +
    (categoryFilter !== 'all' ? 1 : 0)

  const clearFilters = () => {
    setSearch('')
    setRange('all')
    setPeriodFilter('all')
    setModeFilter('all')
    setCategoryFilter('all')
  }

  return (
    <div className="animate-fade-up space-y-4">
      {/* Search & Filter Controls */}
      <div className="card-surface rounded-2xl p-4 space-y-3">
        <div className="flex flex-wrap items-center gap-2.5">
          <div className="relative flex-1 min-w-[200px]">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-ink-muted" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="搜尋備註、標籤或血壓數值（例如 128/80）..."
              className="w-full rounded-xl border border-border-subtle bg-canvas/70 pl-9 pr-8 py-2 text-sm text-ink placeholder:text-ink-muted/70"
            />
            {search && (
              <button
                type="button"
                onClick={() => setSearch('')}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-ink-muted hover:text-ink"
                aria-label="清除搜尋"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>

          <button
            type="button"
            onClick={() => setShowFilters((v) => !v)}
            className={`inline-flex items-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-medium transition-colors ${
              showFilters || activeFilterCount > 0
                ? 'bg-brand-soft text-brand-ink border-brand/30'
                : 'bg-surface text-ink-secondary border-border-subtle hover:bg-surface-muted'
            }`}
          >
            <SlidersHorizontal className="h-3.5 w-3.5" />
            篩選
            {activeFilterCount > 0 && (
              <span className="rounded-full bg-brand px-1.5 py-0.2 text-[10px] font-bold text-white">
                {activeFilterCount}
              </span>
            )}
          </button>

          {activeFilterCount > 0 && (
            <button
              type="button"
              onClick={clearFilters}
              className="text-xs font-medium text-ink-muted hover:text-brand transition-colors"
            >
              重設篩選
            </button>
          )}
        </div>

        {/* Expandable Filter Chips */}
        {showFilters && (
          <div className="pt-3 border-t border-border-subtle space-y-3">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-[11px] font-semibold text-ink-muted w-10">範圍</span>
              {(
                [
                  ['all', '全部'],
                  ['7d', '近 7 天'],
                  ['14d', '近 14 天'],
                  ['30d', '近 30 天'],
                  ['90d', '近 90 天'],
                ] as [DateRangeKey, string][]
              ).map(([key, label]) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => setRange(key)}
                  className={`rounded-full px-3 py-1 text-xs font-medium border transition-colors ${
                    range === key
                      ? 'bg-brand text-white border-brand'
                      : 'bg-surface text-ink-secondary border-border-subtle hover:bg-surface-muted'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <span className="text-[11px] font-semibold text-ink-muted w-10">時段</span>
              {(['all', 'morning', 'afternoon', 'evening'] as const).map((slot) => (
                <button
                  key={slot}
                  type="button"
                  onClick={() => setPeriodFilter(slot)}
                  className={`rounded-full px-3 py-1 text-xs font-medium border transition-colors ${
                    periodFilter === slot
                      ? 'bg-brand text-white border-brand'
                      : 'bg-surface text-ink-secondary border-border-subtle hover:bg-surface-muted'
                  }`}
                >
                  {slot === 'all' ? '全部' : PERIOD_LABELS[slot]}
                </button>
              ))}
              <span className="text-border-strong mx-1 hidden sm:inline">|</span>
              {(
                [
                  ['all', '所有模式'],
                  ['722', '僅 722'],
                  ['single', '僅單次'],
                ] as const
              ).map(([m, label]) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => setModeFilter(m)}
                  className={`rounded-full px-3 py-1 text-xs font-medium border transition-colors ${
                    modeFilter === m
                      ? 'bg-brand text-white border-brand'
                      : 'bg-surface text-ink-secondary border-border-subtle hover:bg-surface-muted'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <span className="text-[11px] font-semibold text-ink-muted w-10">分級</span>
              <button
                type="button"
                onClick={() => setCategoryFilter('all')}
                className={`rounded-full px-3 py-1 text-xs font-medium border transition-colors ${
                  categoryFilter === 'all'
                    ? 'bg-brand text-white border-brand'
                    : 'bg-surface text-ink-secondary border-border-subtle hover:bg-surface-muted'
                }`}
              >
                全部
              </button>
              {BP_CATEGORY_ORDER.map((key) => {
                const cat = BP_CATEGORIES[key]
                const active = categoryFilter === key
                return (
                  <button
                    key={key}
                    type="button"
                    onClick={() => setCategoryFilter(key)}
                    className={`rounded-full px-3 py-1 text-xs font-medium border transition-colors ${
                      active
                        ? 'text-white border-transparent'
                        : 'bg-surface text-ink-secondary border-border-subtle hover:bg-surface-muted'
                    }`}
                    style={active ? { backgroundColor: cat.color } : undefined}
                  >
                    {cat.label}
                  </button>
                )
              })}
            </div>
          </div>
        )}

        <div className="flex items-center justify-between text-xs text-ink-muted">
          <span>
            顯示 <strong className="text-ink tabular-nums">{filtered.length}</strong> 筆（共{' '}
            <span className="tabular-nums">{readings.length}</span> 筆）
          </span>
          <span>點擊任一紀錄即可編輯或刪除</span>
        </div>
      </div>

      {/* Grouped Timeline List */}
      {grouped.length === 0 ? (
        <div className="card-surface rounded-2xl px-6 py-12 text-center">
          <p className="text-sm text-ink-secondary">
            {readings.length === 0
              ? '目前還沒有任何血壓紀錄。'
              : '沒有符合目前搜尋或篩選條件的紀錄。'}
          </p>
          <div className="mt-4 flex items-center justify-center gap-2">
            {readings.length > 0 && (
              <button
                type="button"
                onClick={clearFilters}
                className="rounded-xl bg-surface-muted px-4 py-2 text-xs font-medium text-ink-secondary hover:bg-border-subtle/70 transition-colors"
              >
                清除篩選條件
              </button>
            )}
            <button
              type="button"
              onClick={() => onOpenAdd('722')}
              className="inline-flex items-center gap-1.5 rounded-xl bg-brand px-4 py-2 text-xs font-semibold text-white hover:bg-brand-hover transition-colors"
            >
              <Plus className="h-3.5 w-3.5" />
              新增紀錄
            </button>
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          {grouped.map(([dateKey, items]) => (
            <section key={dateKey} className="space-y-1.5">
              <div className="flex items-center justify-between px-1">
                <h3 className="text-xs font-semibold text-ink-secondary">
                  {formatDateWithWeekday(dateKey)}
                </h3>
                <span className="text-[11px] text-ink-muted tabular-nums">
                  {items.length} 筆
                </span>
              </div>
              <div className="card-surface rounded-2xl overflow-hidden divide-y divide-border-subtle">
                {items.map((reading) => (
                  <ReadingRow
                    key={reading.id}
                    reading={reading}
                    onSelect={onEditReading}
                  />
                ))}
              </div>
            </section>
          ))}
        </div>
      )}
    </div>
  )
}
