import type {
  AppSettings,
  BPBackupPayload,
  BPReading,
} from '../types/bp'
import {
  ARM_LABELS,
  DEFAULT_SETTINGS,
  MEDICATION_LABELS,
  PERIOD_LABELS,
  POSTURE_LABELS,
} from '../types/bp'
import {
  classifyBP,
  formatFullDate,
  formatLocalDateKey,
  formatTime,
  sortReadingsDesc,
} from './bp'

const READINGS_KEY = 'bp_journal_readings_v1'
const SETTINGS_KEY = 'bp_journal_settings_v1'
const DEMO_FLAG_KEY = 'bp_journal_is_demo_v1'
const INITIALIZED_KEY = 'bp_journal_initialized_v1'

export const BACKUP_VERSION = 1

export function loadReadings(): BPReading[] | null {
  try {
    const initialized = localStorage.getItem(INITIALIZED_KEY)
    const raw = localStorage.getItem(READINGS_KEY)
    if (!initialized && !raw) return null
    if (!raw) return []
    const parsed = JSON.parse(raw)
    return Array.isArray(parsed) ? parsed : []
  } catch {
    return []
  }
}

export function saveReadings(readings: BPReading[]): void {
  try {
    localStorage.setItem(READINGS_KEY, JSON.stringify(readings))
    localStorage.setItem(INITIALIZED_KEY, '1')
  } catch (err) {
    console.error('Failed to save readings:', err)
  }
}

export function loadSettings(): AppSettings {
  try {
    const raw = localStorage.getItem(SETTINGS_KEY)
    if (!raw) return { ...DEFAULT_SETTINGS }
    const parsed = JSON.parse(raw)
    return {
      userName: typeof parsed.userName === 'string' ? parsed.userName : '',
      targetSystolic:
        typeof parsed.targetSystolic === 'number' ? parsed.targetSystolic : 130,
      targetDiastolic:
        typeof parsed.targetDiastolic === 'number' ? parsed.targetDiastolic : 80,
      defaultArm: parsed.defaultArm === 'right' ? 'right' : 'left',
      restSeconds:
        typeof parsed.restSeconds === 'number' ? parsed.restSeconds : 60,
      clinicNote: typeof parsed.clinicNote === 'string' ? parsed.clinicNote : '',
    }
  } catch {
    return { ...DEFAULT_SETTINGS }
  }
}

export function saveSettings(settings: AppSettings): void {
  try {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings))
  } catch (err) {
    console.error('Failed to save settings:', err)
  }
}

export function loadIsDemo(): boolean {
  try {
    return localStorage.getItem(DEMO_FLAG_KEY) === '1'
  } catch {
    return false
  }
}

export function saveIsDemo(isDemo: boolean): void {
  try {
    if (isDemo) localStorage.setItem(DEMO_FLAG_KEY, '1')
    else localStorage.removeItem(DEMO_FLAG_KEY)
  } catch {
    // ignore
  }
}

function escapeCsvCell(value: string | number | null | undefined): string {
  const s = value === null || value === undefined ? '' : String(value)
  if (/[",\n\r]/.test(s)) {
    return `"${s.replace(/"/g, '""')}"`
  }
  return s
}

export function exportReadingsToCSV(readings: BPReading[], userName?: string): void {
  const sorted = sortReadingsDesc(readings)
  const headers = [
    '日期',
    '時間',
    '時段',
    '模式',
    '收縮壓 (mmHg)',
    '舒張壓 (mmHg)',
    '脈搏 (bpm)',
    '血壓分級（2022 台灣標準）',
    '第1次收縮壓',
    '第1次舒張壓',
    '第1次脈搏',
    '第2次收縮壓',
    '第2次舒張壓',
    '第2次脈搏',
    '測量手臂',
    '姿勢',
    '用藥狀態',
    '標籤',
    '備註',
  ]

  const rows = sorted.map((r) => {
    const cat = classifyBP(r.systolic, r.diastolic)
    const s1 = r.subReadings?.[0]
    const s2 = r.subReadings?.[1]
    return [
      formatFullDate(r.measuredAt),
      formatTime(r.measuredAt),
      PERIOD_LABELS[r.period],
      r.mode === '722' ? '722 雙次平均' : '單次',
      r.systolic,
      r.diastolic,
      r.pulse ?? '',
      cat.label,
      s1?.systolic ?? '',
      s1?.diastolic ?? '',
      s1?.pulse ?? '',
      s2?.systolic ?? '',
      s2?.diastolic ?? '',
      s2?.pulse ?? '',
      ARM_LABELS[r.arm],
      POSTURE_LABELS[r.posture],
      MEDICATION_LABELS[r.medication],
      r.tags.join('、'),
      r.note,
    ]
      .map(escapeCsvCell)
      .join(',')
  })

  // UTF-8 BOM guarantees Traditional Chinese opens cleanly in Microsoft Excel
  const csvContent = `\uFEFF${headers.map(escapeCsvCell).join(',')}\r\n${rows.join('\r\n')}`
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' })
  const dateStamp = formatLocalDateKey(new Date())
  const owner = userName?.trim() ? `_${userName.trim()}` : ''
  triggerDownload(blob, `血壓紀錄${owner}_${dateStamp}.csv`)
}

export function exportBackupToJSON(readings: BPReading[], settings: AppSettings): void {
  const payload: BPBackupPayload = {
    app: 'blood-pressure-journal',
    version: BACKUP_VERSION,
    exportedAt: new Date().toISOString(),
    settings,
    readings,
  }
  const blob = new Blob([JSON.stringify(payload, null, 2)], {
    type: 'application/json;charset=utf-8;',
  })
  const dateStamp = formatLocalDateKey(new Date())
  triggerDownload(blob, `血壓手札備份_${dateStamp}.json`)
}

function isValidReadingLike(item: unknown): item is BPReading {
  if (!item || typeof item !== 'object') return false
  const r = item as Record<string, unknown>
  return (
    typeof r.id === 'string' &&
    typeof r.measuredAt === 'string' &&
    !Number.isNaN(new Date(r.measuredAt).getTime()) &&
    typeof r.systolic === 'number' &&
    typeof r.diastolic === 'number' &&
    r.systolic >= 40 &&
    r.systolic <= 300 &&
    r.diastolic >= 20 &&
    r.diastolic <= 220
  )
}

export function parseBackupJSON(text: string): {
  readings: BPReading[]
  settings?: Partial<AppSettings>
} {
  const parsed = JSON.parse(text)
  const rawList: unknown[] = Array.isArray(parsed)
    ? parsed
    : Array.isArray(parsed?.readings)
      ? parsed.readings
      : []

  if (rawList.length === 0 && !Array.isArray(parsed?.readings)) {
    throw new Error('找不到有效的血壓紀錄陣列，請確認是否為本 App 匯出的 JSON 備份檔。')
  }

  const normalized: BPReading[] = rawList.filter(isValidReadingLike).map((r) => ({
    id: r.id,
    measuredAt: r.measuredAt,
    systolic: Math.round(r.systolic),
    diastolic: Math.round(r.diastolic),
    pulse: typeof r.pulse === 'number' ? Math.round(r.pulse) : null,
    mode: r.mode === '722' ? '722' : 'single',
    subReadings: Array.isArray(r.subReadings) && r.subReadings.length === 2
      ? [
          {
            systolic: Math.round(r.subReadings[0].systolic),
            diastolic: Math.round(r.subReadings[0].diastolic),
            pulse: typeof r.subReadings[0].pulse === 'number' ? Math.round(r.subReadings[0].pulse) : null,
          },
          {
            systolic: Math.round(r.subReadings[1].systolic),
            diastolic: Math.round(r.subReadings[1].diastolic),
            pulse: typeof r.subReadings[1].pulse === 'number' ? Math.round(r.subReadings[1].pulse) : null,
          },
        ]
      : undefined,
    period: r.period === 'morning' || r.period === 'afternoon' || r.period === 'evening'
      ? r.period
      : 'morning',
    arm: r.arm === 'right' ? 'right' : 'left',
    posture: r.posture === 'lying' || r.posture === 'standing' ? r.posture : 'seated',
    medication:
      r.medication === 'taken' || r.medication === 'missed' ? r.medication : 'none',
    tags: Array.isArray(r.tags) ? r.tags.filter((t): t is string => typeof t === 'string') : [],
    note: typeof r.note === 'string' ? r.note : '',
    createdAt: typeof r.createdAt === 'string' ? r.createdAt : r.measuredAt,
    updatedAt: typeof r.updatedAt === 'string' ? r.updatedAt : r.measuredAt,
  }))

  const settings =
    parsed && typeof parsed === 'object' && parsed.settings && typeof parsed.settings === 'object'
      ? (parsed.settings as Partial<AppSettings>)
      : undefined

  return { readings: normalized, settings }
}

function triggerDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  document.body.appendChild(a)
  a.click()
  document.body.removeChild(a)
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}
