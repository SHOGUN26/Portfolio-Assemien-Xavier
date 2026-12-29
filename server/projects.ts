import { slugify, type Project, type ProjectInput } from '../shared/schemas.ts'
import type { DB } from './db.ts'

export type ProjectRow = {
  id: number
  slug: string
  title: string
  category: string
  short_description: string
  description: string
  context: string
  features: string
  technologies: string
  cover_image: string
  gallery: string
  demo_url: string
  github_url: string
  status: string
  project_date: string
  featured: number
  sort_order: number
  created_at: string
  updated_at: string
}

function parseList(value: string): string[] {
  try {
    const parsed = JSON.parse(value)
    return Array.isArray(parsed) ? parsed.filter((item): item is string => typeof item === 'string') : []
  } catch {
    return []
  }
}

export function rowToProject(row: ProjectRow): Project {
  return {
    id: row.id,
    slug: row.slug,
    title: row.title,
    category: row.category,
    shortDescription: row.short_description,
    description: row.description,
    context: row.context,
    features: parseList(row.features),
    technologies: parseList(row.technologies),
    coverImage: row.cover_image,
    gallery: parseList(row.gallery),
    demoUrl: row.demo_url,
    githubUrl: row.github_url,
    status: row.status as Project['status'],
    projectDate: row.project_date,
    featured: row.featured === 1,
    sortOrder: row.sort_order,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  }
}

// Tri : ordre défini dans l'admin, puis date la plus récente, puis id.
const ORDER_BY = "ORDER BY sort_order ASC, CASE WHEN project_date = '' THEN 1 ELSE 0 END, project_date DESC, id DESC"

export function listProjects(db: DB): Project[] {
  const rows = db.prepare(`SELECT * FROM projects ${ORDER_BY}`).all() as ProjectRow[]
  return rows.map(rowToProject)
}

export function getProjectById(db: DB, id: number): Project | null {
  const row = db.prepare('SELECT * FROM projects WHERE id = ?').get(id) as ProjectRow | undefined
  return row ? rowToProject(row) : null
}

export function getProjectBySlug(db: DB, slug: string): Project | null {
  const row = db.prepare('SELECT * FROM projects WHERE slug = ?').get(slug) as ProjectRow | undefined
  return row ? rowToProject(row) : null
}

export function uniqueSlug(db: DB, desired: string, excludeId?: number): string {
  const base = slugify(desired) || 'projet'
  let candidate = base
  let suffix = 2
  for (;;) {
    const row = db.prepare('SELECT id FROM projects WHERE slug = ?').get(candidate) as { id: number } | undefined
    if (!row || row.id === excludeId) return candidate
    candidate = `${base}-${suffix++}`
  }
}

export function insertProject(db: DB, input: ProjectInput, slug: string): Project {
  const now = new Date().toISOString()
  const result = db
    .prepare(
      `INSERT INTO projects (
        slug, title, category, short_description, description, context, features, technologies,
        cover_image, gallery, demo_url, github_url, status, project_date, featured, sort_order, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    )
    .run(
      slug,
      input.title,
      input.category,
      input.shortDescription,
      input.description,
      input.context,
      JSON.stringify(input.features),
      JSON.stringify(input.technologies),
      input.coverImage,
      JSON.stringify(input.gallery),
      input.demoUrl,
      input.githubUrl,
      input.status,
      input.projectDate,
      input.featured ? 1 : 0,
      input.sortOrder,
      now,
      now,
    )
  return getProjectById(db, Number(result.lastInsertRowid))!
}

export function updateProject(db: DB, id: number, input: ProjectInput, slug: string): Project | null {
  const result = db
    .prepare(
      `UPDATE projects SET
        slug = ?, title = ?, category = ?, short_description = ?, description = ?, context = ?,
        features = ?, technologies = ?, cover_image = ?, gallery = ?, demo_url = ?, github_url = ?,
        status = ?, project_date = ?, featured = ?, sort_order = ?, updated_at = ?
       WHERE id = ?`,
    )
    .run(
      slug,
      input.title,
      input.category,
      input.shortDescription,
      input.description,
      input.context,
      JSON.stringify(input.features),
      JSON.stringify(input.technologies),
      input.coverImage,
      JSON.stringify(input.gallery),
      input.demoUrl,
      input.githubUrl,
      input.status,
      input.projectDate,
      input.featured ? 1 : 0,
      input.sortOrder,
      new Date().toISOString(),
      id,
    )
  return Number(result.changes) === 0 ? null : getProjectById(db, id)
}

export function deleteProject(db: DB, id: number): boolean {
  const result = db.prepare('DELETE FROM projects WHERE id = ?').run(id)
  return Number(result.changes) > 0
}
