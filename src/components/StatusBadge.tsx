import type { BPCategoryInfo } from '../types/bp'

interface StatusBadgeProps {
  category: BPCategoryInfo
  compact?: boolean
  size?: 'sm' | 'md'
}

export function StatusBadge({
  category,
  compact = false,
  size = 'sm',
}: StatusBadgeProps) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full font-medium whitespace-nowrap border transition-colors ${
        size === 'md' ? 'px-3 py-1 text-xs' : 'px-2.5 py-0.5 text-[11px]'
      }`}
      style={{
        color: category.color,
        backgroundColor: category.bg,
        borderColor: category.border,
      }}
    >
      <span
        className="h-1.5 w-1.5 rounded-full shrink-0"
        style={{ backgroundColor: category.color }}
        aria-hidden="true"
      />
      {compact ? category.shortLabel : category.label}
    </span>
  )
}
