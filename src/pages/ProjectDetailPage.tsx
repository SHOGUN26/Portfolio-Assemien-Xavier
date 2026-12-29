import {
  ArrowLeft,
  ArrowRight,
  Calendar,
  Check,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  Github,
  Images,
  Lock,
  MessageSquare,
  Tag,
  X,
} from 'lucide-react'
import { useCallback, useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { ProjectCard } from '../components/ProjectCard'
import { StatusBadge } from '../components/StatusBadge'
import { formatMonth } from '../lib/format'
import { usePageMeta } from '../lib/hooks'
import { usePortfolio } from '../lib/portfolio'

/** Fiche détail d'un projet : présentation, contexte, fonctionnalités, galerie, technologies et liens. */
export function ProjectDetailPage() {
  const { slug } = useParams()
  const { data } = usePortfolio()
  const { profile, projects } = data
  const project = projects.find((item) => item.slug === slug)
  const [lightbox, setLightbox] = useState<number | null>(null)

  usePageMeta(
    project ? `${project.title} — ${profile.alias}` : `Projet introuvable — ${profile.alias}`,
    project?.shortDescription,
  )

  const gallery = project?.gallery ?? []
  const lightboxOpen = lightbox !== null && lightbox >= 0 && lightbox < gallery.length

  const closeLightbox = useCallback(() => setLightbox(null), [])
  const stepLightbox = useCallback(
    (direction: number) => {
      setLightbox((current) => (current === null ? current : (current + direction + gallery.length) % gallery.length))
    },
    [gallery.length],
  )

  useEffect(() => {
    if (!lightboxOpen) return
    const handler = (event: KeyboardEvent) => {
      if (event.key === 'Escape') closeLightbox()
      if (event.key === 'ArrowRight') stepLightbox(1)
      if (event.key === 'ArrowLeft') stepLightbox(-1)
    }
    const overflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    document.addEventListener('keydown', handler)
    return () => {
      document.body.style.overflow = overflow
      document.removeEventListener('keydown', handler)
    }
  }, [lightboxOpen, closeLightbox, stepLightbox])

  if (!project) {
    return (
      <section className="notfound">
        <div className="container notfound-inner">
          <p className="notfound-code">404</p>
          <h1>
            Ce projet est <em>introuvable.</em>
          </h1>
          <p>Le projet demandé n’existe pas ou n’est plus publié sur le portfolio.</p>
          <div className="notfound-actions">
            <Link to="/projets" className="btn btn-primary">
              <ArrowLeft size={16} aria-hidden="true" />
              Tous mes projets
            </Link>
          </div>
        </div>
      </section>
    )
  }

  const date = formatMonth(project.projectDate)
  const hasLinks = Boolean(project.demoUrl || project.githubUrl)
  const others = projects
    .filter((item) => item.id !== project.id)
    .sort((a, b) => Number(b.category === project.category) - Number(a.category === project.category))
    .slice(0, 3)
  const descriptionParagraphs = project.description
    .split(/\n{2,}/)
    .map((paragraph) => paragraph.trim())
    .filter(Boolean)
  const contactLink = `/contact?type=projet&sujet=${encodeURIComponent(`Projet similaire à ${project.title}`)}`
  const current = lightbox !== null ? gallery[lightbox] : null

  return (
    <>
      <section className="detail-hero">
        <div className="container">
          <nav className="breadcrumb" aria-label="Fil d’Ariane">
            <Link to="/">Accueil</Link>
            <span aria-hidden="true">/</span>
            <Link to="/projets">Mes projets</Link>
            <span aria-hidden="true">/</span>
            <span aria-current="page">{project.title}</span>
          </nav>

          <div className="detail-hero-grid">
            <div className="detail-hero-content">
              <div className="detail-tags">
                <span className="badge badge-category">{project.category}</span>
                <StatusBadge status={project.status} />
              </div>
              <h1>{project.title}</h1>
              <p className="detail-lead">{project.shortDescription}</p>

              {project.technologies.length > 0 && (
                <ul className="tag-list" aria-label="Technologies utilisées">
                  {project.technologies.map((tech) => (
                    <li key={tech}>{tech}</li>
                  ))}
                </ul>
              )}

              <div className="detail-hero-actions">
                {project.demoUrl && (
                  <a className="btn btn-primary" href={project.demoUrl} target="_blank" rel="noopener noreferrer">
                    Voir la démo
                    <ExternalLink size={16} aria-hidden="true" />
                  </a>
                )}
                {project.githubUrl && (
                  <a className="btn btn-outline" href={project.githubUrl} target="_blank" rel="noopener noreferrer">
                    <Github size={17} aria-hidden="true" />
                    Code source
                  </a>
                )}
                {!hasLinks && (
                  <span className="detail-private">
                    <Lock size={14} aria-hidden="true" />
                    Projet non publié publiquement
                  </span>
                )}
              </div>
            </div>

            <div className="detail-cover">
              {project.coverImage ? (
                <img src={project.coverImage} alt={`Aperçu du projet ${project.title}`} width={1200} height={750} />
              ) : (
                <span className="project-cover-fallback" aria-hidden="true">
                  {project.title.slice(0, 1).toUpperCase()}
                </span>
              )}
            </div>
          </div>
        </div>
      </section>

      <section className="section detail-body">
        <div className="container detail-layout">
          <div className="detail-main">
            {project.context && (
              <article className="detail-block">
                <h2>
                  <span className="detail-block-index" aria-hidden="true">
                    01
                  </span>
                  Contexte
                </h2>
                <p className="detail-prose">{project.context}</p>
              </article>
            )}

            {descriptionParagraphs.length > 0 && (
              <article className="detail-block">
                <h2>
                  <span className="detail-block-index" aria-hidden="true">
                    {project.context ? '02' : '01'}
                  </span>
                  Présentation du projet
                </h2>
                <div className="detail-prose">
                  {descriptionParagraphs.map((paragraph, index) => (
                    <p key={index}>{paragraph}</p>
                  ))}
                </div>
              </article>
            )}

            {project.features.length > 0 && (
              <article className="detail-block">
                <h2>
                  <span className="detail-block-index" aria-hidden="true">
                    {String(Number(Boolean(project.context)) + Number(descriptionParagraphs.length > 0) + 1).padStart(2, '0')}
                  </span>
                  Fonctionnalités clés
                </h2>
                <ul className="feature-list">
                  {project.features.map((feature) => (
                    <li key={feature}>
                      <span className="feature-check" aria-hidden="true">
                        <Check size={15} />
                      </span>
                      {feature}
                    </li>
                  ))}
                </ul>
              </article>
            )}

            {gallery.length > 0 && (
              <article className="detail-block">
                <h2>
                  <span className="detail-block-index" aria-hidden="true">
                    <Images size={16} />
                  </span>
                  Galerie
                </h2>
                <ul className="gallery-grid">
                  {gallery.map((image, index) => (
                    <li key={`${image}-${index}`}>
                      <button
                        type="button"
                        className="gallery-item"
                        onClick={() => setLightbox(index)}
                        aria-label={`Agrandir l’image ${index + 1} sur ${gallery.length}`}
                      >
                        <img src={image} alt={`${project.title} — capture ${index + 1}`} loading="lazy" />
                      </button>
                    </li>
                  ))}
                </ul>
              </article>
            )}
          </div>

          <aside className="detail-aside" aria-label="Informations sur le projet">
            <div className="info-card">
              <h2>Informations</h2>
              <dl className="info-list">
                <div>
                  <dt>Statut</dt>
                  <dd>
                    <StatusBadge status={project.status} />
                  </dd>
                </div>
                <div>
                  <dt>
                    <Tag size={14} aria-hidden="true" /> Catégorie
                  </dt>
                  <dd>{project.category}</dd>
                </div>
                {date && (
                  <div>
                    <dt>
                      <Calendar size={14} aria-hidden="true" /> Période
                    </dt>
                    <dd>{date}</dd>
                  </div>
                )}
                <div>
                  <dt>Technologies</dt>
                  <dd>{project.technologies.length > 0 ? project.technologies.join(', ') : 'Non précisées'}</dd>
                </div>
                <div>
                  <dt>Liens</dt>
                  <dd className="info-links">
                    {project.demoUrl && (
                      <a href={project.demoUrl} target="_blank" rel="noopener noreferrer">
                        Démo en ligne <ExternalLink size={13} aria-hidden="true" />
                      </a>
                    )}
                    {project.githubUrl && (
                      <a href={project.githubUrl} target="_blank" rel="noopener noreferrer">
                        Dépôt GitHub <ExternalLink size={13} aria-hidden="true" />
                      </a>
                    )}
                    {!hasLinks && <span className="info-muted">Projet non public</span>}
                  </dd>
                </div>
              </dl>
            </div>

            <div className="aside-cta">
              <span className="aside-cta-icon" aria-hidden="true">
                <MessageSquare size={20} />
              </span>
              <h2>Un projet similaire en tête ?</h2>
              <p>Décrivez votre besoin : je reviens vers vous avec une réponse claire et des étapes concrètes.</p>
              <Link to={contactLink} className="btn btn-light btn-block">
                Discuter de mon projet
                <ArrowRight size={16} aria-hidden="true" />
              </Link>
            </div>
          </aside>
        </div>
      </section>

      {others.length > 0 && (
        <section className="section section--tint detail-more" aria-labelledby="others-title">
          <div className="container">
            <div className="detail-more-head">
              <div>
                <p className="kicker">Continuer la visite</p>
                <h2 id="others-title">
                  Autres <em>projets.</em>
                </h2>
              </div>
              <Link to="/projets" className="btn btn-outline">
                Tous mes projets
                <ArrowRight size={16} aria-hidden="true" />
              </Link>
            </div>
            <div className="projects-grid projects-grid--all">
              {others.map((item, index) => (
                <ProjectCard key={item.id} project={item} delay={index * 70} />
              ))}
            </div>
          </div>
        </section>
      )}

      {lightboxOpen && current && (
        <div
          className="lightbox"
          role="dialog"
          aria-modal="true"
          aria-label={`Galerie de ${project.title}`}
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) closeLightbox()
          }}
        >
          <button type="button" className="lightbox-close" onClick={closeLightbox} aria-label="Fermer la galerie">
            <X size={22} aria-hidden="true" />
          </button>
          {gallery.length > 1 && (
            <button type="button" className="lightbox-nav lightbox-nav--prev" onClick={() => stepLightbox(-1)} aria-label="Image précédente">
              <ChevronLeft size={26} aria-hidden="true" />
            </button>
          )}
          <figure className="lightbox-figure">
            <img src={current} alt={`${project.title} — capture ${(lightbox ?? 0) + 1}`} />
            <figcaption>
              {(lightbox ?? 0) + 1} / {gallery.length}
            </figcaption>
          </figure>
          {gallery.length > 1 && (
            <button type="button" className="lightbox-nav lightbox-nav--next" onClick={() => stepLightbox(1)} aria-label="Image suivante">
              <ChevronRight size={26} aria-hidden="true" />
            </button>
          )}
        </div>
      )}
    </>
  )
}
