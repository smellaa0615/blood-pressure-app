import { Heart, Pill, Sun, Sunset, Moon, ChevronRight } from 'lucide-react'
import type { BPReading } from '../types/bp'
import { ARM_LABELS, PERIOD_LABELS } from '../types/bp'
import { classifyBP, formatTime } from '../utils/bp'
import { StatusBadge } from './StatusBadge'

interface ReadingRowProps {
  reading: BPReading
  onSelect: (reading: BPReading) => void
  compact?: boolean
}

export function PeriodIcon({
  period,
  className = 'h-3.5 w-3.5',
}: {
  period: BPReading['period']
  className?: string
}) {
  if (period === 'morning') return <Sun className={className} />
  if (period === 'afternoon') return <Sunset className={className} />
  return <Moon className={className} />
}

export function ReadingRow({ reading, onSelect, compact = false }: ReadingRowProps) {
  const category = classifyBP(reading.systolic, reading.diastolic)
  const hasMeta =
    reading.tags.length > 0 ||
    reading.note.trim().length > 0 ||
    (reading.mode === '722' && reading.subReadings)

  return (
    <button
      type="button"
      onClick={() => onSelect(reading)}
      className="group w-full text-left flex items-center gap-3 sm:gap-4 px-4 py-3 hover:bg-surface-muted/65 active:bg-surface-muted transition-colors"
    >
      {/* Semantic vertical accent indicator */}
      <span
        className="h-10 w-1 rounded-full shrink-0"
        style={{ backgroundColor: category.color }}
        aria-hidden="true"
      />

      {/* Primary reading digits */}
      <div className="min-w-[116px] sm:min-w-[132px] shrink-0">
        <div className="flex items-baseline gap-1 tabular-nums">
          <span className="text-lg sm:text-[19px] font-bold tracking-tight text-ink">
            {reading.systolic}
          </span>
          <span className="text-ink-muted font-medium text-sm">/</span>
          <span className="text-lg sm:text-[19px] font-bold tracking-tight text-ink">
            {reading.diastolic}
          </span>
          <span className="ml-0.5 text-[10px] text-ink-muted">mmHg</span>
        </div>
        <div className="mt-0.5 flex items-center gap-2 text-[11px] text-ink-muted tabular-nums">
          <span>{formatTime(reading.measuredAt)}</span>
          <span className="inline-flex items-center gap-0.5">
            <PeriodIcon period={reading.period} className="h-3 w-3" />
            {PERIOD_LABELS[reading.period]}
          </span>
          {reading.pulse != null && (
            <span className="inline-flex items-center gap-0.5">
              <Heart className="h-3 w-3 text-bp-stage2/70" />
              {reading.pulse}
            </span>
          )}
        </div>
      </div>

      {/* Badges & details */}
      <div className="flex-1 min-w-0 space-y-1">
        <div className="flex flex-wrap items-center gap-1.5">
          <StatusBadge category={category} compact={compact} />
          {reading.mode === '722' && (
            <span className="inline-flex items-center rounded-full bg-brand-soft px-2 py-0.5 text-[10px] font-semibold text-brand-ink border border-brand/15">
              722 平均
            </span>
          )}
          {reading.medication === 'taken' && (
            <span className="inline-flex items-center gap-0.5 rounded-full bg-surface-muted px-2 py-0.5 text-[10px] font-medium text-ink-secondary">
              <Pill className="h-2.5 w-2.5 text-brand" />
              已服藥
            </span>
          )}
          {reading.medication === 'missed' && (
            <span className="inline-flex items-center gap-0.5 rounded-full bg-bp-elevated-bg px-2 py-0.5 text-[10px] font-medium text-bp-elevated">
              <Pill className="h-2.5 w-2.5" />
              未服藥
            </span>
          )}
          {!compact && (
            <span className="text-[10px] text-ink-muted hidden sm:inline">
              {ARM_LABELS[reading.arm]}
            </span>
          )}
        </div>

        {!compact && hasMeta && (
          <div className="text-[11px] text-ink-muted truncate space-x-2">
            {reading.mode === '722' && reading.subReadings && (
              <span className="tabular-nums text-ink-secondary">
                ({reading.subReadings[0].systolic}/{reading.subReadings[0].diastolic} ·{' '}
                {reading.subReadings[1].systolic}/{reading.subReadings[1].diastolic})
              </span>
            )}
            {reading.tags.length > 0 && (
              <span>{reading.tags.map((t) => `#${t}`).join(' ')}</span>
            )}
            {reading.note && <span className="text-ink-secondary">{reading.note}</span>}
          </div>
        )}
      </div>

      <ChevronRight className="h-4 w-4 text-ink-muted/60 group-hover:text-ink-secondary group-hover:translate-x-0.5 transition-all shrink-0" />
    </button>
  )
}
