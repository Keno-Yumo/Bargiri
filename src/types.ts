export interface Bag {
  id: string
  /** وزن کیسه بر حسب کیلوگرم */
  weight: number
}

export interface Loading {
  id: string
  /** تاریخ شمسی به شکل YYYY/MM/DD */
  date: string
  customer: string
  driver: string
  vehicleNumber: string
  vehicleType: string
  notes: string
  bags: Bag[]
  status: 'draft' | 'done'
  createdAt: number
  updatedAt: number
}

export type LoadingFields = Omit<Loading, 'id' | 'bags' | 'status' | 'createdAt' | 'updatedAt'>

export interface Stats {
  count: number
  total: number
  avg: number
  min: number
  max: number
}
