import { useCallback, useEffect, useRef, useState } from 'react'

type ApiState<T> = { data: T | null; loading: boolean; error: string | null }

/** Charge une ressource API avec états chargement / erreur / rechargement et annulation propre. */
export function useApi<T>(loader: (signal: AbortSignal) => Promise<T>, deps: readonly unknown[] = []) {
  const [state, setState] = useState<ApiState<T>>({ data: null, loading: true, error: null })
  const [tick, setTick] = useState(0)
  const loaderRef = useRef(loader)
  loaderRef.current = loader

  useEffect(() => {
    const controller = new AbortController()
    setState((previous) => ({ data: previous.data, loading: true, error: null }))
    loaderRef.current(controller.signal).then(
      (data) => {
        if (!controller.signal.aborted) setState({ data, loading: false, error: null })
      },
      (error: unknown) => {
        if (controller.signal.aborted) return
        if (error instanceof DOMException && error.name === 'AbortError') return
        setState((previous) => ({
          data: previous.data,
          loading: false,
          error: error instanceof Error ? error.message : 'Une erreur inattendue est survenue.',
        }))
      },
    )
    return () => controller.abort()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [...deps, tick])

  const reload = useCallback(() => setTick((value) => value + 1), [])
  const setData = useCallback((updater: T | ((previous: T | null) => T | null)) => {
    setState((previous) => ({
      ...previous,
      data: typeof updater === 'function' ? (updater as (previous: T | null) => T | null)(previous.data) : updater,
    }))
  }, [])

  return { ...state, reload, setData }
}

export function usePageMeta(title: string, description?: string) {
  useEffect(() => {
    document.title = title
    if (description !== undefined) {
      let meta = document.querySelector('meta[name="description"]')
      if (!meta) {
        meta = document.createElement('meta')
        meta.setAttribute('name', 'description')
        document.head.appendChild(meta)
      }
      meta.setAttribute('content', description)
    }
  }, [title, description])
}

/** Ferme un menu / une modale avec la touche Échap. */
export function useEscape(active: boolean, onEscape: () => void) {
  const callbackRef = useRef(onEscape)
  callbackRef.current = onEscape
  useEffect(() => {
    if (!active) return
    const handler = (event: KeyboardEvent) => {
      if (event.key === 'Escape') callbackRef.current()
    }
    document.addEventListener('keydown', handler)
    return () => document.removeEventListener('keydown', handler)
  }, [active])
}
