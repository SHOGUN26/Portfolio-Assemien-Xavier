import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { after, before, test } from 'node:test'
import type { AddressInfo } from 'node:net'
import type { Server } from 'node:http'
import { createApp } from './app.ts'
import { initDatabase, type SeedOptions } from './seed.ts'
import type { DB } from './db.ts'

const ADMIN_EMAIL = 'admin@test.local'
const ADMIN_PASSWORD = 'mot-de-passe-initial-123'
const ADMIN_HEADERS = { 'X-Requested-With': 'afrodev-admin' }

let db: DB
let server: Server
let baseUrl: string
let uploadsDir: string
let adminCookie = ''

type Json = Record<string, any>

async function call(
  urlPath: string,
  options: { method?: string; body?: unknown; headers?: Record<string, string>; cookie?: string } = {},
): Promise<{ status: number; json: Json; headers: Headers }> {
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
  return { status: response.status, json, headers: response.headers }
}

async function formToken(): Promise<string> {
  const response = await call('/api/contact/token')
  assert.equal(response.status, 200)
  return response.json.token as string
}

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

before(async () => {
  uploadsDir = fs.mkdtempSync(path.join(os.tmpdir(), 'afrodev-uploads-'))
  const seed: SeedOptions = { adminEmail: ADMIN_EMAIL, adminPassword: ADMIN_PASSWORD }
  db = initDatabase(':memory:', seed)
  const app = createApp({ db, uploadsDir, appSecret: 'secret-de-test', formMinDelayMs: 0 })
  await new Promise<void>((resolve) => {
    server = app.listen(0, '127.0.0.1', () => resolve())
  })
  baseUrl = `http://127.0.0.1:${(server.address() as AddressInfo).port}`
})

after(async () => {
  await new Promise<void>((resolve) => server.close(() => resolve()))
  db.close()
  fs.rmSync(uploadsDir, { recursive: true, force: true })
})

test('portfolio public : contenu réel, projets et aucun secret', async () => {
  const { status, json } = await call('/api/portfolio')
  assert.equal(status, 200)
  assert.equal(json.profile.alias, 'AFRO DEV')
  assert.equal(json.profile.fullName, 'ASSEMIEN XAVIER AIMÉ RUFIN')
  assert.doesNotMatch(JSON.stringify(json), /Emerufin|Xavier Assemien|Assemien Xavier(?! Aimé Rufin)/i)
  assert.equal(json.projects.length, 10)
  assert.ok(json.projects.filter((project: Json) => project.featured).length >= 3)
  assert.ok(json.skills.groups.length >= 3)
  assert.ok(!JSON.stringify(json).toLowerCase().includes('password'))
})

test('contact : validation, anti-spam et persistance', async () => {
  const invalid = await call('/api/contact', {
    method: 'POST',
    body: contactPayload(await formToken(), { email: 'pas-un-email', message: 'court' }),
  })
  assert.equal(invalid.status, 400)
  assert.ok(invalid.json.fields.email)
  assert.ok(invalid.json.fields.message)

  const forged = await call('/api/contact', { method: 'POST', body: contactPayload('1234567890.deadbeef') })
  assert.equal(forged.status, 400)

  const token = await formToken()
  const valid = await call('/api/contact', { method: 'POST', body: contactPayload(token) })
  assert.equal(valid.status, 201)
  assert.equal(valid.json.ok, true)

  const replay = await call('/api/contact', { method: 'POST', body: contactPayload(token) })
  assert.equal(replay.status, 400)

  const honeypot = await call('/api/contact', {
    method: 'POST',
    body: contactPayload(await formToken(), { website: 'https://spam.example' }),
  })
  assert.equal(honeypot.status, 201)

  const stored = db.prepare('SELECT full_name, status, is_read, request_type FROM messages').all() as Json[]
  assert.equal(stored.length, 1)
  assert.equal(stored[0].full_name, 'Awa Koné')
  assert.equal(stored[0].status, 'nouveau')
  assert.equal(stored[0].is_read, 0)

  // 6e envoi depuis la même IP sur la fenêtre : rejeté par le limiteur de débit.
  const limited = await call('/api/contact', { method: 'POST', body: contactPayload(await formToken()) })
  assert.equal(limited.status, 429)
})

test('authentification : routes admin protégées et session httpOnly', async () => {
  const anonymous = await call('/api/admin/overview')
  assert.equal(anonymous.status, 401)

  const noCsrf = await call('/api/auth/login', { method: 'POST', body: { email: ADMIN_EMAIL, password: ADMIN_PASSWORD } })
  assert.equal(noCsrf.status, 403)

  const wrong = await call('/api/auth/login', {
    method: 'POST',
    body: { email: ADMIN_EMAIL, password: 'mauvais-mot-de-passe' },
    headers: ADMIN_HEADERS,
  })
  assert.equal(wrong.status, 401)

  const login = await call('/api/auth/login', { method: 'POST', body: { email: ADMIN_EMAIL, password: ADMIN_PASSWORD }, headers: ADMIN_HEADERS })
  assert.equal(login.status, 200)
  const setCookie = login.headers.getSetCookie().join(';')
  assert.match(setCookie, /afrodev_session=/)
  assert.match(setCookie, /HttpOnly/)
  assert.match(setCookie, /SameSite=Lax/)
  adminCookie = setCookie.split(';')[0]

  const me = await call('/api/auth/me', { cookie: adminCookie })
  assert.equal(me.status, 200)
  assert.equal(me.json.user.email, ADMIN_EMAIL)

  const overview = await call('/api/admin/overview', { cookie: adminCookie })
  assert.equal(overview.status, 200)
  assert.equal(overview.json.projectsCount, 10)
  assert.equal(overview.json.messagesCount, 1)
  assert.equal(overview.json.newMessagesCount, 1)
  assert.equal(overview.json.unreadCount, 1)
})

test('projets : CSRF, création, slug unique, modification, suppression', async () => {
  const payload = {
    title: 'Mon nouveau projet',
    slug: '',
    category: 'Application web',
    shortDescription: 'Un projet de test ajouté depuis le dashboard.',
    description: 'Description complète.',
    context: 'Contexte.',
    features: ['Fonctionnalité A'],
    technologies: ['React', 'TypeScript'],
    coverImage: '/images/projects/folow.svg',
    gallery: [],
    demoUrl: 'https://example.com',
    githubUrl: '',
    status: 'en-developpement',
    projectDate: '2026-12',
    featured: false,
    sortOrder: 20,
  }

  const withoutHeader = await call('/api/admin/projects', { method: 'POST', body: payload, cookie: adminCookie })
  assert.equal(withoutHeader.status, 403)

  const invalid = await call('/api/admin/projects', {
    method: 'POST',
    body: { ...payload, title: '', demoUrl: 'javascript:alert(1)' },
    headers: ADMIN_HEADERS,
    cookie: adminCookie,
  })
  assert.equal(invalid.status, 400)
  assert.ok(invalid.json.fields.title)
  assert.ok(invalid.json.fields.demoUrl)

  const created = await call('/api/admin/projects', { method: 'POST', body: payload, headers: ADMIN_HEADERS, cookie: adminCookie })
  assert.equal(created.status, 201)
  assert.equal(created.json.project.slug, 'mon-nouveau-projet')
  const id = created.json.project.id as number

  const duplicate = await call('/api/admin/projects', { method: 'POST', body: payload, headers: ADMIN_HEADERS, cookie: adminCookie })
  assert.equal(duplicate.status, 201)
  assert.equal(duplicate.json.project.slug, 'mon-nouveau-projet-2')

  const updated = await call(`/api/admin/projects/${id}`, {
    method: 'PUT',
    body: { ...payload, title: 'Projet modifié', slug: 'projet-modifie', featured: true },
    headers: ADMIN_HEADERS,
    cookie: adminCookie,
  })
  assert.equal(updated.status, 200)
  assert.equal(updated.json.project.title, 'Projet modifié')
  assert.equal(updated.json.project.featured, true)

  const publicList = await call('/api/portfolio')
  assert.equal(publicList.json.projects.length, 12)

  const removed = await call(`/api/admin/projects/${id}`, { method: 'DELETE', headers: ADMIN_HEADERS, cookie: adminCookie })
  assert.equal(removed.status, 204)
  const missing = await call(`/api/admin/projects/${id}`, { method: 'DELETE', headers: ADMIN_HEADERS, cookie: adminCookie })
  assert.equal(missing.status, 404)

  await call(`/api/admin/projects/${duplicate.json.project.id}`, { method: 'DELETE', headers: ADMIN_HEADERS, cookie: adminCookie })
})

test('messages : lecture, filtres, statut, suppression', async () => {
  const list = await call('/api/admin/messages', { cookie: adminCookie })
  assert.equal(list.status, 200)
  assert.equal(list.json.messages.length, 1)
  const id = list.json.messages[0].id as number

  const invalid = await call(`/api/admin/messages/${id}`, { method: 'PATCH', body: { status: 'inconnu' }, headers: ADMIN_HEADERS, cookie: adminCookie })
  assert.equal(invalid.status, 400)

  const patched = await call(`/api/admin/messages/${id}`, {
    method: 'PATCH',
    body: { isRead: true, status: 'en-cours' },
    headers: ADMIN_HEADERS,
    cookie: adminCookie,
  })
  assert.equal(patched.status, 200)
  assert.equal(patched.json.message.isRead, true)
  assert.equal(patched.json.message.status, 'en-cours')

  const filtered = await call('/api/admin/messages?status=en-cours&read=read&q=awa', { cookie: adminCookie })
  assert.equal(filtered.json.messages.length, 1)
  const empty = await call('/api/admin/messages?status=archive', { cookie: adminCookie })
  assert.equal(empty.json.messages.length, 0)

  const removed = await call(`/api/admin/messages/${id}`, { method: 'DELETE', headers: ADMIN_HEADERS, cookie: adminCookie })
  assert.equal(removed.status, 204)
  const after = await call('/api/admin/messages', { cookie: adminCookie })
  assert.equal(after.json.messages.length, 0)
})

test('contenu : validation et mise à jour reflétée côté public', async () => {
  const content = await call('/api/admin/content', { cookie: adminCookie })
  assert.equal(content.status, 200)
  const profile = content.json.profile as Json

  const invalid = await call('/api/admin/content/profile', {
    method: 'PUT',
    body: { ...profile, tagline: 'court' },
    headers: ADMIN_HEADERS,
    cookie: adminCookie,
  })
  assert.equal(invalid.status, 400)
  assert.ok(invalid.json.fields.tagline)

  const updated = await call('/api/admin/content/profile', {
    method: 'PUT',
    body: { ...profile, tagline: 'Une phrase de présentation mise à jour depuis le dashboard.' },
    headers: ADMIN_HEADERS,
    cookie: adminCookie,
  })
  assert.equal(updated.status, 200)

  const publicSite = await call('/api/portfolio')
  assert.equal(publicSite.json.profile.tagline, 'Une phrase de présentation mise à jour depuis le dashboard.')

  const unknown = await call('/api/admin/content/inconnu', { method: 'PUT', body: {}, headers: ADMIN_HEADERS, cookie: adminCookie })
  assert.equal(unknown.status, 404)
})

test('uploads : magic bytes, taille et service statique', async () => {
  const pngBase64 = 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII='

  const noHeader = new FormData()
  noHeader.append('image', new Blob([Buffer.from(pngBase64, 'base64')], { type: 'image/png' }), 'pixel.png')
  const forbidden = await call('/api/admin/uploads', { method: 'POST', body: noHeader, cookie: adminCookie })
  assert.equal(forbidden.status, 403)

  const fake = new FormData()
  fake.append('image', new Blob(['<svg onload=alert(1)>'], { type: 'image/png' }), 'faux.png')
  const rejected = await call('/api/admin/uploads', { method: 'POST', body: fake, headers: ADMIN_HEADERS, cookie: adminCookie })
  assert.equal(rejected.status, 400)

  const valid = new FormData()
  valid.append('image', new Blob([Buffer.from(pngBase64, 'base64')], { type: 'image/png' }), 'pixel.png')
  const uploaded = await call('/api/admin/uploads', { method: 'POST', body: valid, headers: ADMIN_HEADERS, cookie: adminCookie })
  assert.equal(uploaded.status, 201)
  assert.match(uploaded.json.url, /^\/uploads\/[a-f0-9-]+\.png$/)

  const served = await fetch(baseUrl + uploaded.json.url)
  assert.equal(served.status, 200)
  assert.equal(served.headers.get('x-content-type-options'), 'nosniff')

  const missing = await call('/uploads/inexistant.png')
  assert.equal(missing.status, 404)
})

test('mot de passe : changement, invalidation des sessions, déconnexion', async () => {
  const wrong = await call('/api/auth/password', {
    method: 'POST',
    body: { currentPassword: 'incorrect', newPassword: 'nouveau-mot-de-passe-solide' },
    headers: ADMIN_HEADERS,
    cookie: adminCookie,
  })
  assert.equal(wrong.status, 400)
  assert.ok(wrong.json.fields.currentPassword)

  const changed = await call('/api/auth/password', {
    method: 'POST',
    body: { currentPassword: ADMIN_PASSWORD, newPassword: 'nouveau-mot-de-passe-solide' },
    headers: ADMIN_HEADERS,
    cookie: adminCookie,
  })
  assert.equal(changed.status, 200)

  const staleSession = await call('/api/auth/me', { cookie: adminCookie })
  assert.equal(staleSession.status, 401)

  const oldLogin = await call('/api/auth/login', { method: 'POST', body: { email: ADMIN_EMAIL, password: ADMIN_PASSWORD }, headers: ADMIN_HEADERS })
  assert.equal(oldLogin.status, 401)

  const newLogin = await call('/api/auth/login', {
    method: 'POST',
    body: { email: ADMIN_EMAIL, password: 'nouveau-mot-de-passe-solide' },
    headers: ADMIN_HEADERS,
  })
  assert.equal(newLogin.status, 200)
  adminCookie = newLogin.headers.getSetCookie().join(';').split(';')[0]

  const logoutWithoutHeader = await call('/api/auth/logout', { method: 'POST', cookie: adminCookie })
  assert.equal(logoutWithoutHeader.status, 403)

  const logout = await call('/api/auth/logout', { method: 'POST', headers: ADMIN_HEADERS, cookie: adminCookie })
  assert.equal(logout.status, 200)
  const afterLogout = await call('/api/auth/me', { cookie: adminCookie })
  assert.equal(afterLogout.status, 401)
})
