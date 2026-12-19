import { useState, type FormEvent } from 'react'
import type { Loading, LoadingFields } from '../types'
import { todayJalali, isValidJalali } from '../lib/jalali'
import JalaliDateInput from '../components/JalaliDateInput'
import { IconCheck } from '../components/Icons'

const VEHICLE_TYPES = ['کامیون', 'خاور', 'نیسان', 'تریلی', 'کامیونت', 'ایسوزو', 'بنز', 'وانت']

interface Props {
  existing?: Loading
  onSave: (fields: LoadingFields) => void
  onBack: () => void
}

export default function LoadingForm({ existing, onSave, onBack }: Props) {
  const [date, setDate] = useState(existing?.date ?? todayJalali())
  const [customer, setCustomer] = useState(existing?.customer ?? '')
  const [driver, setDriver] = useState(existing?.driver ?? '')
  const [vehicleNumber, setVehicleNumber] = useState(existing?.vehicleNumber ?? '')
  const [vehicleType, setVehicleType] = useState(existing?.vehicleType ?? '')
  const [notes, setNotes] = useState(existing?.notes ?? '')
  const [errors, setErrors] = useState<{ date?: string; customer?: string }>({})

  const submit = (e: FormEvent) => {
    e.preventDefault()
    const next: { date?: string; customer?: string } = {}
    if (!isValidJalali(date)) next.date = 'تاریخ بارگیری معتبر نیست.'
    if (!customer.trim()) next.customer = 'نام مشتری را وارد کنید.'
    setErrors(next)
    if (Object.keys(next).length > 0) return
    onSave({
      date,
      customer: customer.trim(),
      driver: driver.trim(),
      vehicleNumber: vehicleNumber.trim(),
      vehicleType: vehicleType.trim(),
      notes: notes.trim(),
    })
  }

  return (
    <form onSubmit={submit} className="mx-auto w-full max-w-2xl px-4 pb-32 pt-5" noValidate>
      <h2 className="mb-1 text-xl font-extrabold text-slate-800">{existing ? 'ویرایش اطلاعات بارگیری' : 'اطلاعات بارگیری'}</h2>
      <p className="mb-6 text-sm text-slate-500">ابتدا مشخصات بارگیری را وارد کنید. مرحله بعد توزین کیسه‌ها است.</p>

      <div className="card space-y-5 p-5">
        <div>
          <JalaliDateInput label="تاریخ بارگیری" value={date} onChange={setDate} />
          {errors.date && <p className="mt-1.5 text-sm text-rose-600">{errors.date}</p>}
        </div>

        <div>
          <label className="label" htmlFor="customer">
            نام مشتری <span className="text-rose-500">*</span>
          </label>
          <input
            id="customer"
            className="field"
            value={customer}
            onChange={(e) => {
              setCustomer(e.target.value)
              if (errors.customer) setErrors((prev) => ({ ...prev, customer: undefined }))
            }}
            placeholder="مثلا کارخانه آرد البرز"
            autoComplete="off"
            required
          />
          {errors.customer && <p className="mt-1.5 text-sm text-rose-600">{errors.customer}</p>}
        </div>

        <div className="grid gap-5 sm:grid-cols-2">
          <div>
            <label className="label" htmlFor="driver">
              نام راننده
            </label>
            <input id="driver" className="field" value={driver} onChange={(e) => setDriver(e.target.value)} placeholder="نام و نام خانوادگی راننده" autoComplete="off" />
          </div>
          <div>
            <label className="label" htmlFor="vehicleNumber">
              شماره خودرو
            </label>
            <input id="vehicleNumber" className="field" value={vehicleNumber} onChange={(e) => setVehicleNumber(e.target.value)} placeholder="مثلا ۱۲ ب ۳۴۵" autoComplete="off" />
          </div>
        </div>

        <div>
          <label className="label" htmlFor="vehicleType">
            نوع خودرو
          </label>
          <input id="vehicleType" className="field" value={vehicleType} onChange={(e) => setVehicleType(e.target.value)} placeholder="انتخاب یا وارد کردن نوع خودرو" autoComplete="off" list="vehicle-types" />
          <datalist id="vehicle-types">
            {VEHICLE_TYPES.map((t) => (
              <option key={t} value={t} />
            ))}
          </datalist>
          <div className="mt-2 flex flex-wrap gap-2">
            {VEHICLE_TYPES.map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => setVehicleType(t)}
                className={
                  vehicleType === t
                    ? 'rounded-full bg-brand-700 px-3.5 py-1.5 text-sm font-medium text-white'
                    : 'rounded-full bg-slate-100 px-3.5 py-1.5 text-sm text-slate-600 hover:bg-slate-200'
                }
              >
                {t}
              </button>
            ))}
          </div>
        </div>

        <div>
          <label className="label" htmlFor="notes">
            توضیحات
          </label>
          <textarea id="notes" className="field min-h-[92px] resize-y" value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="توضیحات اضافه درباره بارگیری (اختیاری)" />
        </div>
      </div>

      <div className="no-print fixed inset-x-0 bottom-0 z-20 border-t border-slate-200 bg-white/95 p-4 backdrop-blur">
        <div className="mx-auto flex max-w-2xl gap-3">
          <button type="button" className="btn-secondary flex-1" onClick={onBack}>
            بازگشت
          </button>
          <button type="submit" className="btn-primary flex-[2]">
            <IconCheck />
            {existing ? 'ذخیره و ادامه توزین' : 'ادامه و توزین کیسه‌ها'}
          </button>
        </div>
      </div>
    </form>
  )
}
