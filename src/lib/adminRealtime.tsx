import { X } from 'lucide-react'
import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import type { Message } from '../../shared/schemas.ts'
import { useAdminAuth } from './adminAuth'
import { api, ApiError } from './api'

export type RealtimeEvent =
  | { type: 'sync'; unreadCount: number }
  | { type: 'message.created'; message: Message; unreadCount: number }
  | { type: 'message.updated'; message: Message; unreadCount: number }
  | { type: 'message.deleted'; id: number; unreadCount: number }
  | { type: 'ping' }
  | { type: 'session-expired' }

export type RealtimeStatus = 'connecting' | 'online' | 'reconnecting'

type RealtimeContextValue = {
  status: RealtimeStatus
  unreadCount: number | null
  /** Dernier événement reçu, numéroté pour appliquer chaque événement une seule fois. */
  event: { seq: number; data: RealtimeEvent } | null
  /** Incrémenté à chaque (re)connexion : sert à recharger depuis la base les événements manqués. */
  epoch: number
  /** Incrémenté à chaque événement modifiant les données (et à chaque reconnexion). */
  rev: number
}

const RealtimeContext = createContext<RealtimeContextValue | null>(null)

/**
 * Flux SSE administrateur : reçoit les événements du serveur, gère la reconnexion
 * automatique et la resynchronisation, et affiche la notification de nouveau message.
 */
export function AdminRealtimeProvider({ children }: { children: ReactNode }) {
  const { markLoggedOut } = useAdminAuth()
  const [status, setStatus] = useState<RealtimeStatus>('connecting')
  const [unreadCount, setUnreadCount] = useState<number | null>(null)
  const [event, setEvent] = useState<{ seq: number; data: RealtimeEvent } | null>(null)
  const [epoch, setEpoch] = useState(0)
  const [rev, setRev] = useState(0)
  const [toast, setToast] = useState<Message | null>(null)
  const seqRef = useRef(0)
  const markLoggedOutRef = useRef(markLoggedOut)
  markLoggedOutRef.current = markLoggedOut

  useEffect(() => {
    let disposed = false
    let source: EventSource | null = null
    let retryTimer: ReturnType<typeof setTimeout> | null = null
    let watchdog: ReturnType<typeof setTimeout> | null = null
    let attempt = 0

    // Sonde de silence : 2,5 × le battement de cœur serveur (25 s). Sans aucun signe de vie
    // (connexion à moitié ouverte après une coupure réseau), on referme et on retente.
    function armWatchdog() {
      if (watchdog) clearTimeout(watchdog)
      watchdog = setTimeout(() => {
        watchdog = null
        if (disposed || !source) return
        source.close()
        source = null
        setStatus('reconnecting')
        void verifySessionThenRetry()
      }, 70_000)
    }

    function scheduleRetry() {
      if (disposed || retryTimer) return
      attempt = Math.min(attempt + 1, 4)
      const delay = Math.min(1000 * 2 ** (attempt - 1), 15000)
      retryTimer = setTimeout(() => {
        retryTimer = null
        connect()
      }, delay)
    }

    async function verifySessionThenRetry() {
      try {
        await api('/api/auth/me')
      } catch (error) {
        if (error instanceof ApiError && error.status === 401) {
          markLoggedOutRef.current()
          return
        }
      }
      scheduleRetry()
    }

    function connect() {
      if (disposed || source) return
      const es = new EventSource('/api/admin/events')
      source = es

      es.onopen = () => {
        if (disposed) return
        attempt = 0
        setStatus('online')
        armWatchdog()
        // Chaque (re)connexion déclenche une relecture de la base : les événements manqués sont récupérés.
        setEpoch((value) => value + 1)
        setRev((value) => value + 1)
      }

      es.onmessage = (message) => {
        if (disposed) return
        armWatchdog()
        let data: RealtimeEvent
        try {
          data = JSON.parse(message.data) as RealtimeEvent
        } catch {
          return
        }
        if (data.type === 'ping') return
        if (data.type === 'session-expired') {
          es.close()
          source = null
          markLoggedOutRef.current()
          return
        }
        if ('unreadCount' in data) setUnreadCount(data.unreadCount)
        seqRef.current += 1
        setEvent({ seq: seqRef.current, data })
        if (data.type === 'message.created') setToast(data.message)
        if (data.type !== 'sync') setRev((value) => value + 1)
      }

      es.onerror = () => {
        if (disposed) return
        setStatus('reconnecting')
        if (es.readyState === EventSource.CLOSED) {
          // Le navigateur ne retente pas (401, 403, 5xx…) : on vérifie la session puis on relance.
          es.close()
          source = null
          void verifySessionThenRetry()
        }
        // Sinon (coupure réseau) : EventSource retente seul, onopen resynchronisera.
      }
    }

    connect()
    return () => {
      disposed = true
      if (retryTimer) clearTimeout(retryTimer)
      if (watchdog) clearTimeout(watchdog)
      source?.close()
      source = null
    }
  }, [])

  useEffect(() => {
    if (!toast) return
    const timer = setTimeout(() => setToast(null), 7000)
    return () => clearTimeout(timer)
  }, [toast])

  return (
    <RealtimeContext.Provider value={{ status, unreadCount, event, epoch, rev }}>
      {children}
      {toast && (
        <div className="rt-toast-wrap" role="status" aria-live="polite">
          <Link to={`/admin/messages?id=${toast.id}`} className="rt-toast" onClick={() => setToast(null)}>
            <span className="rt-toast-dot" aria-hidden="true" />
            <span className="rt-toast-text">
              <strong>Nouvelle demande de {toast.fullName}</strong>
              <span>{toast.subject}</span>
            </span>
          </Link>
          <button type="button" className="rt-toast-close" onClick={() => setToast(null)} aria-label="Fermer la notification">
            <X size={15} aria-hidden="true" />
          </button>
        </div>
      )}
    </RealtimeContext.Provider>
  )
}

export function useRealtime(): RealtimeContextValue {
  const context = useContext(RealtimeContext)
  if (!context) throw new Error('useRealtime doit être utilisé dans AdminRealtimeProvider.')
  return context
}
