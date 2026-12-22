import { useMemo, useState } from 'react'
import type { AppSettings, BPReading, DateRangeKey } from '../types/bp'
import { ARM_LABELS, MEDICATION_LABELS, PERIOD_LABELS, POSTURE_LABELS } from '../types/bp'
import {
  BP_CATEGORIES,
  BP_CATEGORY_ORDER,
  classifyBP,
  computeAverages,
  filterReadingsByRange,
  formatFullDate,
  formatTime,
  sortReadingsDesc,
} from '../utils/bp'

interface PrintReportProps {
  readings: BPReading[]
  settings: AppSettings
  range: DateRangeKey
}

const RANGE_TITLE: Record<DateRangeKey, string> = {
  '7d': '近 7 天',
  '14d': '近 14 天',
  '30d': '近 30 天',
  '90d': '近 90 天',
  all: '全部期間',
}

export function PrintReport({ readings, settings, range }: PrintReportProps) {
  const scoped = useMemo(
    () => sortReadingsDesc(filterReadingsByRange(readings, range)),
    [readings, range],
  )
  const overall = useMemo(
    () => computeAverages(scoped, settings.targetSystolic, settings.targetDiastolic),
    [scoped, settings.targetSystolic, settings.targetDiastolic],
  )
  const morningAvg = useMemo(
    () =>
      computeAverages(
        scoped.filter((r) => r.period === 'morning'),
        settings.targetSystolic,
        settings.targetDiastolic,
      ),
    [scoped, settings.targetSystolic, settings.targetDiastolic],
  )
  const eveningAvg = useMemo(
    () =>
      computeAverages(
        scoped.filter((r) => r.period === 'evening'),
        settings.targetSystolic,
        settings.targetDiastolic,
      ),
    [scoped, settings.targetSystolic, settings.targetDiastolic],
  )

  const dist = useMemo(() => {
    const counts = new Map<string, number>()
    for (const r of scoped) {
      const k = classifyBP(r.systolic, r.diastolic).key
      counts.set(k, (counts.get(k) ?? 0) + 1)
    }
    return BP_CATEGORY_ORDER.map((k) => ({
      ...BP_CATEGORIES[k],
      count: counts.get(k) ?? 0,
      pct: scoped.length > 0 ? Math.round(((counts.get(k) ?? 0) / scoped.length) * 100) : 0,
    }))
  }, [scoped])

  const [printDate] = useState(() => formatFullDate(new Date()))

  return (
    <div className="print-only text-[#111827] space-y-5">
      {/* Header */}
      <header className="flex items-start justify-between border-b-2 border-[#1E6F64] pb-3">
        <div>
          <h1 className="text-xl font-bold text-[#1E6F64]">居家血壓回診紀錄報表</h1>
          <p className="mt-0.5 text-xs text-[#4B5563]">
            血壓手札 · 依 2022 台灣高血壓學會居家血壓標準分類
          </p>
        </div>
        <div className="text-right text-xs space-y-0.5">
          <div>
            姓名：<strong className="font-semibold">{settings.userName.trim() || '未填寫'}</strong>
          </div>
          <div>報表範圍：{RANGE_TITLE[range]}（共 {scoped.length} 筆）</div>
          <div>列印日期：{printDate}</div>
        </div>
      </header>

      {/* Clinic Note */}
      {settings.clinicNote.trim() && (
        <div className="rounded-lg border border-[#D1D5DB] bg-[#F9FAFB] px-3 py-2 text-xs">
          <strong className="font-semibold">回診備註 / 用藥說明：</strong>
          {settings.clinicNote}
        </div>
      )}

      {/* Summary Boxes */}
      <section className="grid grid-cols-4 gap-3 print-break-inside-avoid">
        <div className="rounded-lg border border-[#D1D5DB] p-2.5">
          <div className="text-[10px] text-[#6B7280]">整體平均血壓</div>
          <div className="mt-1 text-lg font-bold tabular-nums">
            {overall ? `${overall.systolic} / ${overall.diastolic}` : '—'}
          </div>
          <div className="text-[10px] text-[#4B5563]">
            {overall ? `${overall.category.label} · 脈搏 ${overall.pulse ?? '—'}` : '無資料'}
          </div>
        </div>
        <div className="rounded-lg border border-[#D1D5DB] p-2.5">
          <div className="text-[10px] text-[#6B7280]">早晨平均</div>
          <div className="mt-1 text-lg font-bold tabular-nums">
            {morningAvg ? `${morningAvg.systolic} / ${morningAvg.diastolic}` : '—'}
          </div>
          <div className="text-[10px] text-[#4B5563]">
            {morningAvg ? `${morningAvg.count} 筆紀錄` : '無資料'}
          </div>
        </div>
        <div className="rounded-lg border border-[#D1D5DB] p-2.5">
          <div className="text-[10px] text-[#6B7280]">晚間平均</div>
          <div className="mt-1 text-lg font-bold tabular-nums">
            {eveningAvg ? `${eveningAvg.systolic} / ${eveningAvg.diastolic}` : '—'}
          </div>
          <div className="text-[10px] text-[#4B5563]">
            {eveningAvg ? `${eveningAvg.count} 筆紀錄` : '無資料'}
          </div>
        </div>
        <div className="rounded-lg border border-[#D1D5DB] p-2.5">
          <div className="text-[10px] text-[#6B7280]">目標達標率</div>
          <div className="mt-1 text-lg font-bold tabular-nums text-[#1E6F64]">
            {overall ? `${overall.targetRate}%` : '—'}
          </div>
          <div className="text-[10px] text-[#4B5563]">
            目標 &lt;{settings.targetSystolic}/{settings.targetDiastolic} mmHg
          </div>
        </div>
      </section>

      {/* Distribution */}
      <section className="print-break-inside-avoid">
        <h2 className="text-xs font-bold mb-1.5">血壓分級統計</h2>
        <div className="grid grid-cols-5 gap-2 text-[10px]">
          {dist.map((d) => (
            <div key={d.key} className="rounded border border-[#D1D5DB] px-2 py-1.5">
              <div className="font-semibold" style={{ color: d.color }}>
                {d.shortLabel}（{d.rangeText}）
              </div>
              <div className="mt-0.5 tabular-nums text-[#374151]">
                {d.count} 筆 · {d.pct}%
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Records Table */}
      <section>
        <h2 className="text-xs font-bold mb-1.5">量測明細（mmHg / bpm）</h2>
        <table className="w-full text-[9.5px] border-collapse">
          <thead>
            <tr className="bg-[#F3F4F6] border-y border-[#9CA3AF] text-left">
              <th className="py-1.5 px-1.5">日期 / 時間</th>
              <th className="py-1.5 px-1.5">時段</th>
              <th className="py-1.5 px-1.5">血壓 / 脈搏</th>
              <th className="py-1.5 px-1.5">分級</th>
              <th className="py-1.5 px-1.5">模式 / 原始兩次值</th>
              <th className="py-1.5 px-1.5">手臂·姿勢·用藥</th>
              <th className="py-1.5 px-1.5">標籤與備註</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#E5E7EB]">
            {scoped.map((r) => {
              const cat = classifyBP(r.systolic, r.diastolic)
              return (
                <tr key={r.id} className="print-break-inside-avoid">
                  <td className="py-1.5 px-1.5 tabular-nums whitespace-nowrap">
                    {formatFullDate(r.measuredAt)} {formatTime(r.measuredAt)}
                  </td>
                  <td className="py-1.5 px-1.5 whitespace-nowrap">{PERIOD_LABELS[r.period]}</td>
                  <td className="py-1.5 px-1.5 tabular-nums whitespace-nowrap font-semibold">
                    {r.systolic}/{r.diastolic}
                    {r.pulse != null ? ` (${r.pulse})` : ''}
                  </td>
                  <td className="py-1.5 px-1.5 whitespace-nowrap" style={{ color: cat.color }}>
                    {cat.shortLabel}
                  </td>
                  <td className="py-1.5 px-1.5 tabular-nums">
                    {r.mode === '722' && r.subReadings
                      ? `722: ${r.subReadings[0].systolic}/${r.subReadings[0].diastolic}, ${r.subReadings[1].systolic}/${r.subReadings[1].diastolic}`
                      : '單次'}
                  </td>
                  <td className="py-1.5 px-1.5 whitespace-nowrap">
                    {ARM_LABELS[r.arm]} · {POSTURE_LABELS[r.posture]} · {MEDICATION_LABELS[r.medication]}
                  </td>
                  <td className="py-1.5 px-1.5">
                    {[r.tags.join('、'), r.note].filter(Boolean).join('；') || '—'}
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </section>

      <footer className="pt-2 border-t border-[#E5E7EB] text-[9px] text-[#6B7280] flex justify-between">
        <span>本報表由「血壓手札」本機資料產生，僅供就醫溝通參考。</span>
        <span>目標標準：收縮壓 &lt; {settings.targetSystolic} 且舒張壓 &lt; {settings.targetDiastolic} mmHg</span>
      </footer>
    </div>
  )
}
