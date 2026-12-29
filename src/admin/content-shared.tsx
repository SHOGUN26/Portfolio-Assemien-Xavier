import { ArrowDown, ArrowUp, Save, Trash2 } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { contentSchemas, fieldErrors, type ContentKey, type SiteContent } from '../../shared/schemas.ts'
import { ApiError, api } from '../lib/api'
import { errorMessage } from '../lib/format'

/** Ne conserve que la clé de premier niveau (groups.2.items.4.name → groups). */
function topLevelErrors(raw: Record<string, string>): Record<string, string> {
  const mapped: Record<string, string> = {}
  for (const [path, message] of Object.entries(raw)) {
    const key = path.split('.')[0] || '_form'
    if (!mapped[key]) mapped[key] = message
  }
  return mapped
}

/** État d'édition d'une section de contenu : brouillon, validation zod, sauvegarde PUT et indicateur de modifications. */
export function useSectionDraft<K extends ContentKey>(
  key: K,
  initial: SiteContent[K],
  onSaved: (value: SiteContent[K]) => void,
) {
  const [draft, setDraft] = useState<SiteContent[K]>(initial)
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [formError, setFormError] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)
  const dirty = JSON.stringify(draft) !== JSON.stringify(initial)

  function clearError(field: string) {
    setErrors((previous) => {
      if (!previous[field]) return previous
      const next = { ...previous }
      delete next[field]
      return next
    })
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (saving) return
    setErrors({})
    setFormError(null)

    const parsed = contentSchemas[key].safeParse(draft)
    if (!parsed.success) {
      setErrors(topLevelErrors(fieldErrors(parsed.error)))
      setFormError('Certains champs sont invalides. Corrigez-les puis réessayez.')
      window.scrollTo({ top: 0, behavior: 'smooth' })
      return
    }

    setSaving(true)
    try {
      const result = await api<{ key: K; value: SiteContent[K] }>(`/api/admin/content/${key}`, {
        method: 'PUT',
        body: parsed.data,
      })
      setDraft(result.value)
      onSaved(result.value)
    } catch (error) {
      if (error instanceof ApiError && error.fields) setErrors(topLevelErrors(error.fields))
      setFormError(errorMessage(error))
    } finally {
      setSaving(false)
    }
  }

  return { draft, setDraft, errors, clearError, formError, saving, dirty, submit }
}

/** Barre d'enregistrement collante : état du brouillon + bouton Enregistrer. */
export function SaveBar({ dirty, saving, label = 'Enregistrer' }: { dirty: boolean; saving: boolean; label?: string }) {
  return (
    <div className="savebar">
      <p className={`savebar-status ${dirty ? 'is-dirty' : ''}`} role="status">
        {dirty ? 'Modifications non enregistrées' : 'Tout est à jour'}
      </p>
      <button type="submit" className="btn btn-primary" disabled={saving || !dirty}>
        {saving ? <span className="spinner spinner--sm" aria-hidden="true" /> : <Save size={16} aria-hidden="true" />}
        {saving ? 'Enregistrement…' : label}
      </button>
    </div>
  )
}

/** Boutons Monter / Descendre / Supprimer d'un élément de liste éditable. */
export function ItemTools({
  index,
  total,
  onMove,
  onRemove,
  label,
}: {
  index: number
  total: number
  onMove: (direction: -1 | 1) => void
  onRemove: () => void
  label: string
}) {
  return (
    <div className="item-tools">
      <button
        type="button"
        className="icon-btn"
        onClick={() => onMove(-1)}
        disabled={index === 0}
        aria-label={`Monter ${label}`}
        title="Monter"
      >
        <ArrowUp size={16} aria-hidden="true" />
      </button>
      <button
        type="button"
        className="icon-btn"
        onClick={() => onMove(1)}
        disabled={index === total - 1}
        aria-label={`Descendre ${label}`}
        title="Descendre"
      >
        <ArrowDown size={16} aria-hidden="true" />
      </button>
      <button
        type="button"
        className="icon-btn icon-btn--danger"
        onClick={onRemove}
        aria-label={`Supprimer ${label}`}
        title="Supprimer"
      >
        <Trash2 size={16} aria-hidden="true" />
      </button>
    </div>
  )
}

/** Déplace un élément d'une liste (retourne la même liste si la cible est hors limites). */
export function moveItem<T>(list: T[], index: number, direction: -1 | 1): T[] {
  const target = index + direction
  if (target < 0 || target >= list.length) return list
  const next = [...list]
  ;[next[index], next[target]] = [next[target], next[index]]
  return next
}
