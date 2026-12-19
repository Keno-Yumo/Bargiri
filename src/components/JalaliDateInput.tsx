import { useMemo } from 'react'
import { JALALI_MONTHS, isValidDateParts, makeJalali, monthLength, parseJalali, todayJalali } from '../lib/jalali'
import { faDigits } from '../lib/format'

interface Props {
  value: string
  onChange: (value: string) => void
  label?: string
  idPrefix?: string
  compact?: boolean
}

/** انتخابگر تاریخ شمسی با سه انتخابگر سال، ماه و روز */
export default function JalaliDateInput({ value, onChange, label, idPrefix = 'jd', compact = false }: Props) {
  const today = useMemo(() => parseJalali(todayJalali())!, [])
  const parsed = parseJalali(value) ?? today

  const years = useMemo(() => {
    const list: number[] = []
    const start = Math.min(today.jy - 5, parsed.jy - 1)
    const end = Math.max(today.jy + 2, parsed.jy + 1)
    for (let y = end; y >= start; y--) list.push(y)
    return list
  }, [today.jy, parsed.jy])

  const daysInMonth = monthLength(parsed.jy, parsed.jm)

  const update = (jy: number, jm: number, jd: number) => {
    const maxDay = monthLength(jy, jm)
    const safeDay = Math.min(jd, maxDay)
    if (!isValidDateParts(jy, jm, safeDay)) return
    onChange(makeJalali(jy, jm, safeDay))
  }

  const selectClass = compact
    ? 'w-full rounded-lg border border-slate-300 bg-white px-2 py-2 text-sm text-slate-800 outline-none focus:border-brand-600 focus:ring-2 focus:ring-brand-600/20'
    : 'field appearance-none pl-8'

  return (
    <div>
      {label && (
        <label className="label" htmlFor={`${idPrefix}-day`}>
          {label}
        </label>
      )}
      <div className="grid grid-cols-[1fr_1.2fr_1fr] gap-2">
        <select
          id={`${idPrefix}-day`}
          aria-label="روز"
          className={selectClass}
          value={parsed.jd}
          onChange={(e) => update(parsed.jy, parsed.jm, Number(e.target.value))}
        >
          {Array.from({ length: daysInMonth }, (_, i) => i + 1).map((d) => (
            <option key={d} value={d}>
              {faDigits(d)}
            </option>
          ))}
        </select>
        <select aria-label="ماه" className={selectClass} value={parsed.jm} onChange={(e) => update(parsed.jy, Number(e.target.value), parsed.jd)}>
          {JALALI_MONTHS.map((m, i) => (
            <option key={m} value={i + 1}>
              {m}
            </option>
          ))}
        </select>
        <select aria-label="سال" className={selectClass} value={parsed.jy} onChange={(e) => update(Number(e.target.value), parsed.jm, parsed.jd)}>
          {years.map((y) => (
            <option key={y} value={y}>
              {faDigits(y)}
            </option>
          ))}
        </select>
      </div>
    </div>
  )
}
