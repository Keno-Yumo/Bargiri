import { useCallback, useEffect, useRef, useState } from 'react'
import type { Loading, LoadingFields } from './types'
import { deleteLoading, getAllLoadings, putLoading, replaceAllLoadings } from './lib/db'
import { exportCsv, exportJson } from './lib/export'
import { newId } from './lib/format'
import Home from './pages/Home'
import LoadingForm from './pages/LoadingForm'
import Weighing from './pages/Weighing'
import Report from './pages/Report'
import History from './pages/History'

type Route =
  | { name: 'home' }
  | { name: 'form'; id?: string }
  | { name: 'weigh'; id: string }
  | { name: 'report'; id: string; from: 'home' | 'history'; autoPrint?: boolean }
  | { name: 'history' }

interface InstallPromptEvent extends Event {
  prompt: () => Promise<void>
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>
}

function sortLoadings(list: Loading[]): Loading[] {
  return [...list].sort((a, b) => b.updatedAt - a.updatedAt)
}

export default function App() {
  const [loadings, setLoadings] = useState<Loading[]>([])
  const [ready, setReady] = useState(false)
  const [loadError, setLoadError] = useState('')
  const [route, setRoute] = useState<Route>({ name: 'home' })
  const [installEvent, setInstallEvent] = useState<InstallPromptEvent | null>(null)
  const scrollPositions = useRef<Record<string, number>>({})

  const refresh = useCallback(async () => {
    try {
      const all = await getAllLoadings()
      setLoadings(sortLoadings(all))
      setLoadError('')
    } catch (err) {
      setLoadError(err instanceof Error ? err.message : 'خطا در خواندن اطلاعات')
    }
  }, [])

  useEffect(() => {
    refresh().finally(() => setReady(true))
  }, [refresh])

  // درخواست نصب PWA
  useEffect(() => {
    const onBeforeInstall = (e: Event) => {
      e.preventDefault()
      setInstallEvent(e as InstallPromptEvent)
    }
    const onInstalled = () => setInstallEvent(null)
    window.addEventListener('beforeinstallprompt', onBeforeInstall)
    window.addEventListener('appinstalled', onInstalled)
    return () => {
      window.removeEventListener('beforeinstallprompt', onBeforeInstall)
      window.removeEventListener('appinstalled', onInstalled)
    }
  }, [])

  const install = async () => {
    if (!installEvent) return
    await installEvent.prompt()
    try {
      await installEvent.userChoice
    } finally {
      setInstallEvent(null)
    }
  }

  const go = (next: Route) => {
    scrollPositions.current[route.name + ('id' in route ? route.id : '')] = window.scrollY
    setRoute(next)
    requestAnimationFrame(() => window.scrollTo({ top: 0 }))
  }

  const saveLoading = useCallback(
    async (next: Loading) => {
      // به‌روزرسانی فوری صفحه، سپس ذخیره در IndexedDB
      setLoadings((prev) => sortLoadings([...prev.filter((l) => l.id !== next.id), next]))
      try {
        await putLoading(next)
        setLoadError('')
      } catch (err) {
        setLoadError(err instanceof Error ? err.message : 'خطا در ذخیره اطلاعات')
      }
    },
    [],
  )

  const removeLoading = useCallback(async (id: string) => {
    setLoadings((prev) => prev.filter((l) => l.id !== id))
    try {
      await deleteLoading(id)
    } catch (err) {
      setLoadError(err instanceof Error ? err.message : 'خطا در حذف اطلاعات')
    }
  }, [])

  const createOrUpdateLoading = (fields: LoadingFields, existing?: Loading) => {
    const now = Date.now()
    if (existing) {
      const next: Loading = { ...existing, ...fields, updatedAt: now }
      void saveLoading(next)
      go({ name: 'weigh', id: next.id })
      return
    }
    const next: Loading = {
      id: newId(),
      ...fields,
      bags: [],
      status: 'draft',
      createdAt: now,
      updatedAt: now,
    }
    void saveLoading(next)
    go({ name: 'weigh', id: next.id })
  }

  const finishLoading = (l: Loading) => {
    const next: Loading = { ...l, status: 'done', updatedAt: Date.now() }
    void saveLoading(next)
    go({ name: 'report', id: next.id, from: 'home' })
  }

  const restore = async (items: Loading[], mode: 'merge' | 'replace') => {
    try {
      if (mode === 'replace') {
        await replaceAllLoadings(items)
      } else {
        const current = new Map(loadings.map((l) => [l.id, l]))
        for (const item of items) {
          const old = current.get(item.id)
          if (!old || item.updatedAt > old.updatedAt) {
            await putLoading(item)
          }
        }
      }
      await refresh()
    } catch (err) {
      setLoadError(err instanceof Error ? err.message : 'خطا در بازیابی پشتیبان')
    }
  }

  const clearDraftIfEmpty = (id: string) => {
    const l = loadings.find((x) => x.id === id)
    if (l && l.status === 'draft' && l.bags.length === 0) void removeLoading(id)
  }

  const renderRoute = () => {
    switch (route.name) {
      case 'home':
        return (
          <Home
            loadings={loadings}
            canInstall={!!installEvent}
            onInstall={install}
            onNew={() => go({ name: 'form' })}
            onHistory={() => go({ name: 'history' })}
            onResume={(id) => go({ name: 'weigh', id })}
            onDeleteDraft={(id) => void removeLoading(id)}
          />
        )
      case 'form': {
        const existing = route.id ? loadings.find((l) => l.id === route.id) : undefined
        return (
          <LoadingForm
            key={route.id ?? 'new'}
            existing={existing}
            onBack={() => {
              if (existing) clearDraftIfEmpty(existing.id)
              go({ name: 'home' })
            }}
            onSave={(fields) => createOrUpdateLoading(fields, existing)}
          />
        )
      }
      case 'weigh': {
        const loading = loadings.find((l) => l.id === route.id)
        if (!loading) return <Missing onBack={() => go({ name: 'home' })} />
        return (
          <Weighing
            loading={loading}
            onUpdate={(next) => void saveLoading(next)}
            onBack={() => go({ name: 'form', id: loading.id })}
            onFinish={() => finishLoading(loading)}
          />
        )
      }
      case 'report': {
        const loading = loadings.find((l) => l.id === route.id)
        if (!loading) return <Missing onBack={() => go({ name: 'home' })} />
        return (
          <Report
            loading={loading}
            backLabel={route.from === 'history' ? 'بازگشت به تاریخچه' : 'بازگشت به خانه'}
            autoPrint={route.autoPrint}
            onBack={() => go({ name: route.from })}
            onContinue={() => go({ name: 'weigh', id: loading.id })}
            onPrint={() => window.print()}
          />
        )
      }
      case 'history':
        return (
          <History
            loadings={loadings}
            onBack={() => go({ name: 'home' })}
            onView={(id, autoPrint) => go({ name: 'report', id, from: 'history', autoPrint })}
            onContinue={(id) => go({ name: 'weigh', id })}
            onDelete={(id) => void removeLoading(id)}
            onExportJson={() => exportJson(loadings)}
            onExportCsv={() => exportCsv(loadings)}
            onRestore={(items, mode) => void restore(items, mode)}
          />
        )
    }
  }

  if (!ready) {
    return (
      <div className="flex min-h-dvh items-center justify-center">
        <div className="text-center">
          <div className="mx-auto h-10 w-10 animate-spin rounded-full border-4 border-brand-200 border-t-brand-700" />
          <p className="mt-3 text-sm text-slate-500">در حال بارگذاری…</p>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-dvh">
      {loadError && (
        <div className="no-print bg-rose-600 px-4 py-2 text-center text-sm text-white">
          {loadError} — اگر حالت ناشناس مرورگر فعال است آن را ببندید.
        </div>
      )}
      {renderRoute()}
    </div>
  )
}

function Missing({ onBack }: { onBack: () => void }) {
  return (
    <div className="mx-auto max-w-md px-4 py-16 text-center">
      <p className="text-slate-600">این بارگیری پیدا نشد. ممکن است حذف شده باشد.</p>
      <button type="button" className="btn-primary mt-4" onClick={onBack}>
        بازگشت به خانه
      </button>
    </div>
  )
}
