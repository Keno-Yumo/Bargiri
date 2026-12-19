import type { Loading } from '../types'
import { calcStats } from './stats'
import { csvCell, round2 } from './format'

const BACKUP_APP = 'bargiri'
const BACKUP_VERSION = 1

export interface BackupFile {
  app: string
  version: number
  exportedAt: string
  loadings: Loading[]
}

function download(filename: string, content: string, mime: string) {
  const blob = new Blob([content], { type: mime })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  document.body.appendChild(a)
  a.click()
  document.body.removeChild(a)
  setTimeout(() => URL.revokeObjectURL(url), 2000)
}

function stamp(): string {
  const d = new Date()
  const p = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}${p(d.getMonth() + 1)}${p(d.getDate())}-${p(d.getHours())}${p(d.getMinutes())}`
}

export function exportJson(loadings: Loading[]) {
  const data: BackupFile = {
    app: BACKUP_APP,
    version: BACKUP_VERSION,
    exportedAt: new Date().toISOString(),
    loadings,
  }
  download(`bargiri-backup-${stamp()}.json`, JSON.stringify(data, null, 2), 'application/json;charset=utf-8')
}

export function exportCsv(loadings: Loading[]) {
  const header = [
    'شناسه',
    'تاریخ',
    'وضعیت',
    'نام مشتری',
    'نام راننده',
    'شماره خودرو',
    'نوع خودرو',
    'تعداد کیسه',
    'مجموع وزن (کیلوگرم)',
    'میانگین وزن (کیلوگرم)',
    'کمترین وزن (کیلوگرم)',
    'بیشترین وزن (کیلوگرم)',
    'توضیحات',
  ]
  const rows = loadings.map((l) => {
    const s = calcStats(l.bags)
    return [
      l.id,
      l.date,
      l.status === 'done' ? 'تکمیل‌شده' : 'نیمه‌کاره',
      l.customer,
      l.driver,
      l.vehicleNumber,
      l.vehicleType,
      s.count,
      s.total,
      s.avg,
      s.min,
      s.max,
      l.notes,
    ]
      .map(csvCell)
      .join(',')
  })
  // BOM برای نمایش صحیح فارسی در اکسل
  download(`bargiri-loadings-${stamp()}.csv`, '\uFEFF' + [header.join(','), ...rows].join('\r\n'), 'text/csv;charset=utf-8')
}

function isBag(x: unknown): boolean {
  if (!x || typeof x !== 'object') return false
  const b = x as Record<string, unknown>
  return typeof b.id === 'string' && typeof b.weight === 'number' && Number.isFinite(b.weight) && b.weight > 0
}

function sanitizeLoading(x: unknown): Loading | null {
  if (!x || typeof x !== 'object') return null
  const o = x as Record<string, unknown>
  if (typeof o.id !== 'string' || !o.id) return null
  if (!Array.isArray(o.bags) || !o.bags.every(isBag)) return null
  const bags = (o.bags as Loading['bags']).map((b) => ({ id: b.id, weight: round2(b.weight) }))
  const str = (v: unknown) => (typeof v === 'string' ? v : '')
  const now = Date.now()
  return {
    id: o.id,
    date: str(o.date),
    customer: str(o.customer),
    driver: str(o.driver),
    vehicleNumber: str(o.vehicleNumber),
    vehicleType: str(o.vehicleType),
    notes: str(o.notes),
    bags,
    status: o.status === 'done' ? 'done' : 'draft',
    createdAt: typeof o.createdAt === 'number' ? o.createdAt : now,
    updatedAt: typeof o.updatedAt === 'number' ? o.updatedAt : now,
  }
}

/** خواندن فایل پشتیبان. خروجی null یعنی فایل نامعتبر است. */
export async function parseBackupFile(file: File): Promise<Loading[] | null> {
  try {
    const text = await file.text()
    const data: unknown = JSON.parse(text)
    let rawList: unknown[] | null = null
    if (Array.isArray(data)) rawList = data
    else if (data && typeof data === 'object' && Array.isArray((data as BackupFile).loadings)) {
      rawList = (data as BackupFile).loadings
    }
    if (!rawList) return null
    const result: Loading[] = []
    for (const item of rawList) {
      const clean = sanitizeLoading(item)
      if (clean) result.push(clean)
    }
    if (rawList.length > 0 && result.length === 0) return null
    return result
  } catch {
    return null
  }
}
