import jalaali from 'jalaali-js'

export const JALALI_MONTHS = [
  'فروردین',
  'اردیبهشت',
  'خرداد',
  'تیر',
  'مرداد',
  'شهریور',
  'مهر',
  'آبان',
  'آذر',
  'دی',
  'بهمن',
  'اسفند',
]

const pad = (n: number) => String(n).padStart(2, '0')

/** تاریخ امروز به شمسی: YYYY/MM/DD */
export function todayJalali(): string {
  const now = new Date()
  const { jy, jm, jd } = jalaali.toJalaali(now.getFullYear(), now.getMonth() + 1, now.getDate())
  return `${jy}/${pad(jm)}/${pad(jd)}`
}

export function parseJalali(value: string): { jy: number; jm: number; jd: number } | null {
  const m = /^(\d{4})\/(\d{1,2})\/(\d{1,2})$/.exec(value.trim())
  if (!m) return null
  const jy = Number(m[1])
  const jm = Number(m[2])
  const jd = Number(m[3])
  if (!jalaali.isValidJalaaliDate(jy, jm, jd)) return null
  return { jy, jm, jd }
}

export function isValidJalali(value: string): boolean {
  return parseJalali(value) !== null
}

export function makeJalali(jy: number, jm: number, jd: number): string {
  return `${jy}/${pad(jm)}/${pad(jd)}`
}

export function monthLength(jy: number, jm: number): number {
  return jalaali.jalaaliMonthLength(jy, jm)
}

export function isValidDateParts(jy: number, jm: number, jd: number): boolean {
  return jalaali.isValidJalaaliDate(jy, jm, jd)
}

/** نمایش خوانای تاریخ شمسی همراه با نام ماه */
export function formatJalaliLong(value: string): string {
  const p = parseJalali(value)
  if (!p) return value
  const fa = (n: number) => String(n).replace(/\d/g, (d) => '۰۱۲۳۴۵۶۷۸۹'[Number(d)])
  return `${fa(p.jd)} ${JALALI_MONTHS[p.jm - 1]} ${fa(p.jy)}`
}
