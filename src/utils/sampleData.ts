import type { BPReading, PeriodSlot } from '../types/bp'

interface SeedSpec {
  daysAgo: number
  hour: number
  minute: number
  period: PeriodSlot
  mode: 'single' | '722'
  s1: [number, number, number]
  s2?: [number, number, number]
  medication: 'none' | 'taken' | 'missed'
  arm: 'left' | 'right'
  tags: string[]
  note: string
}

const SEED_SPECS: SeedSpec[] = [
  // Today (morning 722 done, evening left empty to showcase active 722 progress)
  {
    daysAgo: 0,
    hour: 7,
    minute: 22,
    period: 'morning',
    mode: '722',
    s1: [124, 78, 67],
    s2: [118, 76, 65],
    medication: 'taken',
    arm: 'left',
    tags: ['起床空腹'],
    note: '昨晚睡滿 7 小時，狀況穩定。',
  },
  // Day -1
  {
    daysAgo: 1,
    hour: 21,
    minute: 35,
    period: 'evening',
    mode: '722',
    s1: [121, 77, 68],
    s2: [117, 74, 66],
    medication: 'taken',
    arm: 'left',
    tags: ['睡前休息'],
    note: '',
  },
  {
    daysAgo: 1,
    hour: 7,
    minute: 18,
    period: 'morning',
    mode: '722',
    s1: [126, 79, 69],
    s2: [122, 77, 68],
    medication: 'taken',
    arm: 'left',
    tags: ['起床空腹'],
    note: '',
  },
  // Day -2
  {
    daysAgo: 2,
    hour: 21,
    minute: 50,
    period: 'evening',
    mode: '722',
    s1: [132, 82, 74],
    s2: [128, 80, 72],
    medication: 'taken',
    arm: 'left',
    tags: ['外食偏鹹'],
    note: '晚餐聚餐湯喝得比較多。',
  },
  {
    daysAgo: 2,
    hour: 7,
    minute: 30,
    period: 'morning',
    mode: '722',
    s1: [128, 81, 70],
    s2: [124, 78, 68],
    medication: 'taken',
    arm: 'left',
    tags: ['起床空腹'],
    note: '',
  },
  // Day -3
  {
    daysAgo: 3,
    hour: 22,
    minute: 10,
    period: 'evening',
    mode: '722',
    s1: [122, 76, 65],
    s2: [118, 74, 64],
    medication: 'taken',
    arm: 'left',
    tags: ['睡前休息'],
    note: '散步 30 分鐘後覺得很放鬆。',
  },
  {
    daysAgo: 3,
    hour: 15,
    minute: 20,
    period: 'afternoon',
    mode: 'single',
    s1: [134, 83, 79],
    medication: 'taken',
    arm: 'left',
    tags: ['咖啡/茶後', '情緒緊張'],
    note: '下午開會前剛喝完美式咖啡。',
  },
  {
    daysAgo: 3,
    hour: 7,
    minute: 15,
    period: 'morning',
    mode: '722',
    s1: [131, 82, 71],
    s2: [125, 79, 69],
    medication: 'missed',
    arm: 'left',
    tags: ['起床空腹', '睡眠不足'],
    note: '量完才吃早餐與服藥。',
  },
  // Day -4
  {
    daysAgo: 4,
    hour: 21,
    minute: 42,
    period: 'evening',
    mode: '722',
    s1: [125, 79, 69],
    s2: [121, 76, 67],
    medication: 'taken',
    arm: 'left',
    tags: ['睡前休息'],
    note: '',
  },
  {
    daysAgo: 4,
    hour: 7,
    minute: 25,
    period: 'morning',
    mode: '722',
    s1: [130, 81, 70],
    s2: [126, 78, 69],
    medication: 'taken',
    arm: 'left',
    tags: ['起床空腹'],
    note: '',
  },
  // Day -5
  {
    daysAgo: 5,
    hour: 21,
    minute: 28,
    period: 'evening',
    mode: '722',
    s1: [139, 86, 76],
    s2: [135, 84, 74],
    medication: 'taken',
    arm: 'left',
    tags: ['睡眠不足'],
    note: '這天工作比較累，略為偏高。',
  },
  {
    daysAgo: 5,
    hour: 7,
    minute: 40,
    period: 'morning',
    mode: '722',
    s1: [134, 84, 72],
    s2: [130, 82, 70],
    medication: 'taken',
    arm: 'left',
    tags: ['起床空腹'],
    note: '',
  },
  // Day -6
  {
    daysAgo: 6,
    hour: 21,
    minute: 15,
    period: 'evening',
    mode: '722',
    s1: [129, 80, 68],
    s2: [125, 78, 67],
    medication: 'taken',
    arm: 'left',
    tags: ['睡前休息'],
    note: '',
  },
  {
    daysAgo: 6,
    hour: 7,
    minute: 20,
    period: 'morning',
    mode: 'single',
    s1: [142, 89, 75],
    medication: 'missed',
    arm: 'left',
    tags: ['起床空腹', '頭痛/頭暈'],
    note: '天氣變冷早晨血壓較高，隔天開始改用 722。',
  },
  // Older records for 14d/30d trends
  {
    daysAgo: 8,
    hour: 21,
    minute: 30,
    period: 'evening',
    mode: '722',
    s1: [136, 85, 73],
    s2: [132, 83, 71],
    medication: 'taken',
    arm: 'left',
    tags: ['睡前休息'],
    note: '',
  },
  {
    daysAgo: 10,
    hour: 7,
    minute: 35,
    period: 'morning',
    mode: '722',
    s1: [141, 88, 76],
    s2: [137, 85, 74],
    medication: 'missed',
    arm: 'left',
    tags: ['起床空腹'],
    note: '開始調整飲食清淡一點。',
  },
  {
    daysAgo: 12,
    hour: 21,
    minute: 12,
    period: 'evening',
    mode: 'single',
    s1: [144, 91, 78],
    medication: 'none',
    arm: 'right',
    tags: ['外食偏鹹'],
    note: '第一次使用本紀錄表，右手測試。',
  },
]

export function generateSampleReadings(): BPReading[] {
  const now = new Date()
  return SEED_SPECS.map((spec, idx) => {
    const dt = new Date(
      now.getFullYear(),
      now.getMonth(),
      now.getDate() - spec.daysAgo,
      spec.hour,
      spec.minute,
      0,
    )
    const iso = dt.toISOString()
    if (spec.mode === '722' && spec.s2) {
      return {
        id: `demo-${idx + 1}`,
        measuredAt: iso,
        systolic: Math.round((spec.s1[0] + spec.s2[0]) / 2),
        diastolic: Math.round((spec.s1[1] + spec.s2[1]) / 2),
        pulse: Math.round((spec.s1[2] + spec.s2[2]) / 2),
        mode: '722',
        subReadings: [
          { systolic: spec.s1[0], diastolic: spec.s1[1], pulse: spec.s1[2] },
          { systolic: spec.s2[0], diastolic: spec.s2[1], pulse: spec.s2[2] },
        ],
        period: spec.period,
        arm: spec.arm,
        posture: 'seated',
        medication: spec.medication,
        tags: spec.tags,
        note: spec.note,
        createdAt: iso,
        updatedAt: iso,
      }
    }
    return {
      id: `demo-${idx + 1}`,
      measuredAt: iso,
      systolic: spec.s1[0],
      diastolic: spec.s1[1],
      pulse: spec.s1[2],
      mode: 'single',
      period: spec.period,
      arm: spec.arm,
      posture: 'seated',
      medication: spec.medication,
      tags: spec.tags,
      note: spec.note,
      createdAt: iso,
      updatedAt: iso,
    }
  })
}
