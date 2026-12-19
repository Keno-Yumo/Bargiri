const FA_DIGITS = ['۰', '۱', '۲', '۳', '۴', '۵', '۶', '۷', '۸', '۹']

/** تبدیل ارقام لاتین به فارسی */
export function faDigits(input: string | number): string {
  return String(input).replace(/\d/g, (d) => FA_DIGITS[Number(d)])
}

/** گرد کردن وزن به دو رقم اعشار */
export function round2(n: number): number {
  return Math.round((n + Number.EPSILON) * 100) / 100
}

/** نمایش وزن با ارقام فارسی و بدون صفر اضافی، مثلا ۲۵.۵ */
export function formatWeight(n: number): string {
  const rounded = round2(n)
  const s = Number.isInteger(rounded) ? String(rounded) : String(rounded).replace(/0+$/, '').replace(/\.$/, '')
  return faDigits(s)
}

export function formatInt(n: number): string {
  return faDigits(Math.round(n))
}

/** تبدیل ارقام فارسی/عربی به لاتین و یکسان‌سازی جداکننده اعشار */
export function normalizeDigits(raw: string): string {
  return raw
    .replace(/[۰-۹]/g, (d) => String('۰۱۲۳۴۵۶۷۸۹'.indexOf(d)))
    .replace(/[٠-٩]/g, (d) => String('٠١٢٣٤٥٦٧٨٩'.indexOf(d)))
    .replace(/[٫،,]/g, '.')
    .replace(/\s/g, '')
}

/**
 * تبدیل متن ورودی به وزن معتبر (کیلوگرم).
 * خروجی null یعنی مقدار نامعتبر است: خالی، صفر، منفی یا غیرعددی.
 */
export function parseWeight(raw: string): number | null {
  const s = normalizeDigits(raw)
  if (!s) return null
  if (!/^(\d+(\.\d*)?|\.\d+)$/.test(s)) return null
  const n = Number(s)
  if (!Number.isFinite(n) || n <= 0) return null
  if (n > 100000) return null
  return round2(n)
}

export function formatDateTime(ts: number): string {
  const d = new Date(ts)
  const p = (n: number) => String(n).padStart(2, '0')
  return faDigits(`${p(d.getHours())}:${p(d.getMinutes())}`)
}

export function newId(): string {
  if (typeof crypto !== 'undefined' && 'randomUUID' in crypto) return crypto.randomUUID()
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`
}

/** خروجی CSV امن برای اکسل */
export function csvCell(value: string | number): string {
  const s = String(value)
  if (/[",\n\r]/.test(s)) return `"${s.replace(/"/g, '""')}"`
  return s
}
