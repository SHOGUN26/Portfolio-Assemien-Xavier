import { ArrowRight } from 'lucide-react'
import { Link } from 'react-router-dom'
import { formatMonth } from '../lib/format'
import type { Project } from '../../shared/schemas.ts'
import { Reveal } from './Reveal'
import { StatusBadge } from './StatusBadge'

const MAX_TAGS = 3

/** Carte de projet : couverture, statut, description courte, technologies et lien vers la fiche. */
export function ProjectCard({ project, delay = 0 }: { project: Project; delay?: number }) {
  const date = formatMonth(project.projectDate)
  const extraTags = project.technologies.length - MAX_TAGS

  return (
    <Reveal className="project-card-wrap" delay={delay}>
      <article className="project-card">
        <div className="project-card-cover">
          {project.coverImage ? (
            <img src={project.coverImage} alt="" loading="lazy" decoding="async" />
          ) : (
            <span className="project-cover-fallback" aria-hidden="true">
              {project.title.slice(0, 1).toUpperCase()}
            </span>
          )}
          <span className="project-card-category">{project.category}</span>
        </div>
        <div className="project-card-body">
          <div className="project-card-top">
            <StatusBadge status={project.status} />
            {date && <span className="project-card-date">{date}</span>}
          </div>
          <h3 className="project-card-title">
            <Link to={`/projets/${project.slug}`}>{project.title}</Link>
          </h3>
          <p className="project-card-desc">{project.shortDescription}</p>
          {project.technologies.length > 0 && (
            <ul className="tag-list" aria-label="Technologies utilisées">
              {project.technologies.slice(0, MAX_TAGS).map((tech) => (
                <li key={tech}>{tech}</li>
              ))}
              {extraTags > 0 && <li className="tag-more">+{extraTags}</li>}
            </ul>
          )}
          <span className="project-card-link" aria-hidden="true">
            Voir le projet <ArrowRight size={16} />
          </span>
        </div>
      </article>
    </Reveal>
  )
}
