import { useEffect, useMemo, useRef } from 'react'
import type { Loading } from '../types'
import { calcStats } from '../lib/stats'
import { faDigits, formatInt, formatWeight } from '../lib/format'
import { formatJalaliLong } from '../lib/jalali'
import StatsGrid from '../components/StatsGrid'
import PrintReport from '../components/PrintReport'
import { IconBack, IconEdit, IconPrint } from '../components/Icons'

interface Props {
  loading: Loading
  backLabel: string
  autoPrint?: boolean
  onBack: () => void
  onContinue: () => void
  onPrint: () => void
}

export default function Report({ loading, backLabel, autoPrint, onBack, onContinue, onPrint }: Props) {
  const stats = useMemo(() => calcStats(loading.bags), [loading.bags])
  const printedOnce = useRef(false)

  useEffect(() => {
    if (!autoPrint || printedOnce.current) return
    printedOnce.current = true
    const t = window.setTimeout(() => window.print(), 350)
    return () => window.clearTimeout(t)
  }, [autoPrint])

  const now = new Date()
  const p = (n: number) => String(n).padStart(2, '0')
  const printedAt = `${formatJalaliLong(loading.date)} — ساعت ${faDigits(`${p(now.getHours())}:${p(now.getMinutes())}`)}`

  const info: [string, string][] = [
    ['تاریخ بارگیری', formatJalaliLong(loading.date)],
    ['نام مشتری', loading.customer || '—'],
    ['نام راننده', loading.driver || '—'],
    ['شماره خودرو', loading.vehicleNumber || '—'],
    ['نوع خودرو', loading.vehicleType || '—'],
    ['توضیحات', loading.notes || '—'],
  ]

  return (
    <div className="mx-auto w-full max-w-3xl px-4 pb-36 pt-4">
      {/* نسخه چاپی A4 */}
      <PrintReport loading={loading} printedAt={printedAt} />

      {/* نسخه صفحه‌نمایش */}
      <div className="no-print">
        <div className="mb-4 flex items-center gap-2">
          <button type="button" className="flex h-10 w-10 items-center justify-center rounded-xl bg-white text-slate-600 shadow-sm ring-1 ring-slate-200 hover:bg-slate-50" onClick={onBack} aria-label={backLabel}>
            <IconBack />
          </button>
          <div className="flex-1">
            <h2 className="text-xl font-extrabold text-slate-800">{loading.status === 'done' ? 'گزارش نهایی بارگیری' : 'پیش‌نمایش گزارش'}</h2>
            <p className="text-xs text-slate-500">شناسه: {loading.id.slice(0, 8)}</p>
          </div>
          {loading.status === 'draft' && <span className="rounded-full bg-amber-100 px-3 py-1 text-xs font-bold text-amber-700">نیمه‌کاره</span>}
        </div>

        <div className="card p-4 sm:p-5">
          <h3 className="mb-3 text-sm font-bold text-brand-800">مشخصات بارگیری</h3>
          <dl className="grid grid-cols-1 gap-x-6 gap-y-3 sm:grid-cols-2">
            {info.map(([k, v]) => (
              <div key={k} className={k === 'توضیحات' ? 'sm:col-span-2' : ''}>
                <dt className="text-xs text-slate-500">{k}</dt>
                <dd className="mt-0.5 whitespace-pre-line break-words font-semibold text-slate-800">{v}</dd>
              </div>
            ))}
          </dl>
        </div>

        <div className="mt-3">
          <StatsGrid stats={stats} />
        </div>

        <div className="card mt-3 overflow-hidden">
          <div className="border-b border-slate-100 px-4 py-3">
            <h3 className="text-sm font-bold text-brand-800">گزارش توزین</h3>
          </div>
          <table className="w-full text-sm">
            <thead className="bg-slate-50 text-slate-500">
              <tr>
                <th className="px-4 py-2.5 text-right font-medium">شماره کیسه</th>
                <th className="px-4 py-2.5 text-left font-medium">وزن (کیلوگرم)</th>
              </tr>
            </thead>
            <tbody>
              {loading.bags.map((b, i) => (
                <tr key={b.id} className="border-t border-slate-100">
                  <td className="px-4 py-2.5 tabular-nums text-slate-600">{formatInt(i + 1)}</td>
                  <td className="px-4 py-2.5 text-left font-bold tabular-nums text-slate-800">{formatWeight(b.weight)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* مجموع نهایی با فونت درشت */}
        <div className="mt-4 overflow-hidden rounded-2xl bg-brand-800 text-white shadow-md">
          <div className="grid grid-cols-2 divide-x divide-x-reverse divide-white/15">
            <div className="p-4 text-center sm:p-5">
              <div className="text-xs text-white/70 sm:text-sm">مجموع تعداد کیسه‌ها</div>
              <div className="mt-1 text-4xl font-extrabold tabular-nums sm:text-5xl">{formatInt(stats.count)}</div>
              <div className="text-xs text-white/70">کیسه</div>
            </div>
            <div className="p-4 text-center sm:p-5">
              <div className="text-xs text-white/70 sm:text-sm">مجموع کل وزن</div>
              <div className="mt-1 text-4xl font-extrabold tabular-nums sm:text-5xl">{formatWeight(stats.total)}</div>
              <div className="text-xs text-white/70">کیلوگرم</div>
            </div>
          </div>
        </div>

        <p className="mt-4 text-center text-xs leading-6 text-slate-400">
          با زدن دکمه «چاپ گزارش» می‌توانید نسخه A4 را چاپ کنید یا از پنجره چاپ، گزینه «ذخیره به‌صورت PDF» را انتخاب کنید.
        </p>
      </div>

      {/* دکمه‌های عملیات */}
      <div className="no-print fixed inset-x-0 bottom-0 z-20 border-t border-slate-200 bg-white/95 p-3 backdrop-blur">
        <div className="mx-auto flex max-w-3xl gap-2.5">
          <button type="button" className="btn-secondary flex-1 !px-3 text-sm" onClick={onBack}>
            {backLabel}
          </button>
          {loading.status === 'draft' && (
            <button type="button" className="btn-secondary flex-1 !px-3 text-sm" onClick={onContinue}>
              <IconEdit className="h-4 w-4" />
              ادامه توزین
            </button>
          )}
          <button type="button" className="btn-primary flex-[1.4] !px-3" onClick={onPrint}>
            <IconPrint />
            چاپ گزارش
          </button>
        </div>
      </div>
    </div>
  )
}
