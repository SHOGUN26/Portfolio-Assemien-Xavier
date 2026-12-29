import crypto from 'node:crypto'
import fs from 'node:fs'
import path from 'node:path'
import express, { type NextFunction, type Request, type Response } from 'express'
import multer from 'multer'
import type { ZodType } from 'zod'
import {
  CONTENT_KEYS,
  contactSchema,
  contentSchemas,
  fieldErrors,
  loginSchema,
  messagePatchSchema,
  passwordChangeSchema,
  projectInputSchema,
  slugify,
  type ContentKey,
  type Message,
  type SiteContent,
} from '../shared/schemas.ts'
import { MESSAGE_STATUSES, REQUEST_TYPES } from '../shared/constants.ts'
import {
  attachUser,
  clearSessionCookie,
  createSession,
  deleteSession,
  DUMMY_HASH,
  hashPassword,
  hashToken,
  readCookie,
  requireAuth,
  requireCsrfHeader,
  sessionCookie,
  SESSION_COOKIE,
  verifyPassword,
  type SessionUser,
} from './auth.ts'
import { readContent, writeContent, type DB } from './db.ts'
import { DEFAULT_CONTENT } from './defaults.ts'
import { createLoginGuard, type LoginGuardOptions } from './loginGuard.ts'
import { createRealtimeHub, type RealtimeHub } from './realtime.ts'
import {
  deleteProject,
  getProjectById,
  insertProject,
  listProjects,
  uniqueSlug,
  updateProject,
} from './projects.ts'

export type AppOptions = {
  db: DB
  uploadsDir: string
  appSecret: string
  formMinDelayMs?: number
  trustProxy?: boolean
  csp?: boolean
  /** Surcharges de la protection contre les tentatives de connexion (tests, réglages). */
  loginProtection?: Partial<LoginGuardOptions>
  /** Intervalle du battement de cœur SSE (tests, réglages). */
  realtimeHeartbeatMs?: number
}

type AuthEventOutcome = 'success' | 'failure' | 'locked' | 'blocked'
const AUTH_EVENT_RETENTION_MS = 30 * 24 * 60 * 60 * 1000

type MessageRow = {
  id: number
  full_name: string
  email: string
  subject: string
  request_type: string
  message: string
  budget: string
  deadline: string
  status: string
  is_read: number
  created_at: string
}

type UserRow = { id: number; email: string; password_hash: string }

const FORM_TOKEN_MAX_AGE_MS = 2 * 60 * 60 * 1000
const MAX_UPLOAD_BYTES = 5 * 1024 * 1024

function rowToMessage(row: MessageRow): Message {
  return {
    id: row.id,
    fullName: row.full_name,
    email: row.email,
    subject: row.subject,
    requestType: row.request_type,
    message: row.message,
    budget: row.budget,
    deadline: row.deadline,
    status: row.status,
    isRead: row.is_read === 1,
    createdAt: row.created_at,
  }
}

function signFormTimestamp(ts: string, secret: string): string {
  return crypto.createHmac('sha256', secret).update(`contact:${ts}`).digest('hex')
}

/** Limiteur de débit en mémoire (fenêtre glissante). Suffisant pour un portfolio mono-instance. */
function rateLimit(name: string, windowMs: number, max: number, message: string) {
  const hits = new Map<string, number[]>()
  return (req: Request, res: Response, next: NextFunction) => {
    const now = Date.now()
    const key = `${name}:${req.ip ?? 'inconnu'}`
    const recent = (hits.get(key) ?? []).filter((time) => now - time < windowMs)
    if (recent.length >= max) {
      const retryAfter = Math.max(1, Math.ceil((windowMs - (now - recent[0])) / 1000))
      res.setHeader('Retry-After', String(retryAfter))
      res.status(429).json({ error: message })
      return
    }
    recent.push(now)
    hits.set(key, recent)
    if (hits.size > 2000) {
      for (const [entry, times] of hits) {
        if (!times.some((time) => now - time < windowMs)) hits.delete(entry)
      }
    }
    next()
  }
}

function detectImage(buffer: Buffer): { ext: string } | null {
  if (buffer.length < 12) return null
  if (buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) return { ext: '.jpg' }
  const png = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])
  if (buffer.subarray(0, 8).equals(png)) return { ext: '.png' }
  if (buffer.subarray(0, 4).toString('ascii') === 'RIFF' && buffer.subarray(8, 12).toString('ascii') === 'WEBP') {
    return { ext: '.webp' }
  }
  const gif = buffer.subarray(0, 6).toString('ascii')
  if (gif === 'GIF87a' || gif === 'GIF89a') return { ext: '.gif' }
  if (buffer.subarray(4, 8).toString('ascii') === 'ftyp') {
    const brand = buffer.subarray(8, 12).toString('ascii')
    if (brand === 'avif' || brand === 'avis') return { ext: '.avif' }
  }
  return null
}

function parseWith<T>(schema: ZodType<T>, data: unknown, res: Response): T | null {
  const result = schema.safeParse(data)
  if (result.success) return result.data
  res.status(400).json({ error: 'Certains champs sont invalides.', fields: fieldErrors(result.error) })
  return null
}

export function createApp(options: AppOptions): express.Express {
  const { db, uploadsDir, appSecret } = options
  const formMinDelayMs = options.formMinDelayMs ?? 2500
  fs.mkdirSync(uploadsDir, { recursive: true })

  const app = express()
  app.disable('x-powered-by')
  if (options.trustProxy) app.set('trust proxy', 1)

  app.use((req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff')
    res.setHeader('X-Frame-Options', 'DENY')
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin')
    res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()')
    res.setHeader('Cross-Origin-Opener-Policy', 'same-origin')
    if (options.csp) {
      res.setHeader(
        'Content-Security-Policy',
        // font-src data: : une police de repli de @fontsource est intégrée en base64 dans le CSS compilé.
        "default-src 'self'; base-uri 'self'; form-action 'self'; frame-ancestors 'none'; img-src 'self' data: https:; style-src 'self' 'unsafe-inline'; script-src 'self'; font-src 'self' data:; connect-src 'self'",
      )
    }
    if (options.csp && req.secure) res.setHeader('Strict-Transport-Security', 'max-age=31536000; includeSubDomains')
    next()
  })

  // Les réponses d'administration et d'authentification ne doivent jamais être mises en cache.
  app.use(['/api/admin', '/api/auth'], (_req, res, next) => {
    res.setHeader('Cache-Control', 'no-store')
    next()
  })

  app.use(express.json({ limit: '300kb' }))
  app.use(attachUser(db))

  // Fichiers envoyés depuis l'administration (images raster uniquement).
  app.use(
    '/uploads',
    express.static(uploadsDir, {
      index: false,
      dotfiles: 'deny',
      setHeaders: (res) => {
        res.setHeader('X-Content-Type-Options', 'nosniff')
        res.setHeader('Cache-Control', 'public, max-age=604800')
      },
    }),
    (_req, res) => {
      res.status(404).json({ error: 'Fichier introuvable.' })
    },
  )

  // Cookie de session httpOnly : le jeton n'est jamais exposé au JavaScript du front.
  const userFrom = (res: Response): SessionUser | null => (res.locals.user as SessionUser | null) ?? null

  // Temps réel (SSE) : poussé après chaque écriture réelle en base, la base restant la source de vérité.
  const realtime: RealtimeHub = createRealtimeHub(db, { heartbeatMs: options.realtimeHeartbeatMs })
  app.locals.realtime = realtime
  const unreadCount = () =>
    (db.prepare('SELECT COUNT(*) AS n FROM messages WHERE is_read = 0').get() as { n: number }).n

  /* ----------------------------- Public ----------------------------- */

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true })
  })

  app.get('/api/portfolio', (_req, res) => {
    const content = {} as SiteContent
    for (const key of CONTENT_KEYS) content[key] = (readContent(db, key) ?? DEFAULT_CONTENT[key]) as never
    res.setHeader('Cache-Control', 'no-store')
    res.json({ ...content, projects: listProjects(db) })
  })

  app.get('/api/contact/token', (_req, res) => {
    const ts = String(Date.now())
    res.setHeader('Cache-Control', 'no-store')
    res.json({ token: `${ts}.${signFormTimestamp(ts, appSecret)}` })
  })

  const usedFormTokens = new Map<string, number>()
  const contactLimiter = rateLimit(
    'contact',
    10 * 60 * 1000,
    5,
    'Trop de demandes envoyées depuis cette adresse. Réessayez dans quelques minutes ou écrivez directement par e-mail.',
  )

  app.post('/api/contact', contactLimiter, (req, res) => {
    const data = parseWith(contactSchema, req.body, res)
    if (!data) return

    // Pot de miel : un robot remplit ce champ invisible, on simule un succès sans rien enregistrer.
    if (typeof data.website === 'string' && data.website.trim() !== '') {
      res.status(201).json({ ok: true, message: 'Votre demande a bien été envoyée.' })
      return
    }

    const [ts, signature] = data.token.split('.')
    const now = Date.now()
    const expected = ts ? signFormTimestamp(ts, appSecret) : ''
    const validSignature =
      Boolean(signature) &&
      signature.length === expected.length &&
      crypto.timingSafeEqual(Buffer.from(signature), Buffer.from(expected))
    const age = ts ? now - Number(ts) : -1
    const alreadyUsed = usedFormTokens.has(data.token)
    if (!validSignature || !/^\d+$/.test(ts) || age < formMinDelayMs || age > FORM_TOKEN_MAX_AGE_MS || alreadyUsed) {
      res.status(400).json({
        error: 'Votre session de formulaire a expiré. Rechargez la page puis réessayez.',
      })
      return
    }
    if (usedFormTokens.size > 5000) {
      for (const [token, usedAt] of usedFormTokens) {
        if (now - usedAt > FORM_TOKEN_MAX_AGE_MS) usedFormTokens.delete(token)
      }
    }
    usedFormTokens.set(data.token, now)

    const inserted = db
      .prepare(
        `INSERT INTO messages (full_name, email, subject, request_type, message, budget, deadline, status, is_read, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, 'nouveau', 0, ?)`,
      )
      .run(data.fullName, data.email, data.subject, data.requestType, data.message, data.budget, data.deadline, new Date().toISOString())
    const created = db.prepare('SELECT * FROM messages WHERE id = ?').get(Number(inserted.lastInsertRowid)) as MessageRow
    realtime.broadcast({ type: 'message.created', message: rowToMessage(created), unreadCount: unreadCount() })

    res.status(201).json({ ok: true, message: 'Votre demande a bien été envoyée.' })
  })

  /* ------------------------------ Auth ------------------------------ */

  const loginGuard = createLoginGuard(options.loginProtection)

  /** Journalise chaque tentative de connexion (succès, échec, verrouillage, blocage) sans jamais enregistrer le mot de passe. */
  function logAuthEvent(email: string, ip: string, outcome: AuthEventOutcome, detail = '') {
    const now = new Date()
    try {
      if (outcome !== 'success') {
        db.prepare('DELETE FROM auth_events WHERE created_at < ?').run(new Date(now.getTime() - AUTH_EVENT_RETENTION_MS).toISOString())
      }
      db.prepare('INSERT INTO auth_events (email, ip, outcome, detail, created_at) VALUES (?, ?, ?, ?, ?)').run(
        email,
        ip,
        outcome,
        detail,
        now.toISOString(),
      )
    } catch {
      // La journalisation ne doit jamais empêcher une connexion légitime.
    }
    if (outcome !== 'success') console.warn(`[auth] ${outcome} ${email} depuis ${ip}${detail ? ` (${detail})` : ''}`)
  }

  app.post('/api/auth/login', requireCsrfHeader, async (req, res) => {
    const data = parseWith(loginSchema, req.body, res)
    if (!data) return
    const ip = req.ip ?? 'inconnu'
    const verdict = loginGuard.check(data.email, ip)
    if (!verdict.allowed) {
      logAuthEvent(data.email, ip, 'blocked', `raison=${verdict.reason}`)
      res.setHeader('Retry-After', String(verdict.retryAfterSeconds))
      res.status(429).json({ error: 'Trop de tentatives de connexion. Réessayez dans quelques minutes.' })
      return
    }

    const user = db.prepare('SELECT id, email, password_hash FROM users WHERE email = ?').get(data.email) as UserRow | undefined
    const valid = verifyPassword(data.password, user?.password_hash ?? DUMMY_HASH)
    if (!user || !valid) {
      const failure = await loginGuard.recordFailure(data.email, ip)
      logAuthEvent(data.email, ip, failure.locked ? 'locked' : 'failure', `tentative=${failure.attempts}`)
      if (failure.locked) {
        const locked = loginGuard.check(data.email, ip)
        if (!locked.allowed) res.setHeader('Retry-After', String(locked.retryAfterSeconds))
      }
      res.status(401).json({ error: 'E-mail ou mot de passe incorrect.' })
      return
    }

    loginGuard.recordSuccess(data.email, ip)
    // Anti-fixation de session : toute session préexistante portée par le navigateur est invalidée avant d'en créer une neuve.
    const previousToken = readCookie(req, SESSION_COOKIE)
    deleteSession(db, previousToken)
    if (previousToken) realtime.revokeToken(hashToken(previousToken))
    const { token, maxAgeMs } = createSession(db, user.id)
    res.setHeader('Set-Cookie', sessionCookie(token, maxAgeMs, req.secure || process.env.COOKIE_SECURE === 'true'))
    logAuthEvent(data.email, ip, 'success')
    res.json({ user: { id: user.id, email: user.email } })
  })

  app.get('/api/auth/me', (_req, res) => {
    const user = userFrom(res)
    if (!user) {
      res.status(401).json({ error: 'Non authentifié.' })
      return
    }
    res.json({ user })
  })

  app.post('/api/auth/logout', requireCsrfHeader, (req, res) => {
    const token = readCookie(req, SESSION_COOKIE)
    deleteSession(db, token)
    if (token) realtime.revokeToken(hashToken(token))
    res.setHeader('Set-Cookie', clearSessionCookie(req.secure || process.env.COOKIE_SECURE === 'true'))
    res.json({ ok: true })
  })

  const passwordLimiter = rateLimit('password', 15 * 60 * 1000, 10, 'Trop de tentatives. Réessayez dans quelques minutes.')

  app.post('/api/auth/password', requireCsrfHeader, requireAuth, passwordLimiter, (req, res) => {
    const data = parseWith(passwordChangeSchema, req.body, res)
    if (!data) return
    const user = userFrom(res)!
    const row = db.prepare('SELECT password_hash FROM users WHERE id = ?').get(user.id) as { password_hash: string } | undefined
    if (!row || !verifyPassword(data.currentPassword, row.password_hash)) {
      res.status(400).json({ error: 'Mot de passe actuel incorrect.', fields: { currentPassword: 'Mot de passe actuel incorrect.' } })
      return
    }
    db.prepare('UPDATE users SET password_hash = ? WHERE id = ?').run(hashPassword(data.newPassword), user.id)
    db.prepare('DELETE FROM sessions WHERE user_id = ?').run(user.id)
    realtime.revokeUser(user.id)
    res.setHeader('Set-Cookie', clearSessionCookie(req.secure || process.env.COOKIE_SECURE === 'true'))
    res.json({ ok: true })
  })

  /* ------------------------------ Admin ----------------------------- */

  const admin = express.Router()
  admin.use(requireAuth, requireCsrfHeader)

  // Flux SSE réservé au dashboard : la session est vérifiée à l'ouverture puis à chaque battement de cœur.
  admin.get('/events', (req, res) => {
    const token = readCookie(req, SESSION_COOKIE)
    if (!token) {
      res.status(401).json({ error: 'Authentification requise.' })
      return
    }
    realtime.subscribe(req, res, token)
  })

  admin.get('/overview', (_req, res) => {
    const projects = listProjects(db)
    const messages = db.prepare('SELECT * FROM messages ORDER BY created_at DESC, id DESC').all() as MessageRow[]
    const statusCounts: Record<string, number> = {}
    for (const status of MESSAGE_STATUSES) statusCounts[status.value] = 0
    for (const message of messages) statusCounts[message.status] = (statusCounts[message.status] ?? 0) + 1
    const categoryCounts = new Map<string, number>()
    for (const project of projects) categoryCounts.set(project.category, (categoryCounts.get(project.category) ?? 0) + 1)

    res.json({
      projectsCount: projects.length,
      featuredCount: projects.filter((project) => project.featured).length,
      messagesCount: messages.length,
      newMessagesCount: messages.filter((message) => message.status === 'nouveau').length,
      unreadCount: messages.filter((message) => message.is_read === 0).length,
      statusCounts,
      categories: [...categoryCounts.entries()].map(([category, count]) => ({ category, count })).sort((a, b) => b.count - a.count),
      recentMessages: messages.slice(0, 5).map(rowToMessage),
    })
  })

  admin.get('/projects', (_req, res) => {
    res.json({ projects: listProjects(db) })
  })

  admin.post('/projects', (req, res) => {
    const data = parseWith(projectInputSchema, req.body, res)
    if (!data) return
    const slug = uniqueSlug(db, data.slug || slugify(data.title))
    res.status(201).json({ project: insertProject(db, data, slug) })
  })

  admin.put('/projects/:id', (req, res) => {
    const id = Number(req.params.id)
    if (!Number.isInteger(id) || id <= 0) {
      res.status(400).json({ error: 'Identifiant de projet invalide.' })
      return
    }
    if (!getProjectById(db, id)) {
      res.status(404).json({ error: 'Projet introuvable.' })
      return
    }
    const data = parseWith(projectInputSchema, req.body, res)
    if (!data) return
    const slug = uniqueSlug(db, data.slug || slugify(data.title), id)
    res.json({ project: updateProject(db, id, data, slug) })
  })

  admin.delete('/projects/:id', (req, res) => {
    const id = Number(req.params.id)
    if (!Number.isInteger(id) || id <= 0 || !deleteProject(db, id)) {
      res.status(404).json({ error: 'Projet introuvable.' })
      return
    }
    res.status(204).end()
  })

  admin.get('/messages', (req, res) => {
    const where: string[] = []
    const params: string[] = []
    const { status, type, read, q } = req.query
    if (typeof status === 'string' && MESSAGE_STATUSES.some((item) => item.value === status)) {
      where.push('status = ?')
      params.push(status)
    }
    if (typeof type === 'string' && REQUEST_TYPES.some((item) => item.value === type)) {
      where.push('request_type = ?')
      params.push(type)
    }
    if (read === 'read') where.push('is_read = 1')
    if (read === 'unread') where.push('is_read = 0')
    if (typeof q === 'string' && q.trim() !== '') {
      where.push("instr(lower(full_name || ' ' || email || ' ' || subject || ' ' || message), lower(?)) > 0")
      params.push(q.trim().slice(0, 100))
    }
    const sql = `SELECT * FROM messages ${where.length ? `WHERE ${where.join(' AND ')}` : ''} ORDER BY created_at DESC, id DESC`
    const rows = db.prepare(sql).all(...params) as MessageRow[]
    res.json({ messages: rows.map(rowToMessage) })
  })

  admin.patch('/messages/:id', (req, res) => {
    const id = Number(req.params.id)
    if (!Number.isInteger(id) || id <= 0) {
      res.status(400).json({ error: 'Identifiant de demande invalide.' })
      return
    }
    const patch = parseWith(messagePatchSchema, req.body, res)
    if (!patch) return
    const row = db.prepare('SELECT * FROM messages WHERE id = ?').get(id) as MessageRow | undefined
    if (!row) {
      res.status(404).json({ error: 'Demande introuvable.' })
      return
    }
    db.prepare('UPDATE messages SET is_read = ?, status = ? WHERE id = ?').run(
      patch.isRead === undefined ? row.is_read : patch.isRead ? 1 : 0,
      patch.status ?? row.status,
      id,
    )
    const updated = db.prepare('SELECT * FROM messages WHERE id = ?').get(id) as MessageRow
    realtime.broadcast({ type: 'message.updated', message: rowToMessage(updated), unreadCount: unreadCount() })
    res.json({ message: rowToMessage(updated) })
  })

  admin.delete('/messages/:id', (req, res) => {
    const id = Number(req.params.id)
    const result = Number.isInteger(id) && id > 0 ? db.prepare('DELETE FROM messages WHERE id = ?').run(id) : null
    if (!result || Number(result.changes) === 0) {
      res.status(404).json({ error: 'Demande introuvable.' })
      return
    }
    realtime.broadcast({ type: 'message.deleted', id, unreadCount: unreadCount() })
    res.status(204).end()
  })

  admin.get('/content', (_req, res) => {
    const content = {} as SiteContent
    for (const key of CONTENT_KEYS) content[key] = (readContent(db, key) ?? DEFAULT_CONTENT[key]) as never
    res.json(content)
  })

  admin.put('/content/:key', (req, res) => {
    const key = req.params.key as ContentKey
    if (!CONTENT_KEYS.includes(key)) {
      res.status(404).json({ error: 'Section de contenu inconnue.' })
      return
    }
    const parsed = parseWith(contentSchemas[key] as ZodType<unknown>, req.body, res)
    if (parsed === null) return
    writeContent(db, key, parsed as never)
    res.json({ key, value: parsed })
  })

  const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: MAX_UPLOAD_BYTES, files: 1 } })
  admin.post('/uploads', (req, res, next) => {
    upload.single('image')(req, res, (error: unknown) => {
      if (error) return next(error)
      const file = req.file
      if (!file) {
        res.status(400).json({ error: 'Aucune image reçue.' })
        return
      }
      const detected = detectImage(file.buffer)
      if (!detected) {
        res.status(400).json({ error: "Format d'image non pris en charge. Utilisez JPG, PNG, WebP, GIF ou AVIF." })
        return
      }
      const filename = `${crypto.randomUUID()}${detected.ext}`
      fs.writeFileSync(path.join(uploadsDir, filename), file.buffer)
      res.status(201).json({ url: `/uploads/${filename}` })
    })
  })

  app.use('/api/admin', admin)

  app.use('/api', (_req, res) => {
    res.status(404).json({ error: 'Ressource introuvable.' })
  })

  // Gestions d'erreurs centralisées (JSON uniquement, jamais de trace exposée).
  app.use((error: unknown, req: Request, res: Response, _next: NextFunction) => {
    if (res.headersSent) return
    const err = error as { type?: string; code?: string; status?: number }
    if (err?.type === 'entity.parse.failed') {
      res.status(400).json({ error: 'Corps de requête JSON invalide.' })
      return
    }
    if (err?.type === 'entity.too.large') {
      res.status(413).json({ error: 'Requête trop volumineuse.' })
      return
    }
    if (err?.code === 'LIMIT_FILE_SIZE') {
      res.status(400).json({ error: "L'image ne doit pas dépasser 5 Mo." })
      return
    }
    console.error(`[erreur] ${req.method} ${req.originalUrl}`, error)
    res.status(500).json({ error: 'Une erreur interne est survenue. Réessayez plus tard.' })
  })

  return app
}
