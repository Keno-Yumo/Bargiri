import type { Stats } from '../types'
import { formatInt, formatWeight } from '../lib/format'

interface Props {
  stats: Stats
  /** حالت فشرده برای نوار بالای صفحه توزین */
  compact?: boolean
}

export default function StatsGrid({ stats, compact = false }: Props) {
  if (compact) {
    return (
      <div className="grid grid-cols-3 gap-2 text-center">
        <div className="rounded-xl bg-brand-50 px-2 py-2">
          <div className="text-[11px] text-brand-800/70">تعداد کیسه</div>
          <div className="text-xl font-extrabold tabular-nums text-brand-800">{formatInt(stats.count)}</div>
        </div>
        <div className="rounded-xl bg-brand-700 px-2 py-2 text-white">
          <div className="text-[11px] text-white/75">مجموع وزن (کیلوگرم)</div>
          <div className="text-xl font-extrabold tabular-nums">{formatWeight(stats.total)}</div>
        </div>
        <div className="rounded-xl bg-slate-100 px-2 py-2">
          <div className="text-[11px] text-slate-500">میانگین (کیلوگرم)</div>
          <div className="text-xl font-extrabold tabular-nums text-slate-800">{formatWeight(stats.avg)}</div>
        </div>
      </div>
    )
  }

  const items = [
    { label: 'تعداد کیسه‌ها', value: formatInt(stats.count), unit: 'کیسه', accent: false },
    { label: 'مجموع وزن', value: formatWeight(stats.total), unit: 'کیلوگرم', accent: true },
    { label: 'میانگین وزن', value: formatWeight(stats.avg), unit: 'کیلوگرم', accent: false },
    { label: 'کمترین وزن', value: formatWeight(stats.min), unit: 'کیلوگرم', accent: false },
    { label: 'بیشترین وزن', value: formatWeight(stats.max), unit: 'کیلوگرم', accent: false },
  ]

  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
      {items.map((it) => (
        <div
          key={it.label}
          className={
            it.accent
              ? 'rounded-2xl bg-brand-700 p-4 text-white shadow-sm col-span-2 sm:col-span-1'
              : 'rounded-2xl bg-white p-4 shadow-sm ring-1 ring-slate-200/70 col-span-1'
          }
        >
          <div className={it.accent ? 'text-xs text-white/75' : 'text-xs text-slate-500'}>{it.label}</div>
          <div className="mt-1 flex items-baseline gap-1.5">
            <span className={it.accent ? 'text-2xl font-extrabold tabular-nums' : 'text-2xl font-extrabold tabular-nums text-slate-800'}>{it.value}</span>
            <span className={it.accent ? 'text-xs text-white/75' : 'text-xs text-slate-400'}>{it.unit}</span>
          </div>
        </div>
      ))}
    </div>
  )
}
