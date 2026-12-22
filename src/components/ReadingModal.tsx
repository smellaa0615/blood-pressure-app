import { useEffect, useMemo, useRef, useState } from 'react'
import {
  X,
  Timer,
  Play,
  Pause,
  RotateCcw,
  Trash2,
  AlertCircle,
  CheckCircle2,
  Pill,
} from 'lucide-react'
import type {
  AppSettings,
  ArmSide,
  BPReading,
  MedicationStatus,
  PeriodSlot,
  Posture,
} from '../types/bp'
import {
  ARM_LABELS,
  MEDICATION_LABELS,
  PERIOD_LABELS,
  POSTURE_LABELS,
  QUICK_NOTE_TAGS,
} from '../types/bp'
import {
  classifyBP,
  detectPeriodSlot,
  fromDateTimeLocalInput,
  generateId,
  isCrisisBP,
  toDateTimeLocalInput,
  validateSubReading,
} from '../utils/bp'
import { StatusBadge } from './StatusBadge'

interface ReadingModalProps {
  open: boolean
  initialReading?: BPReading | null
  defaultMode?: 'single' | '722'
  settings: AppSettings
  onClose: () => void
  onSave: (reading: BPReading) => void
  onDelete?: (id: string) => void
}

export function ReadingModal(props: ReadingModalProps) {
  if (!props.open) return null
  const formKey = `${props.initialReading?.id ?? 'new'}-${props.defaultMode ?? '722'}`
  return <ReadingModalContent key={formKey} {...props} />
}

function ReadingModalContent({
  initialReading,
  defaultMode = '722',
  settings,
  onClose,
  onSave,
  onDelete,
}: ReadingModalProps) {
  const isEditing = Boolean(initialReading)
  const [initialNow] = useState(() => new Date().toISOString())

  const [mode, setMode] = useState<'single' | '722'>(initialReading?.mode ?? defaultMode)
  const [measuredAtLocal, setMeasuredAtLocal] = useState(() =>
    toDateTimeLocalInput(initialReading?.measuredAt ?? initialNow),
  )
  const [period, setPeriod] = useState<PeriodSlot>(() =>
    initialReading?.period ?? detectPeriodSlot(initialNow),
  )
  const [arm, setArm] = useState<ArmSide>(initialReading?.arm ?? settings.defaultArm)
  const [posture, setPosture] = useState<Posture>(initialReading?.posture ?? 'seated')
  const [medication, setMedication] = useState<MedicationStatus>(
    initialReading?.medication ?? 'none',
  )
  const [tags, setTags] = useState<string[]>(initialReading?.tags ?? [])
  const [note, setNote] = useState(initialReading?.note ?? '')

  // First / single measurement
  const [sys1, setSys1] = useState(() => {
    if (!initialReading) return ''
    if (initialReading.mode === '722' && initialReading.subReadings) {
      return String(initialReading.subReadings[0].systolic)
    }
    return String(initialReading.systolic)
  })
  const [dia1, setDia1] = useState(() => {
    if (!initialReading) return ''
    if (initialReading.mode === '722' && initialReading.subReadings) {
      return String(initialReading.subReadings[0].diastolic)
    }
    return String(initialReading.diastolic)
  })
  const [pulse1, setPulse1] = useState(() => {
    if (!initialReading) return ''
    if (initialReading.mode === '722' && initialReading.subReadings) {
      const p = initialReading.subReadings[0].pulse
      return p != null ? String(p) : ''
    }
    return initialReading.pulse != null ? String(initialReading.pulse) : ''
  })

  // Second measurement (722 mode)
  const [sys2, setSys2] = useState(() =>
    initialReading?.mode === '722' && initialReading.subReadings
      ? String(initialReading.subReadings[1].systolic)
      : '',
  )
  const [dia2, setDia2] = useState(() =>
    initialReading?.mode === '722' && initialReading.subReadings
      ? String(initialReading.subReadings[1].diastolic)
      : '',
  )
  const [pulse2, setPulse2] = useState(() => {
    if (initialReading?.mode === '722' && initialReading.subReadings) {
      const p = initialReading.subReadings[1].pulse
      return p != null ? String(p) : ''
    }
    return ''
  })

  // Rest countdown timer
  const [secondsLeft, setSecondsLeft] = useState(settings.restSeconds || 60)
  const [timerRunning, setTimerRunning] = useState(false)
  const [timerFinished, setTimerFinished] = useState(false)

  const [errors, setErrors] = useState<string[]>([])
  const sys1Ref = useRef<HTMLInputElement>(null)
  const sys2Ref = useRef<HTMLInputElement>(null)

  // Autofocus first systolic field on mount
  useEffect(() => {
    const focusTimer = setTimeout(() => {
      sys1Ref.current?.focus()
    }, 100)
    return () => clearTimeout(focusTimer)
  }, [])

  // Escape key closes modal
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  // Countdown tick
  useEffect(() => {
    if (!timerRunning) return
    const interval = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          setTimerRunning(false)
          setTimerFinished(true)
          setTimeout(() => sys2Ref.current?.focus(), 80)
          return 0
        }
        return prev - 1
      })
    }, 1000)
    return () => window.clearInterval(interval)
  }, [timerRunning])

  // Live preview calculation
  const preview = useMemo(() => {
    const s1 = Number(sys1)
    const d1 = Number(dia1)
    const p1 = pulse1.trim() ? Number(pulse1) : null
    const firstOk =
      sys1.trim() !== '' &&
      dia1.trim() !== '' &&
      s1 >= 50 &&
      s1 <= 260 &&
      d1 >= 30 &&
      d1 <= 180 &&
      s1 > d1

    if (mode === 'single') {
      if (!firstOk) return null
      return {
        systolic: Math.round(s1),
        diastolic: Math.round(d1),
        pulse: p1 && p1 >= 30 && p1 <= 220 ? Math.round(p1) : null,
        category: classifyBP(Math.round(s1), Math.round(d1)),
        crisis: isCrisisBP(s1, d1),
        isPairAverage: false,
      }
    }

    const s2 = Number(sys2)
    const d2 = Number(dia2)
    const p2 = pulse2.trim() ? Number(pulse2) : null
    const secondOk =
      sys2.trim() !== '' &&
      dia2.trim() !== '' &&
      s2 >= 50 &&
      s2 <= 260 &&
      d2 >= 30 &&
      d2 <= 180 &&
      s2 > d2

    if (!firstOk || !secondOk) return null

    const avgSys = Math.round((s1 + s2) / 2)
    const avgDia = Math.round((d1 + d2) / 2)
    const validPulses = [p1, p2].filter(
      (v): v is number => v !== null && Number.isFinite(v) && v >= 30 && v <= 220,
    )
    const avgPulse =
      validPulses.length > 0
        ? Math.round(validPulses.reduce((a, b) => a + b, 0) / validPulses.length)
        : null

    return {
      systolic: avgSys,
      diastolic: avgDia,
      pulse: avgPulse,
      category: classifyBP(avgSys, avgDia),
      crisis: isCrisisBP(avgSys, avgDia) || isCrisisBP(s1, d1) || isCrisisBP(s2, d2),
      isPairAverage: true,
    }
  }, [mode, sys1, dia1, pulse1, sys2, dia2, pulse2])

  const totalRest = Math.max(15, settings.restSeconds || 60)
  const progress = (totalRest - secondsLeft) / totalRest
  const ringRadius = 18
  const ringCircumference = 2 * Math.PI * ringRadius

  const handleToggleTag = (tag: string) => {
    setTags((prev) =>
      prev.includes(tag) ? prev.filter((t) => t !== tag) : [...prev, tag],
    )
  }

  const handleTimeChange = (value: string) => {
    setMeasuredAtLocal(value)
    const iso = fromDateTimeLocalInput(value)
    setPeriod(detectPeriodSlot(iso))
  }

  const handleResetTimer = () => {
    setTimerRunning(false)
    setTimerFinished(false)
    setSecondsLeft(totalRest)
  }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    const nextErrors: string[] = []
    const v1 = validateSubReading(sys1, dia1, pulse1, mode === '722' ? '第 1 次：' : '')
    nextErrors.push(...v1.errors)

    if (mode === '722') {
      const v2 = validateSubReading(sys2, dia2, pulse2, '第 2 次：')
      nextErrors.push(...v2.errors)
    }

    if (nextErrors.length > 0) {
      setErrors(nextErrors)
      return
    }

    const nowIso = new Date().toISOString()
    const measuredAt = fromDateTimeLocalInput(measuredAtLocal)
    const s1 = Math.round(Number(sys1))
    const d1 = Math.round(Number(dia1))
    const p1 = pulse1.trim() ? Math.round(Number(pulse1)) : null

    let reading: BPReading
    if (mode === '722') {
      const s2 = Math.round(Number(sys2))
      const d2 = Math.round(Number(dia2))
      const p2 = pulse2.trim() ? Math.round(Number(pulse2)) : null
      const pulseList = [p1, p2].filter((v): v is number => v !== null)
      reading = {
        id: initialReading?.id ?? generateId(),
        measuredAt,
        systolic: Math.round((s1 + s2) / 2),
        diastolic: Math.round((d1 + d2) / 2),
        pulse:
          pulseList.length > 0
            ? Math.round(pulseList.reduce((a, b) => a + b, 0) / pulseList.length)
            : null,
        mode: '722',
        subReadings: [
          { systolic: s1, diastolic: d1, pulse: p1 },
          { systolic: s2, diastolic: d2, pulse: p2 },
        ],
        period,
        arm,
        posture,
        medication,
        tags,
        note: note.trim(),
        createdAt: initialReading?.createdAt ?? nowIso,
        updatedAt: nowIso,
      }
    } else {
      reading = {
        id: initialReading?.id ?? generateId(),
        measuredAt,
        systolic: s1,
        diastolic: d1,
        pulse: p1,
        mode: 'single',
        period,
        arm,
        posture,
        medication,
        tags,
        note: note.trim(),
        createdAt: initialReading?.createdAt ?? nowIso,
        updatedAt: nowIso,
      }
    }

    onSave(reading)
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/40 backdrop-blur-[2px] p-0 sm:p-4 no-print"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="reading-modal-title"
    >
      <div
        className="animate-modal-in w-full sm:max-w-xl max-h-[92dvh] flex flex-col rounded-t-2xl sm:rounded-2xl bg-surface shadow-2xl border border-border-subtle overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-border-subtle bg-surface shrink-0">
          <h2 id="reading-modal-title" className="text-base font-semibold text-ink">
            {isEditing ? '編輯血壓紀錄' : '新增血壓紀錄'}
          </h2>
          <div className="flex items-center gap-1.5">
            {isEditing && onDelete && initialReading && (
              <button
                type="button"
                onClick={() => onDelete(initialReading.id)}
                className="flex h-8 w-8 items-center justify-center rounded-lg text-bp-stage2 hover:bg-bp-stage2-bg transition-colors"
                aria-label="刪除此筆紀錄"
                title="刪除此筆紀錄"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              className="flex h-8 w-8 items-center justify-center rounded-lg text-ink-muted hover:bg-surface-muted hover:text-ink transition-colors"
              aria-label="關閉表單"
            >
              <X className="h-4.5 w-4.5" />
            </button>
          </div>
        </div>

        {/* Scrollable body */}
        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto px-5 py-4 space-y-4">
          {/* Mode segmented switch */}
          <div className="grid grid-cols-2 p-1 rounded-xl bg-surface-muted border border-border-subtle">
            <button
              type="button"
              id="mode-722-btn"
              onClick={() => {
                setMode('722')
                setErrors([])
              }}
              className={`rounded-lg py-2 text-sm font-medium transition-all ${
                mode === '722'
                  ? 'bg-surface text-brand shadow-xs'
                  : 'text-ink-secondary hover:text-ink'
              }`}
            >
              722 雙次平均
            </button>
            <button
              type="button"
              id="mode-single-btn"
              onClick={() => {
                setMode('single')
                setErrors([])
                setTimerRunning(false)
              }}
              className={`rounded-lg py-2 text-sm font-medium transition-all ${
                mode === 'single'
                  ? 'bg-surface text-brand shadow-xs'
                  : 'text-ink-secondary hover:text-ink'
              }`}
            >
              單次紀錄
            </button>
          </div>

          {/* Reading 1 (or single) */}
          <div className="rounded-xl border border-border-subtle bg-canvas/55 p-3.5 space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-ink-secondary">
                {mode === '722' ? '第 1 次量測數值' : '量測數值'}
              </span>
              <span className="text-[11px] text-ink-muted">單位：mmHg / bpm</span>
            </div>
            <div className="grid grid-cols-3 gap-2.5">
              <div>
                <label
                  htmlFor="bp-sys-1"
                  className="block text-[11px] font-medium text-ink-secondary mb-1"
                >
                  收縮壓（高）*
                </label>
                <input
                  ref={sys1Ref}
                  id="bp-sys-1"
                  type="number"
                  inputMode="numeric"
                  placeholder="120"
                  min={50}
                  max={260}
                  value={sys1}
                  onChange={(e) => {
                    setSys1(e.target.value)
                    setErrors([])
                  }}
                  className="w-full rounded-xl border border-border-strong bg-surface px-3 py-2.5 text-center text-xl font-semibold tabular-nums text-ink placeholder:text-ink-muted/45"
                />
              </div>
              <div>
                <label
                  htmlFor="bp-dia-1"
                  className="block text-[11px] font-medium text-ink-secondary mb-1"
                >
                  舒張壓（低）*
                </label>
                <input
                  id="bp-dia-1"
                  type="number"
                  inputMode="numeric"
                  placeholder="78"
                  min={30}
                  max={180}
                  value={dia1}
                  onChange={(e) => {
                    setDia1(e.target.value)
                    setErrors([])
                  }}
                  className="w-full rounded-xl border border-border-strong bg-surface px-3 py-2.5 text-center text-xl font-semibold tabular-nums text-ink placeholder:text-ink-muted/45"
                />
              </div>
              <div>
                <label
                  htmlFor="bp-pulse-1"
                  className="block text-[11px] font-medium text-ink-secondary mb-1"
                >
                  脈搏（選填）
                </label>
                <input
                  id="bp-pulse-1"
                  type="number"
                  inputMode="numeric"
                  placeholder="68"
                  min={30}
                  max={220}
                  value={pulse1}
                  onChange={(e) => {
                    setPulse1(e.target.value)
                    setErrors([])
                  }}
                  className="w-full rounded-xl border border-border-strong bg-surface px-3 py-2.5 text-center text-xl font-semibold tabular-nums text-ink placeholder:text-ink-muted/45"
                />
              </div>
            </div>
          </div>

          {/* 722 Rest Countdown & Reading 2 */}
          {mode === '722' && (
            <>
              <div className="flex items-center justify-between gap-3 rounded-xl bg-brand-soft/60 border border-brand/15 px-3.5 py-2.5">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="relative h-11 w-11 shrink-0 flex items-center justify-center">
                    {timerRunning && (
                      <span className="absolute inset-0 rounded-full border border-brand/35 animate-pulse-ring" />
                    )}
                    <svg className="h-11 w-11 -rotate-90" viewBox="0 0 44 44">
                      <circle
                        cx="22"
                        cy="22"
                        r={ringRadius}
                        fill="none"
                        stroke="#CDE4DF"
                        strokeWidth="3.2"
                      />
                      <circle
                        cx="22"
                        cy="22"
                        r={ringRadius}
                        fill="none"
                        stroke="#1E6F64"
                        strokeWidth="3.2"
                        strokeLinecap="round"
                        strokeDasharray={ringCircumference}
                        strokeDashoffset={ringCircumference * (1 - progress)}
                        className="transition-[stroke-dashoffset] duration-500 ease-linear"
                      />
                    </svg>
                    <span className="absolute text-xs font-bold tabular-nums text-brand-ink">
                      {secondsLeft}s
                    </span>
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5 text-xs font-semibold text-brand-ink">
                      {timerFinished ? (
                        <>
                          <CheckCircle2 className="h-3.5 w-3.5 text-bp-normal" />
                          <span>休息完成，請量測第 2 次</span>
                        </>
                      ) : (
                        <>
                          <Timer className="h-3.5 w-3.5" />
                          <span>兩次量測間隔倒數（建議 {totalRest} 秒）</span>
                        </>
                      )}
                    </div>
                    <p className="text-[11px] text-ink-secondary">
                      量完第 1 次後放鬆靜坐，再量第 2 次更準確。
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    id="timer-toggle-btn"
                    onClick={() => {
                      if (secondsLeft === 0) {
                        setSecondsLeft(totalRest)
                        setTimerFinished(false)
                      }
                      setTimerRunning((v) => !v)
                    }}
                    className="flex h-8 w-8 items-center justify-center rounded-lg bg-brand text-white hover:bg-brand-hover transition-colors"
                    aria-label={timerRunning ? '暫停倒數' : '開始倒數'}
                    title={timerRunning ? '暫停倒數' : '開始倒數'}
                  >
                    {timerRunning ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5 ml-0.5" />}
                  </button>
                  <button
                    type="button"
                    onClick={handleResetTimer}
                    className="flex h-8 w-8 items-center justify-center rounded-lg bg-surface text-ink-secondary border border-border-subtle hover:bg-surface-muted transition-colors"
                    aria-label="重設倒數"
                    title="重設倒數"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>

              <div className="rounded-xl border border-border-subtle bg-canvas/55 p-3.5 space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-ink-secondary">第 2 次量測數值</span>
                  <span className="text-[11px] text-ink-muted">系統自動取平均</span>
                </div>
                <div className="grid grid-cols-3 gap-2.5">
                  <div>
                    <label
                      htmlFor="bp-sys-2"
                      className="block text-[11px] font-medium text-ink-secondary mb-1"
                    >
                      收縮壓（高）*
                    </label>
                    <input
                      ref={sys2Ref}
                      id="bp-sys-2"
                      type="number"
                      inputMode="numeric"
                      placeholder="118"
                      min={50}
                      max={260}
                      value={sys2}
                      onChange={(e) => {
                        setSys2(e.target.value)
                        setErrors([])
                      }}
                      className="w-full rounded-xl border border-border-strong bg-surface px-3 py-2.5 text-center text-xl font-semibold tabular-nums text-ink placeholder:text-ink-muted/45"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="bp-dia-2"
                      className="block text-[11px] font-medium text-ink-secondary mb-1"
                    >
                      舒張壓（低）*
                    </label>
                    <input
                      id="bp-dia-2"
                      type="number"
                      inputMode="numeric"
                      placeholder="76"
                      min={30}
                      max={180}
                      value={dia2}
                      onChange={(e) => {
                        setDia2(e.target.value)
                        setErrors([])
                      }}
                      className="w-full rounded-xl border border-border-strong bg-surface px-3 py-2.5 text-center text-xl font-semibold tabular-nums text-ink placeholder:text-ink-muted/45"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="bp-pulse-2"
                      className="block text-[11px] font-medium text-ink-secondary mb-1"
                    >
                      脈搏（選填）
                    </label>
                    <input
                      id="bp-pulse-2"
                      type="number"
                      inputMode="numeric"
                      placeholder="66"
                      min={30}
                      max={220}
                      value={pulse2}
                      onChange={(e) => {
                        setPulse2(e.target.value)
                        setErrors([])
                      }}
                      className="w-full rounded-xl border border-border-strong bg-surface px-3 py-2.5 text-center text-xl font-semibold tabular-nums text-ink placeholder:text-ink-muted/45"
                    />
                  </div>
                </div>
              </div>
            </>
          )}

          {/* Live average & classification preview */}
          {preview && (
            <div
              className="rounded-xl border p-3.5 transition-all"
              style={{
                backgroundColor: preview.category.bg,
                borderColor: preview.category.border,
              }}
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-baseline gap-2">
                  <span className="text-xs font-medium text-ink-secondary">
                    {preview.isPairAverage ? '自動平均結果' : '本次血壓分級'}
                  </span>
                  <span className="text-xl font-bold tabular-nums text-ink">
                    {preview.systolic} / {preview.diastolic}
                  </span>
                  <span className="text-xs text-ink-muted">mmHg</span>
                  {preview.pulse !== null && (
                    <span className="text-xs font-medium tabular-nums text-ink-secondary ml-1">
                      · {preview.pulse} bpm
                    </span>
                  )}
                </div>
                <StatusBadge category={preview.category} />
              </div>
              {preview.crisis && (
                <p className="mt-2 flex items-start gap-1.5 text-xs font-medium text-bp-stage2">
                  <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
                  <span>
                    數值已達 180/120 mmHg 以上。請靜坐休息 5 分鐘後再複測；若伴隨胸悶、呼吸困難、劇烈頭痛或單側無力，請立即就醫。
                  </span>
                </p>
              )}
            </div>
          )}

          {/* Metadata: DateTime & Period */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label
                htmlFor="bp-datetime"
                className="block text-xs font-medium text-ink-secondary mb-1.5"
              >
                量測時間
              </label>
              <input
                id="bp-datetime"
                type="datetime-local"
                value={measuredAtLocal}
                onChange={(e) => handleTimeChange(e.target.value)}
                className="w-full rounded-xl border border-border-subtle bg-surface px-3 py-2 text-sm tabular-nums text-ink"
              />
            </div>
            <div>
              <span className="block text-xs font-medium text-ink-secondary mb-1.5">時段分類</span>
              <div className="grid grid-cols-3 gap-1.5">
                {(['morning', 'afternoon', 'evening'] as PeriodSlot[]).map((slot) => (
                  <button
                    key={slot}
                    type="button"
                    onClick={() => setPeriod(slot)}
                    className={`rounded-xl py-2 text-xs font-medium border transition-colors ${
                      period === slot
                        ? 'bg-brand-soft text-brand-ink border-brand/30'
                        : 'bg-surface text-ink-secondary border-border-subtle hover:bg-surface-muted'
                    }`}
                  >
                    {PERIOD_LABELS[slot]}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Arm, Posture, Medication */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <span className="block text-xs font-medium text-ink-secondary mb-1.5">測量手臂</span>
              <div className="grid grid-cols-2 gap-1.5">
                {(['left', 'right'] as ArmSide[]).map((side) => (
                  <button
                    key={side}
                    type="button"
                    onClick={() => setArm(side)}
                    className={`rounded-xl py-1.5 text-xs font-medium border transition-colors ${
                      arm === side
                        ? 'bg-brand-soft text-brand-ink border-brand/30'
                        : 'bg-surface text-ink-secondary border-border-subtle hover:bg-surface-muted'
                    }`}
                  >
                    {ARM_LABELS[side]}
                  </button>
                ))}
              </div>
            </div>
            <div>
              <span className="block text-xs font-medium text-ink-secondary mb-1.5">姿勢</span>
              <div className="grid grid-cols-3 gap-1">
                {(['seated', 'lying', 'standing'] as Posture[]).map((pos) => (
                  <button
                    key={pos}
                    type="button"
                    onClick={() => setPosture(pos)}
                    className={`rounded-xl py-1.5 text-xs font-medium border transition-colors ${
                      posture === pos
                        ? 'bg-brand-soft text-brand-ink border-brand/30'
                        : 'bg-surface text-ink-secondary border-border-subtle hover:bg-surface-muted'
                    }`}
                  >
                    {POSTURE_LABELS[pos]}
                  </button>
                ))}
              </div>
            </div>
            <div>
              <span className="flex items-center gap-1 text-xs font-medium text-ink-secondary mb-1.5">
                <Pill className="h-3 w-3" />
                用藥狀態
              </span>
              <div className="grid grid-cols-3 gap-1">
                {(['none', 'taken', 'missed'] as MedicationStatus[]).map((med) => (
                  <button
                    key={med}
                    type="button"
                    onClick={() => setMedication(med)}
                    className={`rounded-xl py-1.5 text-[11px] font-medium border transition-colors ${
                      medication === med
                        ? 'bg-brand-soft text-brand-ink border-brand/30'
                        : 'bg-surface text-ink-secondary border-border-subtle hover:bg-surface-muted'
                    }`}
                  >
                    {med === 'none' ? '未記' : MEDICATION_LABELS[med]}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Quick Tags */}
          <div>
            <span className="block text-xs font-medium text-ink-secondary mb-1.5">
              情境標籤（可複選）
            </span>
            <div className="flex flex-wrap gap-1.5">
              {QUICK_NOTE_TAGS.map((tag) => {
                const active = tags.includes(tag)
                return (
                  <button
                    key={tag}
                    type="button"
                    onClick={() => handleToggleTag(tag)}
                    className={`rounded-full px-2.5 py-1 text-xs border transition-colors ${
                      active
                        ? 'bg-brand text-white border-brand'
                        : 'bg-surface text-ink-secondary border-border-subtle hover:bg-surface-muted'
                    }`}
                  >
                    {tag}
                  </button>
                )
              })}
            </div>
          </div>

          {/* Note */}
          <div>
            <label
              htmlFor="bp-note"
              className="block text-xs font-medium text-ink-secondary mb-1.5"
            >
              備註（選填）
            </label>
            <textarea
              id="bp-note"
              rows={2}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="例如：起床後靜坐 5 分鐘、昨晚熬夜、換新血壓計..."
              className="w-full rounded-xl border border-border-subtle bg-surface px-3 py-2 text-sm text-ink placeholder:text-ink-muted/60 resize-none"
            />
          </div>

          {/* Errors */}
          {errors.length > 0 && (
            <div
              role="alert"
              className="rounded-xl bg-bp-stage2-bg border border-[#EBC2C2] px-3.5 py-2.5 text-xs text-bp-stage2 space-y-1"
            >
              {errors.map((err) => (
                <div key={err} className="flex items-center gap-1.5">
                  <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                  <span>{err}</span>
                </div>
              ))}
            </div>
          )}

          {/* Footer actions inside form */}
          <div className="sticky bottom-0 -mx-5 -mb-4 mt-2 flex items-center justify-end gap-2.5 px-5 py-3.5 bg-surface/95 backdrop-blur border-t border-border-subtle">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl px-4 py-2.5 text-sm font-medium text-ink-secondary bg-surface-muted hover:bg-border-subtle/70 transition-colors"
            >
              取消
            </button>
            <button
              type="submit"
              id="save-reading-btn"
              className="rounded-xl px-5 py-2.5 text-sm font-semibold text-white bg-brand hover:bg-brand-hover transition-colors shadow-sm"
            >
              {isEditing ? '儲存變更' : '儲存紀錄'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
