import { useMemo, useRef, useState, type FormEvent } from 'react'
import type { Loading } from '../types'
import { calcStats } from '../lib/stats'
import { formatInt, formatWeight, parseWeight, normalizeDigits, newId } from '../lib/format'
import { formatJalaliLong } from '../lib/jalali'
import StatsGrid from '../components/StatsGrid'
import { ConfirmModal } from '../components/Modal'
import { IconBack, IconCheck, IconEdit, IconPrint, IconSack, IconTrash } from '../components/Icons'

interface Props {
  loading: Loading
  onUpdate: (next: Loading) => void
  onBack: () => void
  onFinish: () => void
}

export default function Weighing({ loading, onUpdate, onBack, onFinish }: Props) {
  const [value, setValue] = useState('')
  const [error, setError] = useState('')
  const [editingId, setEditingId] = useState<string | null>(null)
  const [deleteId, setDeleteId] = useState<string | null>(null)
  const [justAdded, setJustAdded] = useState(false)
  const inputRef = useRef<HTMLInputElement>(null)
  const flashTimer = useRef<number | null>(null)

  const stats = useMemo(() => calcStats(loading.bags), [loading.bags])

  const focusInput = () => {
    requestAnimationFrame(() => {
      inputRef.current?.focus()
      inputRef.current?.select()
    })
  }

  const flash = () => {
    setJustAdded(true)
    if (flashTimer.current) window.clearTimeout(flashTimer.current)
    flashTimer.current = window.setTimeout(() => setJustAdded(false), 500)
  }

  const submit = (e?: FormEvent) => {
    e?.preventDefault()
    const w = parseWeight(value)
    if (w === null) {
      const raw = normalizeDigits(value)
      if (!raw) setError('وزن کیسه را وارد کنید.')
      else if (/^[-\u2212]/.test(raw)) setError('وزن نمی‌تواند منفی باشد.')
      else if (/^0+(\.0+)?$/.test(raw)) setError('وزن نمی‌تواند صفر باشد.')
      else setError('وزن واردشده معتبر نیست. مثلا ۲۵ یا ۲۴.۷۵')
      inputRef.current?.focus()
      return
    }

    const now = Date.now()
    let bags
    if (editingId) {
      bags = loading.bags.map((b) => (b.id === editingId ? { ...b, weight: w } : b))
    } else {
      bags = [...loading.bags, { id: newId(), weight: w }]
    }
    onUpdate({ ...loading, bags, updatedAt: now })
    setValue('')
    setError('')
    setEditingId(null)
    flash()
    focusInput()
  }

  const startEdit = (id: string) => {
    const bag = loading.bags.find((b) => b.id === id)
    if (!bag) return
    setEditingId(id)
    setValue(String(bag.weight))
    setError('')
    window.scrollTo({ top: 0, behavior: 'smooth' })
    focusInput()
  }

  const cancelEdit = () => {
    setEditingId(null)
    setValue('')
    setError('')
    focusInput()
  }

  const confirmDelete = () => {
    if (!deleteId) return
    const bags = loading.bags.filter((b) => b.id !== deleteId)
    onUpdate({ ...loading, bags, updatedAt: Date.now() })
    if (editingId === deleteId) cancelEdit()
    setDeleteId(null)
    focusInput()
  }

  const editingBag = editingId ? loading.bags.find((b) => b.id === editingId) : undefined
  const editingNumber = editingId ? loading.bags.findIndex((b) => b.id === editingId) + 1 : 0

  return (
    <div className="mx-auto w-full max-w-2xl px-4 pb-40 pt-4">
      {/* نوار بالای صفحه: مشخصات کوتاه و آمار لحظه‌ای */}
      <div className="sticky top-0 z-20 -mx-4 mb-4 border-b border-slate-200 bg-slate-100/95 px-4 pb-3 pt-2 backdrop-blur">
        <div className="mb-2 flex items-center gap-2">
          <button type="button" className="flex h-9 w-9 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-200" onClick={onBack} aria-label="بازگشت به اطلاعات بارگیری">
            <IconBack />
          </button>
          <div className="min-w-0 flex-1">
            <div className="truncate text-sm font-bold text-slate-800">{loading.customer}</div>
            <div className="truncate text-xs text-slate-500">
              {formatJalaliLong(loading.date)}
              {loading.vehicleType ? ` · ${loading.vehicleType}` : ''}
              {loading.vehicleNumber ? ` · ${loading.vehicleNumber}` : ''}
            </div>
          </div>
        </div>
        <StatsGrid stats={stats} compact />
      </div>

      {/* ورودی وزن */}
      <form onSubmit={submit} className="card p-4">
        <label htmlFor="weight" className="mb-2 block text-center text-sm font-semibold text-slate-600">
          {editingId ? `ویرایش وزن کیسه شماره ${formatInt(editingNumber)}` : 'وزن کیسه (کیلوگرم)'}
        </label>
        <input
          id="weight"
          ref={inputRef}
          autoFocus
          value={value}
          onChange={(e) => {
            setValue(e.target.value)
            if (error) setError('')
          }}
          inputMode="decimal"
          enterKeyHint="done"
          autoComplete="off"
          dir="ltr"
          placeholder="25.5"
          className={`w-full rounded-2xl border-2 bg-slate-50 px-4 py-4 text-center text-5xl font-extrabold tabular-nums text-slate-800 outline-none transition placeholder:text-slate-300 focus:bg-white ${
            error ? 'border-rose-400 focus:border-rose-500' : 'border-slate-200 focus:border-brand-600'
          }`}
          aria-invalid={!!error}
          aria-describedby={error ? 'weight-error' : undefined}
        />
        {error ? (
          <p id="weight-error" className="mt-2 text-center text-sm font-medium text-rose-600">
            {error}
          </p>
        ) : (
          <p className="mt-2 text-center text-xs text-slate-400">وزن اعشاری هم قبول است؛ مثلا 25.5 یا 24.75</p>
        )}

        <button
          type="submit"
          className={`mt-4 flex w-full items-center justify-center gap-2 rounded-2xl px-5 py-5 text-xl font-extrabold text-white shadow-md transition active:scale-[0.98] ${
            editingId ? 'bg-amber-600 hover:bg-amber-700' : justAdded ? 'bg-emerald-600' : 'bg-brand-700 hover:bg-brand-800'
          }`}
        >
          {editingId ? (
            <>
              <IconCheck className="h-6 w-6" />
              ذخیره ویرایش وزن
            </>
          ) : justAdded ? (
            <>
              <IconCheck className="h-6 w-6" />
              ثبت شد
            </>
          ) : (
            <>
              <IconPlusWeight />
              ثبت وزن و کیسه بعدی
            </>
          )}
        </button>
        {editingId && (
          <button type="button" className="btn-secondary mt-2 w-full" onClick={cancelEdit}>
            انصراف از ویرایش
          </button>
        )}
      </form>

      {/* فهرست کیسه‌ها */}
      <div className="mt-5">
        <div className="mb-2 flex items-center justify-between px-1">
          <h3 className="text-sm font-bold text-slate-600">کیسه‌های ثبت‌شده ({formatInt(stats.count)})</h3>
          {stats.count > 0 && (
            <span className="text-xs text-slate-500">
              کمترین {formatWeight(stats.min)} · بیشترین {formatWeight(stats.max)} کیلوگرم
            </span>
          )}
        </div>

        {stats.count === 0 ? (
          <div className="card flex flex-col items-center gap-2 py-10 text-center text-slate-400">
            <IconSack className="h-10 w-10" />
            <p className="text-sm">هنوز کیسه‌ای ثبت نشده است.</p>
            <p className="text-xs">وزن اولین کیسه را وارد کنید و دکمه ثبت را بزنید.</p>
          </div>
        ) : (
          <ul className="space-y-2">
            {loading.bags
              .map((bag, i) => ({ bag, number: i + 1 }))
              .reverse()
              .map(({ bag, number }) => (
                <li
                  key={bag.id}
                  className={`flex items-center gap-2 rounded-xl bg-white p-2.5 pl-3 shadow-sm ring-1 ${
                    editingId === bag.id ? 'ring-2 ring-amber-400' : 'ring-slate-200/70'
                  }`}
                >
                  <span className="flex h-10 w-12 shrink-0 items-center justify-center rounded-lg bg-brand-50 text-sm font-extrabold text-brand-800">
                    {formatInt(number)}
                  </span>
                  <span className="flex-1 text-lg font-extrabold tabular-nums text-slate-800">
                    {formatWeight(bag.weight)} <span className="text-xs font-normal text-slate-400">کیلوگرم</span>
                  </span>
                  <button
                    type="button"
                    onClick={() => startEdit(bag.id)}
                    className="flex h-11 w-11 items-center justify-center rounded-xl text-slate-500 transition hover:bg-brand-50 hover:text-brand-700"
                    aria-label={`ویرایش وزن کیسه ${number}`}
                  >
                    <IconEdit />
                  </button>
                  <button
                    type="button"
                    onClick={() => setDeleteId(bag.id)}
                    className="flex h-11 w-11 items-center justify-center rounded-xl text-slate-500 transition hover:bg-rose-50 hover:text-rose-600"
                    aria-label={`حذف کیسه ${number}`}
                  >
                    <IconTrash />
                  </button>
                </li>
              ))}
          </ul>
        )}
      </div>

      {/* نوار پایین: بازگشت و اتمام */}
      <div className="no-print fixed inset-x-0 bottom-0 z-20 border-t border-slate-200 bg-white/95 p-3 backdrop-blur">
        <div className="mx-auto flex max-w-2xl gap-2.5">
          <button type="button" className="btn-secondary flex-1 !px-3 text-sm" onClick={onBack}>
            <IconEdit className="h-4 w-4" />
            اصلاح اطلاعات
          </button>
          <button type="button" className="btn-primary flex-[1.6] !px-3 text-sm" onClick={onFinish} disabled={stats.count === 0}>
            <IconPrint className="h-4 w-4" />
            اتمام بارگیری و مشاهده گزارش
          </button>
        </div>
      </div>

      <ConfirmModal
        open={!!deleteId}
        title="حذف کیسه"
        message={
          deleteId
            ? `کیسه شماره ${formatInt(loading.bags.findIndex((b) => b.id === deleteId) + 1)} با وزن ${formatWeight(
                loading.bags.find((b) => b.id === deleteId)?.weight ?? 0,
              )} کیلوگرم حذف شود؟ شماره کیسه‌های بعدی جابه‌جا می‌شوند.`
            : ''
        }
        confirmLabel="حذف کیسه"
        onConfirm={confirmDelete}
        onCancel={() => setDeleteId(null)}
      />

      {editingBag && <span className="sr-only">در حال ویرایش کیسه {formatInt(editingNumber)}</span>}
    </div>
  )
}

function IconPlusWeight() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" className="h-6 w-6">
      <path d="M12 5v14M5 12h14" />
    </svg>
  )
}
