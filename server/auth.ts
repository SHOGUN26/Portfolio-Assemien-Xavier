import crypto from 'node:crypto'
import type { NextFunction, Request, Response } from 'express'
import type { DB } from './db.ts'

export const SESSION_COOKIE = 'afrodev_session'
const SESSION_DAYS = 7

export type SessionUser = { id: number; email: string }

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16)
  const hash = crypto.scryptSync(password, salt, 64)
  return `scrypt$${salt.toString('hex')}$${hash.toString('hex')}`
}

export function verifyPassword(password: string, stored: string): boolean {
  const [scheme, saltHex, hashHex] = stored.split('$')
  if (scheme !== 'scrypt' || !saltHex || !hashHex) return false
  const expected = Buffer.from(hashHex, 'hex')
  const actual = crypto.scryptSync(password, Buffer.from(saltHex, 'hex'), expected.length)
  return expected.length === actual.length && crypto.timingSafeEqual(expected, actual)
}

// Hash factice pour égaliser le temps de réponse quand l'e-mail est inconnu.
export const DUMMY_HASH = hashPassword(crypto.randomBytes(16).toString('hex'))

export function hashToken(token: string): string {
  return crypto.createHash('sha256').update(token).digest('hex')
}

export function createSession(db: DB, userId: number): { token: string; maxAgeMs: number } {
  const token = crypto.randomBytes(32).toString('base64url')
  const maxAgeMs = SESSION_DAYS * 24 * 60 * 60 * 1000
  const now = Date.now()
  db.prepare('DELETE FROM sessions WHERE expires_at <= ?').run(new Date(now).toISOString())
  db.prepare('INSERT INTO sessions (token_hash, user_id, expires_at, created_at) VALUES (?, ?, ?, ?)').run(
    hashToken(token),
    userId,
    new Date(now + maxAgeMs).toISOString(),
    new Date(now).toISOString(),
  )
  return { token, maxAgeMs }
}

export type SessionRecord = { user: SessionUser; tokenHash: string; expiresAt: number }

/** Vérifie une session à partir du hash du jeton (sans jamais manipuler le jeton en clair). */
export function getSessionByTokenHash(db: DB, tokenHash: string): SessionRecord | null {
  const row = db
    .prepare(
      `SELECT users.id AS id, users.email AS email, sessions.expires_at AS expires_at
       FROM sessions JOIN users ON users.id = sessions.user_id
       WHERE sessions.token_hash = ?`,
    )
    .get(tokenHash) as { id: number; email: string; expires_at: string } | undefined
  if (!row) return null
  const expiresAt = new Date(row.expires_at).getTime()
  if (expiresAt <= Date.now()) {
    db.prepare('DELETE FROM sessions WHERE token_hash = ?').run(tokenHash)
    return null
  }
  return { user: { id: row.id, email: row.email }, tokenHash, expiresAt }
}

export function getSessionByToken(db: DB, token: string | undefined): SessionRecord | null {
  return token ? getSessionByTokenHash(db, hashToken(token)) : null
}

export function getSessionUser(db: DB, token: string | undefined): SessionUser | null {
  return getSessionByToken(db, token)?.user ?? null
}

export function deleteSession(db: DB, token: string | undefined): void {
  if (token) db.prepare('DELETE FROM sessions WHERE token_hash = ?').run(hashToken(token))
}

export function readCookie(req: Request, name: string): string | undefined {
  const header = req.headers.cookie
  if (!header) return undefined
  for (const part of header.split(';')) {
    const index = part.indexOf('=')
    if (index === -1) continue
    if (part.slice(0, index).trim() === name) {
      try {
        return decodeURIComponent(part.slice(index + 1).trim())
      } catch {
        return undefined
      }
    }
  }
  return undefined
}

export function sessionCookie(token: string, maxAgeMs: number, secure: boolean): string {
  const parts = [
    `${SESSION_COOKIE}=${encodeURIComponent(token)}`,
    'Path=/',
    'HttpOnly',
    'SameSite=Lax',
    `Max-Age=${Math.floor(maxAgeMs / 1000)}`,
  ]
  if (secure) parts.push('Secure')
  return parts.join('; ')
}

export function clearSessionCookie(secure: boolean): string {
  return `${SESSION_COOKIE}=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0${secure ? '; Secure' : ''}`
}

/** Attache l'utilisateur courant (ou null) à res.locals.user. */
export function attachUser(db: DB) {
  return (req: Request, res: Response, next: NextFunction) => {
    res.locals.user = getSessionUser(db, readCookie(req, SESSION_COOKIE))
    next()
  }
}

export function requireAuth(_req: Request, res: Response, next: NextFunction) {
  if (!res.locals.user) {
    res.status(401).json({ error: 'Authentification requise.' })
    return
  }
  next()
}

/** Protège les requêtes mutantes contre le CSRF : en-tête personnalisé impossible à envoyer en cross-origin sans CORS. */
export function requireCsrfHeader(req: Request, res: Response, next: NextFunction) {
  if (['GET', 'HEAD', 'OPTIONS'].includes(req.method)) return next()
  if (req.get('x-requested-with') !== 'afrodev-admin') {
    res.status(403).json({ error: 'Requête refusée (en-tête de sécurité manquant).' })
    return
  }
  next()
}
