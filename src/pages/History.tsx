import { useMemo, useRef, useState, type ChangeEvent } from 'react'
import type { Loading } from '../types'
import { calcStats } from '../lib/stats'
import { formatInt, formatWeight } from '../lib/format'
import { formatJalaliLong, isValidJalali } from '../lib/jalali'
import { parseBackupFile } from '../lib/export'
import JalaliDateInput from '../components/JalaliDateInput'
import Modal, { ConfirmModal } from '../components/Modal'
import { IconBack, IconDownload, IconEdit, IconPrint, IconSearch, IconTrash, IconUpload } from '../components/Icons'

interface Props {
  loadings: Loading[]
  onBack: () => void
  onView: (id: string, autoPrint?: boolean) => void
  onContinue: (id: string) => void
  onDelete: (id: string) => void
  onExportJson: () => void
  onExportCsv: () => void
  onRestore: (items: Loading[], mode: 'merge' | 'replace') => void
}

export default function History({ loadings, onBack, onView, onContinue, onDelete, onExportJson, onExportCsv, onRestore }: Props) {
  const [customer, setCustomer] = useState('')
  const [driver, setDriver] = useState('')
  const [from, setFrom] = useState('')
  const [to, setTo] = useState('')
  const [showDate, setShowDate] = useState(false)
  const [deleteTarget, setDeleteTarget] = useState<Loading | null>(null)
  const [restoreItems, setRestoreItems] = useState<Loading[] | null>(null)
  const [message, setMessage] = useState<{ title: string; text: string } | null>(null)
  const fileRef = useRef<HTMLInputElement>(null)

  const fromValid = showDate && isValidJalali(from) ? from : ''
  const toValid = showDate && isValidJalali(to) ? to : ''

  const filtered = useMemo(() => {
    const c = customer.trim().toLowerCase()
    const d = driver.trim().toLowerCase()
    return loadings.filter((l) => {
      if (c && !l.customer.toLowerCase().includes(c)) return false
      if (d && !l.driver.toLowerCase().includes(d)) return false
      if (fromValid && l.date < fromValid) return false
      if (toValid && l.date > toValid) return false
      return true
    })
  }, [loadings, customer, driver, fromValid, toValid])

  const hasFilter = !!customer.trim() || !!driver.trim() || !!fromValid || !!toValid

  const clearFilters = () => {
    setCustomer('')
    setDriver('')
    setFrom('')
    setTo('')
  }

  const onPickFile = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return
    const items = await parseBackupFile(file)
    if (!items) {
      setMessage({ title: 'فایل نامعتبر', text: 'فایل انتخاب‌شده یک پشتیبان معتبر برنامه بارگیری نیست.' })
      return
    }
    if (items.length === 0) {
      setMessage({ title: 'پشتیبان خالی', text: 'این فایل هیچ بارگیری‌ای ندارد.' })
      return
    }
    setRestoreItems(items)
  }

  const filteredTotal = filtered.reduce((sum, l) => sum + calcStats(l.bags).total, 0)

  return (
    <div className="mx-auto w-full max-w-3xl px-4 pb-12 pt-4">
      <div className="mb-4 flex items-center gap-2">
        <button type="button" className="flex h-10 w-10 items-center justify-center rounded-xl bg-white text-slate-600 shadow-sm ring-1 ring-slate-200 hover:bg-slate-50" onClick={onBack} aria-label="بازگشت">
          <IconBack />
        </button>
        <div>
          <h2 className="text-xl font-extrabold text-slate-800">تاریخچه بارگیری‌ها</h2>
          <p className="text-xs text-slate-500">
            {formatInt(loadings.length)} بارگیری ذخیره‌شده · {formatInt(filtered.length)} مورد در نتیجه فیلتر
          </p>
        </div>
      </div>

      {/* جستجو و فیلتر */}
      <div className="card space-y-3 p-4">
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="relative">
            <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-slate-400">
              <IconSearch className="h-4 w-4" />
            </span>
            <input className="field pr-9" value={customer} onChange={(e) => setCustomer(e.target.value)} placeholder="جستجو بر اساس نام مشتری" autoComplete="off" aria-label="جستجو بر اساس نام مشتری" />
          </div>
          <div className="relative">
            <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-slate-400">
              <IconSearch className="h-4 w-4" />
            </span>
            <input className="field pr-9" value={driver} onChange={(e) => setDriver(e.target.value)} placeholder="جستجو بر اساس نام راننده" autoComplete="off" aria-label="جستجو بر اساس نام راننده" />
          </div>
        </div>

        <div>
          <button type="button" className="text-sm font-semibold text-brand-700" onClick={() => setShowDate((v) => !v)}>
            {showDate ? 'بستن فیلتر تاریخ' : 'فیلتر بر اساس تاریخ'}
          </button>
          {showDate && (
            <div className="mt-3 grid gap-3 rounded-xl bg-slate-50 p-3 sm:grid-cols-2">
              <JalaliDateInput compact label="از تاریخ" value={from || '1400/01/01'} onChange={setFrom} idPrefix="from" />
              <JalaliDateInput compact label="تا تاریخ" value={to || '1400/01/01'} onChange={setTo} idPrefix="to" />
              <p className="text-xs text-slate-400 sm:col-span-2">برای فعال شدن هر کدام از تاریخ‌ها، مقدار آن را تغییر دهید.</p>
            </div>
          )}
        </div>

        {hasFilter && (
          <div className="flex items-center justify-between">
            <span className="text-xs text-slate-500">
              مجموع وزن نتایج: {formatWeight(filteredTotal)} کیلوگرم
            </span>
            <button type="button" className="text-xs font-semibold text-rose-600" onClick={clearFilters}>
              پاک کردن فیلترها
            </button>
          </div>
        )}
      </div>

      {/* خروجی و پشتیبان‌گیری */}
      <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
        <button type="button" className="btn-secondary !px-2 !py-3 text-sm" onClick={onExportJson} disabled={loadings.length === 0}>
          <IconDownload className="h-4 w-4" />
          خروجی JSON
        </button>
        <button type="button" className="btn-secondary !px-2 !py-3 text-sm" onClick={onExportCsv} disabled={loadings.length === 0}>
          <IconDownload className="h-4 w-4" />
          خروجی CSV
        </button>
        <button type="button" className="btn-secondary !px-2 !py-3 text-sm" onClick={() => fileRef.current?.click()}>
          <IconUpload className="h-4 w-4" />
          بازیابی پشتیبان
        </button>
        <input ref={fileRef} type="file" accept="application/json,.json" className="hidden" onChange={onPickFile} />
      </div>

      {/* فهرست */}
      <div className="mt-5 space-y-3">
        {filtered.length === 0 ? (
          <div className="card py-12 text-center text-slate-400">
            <p className="text-sm">{loadings.length === 0 ? 'هنوز هیچ بارگیری‌ای ثبت نشده است.' : 'بارگیری‌ای با این فیلترها پیدا نشد.'}</p>
          </div>
        ) : (
          filtered.map((l) => {
            const s = calcStats(l.bags)
            return (
              <div key={l.id} className="card p-4">
                <div className="flex items-start justify-between gap-2">
                  <button type="button" className="min-w-0 flex-1 text-right" onClick={() => onView(l.id)}>
                    <div className="flex items-center gap-2">
                      <span className="truncate text-base font-extrabold text-slate-800">{l.customer || 'بدون نام مشتری'}</span>
                      {l.status === 'draft' && <span className="shrink-0 rounded-full bg-amber-100 px-2 py-0.5 text-[11px] font-bold text-amber-700">نیمه‌کاره</span>}
                    </div>
                    <div className="mt-1 text-xs text-slate-500">{formatJalaliLong(l.date)}</div>
                  </button>
                  <div className="text-left">
                    <div className="text-lg font-extrabold tabular-nums text-brand-800">{formatWeight(s.total)} <span className="text-xs font-normal text-slate-400">کیلوگرم</span></div>
                    <div className="text-xs text-slate-500">{formatInt(s.count)} کیسه</div>
                  </div>
                </div>

                {(l.driver || l.vehicleNumber || l.vehicleType) && (
                  <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-500">
                    {l.driver && <span>راننده: {l.driver}</span>}
                    {l.vehicleNumber && <span>خودرو: {l.vehicleNumber}</span>}
                    {l.vehicleType && <span>نوع: {l.vehicleType}</span>}
                  </div>
                )}

                <div className="mt-3 flex flex-wrap gap-2">
                  <button type="button" className="rounded-lg bg-slate-100 px-3.5 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-200" onClick={() => onView(l.id)}>
                    مشاهده گزارش
                  </button>
                  <button type="button" className="rounded-lg bg-slate-100 px-3.5 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-200" onClick={() => onView(l.id, true)} disabled={l.bags.length === 0}>
                    <IconPrint className="ml-1 inline h-4 w-4" />
                    چاپ مجدد
                  </button>
                  {l.status === 'draft' && (
                    <button type="button" className="rounded-lg bg-brand-50 px-3.5 py-2 text-sm font-semibold text-brand-700 hover:bg-brand-100" onClick={() => onContinue(l.id)}>
                      <IconEdit className="ml-1 inline h-4 w-4" />
                      ادامه توزین
                    </button>
                  )}
                  <button type="button" className="mr-auto rounded-lg px-3.5 py-2 text-sm font-semibold text-rose-600 hover:bg-rose-50" onClick={() => setDeleteTarget(l)}>
                    <IconTrash className="ml-1 inline h-4 w-4" />
                    حذف
                  </button>
                </div>
              </div>
            )
          })
        )}
      </div>

      <ConfirmModal
        open={!!deleteTarget}
        title="حذف بارگیری"
        message={
          deleteTarget
            ? `بارگیری «${deleteTarget.customer || 'بدون نام مشتری'}» در تاریخ ${formatJalaliLong(deleteTarget.date)} با ${formatInt(deleteTarget.bags.length)} کیسه حذف شود؟ این کار قابل بازگشت نیست.`
            : ''
        }
        confirmLabel="حذف بارگیری"
        onConfirm={() => {
          if (deleteTarget) onDelete(deleteTarget.id)
          setDeleteTarget(null)
        }}
        onCancel={() => setDeleteTarget(null)}
      />

      <Modal open={!!restoreItems} title="بازیابی پشتیبان" onClose={() => setRestoreItems(null)}>
        {restoreItems && (
          <>
            <p className="leading-7">{formatInt(restoreItems.length)} بارگیری در این فایل است.</p>
            <p className="mt-1 text-xs leading-6 text-slate-500">
              «ادغام» موارد جدید را اضافه می‌کند و موارد قدیمی‌تر را بازنویسی نمی‌کند. «جایگزینی» همه اطلاعات فعلی را پاک و این فایل را قرار می‌دهد.
            </p>
            <div className="mt-4 grid gap-2">
              <button
                type="button"
                className="btn-primary"
                onClick={() => {
                  onRestore(restoreItems, 'merge')
                  setRestoreItems(null)
                }}
              >
                ادغام با اطلاعات فعلی
              </button>
              <button
                type="button"
                className="btn-danger"
                onClick={() => {
                  onRestore(restoreItems, 'replace')
                  setRestoreItems(null)
                }}
              >
                جایگزینی کامل اطلاعات فعلی
              </button>
              <button type="button" className="btn-secondary" onClick={() => setRestoreItems(null)}>
                انصراف
              </button>
            </div>
          </>
        )}
      </Modal>

      <ConfirmModal
        open={!!message}
        title={message?.title ?? ''}
        message={message?.text ?? ''}
        confirmLabel="باشه"
        cancelLabel="بستن"
        danger={false}
        onConfirm={() => setMessage(null)}
        onCancel={() => setMessage(null)}
      />
    </div>
  )
}
