import { useState } from 'react'
import type { Loading } from '../types'
import { calcStats } from '../lib/stats'
import { formatInt, formatWeight } from '../lib/format'
import { formatJalaliLong } from '../lib/jalali'
import { ConfirmModal } from '../components/Modal'
import { IconHistory, IconInstall, IconPlus, IconTrash } from '../components/Icons'

interface Props {
  loadings: Loading[]
  canInstall: boolean
  onInstall: () => void
  onNew: () => void
  onHistory: () => void
  onResume: (id: string) => void
  onDeleteDraft: (id: string) => void
}

export default function Home({ loadings, canInstall, onInstall, onNew, onHistory, onResume, onDeleteDraft }: Props) {
  const drafts = loadings.filter((l) => l.status === 'draft')
  const doneCount = loadings.filter((l) => l.status === 'done').length
  const [deleteId, setDeleteId] = useState<string | null>(null)
  const target = drafts.find((d) => d.id === deleteId)

  return (
    <div className="mx-auto w-full max-w-2xl px-4 pb-10 pt-6">
      <div className="mb-8 flex items-center gap-3">
        <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-brand-700 text-2xl text-white shadow-sm">
          <span aria-hidden>⚖️</span>
        </div>
        <div>
          <h1 className="text-xl font-extrabold text-slate-800">ثبت بارگیری و توزین کیسه‌ها</h1>
          <p className="text-sm text-slate-500">ساده، سریع و قابل استفاده بدون اینترنت</p>
        </div>
      </div>

      {drafts.length > 0 && (
        <div className="mb-6 space-y-3">
          <h2 className="text-sm font-bold text-slate-500">بارگیری‌های نیمه‌کاره</h2>
          {drafts.map((d) => {
            const s = calcStats(d.bags)
            return (
              <div key={d.id} className="card flex items-center justify-between gap-3 border-r-4 border-amber-400 p-4">
                <button type="button" className="min-w-0 flex-1 text-right" onClick={() => onResume(d.id)}>
                  <div className="truncate font-bold text-slate-800">{d.customer || 'بدون نام مشتری'}</div>
                  <div className="mt-0.5 text-xs text-slate-500">
                    {formatJalaliLong(d.date)} · {formatInt(s.count)} کیسه · {formatWeight(s.total)} کیلوگرم
                  </div>
                </button>
                <button
                  type="button"
                  aria-label="حذف بارگیری نیمه‌کاره"
                  className="flex h-10 w-10 items-center justify-center rounded-xl text-rose-600 hover:bg-rose-50"
                  onClick={() => setDeleteId(d.id)}
                >
                  <IconTrash />
                </button>
                <button type="button" className="btn-primary !px-4 !py-2.5 text-sm" onClick={() => onResume(d.id)}>
                  ادامه
                </button>
              </div>
            )
          })}
        </div>
      )}

      <div className="space-y-3">
        <button type="button" onClick={onNew} className="flex w-full items-center gap-4 rounded-2xl bg-brand-700 p-5 text-right text-white shadow-md transition hover:bg-brand-800 active:scale-[0.99]">
          <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-white/15">
            <IconPlus className="h-7 w-7" />
          </span>
          <span className="flex-1">
            <span className="block text-lg font-extrabold">بارگیری جدید</span>
            <span className="block text-sm text-white/80">ثبت اطلاعات بارگیری و توزین کیسه‌ها</span>
          </span>
        </button>

        <button type="button" onClick={onHistory} className="card flex w-full items-center gap-4 p-5 text-right transition hover:bg-slate-50 active:scale-[0.99]">
          <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-brand-50 text-brand-700">
            <IconHistory className="h-6 w-6" />
          </span>
          <span className="flex-1">
            <span className="block text-lg font-extrabold text-slate-800">تاریخچه بارگیری‌ها</span>
            <span className="block text-sm text-slate-500">
              {doneCount > 0 ? `${formatInt(doneCount)} بارگیری تکمیل‌شده` : 'مشاهده، جستجو، چاپ و پشتیبان‌گیری'}
            </span>
          </span>
        </button>

        {canInstall && (
          <button type="button" onClick={onInstall} className="card flex w-full items-center gap-4 p-5 text-right transition hover:bg-slate-50 active:scale-[0.99]">
            <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-amber-50 text-amber-600">
              <IconInstall className="h-6 w-6" />
            </span>
            <span className="flex-1">
              <span className="block text-lg font-extrabold text-slate-800">نصب برنامه روی گوشی</span>
              <span className="block text-sm text-slate-500">اجرای مستقل و تمام‌صفحه بدون مرورگر</span>
            </span>
          </button>
        )}
      </div>

      <p className="mt-8 text-center text-xs leading-6 text-slate-400">
        تمام اطلاعات فقط روی همین دستگاه و در حافظه مرورگر ذخیره می‌شود و به هیچ سروری ارسال نمی‌شود.
      </p>

      <ConfirmModal
        open={!!target}
        title="حذف بارگیری نیمه‌کاره"
        message={target ? `بارگیری «${target.customer || 'بدون نام مشتری'}» با ${formatInt(target.bags.length)} کیسه حذف شود؟ این کار قابل بازگشت نیست.` : ''}
        confirmLabel="حذف"
        onConfirm={() => {
          if (deleteId) onDeleteDraft(deleteId)
          setDeleteId(null)
        }}
        onCancel={() => setDeleteId(null)}
      />
    </div>
  )
}
