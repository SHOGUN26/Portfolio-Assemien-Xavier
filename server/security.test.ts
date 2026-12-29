import assert from 'node:assert/strict'
import crypto from 'node:crypto'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { test } from 'node:test'
import type { AddressInfo } from 'node:net'
import { createApp, type AppOptions } from './app.ts'
import { initDatabase } from './seed.ts'
import { createLoginGuard } from './loginGuard.ts'
import { emptyProjectInput, projectInputSchema } from '../shared/schemas.ts'

const ADMIN_EMAIL = 'admin@test.local'
const ADMIN_PASSWORD = 'mot-de-passe-initial-123'
const CSRF = { 'X-Requested-With': 'afrodev-admin' }
const PNG_PIXEL = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=', 'base64')

const PROJECT_PAYLOAD = {
  title: 'Projet sécurité',
  slug: '',
  category: 'Application web',
  shortDescription: 'Description courte de test pour la sécurité.',
  description: '',
  context: '',
  features: [],
  technologies: ['React'],
  coverImage: '',
  gallery: [],
  demoUrl: '',
  githubUrl: '',
  status: 'en-developpement',
  projectDate: '',
  featured: false,
  sortOrder: 0,
}

type Json = Record<string, any>
type CallOptions = { method?: string; body?: unknown; headers?: Record<string, string>; cookie?: string }
type CallResult = { status: number; json: Json; text: string; headers: Headers }

async function startApp(overrides: Partial<AppOptions> = {}) {
  const uploadsDir = fs.mkdtempSync(path.join(os.tmpdir(), 'afrodev-sec-'))
  const db = initDatabase(':memory:', { adminEmail: ADMIN_EMAIL, adminPassword: ADMIN_PASSWORD })
  const app = createApp({ db, uploadsDir, appSecret: 'secret-de-test', formMinDelayMs: 0, ...overrides })
  const server = await new Promise<ReturnType<typeof app.listen>>((resolve) => {
    const listener = app.listen(0, '127.0.0.1', () => resolve(listener))
  })
  const baseUrl = `http://127.0.0.1:${(server.address() as AddressInfo).port}`
  return {
    db,
    baseUrl,
    async close() {
      await new Promise<void>((resolve) => server.close(() => resolve()))
      db.close()
      fs.rmSync(uploadsDir, { recursive: true, force: true })
    },
  }
}

async function call(baseUrl: string, urlPath: string, options: CallOptions = {}): Promise<CallResult> {
  const headers: Record<string, string> = { ...(options.headers ?? {}) }
  if (options.cookie) headers.Cookie = options.cookie
  let body: string | FormData | undefined
  if (options.body instanceof FormData) body = options.body
  else if (options.body !== undefined) {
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

async function login(baseUrl: string, email = ADMIN_EMAIL, password = ADMIN_PASSWORD, headers: Record<string, string> = {}) {
  const result = await call(baseUrl, '/api/auth/login', { method: 'POST', body: { email, password }, headers: { ...CSRF, ...headers } })
  const setCookie = result.headers.getSetCookie().join(';')
  return { result, cookie: setCookie ? setCookie.split(';')[0] : '' }
}

function collectKeys(value: unknown, keys = new Set<string>()): Set<string> {
  if (Array.isArray(value)) value.forEach((item) => collectKeys(item, keys))
  else if (value && typeof value === 'object') {
    for (const [key, child] of Object.entries(value)) {
      keys.add(key.toLowerCase())
      collectKeys(child, keys)
    }
  }
  return keys
}

/* ------------------------------------------------------------------ */
/* Formulaire projet vierge                                            */
/* ------------------------------------------------------------------ */

test('formulaire projet : valeurs par défaut vierges sans exception, validation à la soumission', () => {
  const blank = emptyProjectInput()
  assert.equal(blank.title, '')
  assert.equal(blank.slug, '')
  assert.equal(blank.status, 'en-developpement')
  assert.equal(blank.featured, false)
  assert.deepEqual(blank.features, [])

  const invalid = projectInputSchema.safeParse(blank)
  assert.equal(invalid.success, false)

  const valid = projectInputSchema.safeParse({ ...blank, title: 'Projet test', category: 'Outil web', shortDescription: 'Une description assez longue.' })
  assert.equal(valid.success, true)
})

/* ------------------------------------------------------------------ */
/* A. Protection des routes                                            */
/* ------------------------------------------------------------------ */

test('routes admin : refusées sans session, avec cookie forgé, ou sans en-tête CSRF', async () => {
  const app = await startApp()
  try {
    const upload = () => {
      const form = new FormData()
      form.append('image', new Blob([PNG_PIXEL], { type: 'image/png' }), 'pixel.png')
      return form
    }
    const matrix: { method: string; path: string; body?: unknown; csrf?: boolean }[] = [
      { method: 'GET', path: '/api/admin/overview' },
      { method: 'GET', path: '/api/admin/projects' },
      { method: 'POST', path: '/api/admin/projects', body: PROJECT_PAYLOAD, csrf: true },
      { method: 'PUT', path: '/api/admin/projects/1', body: PROJECT_PAYLOAD, csrf: true },
      { method: 'DELETE', path: '/api/admin/projects/1', csrf: true },
      { method: 'GET', path: '/api/admin/messages' },
      { method: 'PATCH', path: '/api/admin/messages/1', body: { isRead: true }, csrf: true },
      { method: 'DELETE', path: '/api/admin/messages/1', csrf: true },
      { method: 'GET', path: '/api/admin/content' },
      { method: 'PUT', path: '/api/admin/content/profile', body: {}, csrf: true },
      { method: 'POST', path: '/api/admin/uploads', body: upload(), csrf: true },
      { method: 'GET', path: '/api/admin/route-inexistante' },
    ]

    for (const entry of matrix) {
      const headers = entry.csrf ? CSRF : {}
      const anonymous = await call(app.baseUrl, entry.path, { method: entry.method, body: entry.body, headers })
      assert.equal(anonymous.status, 401, `${entry.method} ${entry.path} sans session`)
      assert.ok(!/password|stack|sqlite|node_modules/i.test(anonymous.text))

      const forged = await call(app.baseUrl, entry.path, {
        method: entry.method,
        body: entry.body,
        headers,
        cookie: 'afrodev_session=jeton-completement-invente',
      })
      assert.equal(forged.status, 401, `${entry.method} ${entry.path} avec cookie forgé`)
    }

    // Aucune opération n'a été appliquée par les requêtes non authentifiées.
    assert.equal((app.db.prepare('SELECT COUNT(*) AS n FROM projects').get() as { n: number }).n, 10)
    assert.ok(app.db.prepare('SELECT id FROM projects WHERE id = 1').get())
    assert.ok(!app.db.prepare('SELECT id FROM projects WHERE title = ?').get(PROJECT_PAYLOAD.title))
    assert.equal((app.db.prepare('SELECT COUNT(*) AS n FROM auth_events').get() as { n: number }).n, 0)

    // Session valide + en-tête CSRF : les opérations aboutissent.
    const { cookie, result } = await login(app.baseUrl)
    assert.equal(result.status, 200)
    assert.equal((await call(app.baseUrl, '/api/admin/overview', { cookie })).status, 200)

    // Session valide SANS en-tête CSRF : toute mutation est refusée.
    const mutations: { method: string; path: string; body?: unknown }[] = [
      { method: 'POST', path: '/api/admin/projects', body: PROJECT_PAYLOAD },
      { method: 'PUT', path: '/api/admin/projects/1', body: PROJECT_PAYLOAD },
      { method: 'DELETE', path: '/api/admin/projects/1' },
      { method: 'PATCH', path: '/api/admin/messages/1', body: { isRead: true } },
      { method: 'DELETE', path: '/api/admin/messages/1' },
      { method: 'PUT', path: '/api/admin/content/profile', body: {} },
      { method: 'POST', path: '/api/admin/uploads', body: upload() },
      { method: 'POST', path: '/api/auth/logout' },
    ]
    for (const entry of mutations) {
      const refused = await call(app.baseUrl, entry.path, { method: entry.method, body: entry.body, cookie })
      assert.equal(refused.status, 403, `${entry.method} ${entry.path} sans CSRF`)
    }
    assert.equal((app.db.prepare('SELECT COUNT(*) AS n FROM projects').get() as { n: number }).n, 10)
    assert.ok(app.db.prepare('SELECT id FROM projects WHERE id = 1').get())

    // Déconnexion : l'ancien cookie ne permet plus rien.
    const logout = await call(app.baseUrl, '/api/auth/logout', { method: 'POST', headers: CSRF, cookie })
    assert.equal(logout.status, 200)
    assert.equal((await call(app.baseUrl, '/api/admin/overview', { cookie })).status, 401)
    assert.equal((await call(app.baseUrl, '/api/admin/projects', { method: 'POST', body: PROJECT_PAYLOAD, headers: CSRF, cookie })).status, 401)
  } finally {
    await app.close()
  }
})

test('session expirée : accès refusé et session purgée', async () => {
  const app = await startApp()
  try {
    const { cookie } = await login(app.baseUrl)
    assert.equal((await call(app.baseUrl, '/api/auth/me', { cookie })).status, 200)

    const token = decodeURIComponent(cookie.slice(cookie.indexOf('=') + 1))
    const tokenHash = crypto.createHash('sha256').update(token).digest('hex')
    app.db.prepare('UPDATE sessions SET expires_at = ? WHERE token_hash = ?').run(new Date(Date.now() - 1000).toISOString(), tokenHash)

    assert.equal((await call(app.baseUrl, '/api/auth/me', { cookie })).status, 401)
    assert.equal((await call(app.baseUrl, '/api/admin/overview', { cookie })).status, 401)
    assert.equal((await call(app.baseUrl, '/api/admin/projects', { method: 'POST', body: PROJECT_PAYLOAD, headers: CSRF, cookie })).status, 401)
    assert.equal((app.db.prepare('SELECT COUNT(*) AS n FROM sessions WHERE token_hash = ?').get(tokenHash) as { n: number }).n, 0)

    // Le jeton de session n'est jamais stocké en clair.
    assert.equal((app.db.prepare('SELECT COUNT(*) AS n FROM sessions WHERE token_hash = ?').get(token) as { n: number }).n, 0)
  } finally {
    await app.close()
  }
})

test('connexion : nouvelle session à chaque login, anti-fixation, cookie httpOnly/SameSite/Secure', async () => {
  const app = await startApp()
  try {
    const first = await login(app.baseUrl)
    const second = await login(app.baseUrl, ADMIN_EMAIL, ADMIN_PASSWORD, { Cookie: first.cookie })
    assert.equal(second.result.status, 200)
    assert.notEqual(first.cookie, second.cookie)
    // L'ancienne session portée par le navigateur est invalidée à la connexion.
    assert.equal((await call(app.baseUrl, '/api/auth/me', { cookie: first.cookie })).status, 401)
    assert.equal((await call(app.baseUrl, '/api/auth/me', { cookie: second.cookie })).status, 200)

    const setCookie = second.result.headers.getSetCookie().join(';')
    assert.match(setCookie, /HttpOnly/)
    assert.match(setCookie, /SameSite=Lax/)
    assert.match(setCookie, /Path=\//)
    assert.match(setCookie, /Max-Age=\d+/)
    assert.doesNotMatch(setCookie, /; Secure/)

    // Derrière HTTPS (ou COOKIE_SECURE=true), le cookie porte l'attribut Secure.
    const previous = process.env.COOKIE_SECURE
    process.env.COOKIE_SECURE = 'true'
    try {
      const secureLogin = await login(app.baseUrl)
      assert.match(secureLogin.result.headers.getSetCookie().join(';'), /; Secure/)
    } finally {
      if (previous === undefined) delete process.env.COOKIE_SECURE
      else process.env.COOKIE_SECURE = previous
    }
  } finally {
    await app.close()
  }
})

/* ------------------------------------------------------------------ */
/* B. Exposition des données et en-têtes                               */
/* ------------------------------------------------------------------ */

test('réponses API : aucun secret, hash, jeton ou détail interne exposé', async () => {
  const app = await startApp({ csp: true })
  try {
    const { cookie, result: loginResult } = await login(app.baseUrl)
    const publicSite = await call(app.baseUrl, '/api/portfolio')
    const me = await call(app.baseUrl, '/api/auth/me', { cookie })
    const overview = await call(app.baseUrl, '/api/admin/overview', { cookie })
    const projects = await call(app.baseUrl, '/api/admin/projects', { cookie })
    const messages = await call(app.baseUrl, '/api/admin/messages', { cookie })
    const content = await call(app.baseUrl, '/api/admin/content', { cookie })

    const forbiddenKeys = ['password', 'password_hash', 'passwordhash', 'token', 'token_hash', 'tokenhash', 'secret', 'appsecret']
    for (const response of [loginResult, publicSite, me, overview, projects, messages, content]) {
      const keys = [...collectKeys(response.json)]
      for (const key of keys) {
        assert.ok(!forbiddenKeys.includes(key), `clé sensible exposée : ${key}`)
        assert.ok(!/password|secret|token_hash|session/.test(key), `clé sensible exposée : ${key}`)
      }
      assert.ok(!/scrypt\$|secret-de-test|password_hash/i.test(response.text))
    }
    assert.equal(loginResult.json.user.email, ADMIN_EMAIL)
    assert.ok(!loginResult.text.includes('afrodev_session'))

    // Erreurs génériques : ni pile d'appels, ni détail SQL / chemin interne.
    const badJson = await fetch(app.baseUrl + '/api/contact', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: '{"fullName": ',
    })
    const badJsonText = await badJson.text()
    assert.equal(badJson.status, 400)
    assert.ok(!/SyntaxError|at |node_modules|sqlite|server[\\/]/i.test(badJsonText))
    const notFound = await call(app.baseUrl, '/api/inexistant')
    assert.equal(notFound.status, 404)
    const badLogin = await call(app.baseUrl, '/api/auth/login', { method: 'POST', body: { email: 'pas-un-email', password: 'x' }, headers: CSRF })
    assert.equal(badLogin.status, 400)
    assert.ok(!/scrypt|sqlite|at /i.test(badLogin.text))
  } finally {
    await app.close()
  }
})

test('en-têtes de sécurité, absence de CORS et cache désactivé sur l’administration', async () => {
  const app = await startApp({ csp: true })
  try {
    const { cookie } = await login(app.baseUrl)
    const evil = { Origin: 'https://attaquant.example', 'Access-Control-Request-Method': 'POST', 'Access-Control-Request-Headers': 'x-requested-with,content-type' }

    const page = await call(app.baseUrl, '/api/portfolio', { headers: evil })
    assert.equal(page.headers.get('x-content-type-options'), 'nosniff')
    assert.equal(page.headers.get('x-frame-options'), 'DENY')
    assert.equal(page.headers.get('referrer-policy'), 'strict-origin-when-cross-origin')
    assert.match(page.headers.get('permissions-policy') ?? '', /camera=\(\)/)
    assert.match(page.headers.get('content-security-policy') ?? '', /default-src 'self'/)
    assert.match(page.headers.get('content-security-policy') ?? '', /frame-ancestors 'none'/)
    assert.equal(page.headers.get('x-powered-by'), null)
    assert.equal(page.headers.get('access-control-allow-origin'), null)
    assert.equal(page.headers.get('access-control-allow-credentials'), null)

    const preflight = await fetch(app.baseUrl + '/api/admin/projects', { method: 'OPTIONS', headers: evil })
    assert.equal(preflight.headers.get('access-control-allow-origin'), null)

    const adminGet = await call(app.baseUrl, '/api/admin/messages', { cookie, headers: { Origin: 'https://attaquant.example' } })
    assert.equal(adminGet.status, 200)
    assert.equal(adminGet.headers.get('access-control-allow-origin'), null)
    assert.equal(adminGet.headers.get('cache-control'), 'no-store')
    const authMe = await call(app.baseUrl, '/api/auth/me', { cookie })
    assert.equal(authMe.headers.get('cache-control'), 'no-store')
  } finally {
    await app.close()
  }
})

/* ------------------------------------------------------------------ */
/* C. Simulation contrôlée de force brute                              */
/* ------------------------------------------------------------------ */

test('force brute par compte : délai progressif, verrou temporaire 15 min, journalisation, pas de contournement par IP', async () => {
  let now = 1_800_000_000_000
  const sleeps: number[] = []
  const app = await startApp({
    trustProxy: true,
    loginProtection: { now: () => now, sleep: async (ms) => void sleeps.push(ms) },
  })
  try {
    // 5 échecs sur le compte admin depuis 5 IP différentes (rotation d'IP simulée).
    const statuses: number[] = []
    for (let attempt = 1; attempt <= 5; attempt += 1) {
      const response = await call(app.baseUrl, '/api/auth/login', {
        method: 'POST',
        body: { email: ADMIN_EMAIL, password: `mauvais-mot-de-passe-${attempt}` },
        headers: { ...CSRF, 'X-Forwarded-For': `10.0.0.${attempt}` },
      })
      statuses.push(response.status)
      assert.equal(response.json.error, 'E-mail ou mot de passe incorrect.')
      if (attempt < 5) assert.equal(response.headers.get('retry-after'), null)
    }
    assert.deepEqual(statuses, [401, 401, 401, 401, 401])
    assert.deepEqual(sleeps, [300, 600, 1200, 2400, 3000])
    const fifth = await call(app.baseUrl, '/api/auth/login', {
      method: 'POST',
      body: { email: ADMIN_EMAIL, password: 'mauvais-mot-de-passe-5' },
      headers: { ...CSRF, 'X-Forwarded-For': '10.0.0.6' },
    })
    assert.equal(fifth.status, 429)
    assert.equal(fifth.headers.get('retry-after'), '900')

    // 6e tentative avec le BON mot de passe, depuis une nouvelle IP : bloquée tant que le verrou temporaire court.
    const locked = await call(app.baseUrl, '/api/auth/login', {
      method: 'POST',
      body: { email: ADMIN_EMAIL, password: ADMIN_PASSWORD },
      headers: { ...CSRF, 'X-Forwarded-For': '10.0.0.99' },
    })
    assert.equal(locked.status, 429)
    assert.equal(locked.json.error, 'Trop de tentatives de connexion. Réessayez dans quelques minutes.')
    assert.ok(Number(locked.headers.get('retry-after')) > 0)
    assert.equal(sleeps.length, 5, 'aucune vérification de mot de passe tant que le compte est verrouillé')

    // Journalisation : aucun mot de passe ni détail sensible dans les événements.
    const events = app.db.prepare('SELECT email, ip, outcome, detail FROM auth_events ORDER BY id').all() as Json[]
    assert.deepEqual(
      events.map((event) => event.outcome),
      ['failure', 'failure', 'failure', 'failure', 'locked', 'blocked', 'blocked'],
    )
    assert.equal(events[4].detail, 'tentative=5')
    assert.equal(events[5].detail, 'raison=account')
    assert.ok(!JSON.stringify(events).includes('mauvais-mot-de-passe'))
    assert.ok(!JSON.stringify(events).includes(ADMIN_PASSWORD))

    // Le verrou n'est PAS définitif : après 15 minutes, la connexion légitime fonctionne à nouveau.
    now += 15 * 60 * 1000 + 1
    const recovered = await login(app.baseUrl, ADMIN_EMAIL, ADMIN_PASSWORD, { 'X-Forwarded-For': '10.0.0.100' })
    assert.equal(recovered.result.status, 200)
    // Le succès réinitialise les compteurs du compte.
    const typo = await call(app.baseUrl, '/api/auth/login', {
      method: 'POST',
      body: { email: ADMIN_EMAIL, password: 'nouvelle-erreur' },
      headers: { ...CSRF, 'X-Forwarded-For': '10.0.0.100' },
    })
    assert.equal(typo.status, 401)
    assert.equal(sleeps.at(-1), 300, 'le délai progressif repart du premier palier après un succès')
  } finally {
    await app.close()
  }
})

test('force brute par IP : 20 échecs bloquent l’IP 15 minutes, même avec de bons identifiants ensuite', async () => {
  let now = 1_800_000_000_000
  const sleeps: number[] = []
  const app = await startApp({ loginProtection: { now: () => now, sleep: async (ms) => void sleeps.push(ms) } })
  try {
    // Comptes inexistants variés pour ne déclencher que la limite par IP (5 échecs par compte max).
    for (let index = 0; index < 20; index += 1) {
      const response = await call(app.baseUrl, '/api/auth/login', {
        method: 'POST',
        body: { email: `inconnu-${Math.floor(index / 5)}@test.local`, password: 'tentative-au-hasard' },
        headers: CSRF,
      })
      assert.equal(response.status, 401)
    }
    const blocked = await call(app.baseUrl, '/api/auth/login', {
      method: 'POST',
      body: { email: ADMIN_EMAIL, password: ADMIN_PASSWORD },
      headers: CSRF,
    })
    assert.equal(blocked.status, 429)
    assert.equal(blocked.headers.get('retry-after'), '900')
    const events = app.db.prepare("SELECT outcome, detail FROM auth_events WHERE outcome = 'blocked'").all() as Json[]
    assert.equal(events.length, 1)
    assert.equal(events[0].detail, 'raison=ip')

    // Après la fenêtre de 15 minutes, l'IP peut à nouveau se connecter.
    now += 15 * 60 * 1000 + 1
    const allowed = await login(app.baseUrl)
    assert.equal(allowed.result.status, 200)
  } finally {
    await app.close()
  }
})

test('énumération : e-mail inconnu et mot de passe incorrect donnent une réponse identique', async () => {
  const app = await startApp({ loginProtection: { sleep: async () => {} } })
  try {
    const unknown = await call(app.baseUrl, '/api/auth/login', {
      method: 'POST',
      body: { email: 'personne@test.local', password: 'mot-de-passe-quelconque' },
      headers: CSRF,
    })
    const wrongPassword = await call(app.baseUrl, '/api/auth/login', {
      method: 'POST',
      body: { email: ADMIN_EMAIL, password: 'mot-de-passe-quelconque' },
      headers: CSRF,
    })
    assert.equal(unknown.status, wrongPassword.status)
    assert.equal(unknown.status, 401)
    assert.equal(unknown.json.error, wrongPassword.json.error)
    assert.deepEqual(Object.keys(unknown.json), Object.keys(wrongPassword.json))
    assert.equal(unknown.headers.get('retry-after'), null)
    assert.equal(wrongPassword.headers.get('retry-after'), null)
  } finally {
    await app.close()
  }
})

/* ------------------------------------------------------------------ */
/* D. Unité : garde de connexion                                       */
/* ------------------------------------------------------------------ */

test('garde de connexion : le verrou de compte expire, les échecs hors fenêtre sont oubliés', async () => {
  let now = 1_000_000
  const guard = createLoginGuard({ now: () => now, sleep: async () => {} })
  for (let index = 0; index < 5; index += 1) await guard.recordFailure('a@test.local', '10.1.1.1')
  assert.equal(guard.check('a@test.local', '10.2.2.2').allowed, false)
  assert.equal(guard.check('b@test.local', '10.3.3.3').allowed, true)

  now += 15 * 60 * 1000 + 1
  assert.equal(guard.check('a@test.local', '10.2.2.2').allowed, true)
  // Un échec isolé plus tard ne cumule pas avec les échecs oubliés.
  await guard.recordFailure('a@test.local', '10.2.2.2')
  assert.equal(guard.check('a@test.local', '10.2.2.2').allowed, true)
})
