import { useMemo, useRef, useState } from 'react'
import {
  FileSpreadsheet,
  Printer,
  Download,
  Upload,
  Trash2,
  RotateCcw,
  CheckCircle2,
  Settings2,
  ShieldCheck,
} from 'lucide-react'
import type { AppSettings, BPReading, DateRangeKey } from '../types/bp'
import { ARM_LABELS } from '../types/bp'
import {
  computeAverages,
  filterReadingsByRange,
} from '../utils/bp'
import {
  exportBackupToJSON,
  exportReadingsToCSV,
  parseBackupJSON,
} from '../utils/storage'

interface ExportSettingsViewProps {
  readings: BPReading[]
  settings: AppSettings
  reportRange: DateRangeKey
  onChangeReportRange: (range: DateRangeKey) => void
  onUpdateSettings: (next: AppSettings) => void
  onImportReadings: (imported: BPReading[], importedSettings?: Partial<AppSettings>, mode?: 'merge' | 'replace') => void
  onLoadSampleData: () => void
  onRequestClearAll: () => void
  onNotify: (message: string, tone?: 'success' | 'error') => void
}

export function ExportSettingsView({
  readings,
  settings,
  reportRange,
  onChangeReportRange,
  onUpdateSettings,
  onImportReadings,
  onLoadSampleData,
  onRequestClearAll,
  onNotify,
}: ExportSettingsViewProps) {
  const fileInputRef = useRef<HTMLInputElement>(null)
  const [pendingImport, setPendingImport] = useState<{
    readings: BPReading[]
    settings?: Partial<AppSettings>
  } | null>(null)
  const [savedFlag, setSavedFlag] = useState(false)

  const reportReadings = useMemo(
    () => filterReadingsByRange(readings, reportRange),
    [readings, reportRange],
  )
  const reportAvg = useMemo(
    () => computeAverages(reportReadings, settings.targetSystolic, settings.targetDiastolic),
    [reportReadings, settings.targetSystolic, settings.targetDiastolic],
  )

  const handleField = <K extends keyof AppSettings>(key: K, value: AppSettings[K]) => {
    onUpdateSettings({ ...settings, [key]: value })
    setSavedFlag(true)
    window.setTimeout(() => setSavedFlag(false), 1800)
  }

  const handleExportCSV = () => {
    if (reportReadings.length === 0) {
      onNotify('目前選取的範圍沒有可匯出的紀錄。', 'error')
      return
    }
    exportReadingsToCSV(reportReadings, settings.userName)
    onNotify(`已匯出 ${reportReadings.length} 筆 CSV 紀錄（Excel UTF-8 編碼）。`, 'success')
  }

  const handleExportJSON = () => {
    exportBackupToJSON(readings, settings)
    onNotify(`已下載 JSON 完整備份（共 ${readings.length} 筆紀錄）。`, 'success')
  }

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return
    try {
      const text = await file.text()
      const parsed = parseBackupJSON(text)
      if (parsed.readings.length === 0) {
        onNotify('此備份檔內沒有有效的血壓紀錄。', 'error')
        return
      }
      setPendingImport(parsed)
    } catch (err) {
      onNotify(
        err instanceof Error ? err.message : '無法解析備份檔案，請確認格式是否正確。',
        'error',
      )
    }
  }

  const applyImport = (mode: 'merge' | 'replace') => {
    if (!pendingImport) return
    onImportReadings(pendingImport.readings, pendingImport.settings, mode)
    setPendingImport(null)
  }

  return (
    <div className="animate-fade-up space-y-5">
      {/* Clinic Report & Export */}
      <section className="card-surface rounded-2xl p-5 space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="text-base font-semibold text-ink">回診報表與 CSV 匯出</h2>
            <p className="mt-0.5 text-xs text-ink-muted">
              產生方便醫師快速閱讀的 A4 報表（可列印或另存 PDF），或匯出 Excel 相容 CSV。
            </p>
          </div>
          <div className="inline-flex flex-wrap rounded-xl bg-surface-muted p-1 border border-border-subtle">
            {(
              [
                ['7d', '7天'],
                ['14d', '14天'],
                ['30d', '30天'],
                ['90d', '90天'],
                ['all', '全部'],
              ] as [DateRangeKey, string][]
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => onChangeReportRange(key)}
                className={`rounded-lg px-2.5 py-1 text-xs font-medium transition-colors ${
                  reportRange === key
                    ? 'bg-surface text-brand shadow-xs'
                    : 'text-ink-secondary hover:text-ink'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        {/* Report Preview Summary Box */}
        <div className="rounded-xl bg-canvas/75 border border-border-subtle p-4 flex flex-wrap items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="text-xs font-medium text-ink-muted">報表內容預覽</div>
            <div className="text-sm font-semibold text-ink tabular-nums">
              {reportReadings.length} 筆量測紀錄
              {reportAvg && (
                <>
                  {' '}
                  · 平均 {reportAvg.systolic}/{reportAvg.diastolic} mmHg · 達標率{' '}
                  <span className="text-brand">{reportAvg.targetRate}%</span>
                </>
              )}
            </div>
            <div className="text-[11px] text-ink-muted">
              包含 722 原始兩次數據、分級統計、早晚對比與備註。
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              id="export-csv-btn"
              onClick={handleExportCSV}
              className="inline-flex items-center gap-2 rounded-xl border border-border-strong bg-surface px-4 py-2.5 text-sm font-medium text-ink hover:bg-surface-muted transition-colors"
            >
              <FileSpreadsheet className="h-4 w-4 text-brand" />
              匯出 CSV
            </button>
            <button
              type="button"
              id="print-report-btn"
              onClick={() => {
                if (reportReadings.length === 0) {
                  onNotify('目前選取的範圍沒有可列印的紀錄。', 'error')
                  return
                }
                window.print()
              }}
              className="inline-flex items-center gap-2 rounded-xl bg-brand px-4 py-2.5 text-sm font-semibold text-white hover:bg-brand-hover transition-colors shadow-sm"
            >
              <Printer className="h-4 w-4" />
              列印 / 存 PDF
            </button>
          </div>
        </div>
      </section>

      {/* JSON Backup & Restore */}
      <section className="card-surface rounded-2xl p-5 space-y-4">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-start gap-2.5">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-brand-soft text-brand">
              <ShieldCheck className="h-4.5 w-4.5" />
            </div>
            <div>
              <h2 className="text-base font-semibold text-ink">本機資料備份與還原</h2>
              <p className="mt-0.5 text-xs text-ink-muted leading-relaxed">
                所有資料僅儲存在此瀏覽器本機，不會上傳至任何伺服器。換手機或清除快取前，建議下載 JSON 備份檔。
              </p>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap gap-2.5">
          <button
            type="button"
            id="export-json-btn"
            onClick={handleExportJSON}
            className="inline-flex items-center gap-2 rounded-xl border border-border-strong bg-surface px-4 py-2.5 text-sm font-medium text-ink hover:bg-surface-muted transition-colors"
          >
            <Download className="h-4 w-4 text-brand" />
            下載 JSON 備份
          </button>
          <button
            type="button"
            id="import-json-btn"
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center gap-2 rounded-xl border border-border-strong bg-surface px-4 py-2.5 text-sm font-medium text-ink hover:bg-surface-muted transition-colors"
          >
            <Upload className="h-4 w-4 text-brand" />
            匯入 JSON 還原
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept=".json,application/json"
            onChange={handleFileChange}
            className="hidden"
          />
        </div>

        {/* Inline restore confirmation when a file is chosen */}
        {pendingImport && (
          <div className="rounded-xl bg-brand-soft/65 border border-brand/25 p-4 space-y-3">
            <div className="text-sm font-semibold text-brand-ink">
              已讀取備份檔：共 {pendingImport.readings.length} 筆血壓紀錄
            </div>
            <p className="text-xs text-ink-secondary">
              請選擇匯入方式：「合併」會保留現有資料並加入新紀錄；「覆蓋」會以備份檔取代目前所有資料。
            </p>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => applyImport('merge')}
                className="rounded-lg bg-brand px-3.5 py-2 text-xs font-semibold text-white hover:bg-brand-hover transition-colors"
              >
                合併匯入
              </button>
              <button
                type="button"
                onClick={() => applyImport('replace')}
                className="rounded-lg bg-bp-stage1 px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#ad4c15] transition-colors"
              >
                覆蓋現有資料
              </button>
              <button
                type="button"
                onClick={() => setPendingImport(null)}
                className="rounded-lg bg-surface px-3.5 py-2 text-xs font-medium text-ink-secondary border border-border-subtle hover:bg-surface-muted transition-colors"
              >
                取消
              </button>
            </div>
          </div>
        )}
      </section>

      {/* Personal Preferences */}
      <section className="card-surface rounded-2xl p-5 space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Settings2 className="h-4.5 w-4.5 text-brand" />
            <h2 className="text-base font-semibold text-ink">個人與量測設定</h2>
          </div>
          {savedFlag && (
            <span className="inline-flex items-center gap-1 text-xs font-medium text-bp-normal">
              <CheckCircle2 className="h-3.5 w-3.5" />
              已自動儲存
            </span>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label htmlFor="pref-name" className="block text-xs font-medium text-ink-secondary mb-1.5">
              稱呼 / 姓名（顯示於回診報表）
            </label>
            <input
              id="pref-name"
              type="text"
              value={settings.userName}
              onChange={(e) => handleField('userName', e.target.value)}
              placeholder="例如：陳小明"
              className="w-full rounded-xl border border-border-subtle bg-surface px-3 py-2 text-sm text-ink"
            />
          </div>

          <div>
            <span className="block text-xs font-medium text-ink-secondary mb-1.5">預設測量手臂</span>
            <div className="grid grid-cols-2 gap-2">
              {(['left', 'right'] as const).map((side) => (
                <button
                  key={side}
                  type="button"
                  onClick={() => handleField('defaultArm', side)}
                  className={`rounded-xl py-2 text-sm font-medium border transition-colors ${
                    settings.defaultArm === side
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
            <label htmlFor="pref-sys" className="block text-xs font-medium text-ink-secondary mb-1.5">
              目標收縮壓上限（mmHg）
            </label>
            <input
              id="pref-sys"
              type="number"
              min={90}
              max={180}
              value={settings.targetSystolic}
              onChange={(e) => handleField('targetSystolic', Number(e.target.value) || 130)}
              className="w-full rounded-xl border border-border-subtle bg-surface px-3 py-2 text-sm tabular-nums text-ink"
            />
          </div>

          <div>
            <label htmlFor="pref-dia" className="block text-xs font-medium text-ink-secondary mb-1.5">
              目標舒張壓上限（mmHg）
            </label>
            <input
              id="pref-dia"
              type="number"
              min={50}
              max={120}
              value={settings.targetDiastolic}
              onChange={(e) => handleField('targetDiastolic', Number(e.target.value) || 80)}
              className="w-full rounded-xl border border-border-subtle bg-surface px-3 py-2 text-sm tabular-nums text-ink"
            />
          </div>

          <div>
            <label htmlFor="pref-rest" className="block text-xs font-medium text-ink-secondary mb-1.5">
              722 兩次量測間隔秒數
            </label>
            <input
              id="pref-rest"
              type="number"
              min={15}
              max={180}
              step={15}
              value={settings.restSeconds}
              onChange={(e) =>
                handleField('restSeconds', Math.max(15, Math.min(180, Number(e.target.value) || 60)))
              }
              className="w-full rounded-xl border border-border-subtle bg-surface px-3 py-2 text-sm tabular-nums text-ink"
            />
          </div>

          <div className="sm:col-span-2">
            <label htmlFor="pref-clinic-note" className="block text-xs font-medium text-ink-secondary mb-1.5">
              回診備註 / 目前處方藥物（會列印在報表上方）
            </label>
            <textarea
              id="pref-clinic-note"
              rows={2}
              value={settings.clinicNote}
              onChange={(e) => handleField('clinicNote', e.target.value)}
              placeholder="例如：每日早晨飯後服用降血壓藥 1 顆，想請醫師確認近期早晨數值。"
              className="w-full rounded-xl border border-border-subtle bg-surface px-3 py-2 text-sm text-ink resize-none"
            />
          </div>
        </div>
      </section>

      {/* Danger / Data Maintenance */}
      <section className="card-surface rounded-2xl p-5 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="text-sm font-semibold text-ink">示範資料與清除</h3>
          <p className="text-xs text-ink-muted">
            可重新載入 722 示範資料進行體驗，或清空本機全部紀錄重新開始。
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={onLoadSampleData}
            className="inline-flex items-center gap-1.5 rounded-xl border border-border-subtle bg-surface-muted px-3.5 py-2 text-xs font-medium text-ink-secondary hover:bg-border-subtle/70 transition-colors"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            載入示範資料
          </button>
          <button
            type="button"
            onClick={onRequestClearAll}
            className="inline-flex items-center gap-1.5 rounded-xl bg-bp-stage2-bg px-3.5 py-2 text-xs font-semibold text-bp-stage2 border border-[#EBC2C2] hover:bg-[#f9dddd] transition-colors"
          >
            <Trash2 className="h-3.5 w-3.5" />
            清空全部紀錄
          </button>
        </div>
      </section>
    </div>
  )
}
