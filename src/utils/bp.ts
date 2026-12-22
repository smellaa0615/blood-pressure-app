import type {
  BPCategoryInfo,
  BPCategoryKey,
  BPReading,
  DateRangeKey,
  PeriodSlot,
} from '../types/bp'

/**
 * Blood pressure categories aligned with Taiwan Society of Cardiology /
 * Taiwan Hypertension Society 2022 HBPM guidelines.
 */
export const BP_CATEGORIES: Record<BPCategoryKey, BPCategoryInfo> = {
  low: {
    key: 'low',
    label: '偏低',
    shortLabel: '偏低',
    description: '若伴隨頭暈、無力或眼前發黑，建議稍作休息並留意水分補充。',
    color: '#3B6FA0',
    bg: '#EEF4FA',
    border: '#C8DCEF',
    rangeText: '< 90 或 < 60',
  },
  normal: {
    key: 'normal',
    label: '正常',
    shortLabel: '正常',
    description: '理想居家血壓範圍，請持續保持良好生活習慣與規律量測。',
    color: '#1F8558',
    bg: '#EBF7F1',
    border: '#BFE5D2',
    rangeText: '< 120 且 < 80',
  },
  elevated: {
    key: 'elevated',
    label: '偏高（注意）',
    shortLabel: '偏高',
    description: '尚未達高血壓診斷，但收縮壓偏高，建議留意飲食減鈉與作息。',
    color: '#B37806',
    bg: '#FDF6E6',
    border: '#F0D99E',
    rangeText: '120–129 且 < 80',
  },
  stage1: {
    key: 'stage1',
    label: '第一期高血壓',
    shortLabel: '一期',
    description: '達台灣 2022 居家高血壓門檻（≥ 130/80），建議連續記錄 722 提供醫師評估。',
    color: '#C45819',
    bg: '#FDF0E8',
    border: '#F0C7AC',
    rangeText: '130–139 或 80–89',
  },
  stage2: {
    key: 'stage2',
    label: '第二期高血壓',
    shortLabel: '二期',
    description: '數值明顯偏高，建議靜坐 5 分鐘後複測並儘早與醫師討論。',
    color: '#B93838',
    bg: '#FCECEC',
    border: '#EBC2C2',
    rangeText: '≥ 140 或 ≥ 90',
  },
}

export const BP_CATEGORY_ORDER: BPCategoryKey[] = [
  'normal',
  'elevated',
  'stage1',
  'stage2',
  'low',
]

export function classifyBP(systolic: number, diastolic: number): BPCategoryInfo {
  if (systolic >= 140 || diastolic >= 90) {
    return BP_CATEGORIES.stage2
  }
  if (systolic >= 130 || diastolic >= 80) {
    return BP_CATEGORIES.stage1
  }
  if (systolic >= 120 && diastolic < 80) {
    return BP_CATEGORIES.elevated
  }
  if (systolic < 90 || diastolic < 60) {
    return BP_CATEGORIES.low
  }
  return BP_CATEGORIES.normal
}

export function isCrisisBP(systolic: number, diastolic: number): boolean {
  return systolic >= 180 || diastolic >= 120
}

export function detectPeriodSlot(dateInput: Date | string): PeriodSlot {
  const d = typeof dateInput === 'string' ? new Date(dateInput) : dateInput
  const h = d.getHours()
  if (h >= 4 && h < 12) return 'morning'
  if (h >= 12 && h < 18) return 'afternoon'
  return 'evening'
}

export function pad2(n: number): string {
  return String(n).padStart(2, '0')
}

export function formatLocalDateKey(dateInput: Date | string): string {
  const d = typeof dateInput === 'string' ? new Date(dateInput) : dateInput
  return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`
}

export function formatShortDate(dateInput: Date | string): string {
  const d = typeof dateInput === 'string' ? new Date(dateInput) : dateInput
  return `${d.getMonth() + 1}/${d.getDate()}`
}

export function formatFullDate(dateInput: Date | string): string {
  const d = typeof dateInput === 'string' ? new Date(dateInput) : dateInput
  const weekdays = ['日', '一', '二', '三', '四', '五', '六']
  return `${d.getFullYear()}/${pad2(d.getMonth() + 1)}/${pad2(d.getDate())}（${weekdays[d.getDay()]}）`
}

export function formatDateWithWeekday(dateKey: string): string {
  const [y, m, day] = dateKey.split('-').map(Number)
  const d = new Date(y, m - 1, day)
  const todayKey = formatLocalDateKey(new Date())
  const yesterday = new Date()
  yesterday.setDate(yesterday.getDate() - 1)
  const yesterdayKey = formatLocalDateKey(yesterday)
  const weekdays = ['週日', '週一', '週二', '週三', '週四', '週五', '週六']
  if (dateKey === todayKey) {
    return `今天 · ${m}/${day}（${weekdays[d.getDay()]}）`
  }
  if (dateKey === yesterdayKey) {
    return `昨天 · ${m}/${day}（${weekdays[d.getDay()]}）`
  }
  return `${y}/${pad2(m)}/${pad2(day)}（${weekdays[d.getDay()]}）`
}

export function formatTime(dateInput: Date | string): string {
  const d = typeof dateInput === 'string' ? new Date(dateInput) : dateInput
  return `${pad2(d.getHours())}:${pad2(d.getMinutes())}`
}

export function toDateTimeLocalInput(iso?: string): string {
  const d = iso ? new Date(iso) : new Date()
  return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}T${pad2(d.getHours())}:${pad2(d.getMinutes())}`
}

export function fromDateTimeLocalInput(value: string): string {
  if (!value) return new Date().toISOString()
  const d = new Date(value)
  return Number.isNaN(d.getTime()) ? new Date().toISOString() : d.toISOString()
}

export interface BPAverages {
  count: number
  systolic: number
  diastolic: number
  pulse: number | null
  pulsePressure: number
  targetRate: number
  category: BPCategoryInfo
}

export function computeAverages(
  readings: BPReading[],
  targetSys = 130,
  targetDia = 80,
): BPAverages | null {
  if (readings.length === 0) return null
  let sumSys = 0
  let sumDia = 0
  let sumPulse = 0
  let pulseCount = 0
  let withinTarget = 0

  for (const r of readings) {
    sumSys += r.systolic
    sumDia += r.diastolic
    if (typeof r.pulse === 'number' && r.pulse > 0) {
      sumPulse += r.pulse
      pulseCount += 1
    }
    if (r.systolic < targetSys && r.diastolic < targetDia) {
      withinTarget += 1
    }
  }

  const systolic = Math.round(sumSys / readings.length)
  const diastolic = Math.round(sumDia / readings.length)
  const pulse = pulseCount > 0 ? Math.round(sumPulse / pulseCount) : null

  return {
    count: readings.length,
    systolic,
    diastolic,
    pulse,
    pulsePressure: systolic - diastolic,
    targetRate: Math.round((withinTarget / readings.length) * 100),
    category: classifyBP(systolic, diastolic),
  }
}

export function filterReadingsByRange(
  readings: BPReading[],
  range: DateRangeKey,
): BPReading[] {
  if (range === 'all') return readings
  const days = range === '7d' ? 7 : range === '14d' ? 14 : range === '30d' ? 30 : 90
  const cutoff = new Date()
  cutoff.setHours(0, 0, 0, 0)
  cutoff.setDate(cutoff.getDate() - (days - 1))
  const cutoffMs = cutoff.getTime()
  return readings.filter((r) => new Date(r.measuredAt).getTime() >= cutoffMs)
}

export function sortReadingsDesc(readings: BPReading[]): BPReading[] {
  return [...readings].sort(
    (a, b) => new Date(b.measuredAt).getTime() - new Date(a.measuredAt).getTime(),
  )
}

export interface Day722Status {
  dateKey: string
  label: string
  weekday: string
  isToday: boolean
  morning: '722' | 'single' | 'none'
  evening: '722' | 'single' | 'none'
  morningAvg: { systolic: number; diastolic: number } | null
  eveningAvg: { systolic: number; diastolic: number } | null
}

export interface Summary722 {
  days: Day722Status[]
  completedSlots: number
  pairedSlots: number
  totalSlots: number
  morningAverage: BPAverages | null
  eveningAverage: BPAverages | null
  overallAverage: BPAverages | null
}

export function compute722Summary(
  readings: BPReading[],
  targetSys = 130,
  targetDia = 80,
): Summary722 {
  const weekdays = ['日', '一', '二', '三', '四', '五', '六']
  const today = new Date()
  today.setHours(0, 0, 0, 0)
  const todayKey = formatLocalDateKey(today)

  const byDate = new Map<string, BPReading[]>()
  for (const r of readings) {
    const key = formatLocalDateKey(r.measuredAt)
    const list = byDate.get(key)
    if (list) list.push(r)
    else byDate.set(key, [r])
  }

  const days: Day722Status[] = []
  const morningPool: BPReading[] = []
  const eveningPool: BPReading[] = []
  let completedSlots = 0
  let pairedSlots = 0

  for (let offset = 6; offset >= 0; offset--) {
    const d = new Date(today)
    d.setDate(today.getDate() - offset)
    const key = formatLocalDateKey(d)
    const list = byDate.get(key) ?? []

    const mReadings = list.filter((r) => r.period === 'morning')
    const eReadings = list.filter((r) => r.period === 'evening')

    const mStatus: '722' | 'single' | 'none' =
      mReadings.length === 0
        ? 'none'
        : mReadings.some((r) => r.mode === '722') || mReadings.length >= 2
          ? '722'
          : 'single'

    const eStatus: '722' | 'single' | 'none' =
      eReadings.length === 0
        ? 'none'
        : eReadings.some((r) => r.mode === '722') || eReadings.length >= 2
          ? '722'
          : 'single'

    if (mStatus !== 'none') completedSlots += 1
    if (eStatus !== 'none') completedSlots += 1
    if (mStatus === '722') pairedSlots += 1
    if (eStatus === '722') pairedSlots += 1

    morningPool.push(...mReadings)
    eveningPool.push(...eReadings)

    const mAvg = computeAverages(mReadings, targetSys, targetDia)
    const eAvg = computeAverages(eReadings, targetSys, targetDia)

    days.push({
      dateKey: key,
      label: `${d.getMonth() + 1}/${d.getDate()}`,
      weekday: weekdays[d.getDay()],
      isToday: key === todayKey,
      morning: mStatus,
      evening: eStatus,
      morningAvg: mAvg ? { systolic: mAvg.systolic, diastolic: mAvg.diastolic } : null,
      eveningAvg: eAvg ? { systolic: eAvg.systolic, diastolic: eAvg.diastolic } : null,
    })
  }

  const allPool = [...morningPool, ...eveningPool]

  return {
    days,
    completedSlots,
    pairedSlots,
    totalSlots: 14,
    morningAverage: computeAverages(morningPool, targetSys, targetDia),
    eveningAverage: computeAverages(eveningPool, targetSys, targetDia),
    overallAverage: computeAverages(allPool, targetSys, targetDia),
  }
}

export function validateSubReading(
  sysStr: string,
  diaStr: string,
  pulseStr: string,
  prefix = '',
): { valid: boolean; errors: string[] } {
  const errors: string[] = []
  const sys = Number(sysStr)
  const dia = Number(diaStr)

  if (!sysStr.trim() || !Number.isFinite(sys) || sys < 50 || sys > 260) {
    errors.push(`${prefix}收縮壓請輸入 50–260 之間的數值`)
  }
  if (!diaStr.trim() || !Number.isFinite(dia) || dia < 30 || dia > 180) {
    errors.push(`${prefix}舒張壓請輸入 30–180 之間的數值`)
  }
  if (
    Number.isFinite(sys) &&
    Number.isFinite(dia) &&
    sysStr.trim() &&
    diaStr.trim() &&
    sys <= dia
  ) {
    errors.push(`${prefix}收縮壓必須高於舒張壓`)
  }
  if (pulseStr.trim()) {
    const pulse = Number(pulseStr)
    if (!Number.isFinite(pulse) || pulse < 30 || pulse > 220) {
      errors.push(`${prefix}脈搏請輸入 30–220 之間的數值`)
    }
  }

  return { valid: errors.length === 0, errors }
}

export function generateId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID()
  }
  return `bp-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`
}
