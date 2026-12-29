import assert from 'node:assert/strict'
import crypto from 'node:crypto'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { test } from 'node:test'
import type { AddressInfo } from 'node:net'
import { createApp, type AppOptions } from './app.ts'
import { initDatabase } from './seed.ts'
import type { RealtimeHub } from './realtime.ts'

const ADMIN_EMAIL = 'admin@test.local'
const ADMIN_PASSWORD = 'mot-de-passe-initial-123'
const CSRF = { 'X-Requested-With': 'afrodev-admin' }

type Json = Record<string, any>

async function startApp(overrides: Partial<AppOptions> = {}) {
  const uploadsDir = fs.mkdtempSync(path.join(os.tmpdir(), 'afrodev-rt-'))
  const db = initDatabase(':memory:', { adminEmail: ADMIN_EMAIL, adminPassword: ADMIN_PASSWORD })
  const app = createApp({ db, uploadsDir, appSecret: 'secret-de-test', formMinDelayMs: 0, realtimeHeartbeatMs: 40, ...overrides })
  const server = await new Promise<ReturnType<typeof app.listen>>((resolve) => {
    const listener = app.listen(0, '127.0.0.1', () => resolve(listener))
  })
  const baseUrl = `http://127.0.0.1:${(server.address() as AddressInfo).port}`
  return {
    db,
    baseUrl,
    hub: app.locals.realtime as RealtimeHub,
    async close() {
      ;(app.locals.realtime as RealtimeHub).close()
      await new Promise<void>((resolve) => server.close(() => resolve()))
      db.close()
      fs.rmSync(uploadsDir, { recursive: true, force: true })
    },
  }
}

async function call(
  baseUrl: string,
  urlPath: string,
  options: { method?: string; body?: unknown; headers?: Record<string, string>; cookie?: string } = {},
) {
  const headers: Record<string, string> = { ...(options.headers ?? {}) }
  if (options.cookie) headers.Cookie = options.cookie
  let body: string | undefined
  if (options.body !== undefined) {
    headers['Content-Type'] = 'application/json'
    body = JSON.stringify(options.body)
  }
  const response = await fetch(baseUrl + urlPath, { method: options.method ?? 'GET', headers, body })
  const text = await response.text()
  let json: Json = {}
  try {
    json = text ? JSON.parse(text) : {}
  } catch {
    json = { raw: text }
  }
  return { status: response.status, json, text, headers: response.headers }
}

async function login(baseUrl: string, headers: Record<string, string> = {}) {
  const result = await call(baseUrl, '/api/auth/login', {
    method: 'POST',
    body: { email: ADMIN_EMAIL, password: ADMIN_PASSWORD },
    headers: { ...CSRF, ...headers },
  })
  assert.equal(result.status, 200)
  const setCookie = result.headers.getSetCookie().join(';')
  return setCookie.split(';')[0]
}

type SseClient = {
  status: number
  headers: Headers
  text: string
  events: Json[]
  next: (predicate?: (event: Json) => boolean, timeoutMs?: number) => Promise<Json>
  closed: (timeoutMs?: number) => Promise<void>
  cancel: () => void
}

/** Ouvre le flux SSE et expose les événements `data:` reçus. */
async function openStream(baseUrl: string, cookie?: string): Promise<SseClient> {
  const controller = new AbortController()
  const response = await fetch(baseUrl + '/api/admin/events', {
    headers: cookie ? { Cookie: cookie } : {},
    signal: controller.signal,
  })
  if (!response.ok || !response.body) {
    return {
      status: response.status,
      headers: response.headers,
      text: await response.text(),
      events: [],
      next: () => Promise.reject(new Error('flux non ouvert')),
      closed: () => Promise.resolve(),
      cancel: () => controller.abort(),
    }
  }

  const reader = response.body.getReader()
  const decoder = new TextDecoder()
  const events: Json[] = []
  let buffer = ''
  let ended = false
  let wake: (() => void) | null = null
  const notify = () => {
    wake?.()
    wake = null
  }
  void (async () => {
    try {
      for (;;) {
        const { value, done } = await reader.read()
        if (done) break
        buffer += decoder.decode(value, { stream: true })
        let index: number
        while ((index = buffer.indexOf('\n\n')) !== -1) {
          const chunk = buffer.slice(0, index)
          buffer = buffer.slice(index + 2)
          const line = chunk.split('\n').find((item) => item.startsWith('data: '))
          if (line) {
            events.push(JSON.parse(line.slice(6)) as Json)
            notify()
          }
        }
      }
    } catch {
      /* flux annulé ou interrompu */
    }
    ended = true
    notify()
  })()

  async function waitFor<T>(check: () => T | undefined, timeoutMs: number, label: string): Promise<T> {
    const deadline = Date.now() + timeoutMs
    for (;;) {
      const result = check()
      if (result !== undefined) return result
      const remaining = deadline - Date.now()
      if (remaining <= 0) throw new Error(`Timeout SSE (${label}) ; événements reçus : ${JSON.stringify(events)}`)
      await new Promise<void>((resolve) => {
        const timer = setTimeout(resolve, remaining)
        timer.unref?.()
        wake = () => {
          clearTimeout(timer)
          resolve()
        }
      })
    }
  }

  return {
    status: response.status,
    headers: response.headers,
    text: '',
    events,
    next(predicate = (event) => event.type !== 'ping', timeoutMs = 3000) {
      return waitFor(() => {
        const index = events.findIndex(predicate)
        return index === -1 ? undefined : events.splice(index, 1)[0]
      }, timeoutMs, 'événement')
    },
    async closed(timeoutMs = 3000) {
      await waitFor(() => (ended ? true : undefined), timeoutMs, 'fermeture du flux')
    },
    cancel: () => controller.abort(),
  }
}

const delay = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms))

function contactPayload(token: string, overrides: Json = {}): Json {
  return {
    fullName: 'Awa Koné',
    email: 'awa.kone@example.com',
    subject: 'Refonte de site vitrine',
    requestType: 'devis',
    message: "Bonjour, j'aimerais un devis pour la refonte de notre site vitrine d'entreprise.",
    budget: '1 000 000 FCFA',
    deadline: 'Fin du trimestre',
    website: '',
    token,
    ...overrides,
  }
}

async function postContact(baseUrl: string, overrides: Json = {}) {
  const tokenResponse = await call(baseUrl, '/api/contact/token')
  assert.equal(tokenResponse.status, 200)
  return call(baseUrl, '/api/contact', { method: 'POST', body: contactPayload(tokenResponse.json.token, overrides) })
}

/* ------------------------------------------------------------------ */
/* Accès au flux                                                       */
/* ------------------------------------------------------------------ */

test('SSE : refusé sans session ou avec un cookie forgé, en-têtes du flux, cookie invalidé après déconnexion', async () => {
  const app = await startApp()
  try {
    const anonymous = await openStream(app.baseUrl)
    assert.equal(anonymous.status, 401)
    assert.match(anonymous.headers.get('content-type') ?? '', /application\/json/)
    assert.match(anonymous.text, /Authentification requise/)
    assert.equal(anonymous.events.length, 0)

    const forged = await openStream(app.baseUrl, 'afrodev_session=jeton-completement-invente')
    assert.equal(forged.status, 401)
    assert.equal(forged.events.length, 0)

    const cookie = await login(app.baseUrl)
    const opened = await openStream(app.baseUrl, cookie)
    assert.equal(opened.status, 200)
    assert.match(opened.headers.get('content-type') ?? '', /text\/event-stream/)
    assert.equal(opened.headers.get('cache-control'), 'no-store')
    assert.equal(opened.headers.get('x-accel-buffering'), 'no')
    assert.equal(opened.headers.get('x-content-type-options'), 'nosniff')
    assert.equal(opened.headers.get('access-control-allow-origin'), null)
    assert.deepEqual(await opened.next(), { type: 'sync', unreadCount: 0 })
    // Battement de cœur : un événement réel (et non un commentaire) pour que le client détecte une connexion muette.
    assert.deepEqual(await opened.next((event) => event.type === 'ping'), { type: 'ping' })
    assert.ok(!opened.events.some((event) => /password|token|secret|session/i.test(JSON.stringify(event))))
    opened.cancel()

    const logout = await call(app.baseUrl, '/api/auth/logout', { method: 'POST', headers: CSRF, cookie })
    assert.equal(logout.status, 200)
    const afterLogout = await openStream(app.baseUrl, cookie)
    assert.equal(afterLogout.status, 401)
  } finally {
    await app.close()
  }
})

/* ------------------------------------------------------------------ */
/* Diffusion des opérations de la messagerie                           */
/* ------------------------------------------------------------------ */

test('SSE : nouveau message, lecture, statut et suppression diffusés à tous les onglets avec le compteur non lus', async () => {
  const app = await startApp()
  try {
    const cookie = await login(app.baseUrl)
    const tabA = await openStream(app.baseUrl, cookie)
    const tabB = await openStream(app.baseUrl, cookie)
    try {
      for (const tab of [tabA, tabB]) assert.deepEqual(await tab.next(), { type: 'sync', unreadCount: 0 })

      // 1. Nouveau message envoyé depuis le formulaire public (visiteur sans session).
      const sent = await postContact(app.baseUrl)
      assert.equal(sent.status, 201)
      let messageId = 0
      for (const tab of [tabA, tabB]) {
        const created = await tab.next((event) => event.type === 'message.created')
        assert.deepEqual(Object.keys(created).sort(), ['message', 'type', 'unreadCount'])
        assert.equal(created.unreadCount, 1)
        assert.equal(created.message.fullName, 'Awa Koné')
        assert.equal(created.message.email, 'awa.kone@example.com')
        assert.equal(created.message.subject, 'Refonte de site vitrine')
        assert.equal(created.message.status, 'nouveau')
        assert.equal(created.message.isRead, false)
        assert.deepEqual(Object.keys(created.message).sort(), [
          'budget',
          'createdAt',
          'deadline',
          'email',
          'fullName',
          'id',
          'isRead',
          'message',
          'requestType',
          'status',
          'subject',
        ])
        assert.ok(!/password|token_hash|secret|session|cookie/i.test(JSON.stringify(created)))
        messageId = created.message.id
      }

      // 2. Marquer comme lu et changer le statut : opération refusée sans session, puis diffusée.
      const denied = await call(app.baseUrl, `/api/admin/messages/${messageId}`, {
        method: 'PATCH',
        body: { isRead: true },
        headers: CSRF,
      })
      assert.equal(denied.status, 401)

      const patched = await call(app.baseUrl, `/api/admin/messages/${messageId}`, {
        method: 'PATCH',
        body: { isRead: true, status: 'en-cours' },
        headers: CSRF,
        cookie,
      })
      assert.equal(patched.status, 200)
      for (const tab of [tabA, tabB]) {
        const updated = await tab.next((event) => event.type === 'message.updated')
        assert.equal(updated.message.id, messageId)
        assert.equal(updated.message.isRead, true)
        assert.equal(updated.message.status, 'en-cours')
        assert.equal(updated.unreadCount, 0)
      }

      // 3. Un second message non lu fait remonter le compteur ; sa suppression le fait redescendre.
      const second = await postContact(app.baseUrl, { subject: 'Deuxième demande' })
      assert.equal(second.status, 201)
      let secondId = 0
      for (const tab of [tabA, tabB]) {
        const created = await tab.next((event) => event.type === 'message.created')
        assert.equal(created.unreadCount, 1)
        secondId = created.message.id
      }
      assert.notEqual(secondId, messageId)

      const deleteDenied = await call(app.baseUrl, `/api/admin/messages/${messageId}`, {
        method: 'DELETE',
        headers: CSRF,
      })
      assert.equal(deleteDenied.status, 401)

      const removedRead = await call(app.baseUrl, `/api/admin/messages/${messageId}`, { method: 'DELETE', headers: CSRF, cookie })
      assert.equal(removedRead.status, 204)
      for (const tab of [tabA, tabB]) {
        const deleted = await tab.next((event) => event.type === 'message.deleted')
        assert.equal(deleted.id, messageId)
        assert.equal(deleted.unreadCount, 1)
      }

      const removedUnread = await call(app.baseUrl, `/api/admin/messages/${secondId}`, { method: 'DELETE', headers: CSRF, cookie })
      assert.equal(removedUnread.status, 204)
      for (const tab of [tabA, tabB]) {
        const deleted = await tab.next((event) => event.type === 'message.deleted')
        assert.equal(deleted.id, secondId)
        assert.equal(deleted.unreadCount, 0)
      }

      // 4. Pot de miel : succès simulé, aucune écriture, aucun événement diffusé.
      const honeypot = await postContact(app.baseUrl, { website: 'https://spam.example' })
      assert.equal(honeypot.status, 201)
      await delay(150)
      const realEvents = (tab: SseClient) => tab.events.filter((event) => event.type !== 'ping')
      assert.equal(realEvents(tabA).length, 0)
      assert.equal(realEvents(tabB).length, 0)
      assert.equal((app.db.prepare('SELECT COUNT(*) AS n FROM messages').get() as { n: number }).n, 0)
    } finally {
      tabA.cancel()
      tabB.cancel()
    }
  } finally {
    await app.close()
  }
})

/* ------------------------------------------------------------------ */
/* Révocation des connexions                                           */
/* ------------------------------------------------------------------ */

test('SSE : la déconnexion envoie session-expired et ferme le flux', async () => {
  const app = await startApp()
  try {
    const cookie = await login(app.baseUrl)
    const stream = await openStream(app.baseUrl, cookie)
    try {
      assert.equal((await stream.next()).type, 'sync')
      const logout = await call(app.baseUrl, '/api/auth/logout', { method: 'POST', headers: CSRF, cookie })
      assert.equal(logout.status, 200)
      assert.deepEqual(await stream.next(), { type: 'session-expired' })
      await stream.closed()
      assert.equal(app.hub.count(), 0)
    } finally {
      stream.cancel()
    }
  } finally {
    await app.close()
  }
})

test('SSE : une session expirée est révoquée au battement de cœur', async () => {
  const app = await startApp()
  try {
    const cookie = await login(app.baseUrl)
    const stream = await openStream(app.baseUrl, cookie)
    try {
      assert.equal((await stream.next()).type, 'sync')
      const token = decodeURIComponent(cookie.slice(cookie.indexOf('=') + 1))
      const tokenHash = crypto.createHash('sha256').update(token).digest('hex')
      app.db.prepare('UPDATE sessions SET expires_at = ? WHERE token_hash = ?').run(new Date(Date.now() - 1000).toISOString(), tokenHash)

      assert.deepEqual(await stream.next(), { type: 'session-expired' })
      await stream.closed()
      await delay(60)
      assert.equal(app.hub.count(), 0)
      // La session purgée ne permet plus d'ouvrir un flux ni d'appeler l'API.
      assert.equal((await openStream(app.baseUrl, cookie)).status, 401)
      assert.equal((await call(app.baseUrl, '/api/admin/messages', { cookie })).status, 401)
    } finally {
      stream.cancel()
    }
  } finally {
    await app.close()
  }
})

test('SSE : changement de mot de passe et reconnexion révoquent tous les flux de l’utilisateur', async () => {
  const app = await startApp()
  try {
    const first = await login(app.baseUrl)
    const streamA = await openStream(app.baseUrl, first)
    assert.equal((await streamA.next()).type, 'sync')

    // Anti-fixation : une nouvelle connexion avec l'ancienne session révoque son flux.
    const second = await login(app.baseUrl, { Cookie: first })
    assert.notEqual(second, first)
    assert.deepEqual(await streamA.next(), { type: 'session-expired' })
    await streamA.closed()
    streamA.cancel()

    const streamB = await openStream(app.baseUrl, second)
    const third = await login(app.baseUrl)
    const streamC = await openStream(app.baseUrl, third)
    try {
      assert.equal((await streamB.next()).type, 'sync')
      assert.equal((await streamC.next()).type, 'sync')
      assert.equal(app.hub.count(), 2)

      const changed = await call(app.baseUrl, '/api/auth/password', {
        method: 'POST',
        body: { currentPassword: ADMIN_PASSWORD, newPassword: 'nouveau-mot-de-passe-solide' },
        headers: CSRF,
        cookie: third,
      })
      assert.equal(changed.status, 200)
      for (const stream of [streamB, streamC]) {
        assert.deepEqual(await stream.next(), { type: 'session-expired' })
        await stream.closed()
      }
      await delay(60)
      assert.equal(app.hub.count(), 0)
      assert.equal((await openStream(app.baseUrl, second)).status, 401)
      assert.equal((await openStream(app.baseUrl, third)).status, 401)
    } finally {
      streamB.cancel()
      streamC.cancel()
    }
  } finally {
    await app.close()
  }
})
