import type { Request, Response } from 'express'
import type { Message } from '../shared/schemas.ts'
import { getSessionByToken, getSessionByTokenHash } from './auth.ts'
import type { DB } from './db.ts'

/** Événements poussés vers le dashboard : uniquement ce dont l'interface a besoin. */
export type RealtimeEvent =
  | { type: 'sync'; unreadCount: number }
  | { type: 'message.created'; message: Message; unreadCount: number }
  | { type: 'message.updated'; message: Message; unreadCount: number }
  | { type: 'message.deleted'; id: number; unreadCount: number }
  | { type: 'ping' }
  | { type: 'session-expired' }

export type RealtimeHub = {
  subscribe: (req: Request, res: Response, token: string) => void
  broadcast: (event: RealtimeEvent) => void
  revokeToken: (tokenHash: string) => void
  revokeUser: (userId: number) => void
  close: () => void
  count: () => number
}

type Client = { id: number; userId: number; tokenHash: string; res: Response }

/**
 * Hub SSE en mémoire : un flux par onglet admin authentifié.
 * La session est revérifiée en base à chaque battement de cœur ; un logout ou un changement
 * de mot de passe coupe immédiatement les flux concernés.
 */
export function createRealtimeHub(db: DB, options: { heartbeatMs?: number } = {}): RealtimeHub {
  const heartbeatMs = options.heartbeatMs ?? 25_000
  const clients = new Map<number, Client>()
  let nextId = 1
  let timer: ReturnType<typeof setInterval> | null = null

  const unreadCount = () =>
    (db.prepare('SELECT COUNT(*) AS n FROM messages WHERE is_read = 0').get() as { n: number }).n

  function write(client: Client, event: RealtimeEvent): boolean {
    try {
      client.res.write(`data: ${JSON.stringify(event)}\n\n`)
      return true
    } catch {
      return false
    }
  }

  function stopHeartbeatIfIdle() {
    if (clients.size === 0 && timer) {
      clearInterval(timer)
      timer = null
    }
  }

  function remove(client: Client) {
    clients.delete(client.id)
    stopHeartbeatIfIdle()
  }

  function end(client: Client, event?: RealtimeEvent) {
    if (event) write(client, event)
    clients.delete(client.id)
    try {
      client.res.end()
    } catch {
      /* flux déjà fermé par le client */
    }
    stopHeartbeatIfIdle()
  }

  function ensureHeartbeat() {
    if (timer) return
    timer = setInterval(() => {
      // Revue de session : une session supprimée ou expirée ne laisse pas le flux ouvert.
      for (const client of [...clients.values()]) {
        if (!getSessionByTokenHash(db, client.tokenHash)) {
          end(client, { type: 'session-expired' })
          continue
        }
        // Battement de cœur visible côté client (EventSource ignore les commentaires) : il sert
        // aussi de sonde de connexion au navigateur.
        if (!write(client, { type: 'ping' })) remove(client)
      }
    }, heartbeatMs)
    // Le battement de cœur ne doit pas maintenir le processus en vie à lui seul.
    timer.unref()
    if (clients.size === 0) {
      clearInterval(timer)
      timer = null
    }
  }

  function subscribe(req: Request, res: Response, token: string) {
    const session = getSessionByToken(db, token)
    if (!session) {
      res.status(401).json({ error: 'Authentification requise.' })
      return
    }
    res.status(200)
    res.setHeader('Content-Type', 'text/event-stream; charset=utf-8')
    res.setHeader('Cache-Control', 'no-store')
    res.setHeader('Connection', 'keep-alive')
    res.setHeader('X-Accel-Buffering', 'no')
    res.flushHeaders()
    req.socket.setNoDelay(true)
    req.socket.setTimeout(0)

    const client: Client = { id: nextId++, userId: session.user.id, tokenHash: session.tokenHash, res }
    clients.set(client.id, client)
    ensureHeartbeat()
    write(client, { type: 'sync', unreadCount: unreadCount() })
    res.on('close', () => remove(client))
  }

  function broadcast(event: RealtimeEvent) {
    for (const client of [...clients.values()]) {
      if (!write(client, event)) remove(client)
    }
  }

  function revokeToken(tokenHash: string) {
    for (const client of [...clients.values()]) {
      if (client.tokenHash === tokenHash) end(client, { type: 'session-expired' })
    }
  }

  function revokeUser(userId: number) {
    for (const client of [...clients.values()]) {
      if (client.userId === userId) end(client, { type: 'session-expired' })
    }
  }

  function close() {
    for (const client of [...clients.values()]) {
      clients.delete(client.id)
      try {
        client.res.end()
      } catch {
        /* ignore */
      }
    }
    if (timer) {
      clearInterval(timer)
      timer = null
    }
  }

  return { subscribe, broadcast, revokeToken, revokeUser, close, count: () => clients.size }
}
