import { Eye, FolderKanban, Pencil, Plus, Star, Trash2 } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import type { Project } from '../../shared/schemas.ts'
import { Alert } from '../components/Alert'
import { ConfirmDialog } from '../components/ConfirmDialog'
import { EmptyState, ErrorBlock, LoadingBlock } from '../components/States'
import { StatusBadge } from '../components/StatusBadge'
import { api } from '../lib/api'
import { errorMessage, formatDate } from '../lib/format'
import { useApi, usePageMeta } from '../lib/hooks'
import { toProjectInput } from '../lib/projects'

type LocationState = { notice?: string } | null

/** Liste des projets dans l'administration : mise en avant, édition et suppression avec confirmation. */
export function AdminProjectsPage() {
  usePageMeta('Projets — Administration AFRO DEV')
  const location = useLocation()
  const navigate = useNavigate()
  const { data, loading, error, reload, setData } = useApi((signal) =>
    api<{ projects: Project[] }>('/api/admin/projects', { signal }),
  )

  const [notice, setNotice] = useState<string | null>(() => (location.state as LocationState)?.notice ?? null)
  const [actionError, setActionError] = useState<string | null>(null)
  const [busyId, setBusyId] = useState<number | null>(null)
  const [toDelete, setToDelete] = useState<Project | null>(null)

  // Efface le message de navigation pour qu'un retour arrière ne le réaffiche pas.
  useEffect(() => {
    if (location.state) navigate(location.pathname, { replace: true, state: null })
  }, [location.state, location.pathname, navigate])

  async function toggleFeatured(project: Project) {
    if (busyId !== null) return
    setNotice(null)
    setActionError(null)
    setBusyId(project.id)
    try {
      const result = await api<{ project: Project }>(`/api/admin/projects/${project.id}`, {
        method: 'PUT',
        body: toProjectInput({ ...project, featured: !project.featured }),
      })
      setData((previous) =>
        previous ? { projects: previous.projects.map((item) => (item.id === result.project.id ? result.project : item)) } : previous,
      )
      setNotice(
        result.project.featured
          ? `« ${project.title} » est maintenant mis en avant sur l’accueil.`
          : `« ${project.title} » n’est plus mis en avant sur l’accueil.`,
      )
    } catch (caught) {
      setActionError(errorMessage(caught))
    } finally {
      setBusyId(null)
    }
  }

  async function confirmDelete() {
    if (!toDelete || busyId !== null) return
    const target = toDelete
    setNotice(null)
    setActionError(null)
    setBusyId(target.id)
    try {
      await api(`/api/admin/projects/${target.id}`, { method: 'DELETE' })
      setData((previous) => (previous ? { projects: previous.projects.filter((item) => item.id !== target.id) } : previous))
      setNotice(`Le projet « ${target.title} » a été supprimé.`)
      setToDelete(null)
    } catch (caught) {
      setActionError(errorMessage(caught))
      setToDelete(null)
    } finally {
      setBusyId(null)
    }
  }

  const projects = data?.projects ?? []

  return (
    <div className="admin-page">
      <header className="admin-page-head">
        <div>
          <h1>Projets</h1>
          <p>Ajoutez, modifiez ou mettez en avant les réalisations présentées sur le site.</p>
        </div>
        <Link to="/admin/projets/nouveau" className="btn btn-primary">
          <Plus size={17} aria-hidden="true" />
          Nouveau projet
        </Link>
      </header>

      {notice && <Alert tone="success">{notice}</Alert>}
      {actionError && <Alert tone="error">{actionError}</Alert>}

      {loading && !data ? (
        <LoadingBlock label="Chargement des projets…" />
      ) : error && !data ? (
        <ErrorBlock message={error} onRetry={reload} />
      ) : projects.length === 0 ? (
        <div className="admin-card">
          <EmptyState
            icon={FolderKanban}
            title="Aucun projet pour le moment"
            text="Créez votre premier projet pour l’afficher sur le site public."
            action={
              <Link to="/admin/projets/nouveau" className="btn btn-primary">
                <Plus size={16} aria-hidden="true" />
                Créer un projet
              </Link>
            }
          />
        </div>
      ) : (
        <div className="admin-card table-card">
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th scope="col">Projet</th>
                  <th scope="col" className="hide-md">
                    Catégorie
                  </th>
                  <th scope="col">Statut</th>
                  <th scope="col" className="col-center">
                    À la une
                  </th>
                  <th scope="col" className="col-center hide-sm">
                    Ordre
                  </th>
                  <th scope="col" className="hide-md">
                    Mis à jour
                  </th>
                  <th scope="col" className="col-actions">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody>
                {projects.map((project) => (
                  <tr key={project.id}>
                    <td>
                      <div className="table-project">
                        <span className="table-thumb" aria-hidden="true">
                          {project.coverImage ? <img src={project.coverImage} alt="" loading="lazy" /> : project.title.slice(0, 1)}
                        </span>
                        <span className="table-project-text">
                          <strong>{project.title}</strong>
                          <span>/projets/{project.slug}</span>
                        </span>
                      </div>
                    </td>
                    <td className="hide-md">{project.category}</td>
                    <td>
                      <StatusBadge status={project.status} />
                    </td>
                    <td className="col-center">
                      <button
                        type="button"
                        className={`star-btn ${project.featured ? 'is-on' : ''}`}
                        aria-pressed={project.featured}
                        aria-label={
                          project.featured
                            ? `Retirer « ${project.title} » de la une`
                            : `Mettre « ${project.title} » à la une`
                        }
                        title={project.featured ? 'Retirer de la une' : 'Mettre à la une'}
                        disabled={busyId !== null}
                        onClick={() => void toggleFeatured(project)}
                      >
                        <Star size={18} aria-hidden="true" fill={project.featured ? 'currentColor' : 'none'} />
                      </button>
                    </td>
                    <td className="col-center hide-sm">{project.sortOrder}</td>
                    <td className="hide-md">{formatDate(project.updatedAt)}</td>
                    <td className="col-actions">
                      <div className="row-actions">
                        <Link
                          to={`/projets/${project.slug}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="icon-btn"
                          aria-label={`Voir « ${project.title} » sur le site`}
                          title="Voir sur le site"
                        >
                          <Eye size={17} aria-hidden="true" />
                        </Link>
                        <Link
                          to={`/admin/projets/${project.id}`}
                          className="btn btn-outline btn-sm"
                          aria-label={`Modifier « ${project.title} »`}
                        >
                          <Pencil size={15} aria-hidden="true" />
                          Modifier
                        </Link>
                        <button
                          type="button"
                          className="icon-btn icon-btn--danger"
                          aria-label={`Supprimer « ${project.title} »`}
                          title="Supprimer"
                          disabled={busyId !== null}
                          onClick={() => setToDelete(project)}
                        >
                          <Trash2 size={17} aria-hidden="true" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="table-footnote">
            {projects.length} projet{projects.length > 1 ? 's' : ''} · L’étoile met un projet en avant sur la page d’accueil.
          </p>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(toDelete)}
        danger
        title="Supprimer ce projet ?"
        description={
          toDelete
            ? `Le projet « ${toDelete.title} » et sa fiche publique seront définitivement supprimés. Cette action est irréversible.`
            : ''
        }
        confirmLabel="Supprimer le projet"
        busy={busyId !== null && busyId === toDelete?.id}
        onConfirm={() => void confirmDelete()}
        onCancel={() => setToDelete(null)}
      />
    </div>
  )
}
