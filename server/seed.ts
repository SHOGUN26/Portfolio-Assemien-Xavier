import { DEFAULT_CONTENT, DEFAULT_PROJECTS } from './defaults.ts'
import { hashPassword } from './auth.ts'
import { openDb, readContent, writeContent, type DB } from './db.ts'
import { insertProject, uniqueSlug } from './projects.ts'
import { CONTENT_KEYS, type SiteContent } from '../shared/schemas.ts'

export type SeedOptions = { adminEmail: string; adminPassword: string }

const OFFICIAL_NAME = 'ASSEMIEN XAVIER AIMÉ RUFIN'
// Anciennes variantes du nom personnel (y compris « EMERUFIN ») ; le lookahead protège le nom officiel.
const OLD_IDENTITY = /\bASSEMIEN\s+XAVIER\s+EMERUFIN\b|(?:\bASSEMIEN\s+)?Xavier\s+Aim[ée]\s+Rufin(?:\s+Assemien)?|\bAssemien\s+Xavier\b(?!\s+Aim[ée]\s+Rufin\b)|\bXavier\s+Assemien\b/gi

function replaceIdentity(value: unknown): unknown {
  if (typeof value === 'string') return value.replace(OLD_IDENTITY, OFFICIAL_NAME)
  if (Array.isArray(value)) return value.map(replaceIdentity)
  if (value && typeof value === 'object') {
    return Object.fromEntries(Object.entries(value).map(([key, child]) => [key, replaceIdentity(child)]))
  }
  return value
}

/** Uniformise le nom personnel dans les contenus déjà enregistrés (idempotent). */
function migrateIdentity(db: DB): void {
  for (const key of CONTENT_KEYS) {
    const current = readContent(db, key)
    if (!current) continue
    const migrated = replaceIdentity(current) as SiteContent[typeof key]
    if (JSON.stringify(migrated) !== JSON.stringify(current)) writeContent(db, key, migrated)
  }
}

/** Crée le contenu par défaut, les projets réels et le compte administrateur sur une base vierge. */
export function seedDatabase(db: DB, options: SeedOptions): void {
  const isFresh = readContent(db, 'profile') === null
  if (isFresh) {
    for (const key of CONTENT_KEYS) writeContent(db, key, DEFAULT_CONTENT[key])
    for (const project of DEFAULT_PROJECTS) insertProject(db, project, uniqueSlug(db, project.slug || project.title))
  } else {
    // Complète les clés de contenu ajoutées lors d'une mise à jour, sans écraser l'existant.
    for (const key of CONTENT_KEYS) {
      if (readContent(db, key) === null) writeContent(db, key, DEFAULT_CONTENT[key])
    }
  }
  migrateIdentity(db)

  const users = db.prepare('SELECT COUNT(*) AS count FROM users').get() as { count: number }
  if (users.count === 0) {
    const email = options.adminEmail.trim().toLowerCase()
    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      throw new Error('ADMIN_EMAIL est manquant ou invalide dans le fichier .env.')
    }
    if (options.adminPassword.length < 10) {
      throw new Error('ADMIN_PASSWORD doit contenir au moins 10 caractères dans le fichier .env.')
    }
    db.prepare('INSERT INTO users (email, password_hash, created_at) VALUES (?, ?, ?)').run(
      email,
      hashPassword(options.adminPassword),
      new Date().toISOString(),
    )
  }
}

/** Utilisé par les tests et le premier lancement : ouvre la base et la peuple si besoin. */
export function initDatabase(file: string, options: SeedOptions): DB {
  const db = openDb(file)
  seedDatabase(db, options)
  return db
}
