import type { Project, ProjectInput } from '../../shared/schemas.ts'

/** Convertit un projet de l'API en charge utile envoyable (sans id ni dates). */
export function toProjectInput(project: Project): ProjectInput {
  return {
    title: project.title,
    slug: project.slug,
    category: project.category,
    shortDescription: project.shortDescription,
    description: project.description,
    context: project.context,
    features: [...project.features],
    technologies: [...project.technologies],
    coverImage: project.coverImage,
    gallery: [...project.gallery],
    demoUrl: project.demoUrl,
    githubUrl: project.githubUrl,
    status: project.status,
    projectDate: project.projectDate,
    featured: project.featured,
    sortOrder: project.sortOrder,
  }
}

export const PROJECT_CATEGORY_SUGGESTIONS = [
  'Application web',
  'API & Back-end',
  'Site vitrine',
  'Application & IA',
  'Outil web',
]
