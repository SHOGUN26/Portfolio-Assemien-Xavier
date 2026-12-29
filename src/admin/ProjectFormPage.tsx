import { ArrowLeft, ChevronLeft, ChevronRight, ImagePlus, Images, Save, Trash2 } from 'lucide-react'
import { useRef, useState, type FormEvent } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { PROJECT_STATUSES } from '../../shared/constants.ts'
import { emptyProjectInput, fieldErrors, projectInputSchema, slugify, type Project, type ProjectInput } from '../../shared/schemas.ts'
import { Alert } from '../components/Alert'
import { Field } from '../components/Field'
import { ErrorBlock, LoadingBlock } from '../components/States'
import { api, ApiError, uploadImage } from '../lib/api'
import { errorMessage } from '../lib/format'
import { useApi, usePageMeta } from '../lib/hooks'
import { PROJECT_CATEGORY_SUGGESTIONS } from '../lib/projects'

const IMAGE_ACCEPT = 'image/jpeg,image/png,image/webp,image/gif,image/avif'
const MAX_GALLERY = 12

type FormState = {
  title: string
  slug: string
  category: string
  shortDescription: string
  description: string
  context: string
  featuresText: string
  technologiesText: string
  coverImage: string
  gallery: string[]
  demoUrl: string
  githubUrl: string
  status: string
  projectDate: string
  featured: boolean
  sortOrder: string
}

function projectToForm(project: Project): FormState {
  return {
    title: project.title,
    slug: project.slug,
    category: project.category,
    shortDescription: project.shortDescription,
    description: project.description,
    context: project.context,
    featuresText: project.features.join('\n'),
    technologiesText: project.technologies.join(', '),
    coverImage: project.coverImage,
    gallery: [...project.gallery],
    demoUrl: project.demoUrl,
    githubUrl: project.githubUrl,
    status: project.status,
    projectDate: project.projectDate,
    featured: project.featured,
    sortOrder: String(project.sortOrder),
  }
}

function emptyForm(): FormState {
  const base = emptyProjectInput()
  return {
    title: base.title,
    slug: base.slug,
    category: base.category,
    shortDescription: base.shortDescription,
    description: base.description,
    context: base.context,
    featuresText: '',
    technologiesText: '',
    coverImage: base.coverImage,
    gallery: base.gallery,
    demoUrl: base.demoUrl,
    githubUrl: base.githubUrl,
    status: base.status,
    projectDate: base.projectDate,
    featured: base.featured,
    sortOrder: String(base.sortOrder),
  }
}

/** Fait correspondre les chemins d'erreur du schéma (features.3, technologies.1…) aux champs du formulaire. */
function toFormErrors(raw: Record<string, string>): Record<string, string> {
  const mapped: Record<string, string> = {}
  for (const [key, message] of Object.entries(raw)) {
    const target = key.startsWith('features')
      ? 'featuresText'
      : key.startsWith('technologies')
        ? 'technologiesText'
        : key.startsWith('gallery')
          ? 'gallery'
          : key
    if (!mapped[target]) mapped[target] = message
  }
  return mapped
}

/** Route du formulaire de projet : charge le projet à modifier, ou affiche un formulaire vierge. */
export function ProjectFormPage() {
  const { id } = useParams()
  const projectId = id ? Number(id) : null
  const { data, loading, error, reload } = useApi(
    (signal) => (projectId ? api<{ projects: Project[] }>('/api/admin/projects', { signal }) : Promise.resolve({ projects: [] })),
    [id],
  )

  const project = projectId ? data?.projects.find((item) => item.id === projectId) : undefined
  const notFound = projectId !== null && !loading && !error && !project
  usePageMeta(`${project ? `Modifier ${project.title}` : 'Nouveau projet'} — Administration AFRO DEV`)

  if (loading && !data) return <LoadingBlock label="Chargement du projet…" />
  if (error) return <ErrorBlock message={error} onRetry={reload} />
  if (notFound) {
    return (
      <div className="admin-page">
        <div className="admin-card">
          <h1>Projet introuvable</h1>
          <p>Ce projet n’existe pas ou a été supprimé.</p>
          <Link to="/admin/projets" className="btn btn-primary">
            <ArrowLeft size={16} aria-hidden="true" />
            Retour aux projets
          </Link>
        </div>
      </div>
    )
  }

  return <ProjectForm key={project?.id ?? 'new'} project={project} />
}

function ProjectForm({ project }: { project?: Project }) {
  const editing = Boolean(project)
  const navigate = useNavigate()

  const [values, setValues] = useState<FormState>(() => (project ? projectToForm(project) : emptyForm()))
  const [slugTouched, setSlugTouched] = useState(editing)
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [formError, setFormError] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)
  const [coverUploading, setCoverUploading] = useState(false)
  const [galleryUploading, setGalleryUploading] = useState(false)
  const [uploadError, setUploadError] = useState<string | null>(null)
  const coverInputRef = useRef<HTMLInputElement>(null)
  const galleryInputRef = useRef<HTMLInputElement>(null)

  function clearError(key: string) {
    setErrors((previous) => {
      if (!previous[key]) return previous
      const next = { ...previous }
      delete next[key]
      return next
    })
  }

  function setField<K extends keyof FormState>(key: K, value: FormState[K]) {
    setValues((previous) => ({ ...previous, [key]: value }))
    clearError(key)
    if (key === 'coverImage') clearError('gallery')
  }

  function handleTitle(value: string) {
    setValues((previous) => ({ ...previous, title: value, slug: slugTouched ? previous.slug : slugify(value) }))
    clearError('title')
    if (!slugTouched) clearError('slug')
  }

  async function handleCover(file: File | undefined) {
    if (!file) return
    setUploadError(null)
    setCoverUploading(true)
    try {
      const url = await uploadImage(file)
      setField('coverImage', url)
    } catch (error) {
      setUploadError(errorMessage(error))
    } finally {
      setCoverUploading(false)
    }
  }

  async function handleGallery(files: FileList | null) {
    const list = files ? Array.from(files) : []
    if (list.length === 0) return
    setUploadError(null)
    const room = MAX_GALLERY - values.gallery.length
    if (room <= 0) {
      setUploadError('La galerie est limitée à 12 images.')
      return
    }
    const selected = list.slice(0, room)
    if (list.length > room) setUploadError(`Seules les ${room} premières images ont été ajoutées (12 images maximum dans la galerie).`)
    setGalleryUploading(true)
    try {
      for (const file of selected) {
        const url = await uploadImage(file)
        setValues((previous) => ({ ...previous, gallery: [...previous.gallery, url].slice(0, MAX_GALLERY) }))
        clearError('gallery')
      }
    } catch (error) {
      setUploadError(errorMessage(error))
    } finally {
      setGalleryUploading(false)
    }
  }

  function removeImage(index: number) {
    setValues((previous) => ({ ...previous, gallery: previous.gallery.filter((_, itemIndex) => itemIndex !== index) }))
  }

  function moveImage(index: number, direction: -1 | 1) {
    setValues((previous) => {
      const target = index + direction
      if (target < 0 || target >= previous.gallery.length) return previous
      const gallery = [...previous.gallery]
      ;[gallery[index], gallery[target]] = [gallery[target], gallery[index]]
      return { ...previous, gallery }
    })
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (saving || coverUploading || galleryUploading) return
    setFormError(null)

    const technologies = [...new Set(values.technologiesText.split(/[,;\n]/).map((item) => item.trim()).filter(Boolean))]
    const payload = {
      title: values.title,
      slug: values.slug,
      category: values.category,
      shortDescription: values.shortDescription,
      description: values.description,
      context: values.context,
      features: values.featuresText.split('\n').map((item) => item.trim()).filter(Boolean),
      technologies,
      coverImage: values.coverImage,
      gallery: values.gallery,
      demoUrl: values.demoUrl,
      githubUrl: values.githubUrl,
      status: values.status,
      projectDate: values.projectDate,
      featured: values.featured,
      sortOrder: values.sortOrder === '' ? 0 : Number(values.sortOrder),
    }

    const parsed = projectInputSchema.safeParse(payload)
    if (!parsed.success) {
      setErrors(toFormErrors(fieldErrors(parsed.error)))
      setFormError('Certains champs sont invalides. Corrigez-les puis réessayez.')
      window.scrollTo({ top: 0, behavior: 'smooth' })
      return
    }

    setSaving(true)
    try {
      const result = await api<{ project: Project }>(
        editing && project ? `/api/admin/projects/${project.id}` : '/api/admin/projects',
        { method: editing && project ? 'PUT' : 'POST', body: parsed.data satisfies ProjectInput },
      )
      navigate('/admin/projets', {
        state: {
          notice:
            editing && project
              ? `Le projet « ${result.project.title} » a été mis à jour.`
              : `Le projet « ${result.project.title} » a été créé.`,
        },
      })
    } catch (error) {
      if (error instanceof ApiError && error.fields) setErrors(toFormErrors(error.fields))
      setFormError(errorMessage(error))
      setSaving(false)
      window.scrollTo({ top: 0, behavior: 'smooth' })
    }
  }

  return (
    <div className="admin-page">
      <header className="admin-page-head">
        <div>
          <Link to="/admin/projets" className="back-link">
            <ArrowLeft size={15} aria-hidden="true" />
            Tous les projets
          </Link>
          <h1>{editing ? `Modifier « ${project?.title} »` : 'Nouveau projet'}</h1>
          <p>
            {editing
              ? 'Mettez à jour la fiche publique du projet, ses médias et ses liens.'
              : 'Renseignez la fiche du projet. Il apparaîtra immédiatement sur le site public.'}
          </p>
        </div>
      </header>

      {formError && <Alert tone="error">{formError}</Alert>}

      <form className="project-form" onSubmit={handleSubmit} noValidate>
        <div className="form-layout">
          <div className="form-main">
            <section className="admin-card" aria-labelledby="pf-general">
              <h2 id="pf-general" className="admin-card-title">
                Informations générales
              </h2>

              <Field label="Titre du projet" htmlFor="project-title" error={errors.title} hint={`${values.title.length} / 120 caractères`}>
                <input
                  id="project-title"
                  className="input"
                  type="text"
                  maxLength={120}
                  placeholder="Ex. Folow"
                  value={values.title}
                  onChange={(event) => handleTitle(event.target.value)}
                  aria-invalid={Boolean(errors.title)}
                />
              </Field>

              <div className="form-row">
                <Field
                  label="Slug (adresse de la fiche)"
                  htmlFor="project-slug"
                  error={errors.slug}
                  hint="Généré depuis le titre. Laissez vide pour l’automatiser ; les doublons sont suffixés."
                >
                  <div className="input-prefix">
                    <span aria-hidden="true">/projets/</span>
                    <input
                      id="project-slug"
                      className="input"
                      type="text"
                      maxLength={120}
                      placeholder="folow"
                      value={values.slug}
                      onChange={(event) => {
                        setSlugTouched(true)
                        setField('slug', event.target.value.toLowerCase())
                      }}
                      aria-invalid={Boolean(errors.slug)}
                    />
                  </div>
                </Field>

                <Field label="Catégorie" htmlFor="project-category" error={errors.category}>
                  <input
                    id="project-category"
                    className="input"
                    type="text"
                    maxLength={60}
                    list="project-category-list"
                    placeholder="Ex. Application web"
                    value={values.category}
                    onChange={(event) => setField('category', event.target.value)}
                    aria-invalid={Boolean(errors.category)}
                  />
                  <datalist id="project-category-list">
                    {PROJECT_CATEGORY_SUGGESTIONS.map((suggestion) => (
                      <option key={suggestion} value={suggestion} />
                    ))}
                  </datalist>
                </Field>
              </div>

              <Field
                label="Description courte"
                htmlFor="project-short"
                error={errors.shortDescription}
                hint={`Affichée sur les cartes et en tête de fiche · ${values.shortDescription.length} / 300 caractères`}
              >
                <textarea
                  id="project-short"
                  className="textarea"
                  rows={3}
                  maxLength={300}
                  placeholder="Résumé du projet en une ou deux phrases."
                  value={values.shortDescription}
                  onChange={(event) => setField('shortDescription', event.target.value)}
                  aria-invalid={Boolean(errors.shortDescription)}
                />
              </Field>
            </section>

            <section className="admin-card" aria-labelledby="pf-presentation">
              <h2 id="pf-presentation" className="admin-card-title">
                Présentation détaillée
              </h2>

              <Field label="Contexte" htmlFor="project-context" optional error={errors.context} hint="Le besoin ou la problématique à l’origine du projet.">
                <textarea
                  id="project-context"
                  className="textarea"
                  rows={4}
                  maxLength={4000}
                  value={values.context}
                  onChange={(event) => setField('context', event.target.value)}
                />
              </Field>

              <Field
                label="Description complète"
                htmlFor="project-description"
                optional
                error={errors.description}
                hint="Séparez les paragraphes par une ligne vide."
              >
                <textarea
                  id="project-description"
                  className="textarea"
                  rows={6}
                  maxLength={6000}
                  value={values.description}
                  onChange={(event) => setField('description', event.target.value)}
                />
              </Field>

              <Field
                label="Fonctionnalités clés"
                htmlFor="project-features"
                optional
                error={errors.featuresText}
                hint="Une fonctionnalité par ligne (30 maximum)."
              >
                <textarea
                  id="project-features"
                  className="textarea"
                  rows={6}
                  placeholder={'Tableau de bord avec vue d’ensemble\nSuivi des revenus et dépenses'}
                  value={values.featuresText}
                  onChange={(event) => setField('featuresText', event.target.value)}
                />
              </Field>

              <Field
                label="Technologies"
                htmlFor="project-technologies"
                optional
                error={errors.technologiesText}
                hint="Séparées par des virgules (30 maximum). Elles alimentent aussi les filtres de la page Projets."
              >
                <input
                  id="project-technologies"
                  className="input"
                  type="text"
                  placeholder="React, TypeScript, Vite"
                  value={values.technologiesText}
                  onChange={(event) => setField('technologiesText', event.target.value)}
                />
              </Field>
            </section>

            <section className="admin-card" aria-labelledby="pf-media">
              <h2 id="pf-media" className="admin-card-title">
                Médias
              </h2>

              <Field label="Image de couverture" error={errors.coverImage || uploadError}>
                <div className="media-cover">
                  {values.coverImage ? (
                    <div className="media-cover-preview">
                      <img src={values.coverImage} alt="Aperçu de l’image de couverture" />
                      <div className="media-cover-actions">
                        <button
                          type="button"
                          className="btn btn-light btn-sm"
                          onClick={() => coverInputRef.current?.click()}
                          disabled={coverUploading}
                        >
                          {coverUploading && <span className="spinner spinner--sm" aria-hidden="true" />}
                          {coverUploading ? 'Envoi…' : 'Remplacer'}
                        </button>
                        <button
                          type="button"
                          className="btn btn-light btn-sm btn-danger-text"
                          onClick={() => setField('coverImage', '')}
                          disabled={coverUploading}
                        >
                          <Trash2 size={15} aria-hidden="true" />
                          Retirer
                        </button>
                      </div>
                    </div>
                  ) : (
                    <button
                      type="button"
                      className="media-dropzone"
                      onClick={() => coverInputRef.current?.click()}
                      disabled={coverUploading}
                    >
                      {coverUploading ? <span className="spinner" aria-hidden="true" /> : <ImagePlus size={26} aria-hidden="true" />}
                      <strong>{coverUploading ? 'Envoi de l’image…' : 'Choisir une image de couverture'}</strong>
                      <span>JPG, PNG, WebP, GIF ou AVIF — 5 Mo maximum. Format paysage 16:10 conseillé.</span>
                    </button>
                  )}
                  <input
                    ref={coverInputRef}
                    type="file"
                    accept={IMAGE_ACCEPT}
                    hidden
                    onChange={(event) => {
                      const file = event.target.files?.[0]
                      event.target.value = ''
                      void handleCover(file)
                    }}
                  />
                </div>
              </Field>

              <Field
                label="Galerie d’images"
                optional
                error={errors.gallery}
                hint="Captures d’écran ou visuels du projet, affichés dans l’ordre ci-dessous."
              >
                <div className="gallery-editor">
                  {values.gallery.length > 0 && (
                    <ul className="gallery-editor-grid">
                      {values.gallery.map((image, index) => (
                        <li key={`${image}-${index}`} className="gallery-editor-item">
                          <img src={image} alt={`Image ${index + 1} de la galerie`} />
                          <span className="gallery-editor-index" aria-hidden="true">
                            {index + 1}
                          </span>
                          <div className="gallery-editor-tools">
                            <button
                              type="button"
                              className="icon-btn icon-btn--onmedia"
                              onClick={() => moveImage(index, -1)}
                              disabled={index === 0}
                              aria-label={`Déplacer l’image ${index + 1} vers la gauche`}
                              title="Déplacer à gauche"
                            >
                              <ChevronLeft size={16} aria-hidden="true" />
                            </button>
                            <button
                              type="button"
                              className="icon-btn icon-btn--onmedia"
                              onClick={() => moveImage(index, 1)}
                              disabled={index === values.gallery.length - 1}
                              aria-label={`Déplacer l’image ${index + 1} vers la droite`}
                              title="Déplacer à droite"
                            >
                              <ChevronRight size={16} aria-hidden="true" />
                            </button>
                            <button
                              type="button"
                              className="icon-btn icon-btn--onmedia icon-btn--danger"
                              onClick={() => removeImage(index)}
                              aria-label={`Supprimer l’image ${index + 1}`}
                              title="Supprimer l’image"
                            >
                              <Trash2 size={15} aria-hidden="true" />
                            </button>
                          </div>
                        </li>
                      ))}
                    </ul>
                  )}
                  <div className="gallery-editor-add">
                    <button
                      type="button"
                      className="btn btn-outline btn-sm"
                      onClick={() => galleryInputRef.current?.click()}
                      disabled={galleryUploading || values.gallery.length >= MAX_GALLERY}
                    >
                      {galleryUploading ? (
                        <span className="spinner spinner--sm" aria-hidden="true" />
                      ) : (
                        <Images size={16} aria-hidden="true" />
                      )}
                      {galleryUploading ? 'Envoi des images…' : 'Ajouter des images'}
                    </button>
                    <span className="field-hint">
                      {values.gallery.length} / {MAX_GALLERY} images
                    </span>
                  </div>
                  <input
                    ref={galleryInputRef}
                    type="file"
                    accept={IMAGE_ACCEPT}
                    multiple
                    hidden
                    onChange={(event) => {
                      const files = event.target.files
                      void handleGallery(files)
                      event.target.value = ''
                    }}
                  />
                </div>
              </Field>
            </section>

            <section className="admin-card" aria-labelledby="pf-links">
              <h2 id="pf-links" className="admin-card-title">
                Liens externes
              </h2>
              <div className="form-row">
                <Field
                  label="Lien de démonstration"
                  htmlFor="project-demo"
                  optional
                  error={errors.demoUrl}
                  hint="Adresse https://… de l’application en ligne."
                >
                  <input
                    id="project-demo"
                    className="input"
                    type="url"
                    maxLength={500}
                    placeholder="https://mon-projet.vercel.app"
                    value={values.demoUrl}
                    onChange={(event) => setField('demoUrl', event.target.value)}
                    aria-invalid={Boolean(errors.demoUrl)}
                  />
                </Field>
                <Field
                  label="Dépôt GitHub"
                  htmlFor="project-github"
                  optional
                  error={errors.githubUrl}
                  hint="Adresse https://github.com/… du code source."
                >
                  <input
                    id="project-github"
                    className="input"
                    type="url"
                    maxLength={500}
                    placeholder="https://github.com/utilisateur/depot"
                    value={values.githubUrl}
                    onChange={(event) => setField('githubUrl', event.target.value)}
                    aria-invalid={Boolean(errors.githubUrl)}
                  />
                </Field>
              </div>
            </section>
          </div>

          <aside className="form-side" aria-label="Publication">
            <div className="admin-card form-side-card">
              <h2 className="admin-card-title">Publication</h2>

              <Field label="Statut" htmlFor="project-status" error={errors.status}>
                <select
                  id="project-status"
                  className="select"
                  value={values.status}
                  onChange={(event) => setField('status', event.target.value)}
                >
                  {PROJECT_STATUSES.map((status) => (
                    <option key={status.value} value={status.value}>
                      {status.label}
                    </option>
                  ))}
                </select>
              </Field>

              <div className="form-row">
                <Field label="Date du projet" htmlFor="project-date" optional error={errors.projectDate} hint="Mois et année.">
                  <input
                    id="project-date"
                    className="input"
                    type="month"
                    value={values.projectDate}
                    onChange={(event) => setField('projectDate', event.target.value)}
                    aria-invalid={Boolean(errors.projectDate)}
                  />
                </Field>
                <Field label="Ordre d’affichage" htmlFor="project-order" error={errors.sortOrder} hint="Plus petit = plus haut.">
                  <input
                    id="project-order"
                    className="input"
                    type="number"
                    min={0}
                    max={9999}
                    step={1}
                    value={values.sortOrder}
                    onChange={(event) => setField('sortOrder', event.target.value)}
                    aria-invalid={Boolean(errors.sortOrder)}
                  />
                </Field>
              </div>

              <label className="switch-field">
                <input
                  type="checkbox"
                  checked={values.featured}
                  onChange={(event) => setField('featured', event.target.checked)}
                />
                <span className="switch" aria-hidden="true" />
                <span className="switch-text">
                  <strong>Mettre à la une</strong>
                  <small>Affiché dans la sélection de la page d’accueil.</small>
                </span>
              </label>

              <div className="form-side-actions">
                <button type="submit" className="btn btn-primary btn-block" disabled={saving || coverUploading || galleryUploading}>
                  {saving ? <span className="spinner spinner--sm" aria-hidden="true" /> : <Save size={16} aria-hidden="true" />}
                  {saving ? 'Enregistrement…' : editing ? 'Enregistrer les modifications' : 'Créer le projet'}
                </button>
                <Link to="/admin/projets" className="btn btn-ghost btn-block">
                  Annuler
                </Link>
              </div>
            </div>
          </aside>
        </div>
      </form>
    </div>
  )
}
