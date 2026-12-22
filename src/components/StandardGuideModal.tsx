import { X, Clock, HeartPulse, CheckCircle2, Info } from 'lucide-react'
import { useEffect } from 'react'
import { BP_CATEGORIES, BP_CATEGORY_ORDER } from '../utils/bp'

interface StandardGuideModalProps {
  open: boolean
  onClose: () => void
}

export function StandardGuideModal({ open, onClose }: StandardGuideModalProps) {
  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open, onClose])

  if (!open) return null

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/35 backdrop-blur-[2px] p-0 sm:p-4 no-print"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="guide-modal-title"
    >
      <div
        className="animate-modal-in w-full sm:max-w-lg max-h-[88dvh] overflow-y-auto rounded-t-2xl sm:rounded-2xl bg-surface shadow-2xl border border-border-subtle"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="sticky top-0 z-10 flex items-center justify-between px-5 py-4 bg-surface/95 backdrop-blur border-b border-border-subtle">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-brand-soft text-brand">
              <HeartPulse className="h-4.5 w-4.5" />
            </div>
            <div>
              <h2 id="guide-modal-title" className="text-base font-semibold text-ink">
                台灣居家血壓標準與 722 原則
              </h2>
              <p className="text-xs text-ink-muted">參考 2022 台灣高血壓學會指引</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="flex h-8 w-8 items-center justify-center rounded-lg text-ink-muted hover:bg-surface-muted hover:text-ink transition-colors"
            aria-label="關閉視窗"
          >
            <X className="h-4.5 w-4.5" />
          </button>
        </div>

        <div className="p-5 space-y-6">
          {/* 2022 Guideline Table */}
          <section className="space-y-3">
            <h3 className="text-sm font-semibold text-ink">居家血壓分級（mmHg）</h3>
            <div className="divide-y divide-border-subtle rounded-xl border border-border-subtle overflow-hidden">
              {BP_CATEGORY_ORDER.map((key) => {
                const cat = BP_CATEGORIES[key]
                return (
                  <div key={key} className="flex items-start gap-3 px-3.5 py-2.5 bg-surface">
                    <span
                      className="mt-1.5 h-2.5 w-2.5 rounded-full shrink-0"
                      style={{ backgroundColor: cat.color }}
                    />
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-sm font-medium text-ink">{cat.label}</span>
                        <span className="text-xs font-medium tabular-nums text-ink-secondary">
                          {cat.rangeText}
                        </span>
                      </div>
                      <p className="mt-0.5 text-xs text-ink-muted leading-relaxed">
                        {cat.description}
                      </p>
                    </div>
                  </div>
                )
              })}
            </div>
          </section>

          {/* 722 Principle */}
          <section className="space-y-3">
            <div className="flex items-center gap-2">
              <Clock className="h-4 w-4 text-brand" />
              <h3 className="text-sm font-semibold text-ink">什麼是「722 量測原則」？</h3>
            </div>
            <div className="grid grid-cols-3 gap-2.5">
              {[
                { num: '7', title: '連續 7 天', desc: '回診前連續記錄七天，掌握真實趨勢' },
                { num: '2', title: '早晚各 1 次', desc: '起床後 1 小時內、睡前各量一次' },
                { num: '2', title: '每次量 2 遍', desc: '間隔 1 分鐘量兩遍，取其平均值' },
              ].map((item) => (
                <div
                  key={item.title}
                  className="rounded-xl bg-brand-soft/65 border border-brand/15 p-3 text-center"
                >
                  <div className="text-2xl font-bold tabular-nums text-brand leading-none">
                    {item.num}
                  </div>
                  <div className="mt-1.5 text-xs font-semibold text-brand-ink">{item.title}</div>
                  <p className="mt-1 text-[11px] text-ink-secondary leading-snug">{item.desc}</p>
                </div>
              ))}
            </div>
          </section>

          {/* Tips */}
          <section className="rounded-xl bg-surface-muted p-3.5 space-y-2">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-ink">
              <CheckCircle2 className="h-3.5 w-3.5 text-brand" />
              準確量測小提醒
            </div>
            <ul className="space-y-1 text-xs text-ink-secondary list-disc pl-4 leading-relaxed">
              <li>量測前 30 分鐘避免咖啡、茶、抽菸及劇烈運動，並先排空膀胱。</li>
              <li>安靜坐姿休息 5 分鐘，雙腳平放不翹腳，量測時勿說話。</li>
              <li>壓脈帶下緣距手肘內側約 2 公分，手臂位置與心臟同高。</li>
            </ul>
          </section>

          <p className="flex items-start gap-1.5 text-[11px] text-ink-muted leading-relaxed">
            <Info className="h-3.5 w-3.5 shrink-0 mt-0.5" />
            <span>
              本工具僅供個人健康紀錄與回診溝通參考，非醫療診斷設備。若出現胸痛、呼吸困難、劇烈頭痛或單側無力，請立即就醫。
            </span>
          </p>
        </div>
      </div>
    </div>
  )
}
