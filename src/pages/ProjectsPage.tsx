import { RotateCcw, SearchX } from 'lucide-react'
import { useMemo } from 'react'
import { useSearchParams } from 'react-router-dom'
import { ProjectCard } from '../components/ProjectCard'
import { EmptyState } from '../components/States'
import { usePageMeta } from '../lib/hooks'
import { usePortfolio } from '../lib/portfolio'

/** Page « Mes projets » : liste complète filtrable par catégorie et par technologie (filtres dans l'URL). */
export function ProjectsPage() {
  const { data } = usePortfolio()
  const { profile, projects } = data
  usePageMeta(`Mes projets — ${profile.alias}`, profile.projectsSubtitle || profile.seoDescription)

  const [params, setParams] = useSearchParams()
  const category = params.get('categorie') ?? ''
  const tech = params.get('techno') ?? ''

  const categories = useMemo(() => {
    const counts = new Map<string, number>()
    for (const project of projects) counts.set(project.category, (counts.get(project.category) ?? 0) + 1)
    return [...counts.entries()]
  }, [projects])

  const technologies = useMemo(
    () => [...new Set(projects.flatMap((project) => project.technologies))].sort((a, b) => a.localeCompare(b, 'fr')),
    [projects],
  )

  const filtered = projects.filter(
    (project) => (!category || project.category === category) && (!tech || project.technologies.includes(tech)),
  )
  const hasFilters = Boolean(category || tech)

  function updateFilter(key: 'categorie' | 'techno', value: string) {
    const next = new URLSearchParams(params)
    if (value) next.set(key, value)
    else next.delete(key)
    setParams(next, { replace: true })
  }

  function resetFilters() {
    setParams(new URLSearchParams(), { replace: true })
  }

  return (
    <>
      <section className="page-hero">
        <div className="container">
          <p className="kicker">Portfolio</p>
          <h1>
            Mes <em>projets.</em>
          </h1>
          <p className="page-hero-sub">
            {profile.projectsSubtitle ||
              'Réalisations personnelles et applications en cours de développement, présentées avec leur contexte et leurs choix techniques.'}
          </p>
        </div>
      </section>

      <section className="section section--tint projects-page" aria-label="Liste des projets">
        <div className="container">
          {projects.length === 0 ? (
            <EmptyState
              icon={SearchX}
              title="Aucun projet publié pour le moment"
              text="Les réalisations apparaîtront ici dès leur ajout depuis l’administration."
            />
          ) : (
            <>
              <div className="filters">
                <div className="filter-group" role="group" aria-label="Filtrer par catégorie">
                  <span className="filter-label">Catégorie</span>
                  <div className="filter-chips">
                    <button
                      type="button"
                      className={`chip ${!category ? 'is-active' : ''}`}
                      aria-pressed={!category}
                      onClick={() => updateFilter('categorie', '')}
                    >
                      Toutes
                    </button>
                    {categories.map(([name, count]) => (
                      <button
                        key={name}
                        type="button"
                        className={`chip ${category === name ? 'is-active' : ''}`}
                        aria-pressed={category === name}
                        onClick={() => updateFilter('categorie', category === name ? '' : name)}
                      >
                        {name}
                        <span className="chip-count">{count}</span>
                      </button>
                    ))}
                  </div>
                </div>

                {technologies.length > 0 && (
                  <div className="filter-group" role="group" aria-label="Filtrer par technologie">
                    <span className="filter-label">Technologie</span>
                    <div className="filter-chips">
                      <button
                        type="button"
                        className={`chip chip--sm ${!tech ? 'is-active' : ''}`}
                        aria-pressed={!tech}
                        onClick={() => updateFilter('techno', '')}
                      >
                        Toutes
                      </button>
                      {technologies.map((name) => (
                        <button
                          key={name}
                          type="button"
                          className={`chip chip--sm ${tech === name ? 'is-active' : ''}`}
                          aria-pressed={tech === name}
                          onClick={() => updateFilter('techno', tech === name ? '' : name)}
                        >
                          {name}
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              <div className="results-bar" role="status" aria-live="polite">
                <p>
                  <strong>{filtered.length}</strong> {filtered.length > 1 ? 'projets affichés' : 'projet affiché'}
                  {filtered.length !== projects.length && ` sur ${projects.length}`}
                  {category && (
                    <>
                      {' '}
                      · catégorie <em>{category}</em>
                    </>
                  )}
                  {tech && (
                    <>
                      {' '}
                      · technologie <em>{tech}</em>
                    </>
                  )}
                </p>
                {hasFilters && (
                  <button type="button" className="link-btn" onClick={resetFilters}>
                    <RotateCcw size={14} aria-hidden="true" />
                    Réinitialiser les filtres
                  </button>
                )}
              </div>

              {filtered.length > 0 ? (
                <div className="projects-grid projects-grid--all">
                  {filtered.map((project, index) => (
                    <ProjectCard key={project.id} project={project} delay={Math.min(index, 5) * 60} />
                  ))}
                </div>
              ) : (
                <EmptyState
                  icon={SearchX}
                  title="Aucun projet ne correspond à ces filtres"
                  text="Essayez une autre combinaison de catégorie et de technologie, ou affichez tous les projets."
                  action={
                    <button type="button" className="btn btn-primary" onClick={resetFilters}>
                      <RotateCcw size={16} aria-hidden="true" />
                      Réinitialiser les filtres
                    </button>
                  }
                />
              )}
            </>
          )}
        </div>
      </section>
    </>
  )
}
