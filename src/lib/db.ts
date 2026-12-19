import type { Loading } from '../types'

const DB_NAME = 'bargiri-db'
const DB_VERSION = 1
const STORE = 'loadings'

let dbPromise: Promise<IDBDatabase> | null = null

function openDb(): Promise<IDBDatabase> {
  if (dbPromise) return dbPromise
  dbPromise = new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB در این مرورگر پشتیبانی نمی‌شود'))
      return
    }
    const req = indexedDB.open(DB_NAME, DB_VERSION)
    req.onupgradeneeded = () => {
      const db = req.result
      if (!db.objectStoreNames.contains(STORE)) {
        const store = db.createObjectStore(STORE, { keyPath: 'id' })
        store.createIndex('date', 'date', { unique: false })
        store.createIndex('updatedAt', 'updatedAt', { unique: false })
      }
    }
    req.onsuccess = () => resolve(req.result)
    req.onerror = () => reject(req.error ?? new Error('خطا در باز کردن پایگاه داده'))
  })
  return dbPromise
}

function tx<T>(mode: IDBTransactionMode, fn: (store: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  return openDb().then(
    (db) =>
      new Promise<T>((resolve, reject) => {
        const t = db.transaction(STORE, mode)
        const req = fn(t.objectStore(STORE))
        req.onsuccess = () => resolve(req.result)
        req.onerror = () => reject(req.error ?? new Error('خطای پایگاه داده'))
        t.onabort = () => reject(t.error ?? new Error('عملیات لغو شد'))
      }),
  )
}

export async function getAllLoadings(): Promise<Loading[]> {
  const all = await tx<Loading[]>('readonly', (s) => s.getAll() as IDBRequest<Loading[]>)
  return all.sort((a, b) => b.updatedAt - a.updatedAt)
}

export async function getLoading(id: string): Promise<Loading | undefined> {
  return tx<Loading | undefined>('readonly', (s) => s.get(id) as IDBRequest<Loading | undefined>)
}

export async function putLoading(loading: Loading): Promise<void> {
  await tx('readwrite', (s) => s.put(loading))
}

export async function deleteLoading(id: string): Promise<void> {
  await tx('readwrite', (s) => s.delete(id))
}

export async function replaceAllLoadings(list: Loading[]): Promise<void> {
  const db = await openDb()
  await new Promise<void>((resolve, reject) => {
    const t = db.transaction(STORE, 'readwrite')
    const store = t.objectStore(STORE)
    store.clear()
    for (const item of list) store.put(item)
    t.oncomplete = () => resolve()
    t.onerror = () => reject(t.error ?? new Error('خطا در جایگزینی اطلاعات'))
    t.onabort = () => reject(t.error ?? new Error('عملیات لغو شد'))
  })
}
