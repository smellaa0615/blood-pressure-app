import { useEffect, useState } from 'react'
import {
  LayoutGrid,
  ListChecks,
  TrendingUp,
  FileDown,
  Plus,
  BookOpen,
  Download,
  CheckCircle2,
  AlertCircle,
  WifiOff,
} from 'lucide-react'
import type { AppSettings, BPReading, DateRangeKey, TabKey } from './types/bp'
import { formatFullDate } from './utils/bp'
import {
  loadIsDemo,
  loadReadings,
  loadSettings,
  saveIsDemo,
  saveReadings,
  saveSettings,
} from './utils/storage'
import { generateSampleReadings } from './utils/sampleData'
import { OverviewView } from './components/OverviewView'
import { HistoryView } from './components/HistoryView'
import { TrendsView } from './components/TrendsView'
import { ExportSettingsView } from './components/ExportSettingsView'
import { ReadingModal } from './components/ReadingModal'
import { StandardGuideModal } from './components/StandardGuideModal'
import { ConfirmDialog } from './components/ConfirmDialog'
import { PrintReport } from './components/PrintReport'

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>
}

const NAV_ITEMS: { key: TabKey; label: string; icon: typeof LayoutGrid }[] = [
  { key: 'overview', label: '總覽', icon: LayoutGrid },
  { key: 'history', label: '紀錄', icon: ListChecks },
  { key: 'trends', label: '趨勢', icon: TrendingUp },
  { key: 'export', label: '報表設定', icon: FileDown },
]

const PAGE_TITLES: Record<TabKey, { title: string; subtitle: string }> = {
  overview: { title: '今日總覽', subtitle: '掌握最新血壓與 722 量測進度' },
  history: { title: '量測紀錄', subtitle: '依日期檢視、搜尋與管理所有紀錄' },
  trends: { title: '趨勢與分析', subtitle: '觀察早晚變化與血壓分級分佈' },
  export: { title: '報表與設定', subtitle: '匯出 CSV、列印回診報表與備份資料' },
}

export default function App() {
  const [readings, setReadings] = useState<BPReading[]>(() => {
    const existing = loadReadings()
    if (existing === null) {
      const seed = generateSampleReadings()
      saveReadings(seed)
      saveIsDemo(true)
      return seed
    }
    return existing
  })

  const [settings, setSettings] = useState<AppSettings>(() => loadSettings())
  const [isDemo, setIsDemo] = useState<boolean>(() => loadIsDemo())
  const [demoBannerDismissed, setDemoBannerDismissed] = useState(false)

  const [activeTab, setActiveTab] = useState<TabKey>('overview')
  const [reportRange, setReportRange] = useState<DateRangeKey>('30d')

  // Modals
  const [modalOpen, setModalOpen] = useState(false)
  const [modalDefaultMode, setModalDefaultMode] = useState<'single' | '722'>('722')
  const [editingReading, setEditingReading] = useState<BPReading | null>(null)
  const [guideOpen, setGuideOpen] = useState(false)

  // Confirmations
  const [confirmState, setConfirmState] = useState<
    | { kind: 'delete'; id: string }
    | { kind: 'clearAll' }
    | { kind: 'clearDemo' }
    | null
  >(null)

  // Toast
  const [toast, setToast] = useState<{ message: string; tone: 'success' | 'error' } | null>(null)

  // PWA Install Prompt & Offline badge
  const [installPrompt, setInstallPrompt] = useState<BeforeInstallPromptEvent | null>(null)
  const [isOffline, setIsOffline] = useState(() =>
    typeof navigator !== 'undefined' ? !navigator.onLine : false,
  )

  useEffect(() => {
    saveReadings(readings)
  }, [readings])

  useEffect(() => {
    saveSettings(settings)
  }, [settings])

  useEffect(() => {
    const onPrompt = (e: Event) => {
      e.preventDefault()
      setInstallPrompt(e as BeforeInstallPromptEvent)
    }
    const onOnline = () => setIsOffline(false)
    const onOffline = () => setIsOffline(true)
    window.addEventListener('beforeinstallprompt', onPrompt)
    window.addEventListener('online', onOnline)
    window.addEventListener('offline', onOffline)
    return () => {
      window.removeEventListener('beforeinstallprompt', onPrompt)
      window.removeEventListener('online', onOnline)
      window.removeEventListener('offline', onOffline)
    }
  }, [])

  const notify = (message: string, tone: 'success' | 'error' = 'success') => {
    setToast({ message, tone })
    window.setTimeout(() => {
      setToast((curr) => (curr?.message === message ? null : curr))
    }, 3200)
  }

  const openAddModal = (mode: 'single' | '722' = '722') => {
    setEditingReading(null)
    setModalDefaultMode(mode)
    setModalOpen(true)
  }

  const openEditModal = (reading: BPReading) => {
    setEditingReading(reading)
    setModalDefaultMode(reading.mode)
    setModalOpen(true)
  }

  const handleSaveReading = (reading: BPReading) => {
    setReadings((prev) => {
      const idx = prev.findIndex((r) => r.id === reading.id)
      if (idx >= 0) {
        const next = [...prev]
        next[idx] = reading
        return next
      }
      return [reading, ...prev]
    })
    setModalOpen(false)
    setEditingReading(null)
    if (isDemo && !editingReading) {
      setIsDemo(false)
      saveIsDemo(false)
    }
    notify(editingReading ? '已更新血壓紀錄。' : '已儲存新的血壓紀錄。', 'success')
  }

  const handleRequestDelete = (id: string) => {
    setConfirmState({ kind: 'delete', id })
  }

  const handleConfirm = () => {
    if (!confirmState) return
    if (confirmState.kind === 'delete') {
      setReadings((prev) => prev.filter((r) => r.id !== confirmState.id))
      setModalOpen(false)
      setEditingReading(null)
      notify('已刪除該筆紀錄。', 'success')
    } else if (confirmState.kind === 'clearAll' || confirmState.kind === 'clearDemo') {
      setReadings([])
      setIsDemo(false)
      saveIsDemo(false)
      setDemoBannerDismissed(true)
      notify('已清空全部紀錄，現在可以開始記錄您的血壓！', 'success')
    }
    setConfirmState(null)
  }

  const handleImportReadings = (
    imported: BPReading[],
    importedSettings?: Partial<AppSettings>,
    mode: 'merge' | 'replace' = 'merge',
  ) => {
    if (mode === 'replace') {
      setReadings(imported)
      if (importedSettings) {
        setSettings((prev) => ({ ...prev, ...importedSettings }))
      }
      setIsDemo(false)
      saveIsDemo(false)
      notify(`已還原 ${imported.length} 筆紀錄。`, 'success')
    } else {
      setReadings((prev) => {
        const map = new Map<string, BPReading>()
        for (const r of prev) map.set(r.id, r)
        for (const r of imported) map.set(r.id, r)
        return Array.from(map.values())
      })
      setIsDemo(false)
      saveIsDemo(false)
      notify(`已合併匯入 ${imported.length} 筆紀錄。`, 'success')
    }
  }

  const handleLoadSampleData = () => {
    const seed = generateSampleReadings()
    setReadings(seed)
    setIsDemo(true)
    saveIsDemo(true)
    setDemoBannerDismissed(false)
    setActiveTab('overview')
    notify('已重新載入 722 示範資料。', 'success')
  }

  const handleInstallPWA = async () => {
    if (!installPrompt) return
    await installPrompt.prompt()
    const choice = await installPrompt.userChoice
    if (choice.outcome === 'accepted') {
      notify('感謝安裝「血壓手札」！', 'success')
    }
    setInstallPrompt(null)
  }

  const [todayText] = useState(() => formatFullDate(new Date()))
  const pageMeta = PAGE_TITLES[activeTab]

  return (
    <>
      <div className="no-print min-h-dvh flex bg-canvas text-ink">
        {/* Desktop Sidebar */}
        <aside className="hidden lg:flex lg:flex-col lg:w-60 lg:shrink-0 border-r border-border-subtle bg-surface sticky top-0 h-dvh">
          <div className="px-5 py-5 flex items-center gap-3 border-b border-border-subtle">
            <img
              src={`${import.meta.env.BASE_URL}icon.svg`}
              alt="血壓手札"
              className="h-9 w-9 rounded-xl shadow-xs shrink-0"
            />
            <div className="min-w-0">
              <div className="text-base font-bold tracking-tight text-ink leading-tight">
                血壓手札
              </div>
              <div className="text-[11px] text-ink-muted truncate">居家血壓 · 722 追蹤</div>
            </div>
          </div>

          <div className="p-3.5">
            <button
              type="button"
              id="desktop-add-btn"
              onClick={() => openAddModal('722')}
              className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-brand px-4 py-2.5 text-sm font-semibold text-white hover:bg-brand-hover transition-colors shadow-sm"
            >
              <Plus className="h-4 w-4 stroke-[2.4]" />
              新增量測紀錄
            </button>
          </div>

          <nav className="flex-1 px-3 space-y-1" aria-label="主導覽">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon
              const active = activeTab === item.key
              return (
                <button
                  key={item.key}
                  type="button"
                  onClick={() => setActiveTab(item.key)}
                  className={`w-full flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition-colors ${
                    active
                      ? 'bg-brand-soft text-brand-ink'
                      : 'text-ink-secondary hover:bg-surface-muted hover:text-ink'
                  }`}
                >
                  <Icon className={`h-4.5 w-4.5 ${active ? 'text-brand' : 'text-ink-muted'}`} />
                  {item.label}
                </button>
              )
            })}
          </nav>

          <div className="p-3.5 border-t border-border-subtle space-y-2">
            {installPrompt && (
              <button
                type="button"
                onClick={handleInstallPWA}
                className="w-full flex items-center justify-center gap-2 rounded-xl border border-brand/30 bg-brand-soft/60 px-3 py-2 text-xs font-semibold text-brand-ink hover:bg-brand-soft transition-colors"
              >
                <Download className="h-3.5 w-3.5" />
                安裝到桌面 / 手機
              </button>
            )}
            <button
              type="button"
              onClick={() => setGuideOpen(true)}
              className="w-full flex items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-medium text-ink-secondary hover:bg-surface-muted transition-colors"
            >
              <BookOpen className="h-4 w-4 text-ink-muted" />
              台灣血壓標準與 722
            </button>
            <div className="px-3 text-[10px] text-ink-muted leading-relaxed">
              資料僅儲存於本機裝置，支援完全離線使用。
            </div>
          </div>
        </aside>

        {/* Main Content Area */}
        <div className="flex-1 flex flex-col min-w-0">
          {/* Header */}
          <header className="sticky top-0 z-30 safe-pt bg-canvas/90 backdrop-blur-md border-b border-border-subtle/80">
            <div className="max-w-5xl mx-auto px-4 sm:px-6 py-3 flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5 min-w-0">
                <img
                  src={`${import.meta.env.BASE_URL}icon.svg`}
                  alt=""
                  className="h-8 w-8 rounded-lg lg:hidden shrink-0"
                />
                <div className="min-w-0">
                  <h1 className="text-lg sm:text-xl font-bold tracking-tight text-ink leading-tight truncate">
                    {pageMeta.title}
                  </h1>
                  <p className="text-[11px] sm:text-xs text-ink-muted truncate">
                    {activeTab === 'overview' && settings.userName.trim()
                      ? `${settings.userName.trim()}，您好 · ${todayText}`
                      : activeTab === 'overview'
                        ? `${todayText} · ${pageMeta.subtitle}`
                        : pageMeta.subtitle}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                {isOffline && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-surface-muted border border-border-subtle px-2.5 py-1 text-[11px] font-medium text-ink-secondary">
                    <WifiOff className="h-3 w-3" />
                    離線
                  </span>
                )}
                {installPrompt && (
                  <button
                    type="button"
                    onClick={handleInstallPWA}
                    className="lg:hidden inline-flex items-center gap-1 rounded-xl border border-brand/25 bg-brand-soft px-2.5 py-1.5 text-xs font-semibold text-brand-ink"
                  >
                    <Download className="h-3.5 w-3.5" />
                    安裝
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setGuideOpen(true)}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-border-subtle bg-surface px-3 py-1.5 text-xs font-medium text-ink-secondary hover:bg-surface-muted transition-colors"
                  title="台灣居家血壓標準與 722 原則"
                >
                  <BookOpen className="h-3.5 w-3.5 text-brand" />
                  <span className="hidden sm:inline">標準說明</span>
                </button>
              </div>
            </div>
          </header>

          {/* Page Body */}
          <main className="flex-1 w-full max-w-5xl mx-auto px-4 sm:px-6 pt-5 pb-28 lg:pb-10">
            {activeTab === 'overview' && (
              <OverviewView
                readings={readings}
                settings={settings}
                isDemo={isDemo && !demoBannerDismissed}
                onDismissDemoBanner={() => setDemoBannerDismissed(true)}
                onClearDemo={() => setConfirmState({ kind: 'clearDemo' })}
                onOpenAdd={openAddModal}
                onEditReading={openEditModal}
                onOpenTrends={() => setActiveTab('trends')}
                onOpenHistory={() => setActiveTab('history')}
                onOpenGuide={() => setGuideOpen(true)}
              />
            )}
            {activeTab === 'history' && (
              <HistoryView
                readings={readings}
                onEditReading={openEditModal}
                onOpenAdd={openAddModal}
              />
            )}
            {activeTab === 'trends' && (
              <TrendsView readings={readings} settings={settings} />
            )}
            {activeTab === 'export' && (
              <ExportSettingsView
                readings={readings}
                settings={settings}
                reportRange={reportRange}
                onChangeReportRange={setReportRange}
                onUpdateSettings={setSettings}
                onImportReadings={handleImportReadings}
                onLoadSampleData={handleLoadSampleData}
                onRequestClearAll={() => setConfirmState({ kind: 'clearAll' })}
                onNotify={notify}
              />
            )}
          </main>
        </div>

        {/* Mobile Bottom Navigation */}
        <nav
          aria-label="底部導覽"
          className="lg:hidden fixed bottom-0 inset-x-0 z-40 bg-surface/95 backdrop-blur-md border-t border-border-subtle safe-pb"
        >
          <div className="grid grid-cols-5 items-center max-w-lg mx-auto px-2 pt-1.5">
            {NAV_ITEMS.slice(0, 2).map((item) => {
              const Icon = item.icon
              const active = activeTab === item.key
              return (
                <button
                  key={item.key}
                  type="button"
                  onClick={() => setActiveTab(item.key)}
                  className={`flex flex-col items-center justify-center gap-0.5 py-1.5 text-[10px] font-medium transition-colors ${
                    active ? 'text-brand' : 'text-ink-muted'
                  }`}
                >
                  <Icon className="h-5 w-5" />
                  <span>{item.label}</span>
                </button>
              )
            })}

            {/* Center raised add button */}
            <div className="flex justify-center -mt-6">
              <button
                type="button"
                id="mobile-add-btn"
                onClick={() => openAddModal('722')}
                aria-label="新增血壓紀錄"
                className="flex h-13 w-13 items-center justify-center rounded-2xl bg-brand text-white shadow-lg shadow-brand/30 hover:bg-brand-hover active:scale-95 transition-all"
              >
                <Plus className="h-6 w-6 stroke-[2.5]" />
              </button>
            </div>

            {NAV_ITEMS.slice(2, 4).map((item) => {
              const Icon = item.icon
              const active = activeTab === item.key
              return (
                <button
                  key={item.key}
                  type="button"
                  onClick={() => setActiveTab(item.key)}
                  className={`flex flex-col items-center justify-center gap-0.5 py-1.5 text-[10px] font-medium transition-colors ${
                    active ? 'text-brand' : 'text-ink-muted'
                  }`}
                >
                  <Icon className="h-5 w-5" />
                  <span>{item.label}</span>
                </button>
              )
            })}
          </div>
        </nav>

        {/* Modals */}
        <ReadingModal
          open={modalOpen}
          initialReading={editingReading}
          defaultMode={modalDefaultMode}
          settings={settings}
          onClose={() => {
            setModalOpen(false)
            setEditingReading(null)
          }}
          onSave={handleSaveReading}
          onDelete={handleRequestDelete}
        />

        <StandardGuideModal open={guideOpen} onClose={() => setGuideOpen(false)} />

        <ConfirmDialog
          open={confirmState !== null}
          danger
          title={
            confirmState?.kind === 'delete'
              ? '確定刪除此筆紀錄？'
              : confirmState?.kind === 'clearDemo'
                ? '清除示範資料並開始記錄？'
                : '確定清空全部紀錄？'
          }
          description={
            confirmState?.kind === 'delete'
              ? '刪除後將無法復原，建議如有需要可先匯出備份。'
              : confirmState?.kind === 'clearDemo'
                ? '這會移除預設的示範數據，讓您從空白手札開始記錄自己的血壓。'
                : '這會移除本機儲存的所有血壓紀錄，此動作無法復原。建議先下載 JSON 備份。'
          }
          confirmLabel={
            confirmState?.kind === 'delete'
              ? '確定刪除'
              : confirmState?.kind === 'clearDemo'
                ? '清除示範'
                : '清空全部'
          }
          onConfirm={handleConfirm}
          onCancel={() => setConfirmState(null)}
        />

        {/* Toast Notification */}
        {toast && (
          <div
            role="status"
            className="animate-fade-up fixed bottom-20 lg:bottom-6 right-4 sm:right-6 z-[70] flex items-center gap-2 rounded-xl bg-ink px-4 py-2.5 text-sm font-medium text-white shadow-xl max-w-[calc(100vw-2rem)]"
          >
            {toast.tone === 'success' ? (
              <CheckCircle2 className="h-4 w-4 text-[#6EE7B7] shrink-0" />
            ) : (
              <AlertCircle className="h-4 w-4 text-[#FCA5A5] shrink-0" />
            )}
            <span>{toast.message}</span>
          </div>
        )}
      </div>

      {/* Dedicated A4 Print Layout */}
      <PrintReport readings={readings} settings={settings} range={reportRange} />
    </>
  )
}
