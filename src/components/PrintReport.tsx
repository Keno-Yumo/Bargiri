import { Fragment } from 'react'
import type { Loading } from '../types'
import { calcStats } from '../lib/stats'
import { formatInt, formatWeight } from '../lib/format'
import { formatJalaliLong } from '../lib/jalali'

interface Props {
  loading: Loading
  printedAt: string
}

/**
 * نسخه چاپی گزارش، مخصوص کاغذ A4.
 * فقط هنگام چاپ نمایش داده می‌شود (print-only) و از فونت فارسی وزیرمتن استفاده می‌کند.
 */
export default function PrintReport({ loading, printedAt }: Props) {
  const stats = calcStats(loading.bags)
  const rows = loading.bags.map((b, i) => ({ number: i + 1, weight: b.weight }))

  // چیدمان سه‌ستونه: هر ردیف شامل ۳ کیسه (شماره و وزن)
  const groups: { number: number; weight: number }[][] = []
  for (let i = 0; i < rows.length; i += 3) groups.push(rows.slice(i, i + 3))

  const info: [string, string][] = [
    ['تاریخ بارگیری', formatJalaliLong(loading.date)],
    ['نام مشتری', loading.customer || '—'],
    ['نام راننده', loading.driver || '—'],
    ['شماره خودرو', loading.vehicleNumber || '—'],
    ['نوع خودرو', loading.vehicleType || '—'],
    ['تاریخ چاپ', printedAt],
  ]

  return (
    <div className="print-only hidden bg-white text-black" dir="rtl">
      <div className="avoid-break border-b-2 border-black pb-3">
        <div className="flex items-start justify-between">
          <div>
            <h1 className="text-[22px] font-extrabold">گزارش بارگیری و توزین کیسه‌ها</h1>
            <p className="mt-1 text-[12px] text-neutral-600">شماره بارگیری: {loading.id.slice(0, 8)}</p>
          </div>
          <div className="whitespace-nowrap text-left text-[12px] leading-6">
            <div>تاریخ: {formatJalaliLong(loading.date)}</div>
            <div>تعداد کیسه: {formatInt(stats.count)}</div>
          </div>
        </div>
      </div>

      <div className="avoid-break mt-4">
        <h2 className="mb-1.5 text-[14px] font-bold">مشخصات بارگیری</h2>
        <table className="w-full border-collapse text-[13px]">
          <tbody>
            {[0, 2, 4].map((i) => (
              <tr key={i}>
                <th className="w-[17%] whitespace-nowrap border border-black/60 bg-neutral-100 px-2.5 py-2 text-right font-bold">{info[i][0]}</th>
                <td className="w-[33%] border border-black/60 px-2.5 py-2">{info[i][1]}</td>
                <th className="w-[17%] whitespace-nowrap border border-black/60 bg-neutral-100 px-2.5 py-2 text-right font-bold">{info[i + 1][0]}</th>
                <td className="w-[33%] border border-black/60 px-2.5 py-2">{info[i + 1][1]}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="mt-4">
        <h2 className="mb-1.5 text-[14px] font-bold">جدول وزن کیسه‌ها</h2>
        <table className="w-full border-collapse text-[13px]">
          <thead>
            <tr className="bg-neutral-100">
              <th className="border border-black/60 px-2 py-1.5 font-bold">شماره کیسه</th>
              <th className="border border-black/60 px-2 py-1.5 font-bold">وزن (کیلوگرم)</th>
              <th className="border border-black/60 px-2 py-1.5 font-bold">شماره کیسه</th>
              <th className="border border-black/60 px-2 py-1.5 font-bold">وزن (کیلوگرم)</th>
              <th className="border border-black/60 px-2 py-1.5 font-bold">شماره کیسه</th>
              <th className="border border-black/60 px-2 py-1.5 font-bold">وزن (کیلوگرم)</th>
            </tr>
          </thead>
          <tbody>
            {groups.map((g, gi) => (
              <tr key={gi}>
                {[0, 1, 2].map((c) => {
                  const cell = g[c]
                  return (
                    <Fragment key={c}>
                      <td className="border border-black/60 px-2 py-1.5 text-center tabular-nums">{cell ? formatInt(cell.number) : ''}</td>
                      <td className="border border-black/60 px-2 py-1.5 text-center font-bold tabular-nums">{cell ? formatWeight(cell.weight) : ''}</td>
                    </Fragment>
                  )
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="avoid-break mt-4 grid grid-cols-3 gap-2 text-[13px]">
        <div className="rounded border border-black/60 px-3 py-2">
          <div className="text-[11px] text-neutral-600">میانگین وزن</div>
          <div className="font-bold tabular-nums">{formatWeight(stats.avg)} کیلوگرم</div>
        </div>
        <div className="rounded border border-black/60 px-3 py-2">
          <div className="text-[11px] text-neutral-600">کمترین وزن</div>
          <div className="font-bold tabular-nums">{formatWeight(stats.min)} کیلوگرم</div>
        </div>
        <div className="rounded border border-black/60 px-3 py-2">
          <div className="text-[11px] text-neutral-600">بیشترین وزن</div>
          <div className="font-bold tabular-nums">{formatWeight(stats.max)} کیلوگرم</div>
        </div>
      </div>

      <div className="avoid-break mt-4 flex items-stretch gap-3 border-2 border-black">
        <div className="flex flex-1 items-center justify-between px-5 py-4">
          <span className="text-[16px] font-bold">مجموع تعداد کیسه‌ها</span>
          <span className="text-[28px] font-extrabold tabular-nums">{formatInt(stats.count)}</span>
        </div>
        <div className="w-0.5 bg-black" />
        <div className="flex flex-1 items-center justify-between px-5 py-4">
          <span className="text-[16px] font-bold">مجموع کل وزن</span>
          <span className="text-[28px] font-extrabold tabular-nums">{formatWeight(stats.total)} کیلوگرم</span>
        </div>
      </div>

      {loading.notes && (
        <div className="avoid-break mt-4">
          <h2 className="mb-1 text-[14px] font-bold">توضیحات</h2>
          <p className="min-h-[36px] whitespace-pre-line border border-black/60 px-3 py-2 text-[13px] leading-6">{loading.notes}</p>
        </div>
      )}

      <div className="avoid-break mt-10 grid grid-cols-3 gap-6 text-center text-[12px]">
        <div>
          <div className="border-t border-black pt-1.5">امضای راننده</div>
        </div>
        <div>
          <div className="border-t border-black pt-1.5">امضای مشتری</div>
        </div>
        <div>
          <div className="border-t border-black pt-1.5">مهر و امضای انبار</div>
        </div>
      </div>
    </div>
  )
}
