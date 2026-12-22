export type PeriodSlot = 'morning' | 'afternoon' | 'evening'

export type ArmSide = 'left' | 'right'

export type Posture = 'seated' | 'lying' | 'standing'

export type MedicationStatus = 'none' | 'taken' | 'missed'

export type BPCategoryKey = 'low' | 'normal' | 'elevated' | 'stage1' | 'stage2'

export interface BPSubReading {
  systolic: number
  diastolic: number
  pulse?: number | null
}

export interface BPReading {
  id: string
  /** ISO timestamp string of measurement */
  measuredAt: string
  /** Primary value (average if mode === '722', single value if mode === 'single') */
  systolic: number
  diastolic: number
  pulse?: number | null
  mode: 'single' | '722'
  /** Raw two measurements when recorded in 722 dual-measurement mode */
  subReadings?: [BPSubReading, BPSubReading]
  period: PeriodSlot
  arm: ArmSide
  posture: Posture
  medication: MedicationStatus
  tags: string[]
  note: string
  createdAt: string
  updatedAt: string
}

export interface AppSettings {
  userName: string
  targetSystolic: number
  targetDiastolic: number
  defaultArm: ArmSide
  restSeconds: number
  clinicNote: string
}

export interface BPCategoryInfo {
  key: BPCategoryKey
  label: string
  shortLabel: string
  description: string
  color: string
  bg: string
  border: string
  rangeText: string
}

export type DateRangeKey = '7d' | '14d' | '30d' | '90d' | 'all'

export type TabKey = 'overview' | 'history' | 'trends' | 'export'

export interface BPBackupPayload {
  app: 'blood-pressure-journal'
  version: number
  exportedAt: string
  settings: AppSettings
  readings: BPReading[]
}

export const DEFAULT_SETTINGS: AppSettings = {
  userName: '',
  targetSystolic: 130,
  targetDiastolic: 80,
  defaultArm: 'left',
  restSeconds: 60,
  clinicNote: '',
}

export const QUICK_NOTE_TAGS = [
  '起床空腹',
  '睡前休息',
  '運動後',
  '咖啡/茶後',
  '情緒緊張',
  '頭痛/頭暈',
  '睡眠不足',
  '外食偏鹹',
] as const

export const PERIOD_LABELS: Record<PeriodSlot, string> = {
  morning: '早晨',
  afternoon: '午間',
  evening: '晚間',
}

export const ARM_LABELS: Record<ArmSide, string> = {
  left: '左手',
  right: '右手',
}

export const POSTURE_LABELS: Record<Posture, string> = {
  seated: '坐姿',
  lying: '躺姿',
  standing: '站姿',
}

export const MEDICATION_LABELS: Record<MedicationStatus, string> = {
  none: '未標記',
  taken: '已服藥',
  missed: '尚未服藥',
}
