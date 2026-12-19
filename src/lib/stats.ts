import type { Bag, Stats } from '../types'
import { round2 } from './format'

/** همه شاخص‌ها از روی وزن‌های ثبت‌شده محاسبه می‌شوند */
export function calcStats(bags: Pick<Bag, 'weight'>[]): Stats {
  if (bags.length === 0) return { count: 0, total: 0, avg: 0, min: 0, max: 0 }
  let total = 0
  let min = Infinity
  let max = -Infinity
  for (const b of bags) {
    total += b.weight
    if (b.weight < min) min = b.weight
    if (b.weight > max) max = b.weight
  }
  total = round2(total)
  return {
    count: bags.length,
    total,
    avg: round2(total / bags.length),
    min,
    max,
  }
}
