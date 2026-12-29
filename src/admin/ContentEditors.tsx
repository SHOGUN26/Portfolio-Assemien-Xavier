import { Plus, X } from 'lucide-react'
import { SOCIAL_ICONS as SOCIAL_ICON_OPTIONS, TECH_GROUP_ICONS as TECH_ICON_OPTIONS } from '../../shared/constants.ts'
import type { SiteContent } from '../../shared/schemas.ts'
import { Alert } from '../components/Alert'
import { Field } from '../components/Field'
import { uid } from '../lib/format'
import { ItemTools, SaveBar, moveItem, useSectionDraft } from './content-shared'

type Skills = SiteContent['skills']
type Timeline = SiteContent['timeline']
type Socials = SiteContent['socials']
type Group = Skills['groups'][number]
type GroupIcon = Group['icon']
type TimelineItem = Timeline['items'][number]
type SocialItem = Socials['items'][number]
type SocialIcon = SocialItem['icon']

/** Onglet « Compétences » : groupes de technologies (icône, titre, description, liste d'outils sans niveaux). */
export function SkillsEditor({ initial, onSaved }: { initial: Skills; onSaved: (value: Skills) => void }) {
  const { draft, setDraft, errors, clearError, formError, saving, dirty, submit } = useSectionDraft('skills', initial, onSaved)

  function updateGroup(index: number, patch: Partial<Group>) {
    setDraft((previous) => ({ ...previous, groups: previous.groups.map((group, i) => (i === index ? { ...group, ...patch } : group)) }))
    clearError('groups')
  }

  function addGroup() {
    setDraft((previous) => ({
      ...previous,
      groups: [...previous.groups, { id: uid(), icon: 'code', title: '', description: '', items: [] }],
    }))
    clearError('groups')
  }

  function removeGroup(index: number) {
    setDraft((previous) => ({ ...previous, groups: previous.groups.filter((_, i) => i !== index) }))
  }

  function moveGroup(index: number, direction: -1 | 1) {
    setDraft((previous) => ({ ...previous, groups: moveItem(previous.groups, index, direction) }))
  }

  function addItem(groupIndex: number) {
    setDraft((previous) => ({
      ...previous,
      groups: previous.groups.map((group, i) =>
        i === groupIndex ? { ...group, items: [...group.items, { id: uid(), name: '', note: '' }] } : group,
      ),
    }))
    clearError('groups')
  }

  function removeItem(groupIndex: number, itemIndex: number) {
    setDraft((previous) => ({
      ...previous,
      groups: previous.groups.map((group, i) =>
        i === groupIndex ? { ...group, items: group.items.filter((_, j) => j !== itemIndex) } : group,
      ),
    }))
  }

  return (
    <form className="content-form" onSubmit={submit} noValidate>
      <SaveBar dirty={dirty} saving={saving} label="Enregistrer les compétences" />
      {formError && <Alert tone="error">{formError}</Alert>}

      <section className="admin-card" aria-labelledby="skills-groups-title">
        <div className="admin-card-head">
          <div>
            <h2 id="skills-groups-title" className="admin-card-title">
              Groupes de technologies
            </h2>
            <p className="admin-card-sub">
              Affichés dans la section « Technologies » de l’accueil. Les titres de la section se modifient dans l’onglet
              « Profil & textes ».
            </p>
          </div>
        </div>
        {errors.groups && (
          <p className="field-error" role="alert">
            {errors.groups}
          </p>
        )}

        <div className="list-editor">
          {draft.groups.map((group, index) => (
            <div key={group.id} className="editor-card">
              <div className="editor-card-head">
                <span className="editor-card-index">Groupe {index + 1}</span>
                <ItemTools
                  index={index}
                  total={draft.groups.length}
                  label={`le groupe ${index + 1}`}
                  onMove={(direction) => moveGroup(index, direction)}
                  onRemove={() => removeGroup(index)}
                />
              </div>

              <div className="form-row form-row--icon">
                <Field label="Icône" htmlFor={`grp-icon-${group.id}`}>
                  <select
                    id={`grp-icon-${group.id}`}
                    className="select"
                    value={group.icon}
                    onChange={(event) => updateGroup(index, { icon: event.target.value as GroupIcon })}
                  >
                    {TECH_ICON_OPTIONS.map((option) => (
                      <option key={option.value} value={option.value}>
                        {option.label}
                      </option>
                    ))}
                  </select>
                </Field>
                <Field label="Titre du groupe" htmlFor={`grp-title-${group.id}`}>
                  <input
                    id={`grp-title-${group.id}`}
                    className="input"
                    maxLength={80}
                    placeholder="Ex. Langages de programmation"
                    value={group.title}
                    onChange={(event) => updateGroup(index, { title: event.target.value })}
                  />
                </Field>
              </div>

              <Field label="Description" htmlFor={`grp-desc-${group.id}`} optional>
                <input
                  id={`grp-desc-${group.id}`}
                  className="input"
                  maxLength={240}
                  placeholder="Une phrase pour présenter ce groupe."
                  value={group.description}
                  onChange={(event) => updateGroup(index, { description: event.target.value })}
                />
              </Field>

              <Field label={`Technologies (${group.items.length})`} hint="Un nom et une précision facultative (ex. « API », « front-end »). Aucun niveau de maîtrise n’est affiché.">
                <div className="list-editor">
                  {group.items.map((item, itemIndex) => (
                    <div key={item.id} className="list-row list-row--tech">
                      <input
                        className="input"
                        maxLength={60}
                        placeholder="Nom (ex. React)"
                        aria-label={`Technologie ${itemIndex + 1} du groupe ${index + 1}`}
                        value={item.name}
                        onChange={(event) =>
                          updateGroup(index, {
                            items: group.items.map((entry, j) => (j === itemIndex ? { ...entry, name: event.target.value } : entry)),
                          })
                        }
                      />
                      <input
                        className="input"
                        maxLength={60}
                        placeholder="Précision (facultatif)"
                        aria-label={`Précision pour la technologie ${itemIndex + 1} du groupe ${index + 1}`}
                        value={item.note}
                        onChange={(event) =>
                          updateGroup(index, {
                            items: group.items.map((entry, j) => (j === itemIndex ? { ...entry, note: event.target.value } : entry)),
                          })
                        }
                      />
                      <button
                        type="button"
                        className="icon-btn icon-btn--danger"
                        aria-label={`Retirer la technologie ${itemIndex + 1} du groupe ${index + 1}`}
                        title="Retirer"
                        onClick={() => removeItem(index, itemIndex)}
                      >
                        <X size={16} aria-hidden="true" />
                      </button>
                    </div>
                  ))}
                  <div>
                    <button
                      type="button"
                      className="btn btn-outline btn-sm"
                      disabled={group.items.length >= 40}
                      onClick={() => addItem(index)}
                    >
                      <Plus size={15} aria-hidden="true" />
                      Ajouter une technologie
                    </button>
                  </div>
                </div>
              </Field>
            </div>
          ))}

          <div>
            <button type="button" className="btn btn-outline" disabled={draft.groups.length >= 8} onClick={addGroup}>
              <Plus size={16} aria-hidden="true" />
              Ajouter un groupe
            </button>
          </div>
        </div>
      </section>

      <div className="content-form-foot">
        <SaveBar dirty={dirty} saving={saving} label="Enregistrer les compétences" />
      </div>
    </form>
  )
}

/** Onglet « Parcours » : étapes de la timeline (période, intitulé, organisation, description, tag). */
export function TimelineEditor({ initial, onSaved }: { initial: Timeline; onSaved: (value: Timeline) => void }) {
  const { draft, setDraft, errors, clearError, formError, saving, dirty, submit } = useSectionDraft('timeline', initial, onSaved)

  function updateItem(index: number, patch: Partial<TimelineItem>) {
    setDraft((previous) => ({ ...previous, items: previous.items.map((item, i) => (i === index ? { ...item, ...patch } : item)) }))
    clearError('items')
  }

  function addItem() {
    setDraft((previous) => ({
      ...previous,
      items: [...previous.items, { id: uid(), period: '', title: '', organization: '', description: '', tag: '' }],
    }))
    clearError('items')
  }

  return (
    <form className="content-form" onSubmit={submit} noValidate>
      <SaveBar dirty={dirty} saving={saving} label="Enregistrer le parcours" />
      {formError && <Alert tone="error">{formError}</Alert>}

      <section className="admin-card" aria-labelledby="timeline-items-title">
        <div className="admin-card-head">
          <div>
            <h2 id="timeline-items-title" className="admin-card-title">
              Étapes du parcours
            </h2>
            <p className="admin-card-sub">
              Affichées dans l’ordre de la liste sur la page d’accueil. Les titres de la section se modifient dans l’onglet
              « Profil & textes ».
            </p>
          </div>
        </div>
        {errors.items && (
          <p className="field-error" role="alert">
            {errors.items}
          </p>
        )}

        <div className="list-editor">
          {draft.items.map((item, index) => (
            <div key={item.id} className="editor-card">
              <div className="editor-card-head">
                <span className="editor-card-index">Étape {index + 1}</span>
                <ItemTools
                  index={index}
                  total={draft.items.length}
                  label={`l’étape ${index + 1}`}
                  onMove={(direction) => setDraft((previous) => ({ ...previous, items: moveItem(previous.items, index, direction) }))}
                  onRemove={() => setDraft((previous) => ({ ...previous, items: previous.items.filter((_, i) => i !== index) }))}
                />
              </div>

              <div className="form-row">
                <Field label="Période" htmlFor={`tl-period-${item.id}`} hint="Ex. « 2024 — 2025 » ou « 2026 ».">
                  <input
                    id={`tl-period-${item.id}`}
                    className="input"
                    maxLength={60}
                    value={item.period}
                    onChange={(event) => updateItem(index, { period: event.target.value })}
                  />
                </Field>
                <Field label="Tag" htmlFor={`tl-tag-${item.id}`} optional hint="Ex. Front-end, Back-end, Full-stack.">
                  <input
                    id={`tl-tag-${item.id}`}
                    className="input"
                    maxLength={40}
                    value={item.tag}
                    onChange={(event) => updateItem(index, { tag: event.target.value })}
                  />
                </Field>
              </div>

              <div className="form-row">
                <Field label="Intitulé" htmlFor={`tl-title-${item.id}`}>
                  <input
                    id={`tl-title-${item.id}`}
                    className="input"
                    maxLength={120}
                    value={item.title}
                    onChange={(event) => updateItem(index, { title: event.target.value })}
                  />
                </Field>
                <Field label="Organisation" htmlFor={`tl-org-${item.id}`} optional>
                  <input
                    id={`tl-org-${item.id}`}
                    className="input"
                    maxLength={120}
                    placeholder="Ex. Projets personnels"
                    value={item.organization}
                    onChange={(event) => updateItem(index, { organization: event.target.value })}
                  />
                </Field>
              </div>

              <Field label="Description" htmlFor={`tl-desc-${item.id}`} optional>
                <textarea
                  id={`tl-desc-${item.id}`}
                  className="textarea"
                  rows={3}
                  maxLength={1200}
                  value={item.description}
                  onChange={(event) => updateItem(index, { description: event.target.value })}
                />
              </Field>
            </div>
          ))}

          <div>
            <button type="button" className="btn btn-outline" disabled={draft.items.length >= 30} onClick={addItem}>
              <Plus size={16} aria-hidden="true" />
              Ajouter une étape
            </button>
          </div>
        </div>
      </section>

      <div className="content-form-foot">
        <SaveBar dirty={dirty} saving={saving} label="Enregistrer le parcours" />
      </div>
    </form>
  )
}

/** Onglet « Réseaux & contacts » : liens sociaux affichés dans le hero, le pied de page et la page contact. */
export function SocialsEditor({ initial, onSaved }: { initial: Socials; onSaved: (value: Socials) => void }) {
  const { draft, setDraft, errors, clearError, formError, saving, dirty, submit } = useSectionDraft('socials', initial, onSaved)

  function updateItem(index: number, patch: Partial<SocialItem>) {
    setDraft((previous) => ({ ...previous, items: previous.items.map((item, i) => (i === index ? { ...item, ...patch } : item)) }))
    clearError('items')
  }

  function addItem() {
    setDraft((previous) => ({
      ...previous,
      items: [...previous.items, { id: uid(), label: '', url: '', icon: 'globe' }],
    }))
    clearError('items')
  }

  return (
    <form className="content-form" onSubmit={submit} noValidate>
      <SaveBar dirty={dirty} saving={saving} label="Enregistrer les réseaux" />
      {formError && <Alert tone="error">{formError}</Alert>}

      <section className="admin-card" aria-labelledby="socials-title">
        <h2 id="socials-title" className="admin-card-title">
          Réseaux et contacts
        </h2>
        <p className="admin-card-sub">
          Liens affichés sur l’accueil (sous les boutons), dans le pied de page et sur la page Contact. L’e-mail, le téléphone
          et la localisation principaux se règlent dans l’onglet « Profil & textes ».
        </p>
        {errors.items && (
          <p className="field-error" role="alert">
            {errors.items}
          </p>
        )}

        <div className="list-editor">
          {draft.items.length === 0 && <p className="field-hint">Aucun réseau enregistré. Ajoutez un lien (GitHub, LinkedIn, e-mail…).</p>}
          {draft.items.map((item, index) => (
            <div key={item.id} className="editor-card">
              <div className="editor-card-head">
                <span className="editor-card-index">Lien {index + 1}</span>
                <ItemTools
                  index={index}
                  total={draft.items.length}
                  label={`le lien ${index + 1}`}
                  onMove={(direction) => setDraft((previous) => ({ ...previous, items: moveItem(previous.items, index, direction) }))}
                  onRemove={() => setDraft((previous) => ({ ...previous, items: previous.items.filter((_, i) => i !== index) }))}
                />
              </div>
              <div className="form-row form-row--social">
                <Field label="Icône" htmlFor={`soc-icon-${item.id}`}>
                  <select
                    id={`soc-icon-${item.id}`}
                    className="select"
                    value={item.icon}
                    onChange={(event) => updateItem(index, { icon: event.target.value as SocialIcon })}
                  >
                    {SOCIAL_ICON_OPTIONS.map((option) => (
                      <option key={option.value} value={option.value}>
                        {option.label}
                      </option>
                    ))}
                  </select>
                </Field>
                <Field label="Libellé" htmlFor={`soc-label-${item.id}`}>
                  <input
                    id={`soc-label-${item.id}`}
                    className="input"
                    maxLength={40}
                    placeholder="Ex. GitHub"
                    value={item.label}
                    onChange={(event) => updateItem(index, { label: event.target.value })}
                  />
                </Field>
                <Field label="Lien" htmlFor={`soc-url-${item.id}`} hint="https://…, mailto:… ou chemin interne (/contact).">
                  <input
                    id={`soc-url-${item.id}`}
                    className="input"
                    maxLength={500}
                    placeholder="https://github.com/…"
                    value={item.url}
                    onChange={(event) => updateItem(index, { url: event.target.value })}
                  />
                </Field>
              </div>
            </div>
          ))}

          <div>
            <button type="button" className="btn btn-outline" disabled={draft.items.length >= 15} onClick={addItem}>
              <Plus size={16} aria-hidden="true" />
              Ajouter un réseau
            </button>
          </div>
        </div>
      </section>

      <div className="content-form-foot">
        <SaveBar dirty={dirty} saving={saving} label="Enregistrer les réseaux" />
      </div>
    </form>
  )
}
