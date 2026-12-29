import { Globe, Layers, Plus, ScrollText, Trash2, Upload, UserRound, X, type LucideIcon } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import type { ContentKey, Profile, SiteContent } from '../../shared/schemas.ts'
import { Alert } from '../components/Alert'
import { Field } from '../components/Field'
import { ErrorBlock, LoadingBlock } from '../components/States'
import { api, uploadImage } from '../lib/api'
import { errorMessage, uid } from '../lib/format'
import { useApi, usePageMeta } from '../lib/hooks'
import { ItemTools, SaveBar, moveItem, useSectionDraft } from './content-shared'
import { SkillsEditor, SocialsEditor, TimelineEditor } from './ContentEditors'

const TABS: { key: ContentKey; label: string; icon: LucideIcon }[] = [
  { key: 'profile', label: 'Profil & textes', icon: UserRound },
  { key: 'skills', label: 'Compétences', icon: Layers },
  { key: 'timeline', label: 'Parcours', icon: ScrollText },
  { key: 'socials', label: 'Réseaux & contacts', icon: Globe },
]

const IMAGE_ACCEPT = 'image/jpeg,image/png,image/webp,image/gif,image/avif'

/** Gestion du contenu administrable : profil et textes, compétences, parcours, réseaux. */
export function AdminContentPage() {
  usePageMeta('Contenu — Administration AFRO DEV')
  const { data, loading, error, reload } = useApi((signal) => api<SiteContent>('/api/admin/content', { signal }))

  const [saved, setSaved] = useState<SiteContent | null>(null)
  const [tab, setTab] = useState<ContentKey>('profile')
  const [notice, setNotice] = useState<string | null>(null)

  // Les données enregistrées localement prennent le pas sur la réponse initiale de l'API.
  const content = saved ?? data

  useEffect(() => {
    if (data) setSaved(null)
  }, [data])

  function handleSaved<K extends ContentKey>(key: K, value: SiteContent[K]) {
    setSaved((previous) => {
      const base = previous ?? data
      return base ? ({ ...base, [key]: value } as SiteContent) : base
    })
    setNotice('Modifications enregistrées. Le site public est à jour.')
  }

  return (
    <div className="admin-page">
      <header className="admin-page-head">
        <div>
          <h1>Contenu du site</h1>
          <p>Textes, compétences, parcours et coordonnées affichés sur le site public. Chaque onglet s’enregistre séparément.</p>
        </div>
      </header>

      {loading && !content ? (
        <LoadingBlock label="Chargement du contenu…" />
      ) : error && !content ? (
        <ErrorBlock message={error} onRetry={reload} />
      ) : content ? (
        <>
          <div className="tabs" role="tablist" aria-label="Sections de contenu">
            {TABS.map((item) => {
              const Icon = item.icon
              const active = tab === item.key
              return (
                <button
                  key={item.key}
                  type="button"
                  role="tab"
                  id={`tab-${item.key}`}
                  aria-selected={active}
                  aria-controls={`panel-${item.key}`}
                  className={`tab ${active ? 'is-active' : ''}`}
                  onClick={() => {
                    setTab(item.key)
                    setNotice(null)
                  }}
                >
                  <Icon size={16} aria-hidden="true" />
                  {item.label}
                </button>
              )
            })}
          </div>

          {notice && <Alert tone="success">{notice}</Alert>}

          <div id={`panel-${tab}`} role="tabpanel" aria-labelledby={`tab-${tab}`}>
            {tab === 'profile' && <ProfileEditor initial={content.profile} onSaved={(value) => handleSaved('profile', value)} />}
            {tab === 'skills' && <SkillsEditor initial={content.skills} onSaved={(value) => handleSaved('skills', value)} />}
            {tab === 'timeline' && <TimelineEditor initial={content.timeline} onSaved={(value) => handleSaved('timeline', value)} />}
            {tab === 'socials' && <SocialsEditor initial={content.socials} onSaved={(value) => handleSaved('socials', value)} />}
          </div>
        </>
      ) : null}
    </div>
  )
}

/** Onglet « Profil & textes » : identité, hero, à propos, titres de sections, CTA, contact, SEO et mentions légales. */
function ProfileEditor({ initial, onSaved }: { initial: Profile; onSaved: (value: Profile) => void }) {
  const { draft, setDraft, errors, clearError, formError, saving, dirty, submit } = useSectionDraft('profile', initial, onSaved)
  const [uploading, setUploading] = useState(false)
  const [uploadError, setUploadError] = useState<string | null>(null)
  const portraitInputRef = useRef<HTMLInputElement>(null)

  function set<K extends keyof Profile>(key: K, value: Profile[K]) {
    setDraft((previous) => ({ ...previous, [key]: value }))
    clearError(key)
  }

  function e(key: keyof Profile): string | undefined {
    return errors[key]
  }

  async function handlePortrait(file: File | undefined) {
    if (!file) return
    setUploadError(null)
    setUploading(true)
    try {
      const url = await uploadImage(file)
      set('heroPortrait', url)
    } catch (error) {
      setUploadError(errorMessage(error))
    } finally {
      setUploading(false)
    }
  }

  return (
    <form className="content-form" onSubmit={submit} noValidate>
      <SaveBar dirty={dirty} saving={saving} label="Enregistrer le profil" />
      {formError && <Alert tone="error">{formError}</Alert>}

      <section className="admin-card" aria-labelledby="content-identity">
        <h2 id="content-identity" className="admin-card-title">
          Identité
        </h2>
        <div className="form-row">
          <Field label="Nom complet" htmlFor="pf-fullName" error={e('fullName')}>
            <input id="pf-fullName" className="input" maxLength={120} value={draft.fullName} onChange={(event) => set('fullName', event.target.value)} />
          </Field>
          <Field label="Alias / marque" htmlFor="pf-alias" error={e('alias')}>
            <input id="pf-alias" className="input" maxLength={60} value={draft.alias} onChange={(event) => set('alias', event.target.value)} />
          </Field>
        </div>
        <div className="form-row">
          <Field label="Identité professionnelle" htmlFor="pf-role" error={e('role')}>
            <input id="pf-role" className="input" maxLength={100} value={draft.role} onChange={(event) => set('role', event.target.value)} />
          </Field>
          <Field label="E-mail de contact" htmlFor="pf-email" optional error={e('email')}>
            <input id="pf-email" className="input" type="email" maxLength={200} value={draft.email} onChange={(event) => set('email', event.target.value)} />
          </Field>
        </div>
        <div className="form-row">
          <Field label="Téléphone" htmlFor="pf-phone" optional error={e('phone')}>
            <input id="pf-phone" className="input" maxLength={40} value={draft.phone} onChange={(event) => set('phone', event.target.value)} />
          </Field>
          <Field label="Localisation" htmlFor="pf-location" optional error={e('location')}>
            <input id="pf-location" className="input" maxLength={100} placeholder="Ex. Abidjan, Côte d’Ivoire" value={draft.location} onChange={(event) => set('location', event.target.value)} />
          </Field>
        </div>
      </section>

      <section className="admin-card" aria-labelledby="content-hero">
        <h2 id="content-hero" className="admin-card-title">
          Accueil (hero)
        </h2>
        <Field label="Grand titre" htmlFor="pf-heroTitle" error={e('heroTitle')} hint="Entourez un mot d’astérisques pour le mettre en italique : *texte*.">
          <input id="pf-heroTitle" className="input" maxLength={160} value={draft.heroTitle} onChange={(event) => set('heroTitle', event.target.value)} />
        </Field>
        <Field label="Phrase d’accroche" htmlFor="pf-tagline" error={e('tagline')}>
          <textarea id="pf-tagline" className="textarea" rows={3} maxLength={400} value={draft.tagline} onChange={(event) => set('tagline', event.target.value)} />
        </Field>
        <div className="form-row">
          <Field label="Note de disponibilité" htmlFor="pf-heroNote" optional error={e('heroNote')} hint="Affichée dans la pastille au-dessus du titre. Laissez vide pour la masquer.">
            <input id="pf-heroNote" className="input" maxLength={120} value={draft.heroNote} onChange={(event) => set('heroNote', event.target.value)} />
          </Field>
          <Field label="Texte alternatif du portrait" htmlFor="pf-heroPortraitAlt" optional error={e('heroPortraitAlt')}>
            <input id="pf-heroPortraitAlt" className="input" maxLength={160} value={draft.heroPortraitAlt} onChange={(event) => set('heroPortraitAlt', event.target.value)} />
          </Field>
        </div>
        <div className="form-row">
          <Field label="Libellé du bouton principal" htmlFor="pf-heroPrimaryLabel" error={e('heroPrimaryLabel')}>
            <input id="pf-heroPrimaryLabel" className="input" maxLength={40} value={draft.heroPrimaryLabel} onChange={(event) => set('heroPrimaryLabel', event.target.value)} />
          </Field>
          <Field label="Libellé du bouton secondaire" htmlFor="pf-heroSecondaryLabel" error={e('heroSecondaryLabel')}>
            <input id="pf-heroSecondaryLabel" className="input" maxLength={40} value={draft.heroSecondaryLabel} onChange={(event) => set('heroSecondaryLabel', event.target.value)} />
          </Field>
        </div>

        <Field label="Portrait" error={uploadError} hint="Laissez vide pour conserver le visuel de remplacement. JPG, PNG, WebP, GIF ou AVIF — 5 Mo maximum.">
          <div className="portrait-editor">
            <img
              className="portrait-editor-preview"
              src={draft.heroPortrait || '/images/portrait-placeholder.svg'}
              alt="Aperçu du portrait affiché sur l’accueil"
            />
            <div className="portrait-editor-side">
              <p className="field-hint">
                {draft.heroPortrait
                  ? 'Portrait actuel affiché dans la partie gauche de l’accueil (format 4:5 conseillé).'
                  : 'Aucun portrait personnalisé : le visuel de remplacement est affiché sur l’accueil.'}
              </p>
              <div className="portrait-editor-actions">
                <button type="button" className="btn btn-outline btn-sm" onClick={() => portraitInputRef.current?.click()} disabled={uploading}>
                  {uploading ? <span className="spinner spinner--sm" aria-hidden="true" /> : <Upload size={15} aria-hidden="true" />}
                  {uploading ? 'Envoi…' : draft.heroPortrait ? 'Remplacer le portrait' : 'Téléverser un portrait'}
                </button>
                {draft.heroPortrait && (
                  <button type="button" className="btn btn-ghost btn-sm btn-danger-text" onClick={() => set('heroPortrait', '')} disabled={uploading}>
                    <Trash2 size={15} aria-hidden="true" />
                    Retirer
                  </button>
                )}
              </div>
              <input
                ref={portraitInputRef}
                type="file"
                accept={IMAGE_ACCEPT}
                hidden
                onChange={(event) => {
                  const file = event.target.files?.[0]
                  event.target.value = ''
                  void handlePortrait(file)
                }}
              />
            </div>
          </div>
        </Field>
      </section>

      <section className="admin-card" aria-labelledby="content-about">
        <h2 id="content-about" className="admin-card-title">
          Section À propos
        </h2>
        <div className="form-row">
          <Field label="Surtitre" htmlFor="pf-aboutKicker" optional error={e('aboutKicker')}>
            <input id="pf-aboutKicker" className="input" maxLength={40} value={draft.aboutKicker} onChange={(event) => set('aboutKicker', event.target.value)} />
          </Field>
          <Field label="Titre" htmlFor="pf-aboutTitle" error={e('aboutTitle')} hint="Les *astérisques* mettent le texte en italique.">
            <input id="pf-aboutTitle" className="input" maxLength={120} value={draft.aboutTitle} onChange={(event) => set('aboutTitle', event.target.value)} />
          </Field>
        </div>
        <Field label="Chapeau" htmlFor="pf-aboutLead" error={e('aboutLead')}>
          <textarea id="pf-aboutLead" className="textarea" rows={3} maxLength={500} value={draft.aboutLead} onChange={(event) => set('aboutLead', event.target.value)} />
        </Field>

        <Field
          label="Paragraphes de présentation"
          error={e('aboutParagraphs')}
          hint={`${draft.aboutParagraphs.length} / 8 paragraphes`}
        >
          <div className="list-editor">
            {draft.aboutParagraphs.map((paragraph, index) => (
              <div key={index} className="list-row list-row--top">
                <textarea
                  className="textarea"
                  rows={3}
                  maxLength={1500}
                  aria-label={`Paragraphe ${index + 1}`}
                  value={paragraph}
                  onChange={(event) =>
                    set('aboutParagraphs', draft.aboutParagraphs.map((item, itemIndex) => (itemIndex === index ? event.target.value : item)))
                  }
                />
                <button
                  type="button"
                  className="icon-btn icon-btn--danger"
                  aria-label={`Supprimer le paragraphe ${index + 1}`}
                  title="Supprimer"
                  onClick={() => set('aboutParagraphs', draft.aboutParagraphs.filter((_, itemIndex) => itemIndex !== index))}
                >
                  <X size={16} aria-hidden="true" />
                </button>
              </div>
            ))}
            <div>
              <button
                type="button"
                className="btn btn-outline btn-sm"
                disabled={draft.aboutParagraphs.length >= 8}
                onClick={() => set('aboutParagraphs', [...draft.aboutParagraphs, ''])}
              >
                <Plus size={15} aria-hidden="true" />
                Ajouter un paragraphe
              </button>
            </div>
          </div>
        </Field>

        <Field label="Piliers (méthode de travail)" error={e('aboutPillars')} hint={`${draft.aboutPillars.length} / 6 piliers — affichés en cartes sous la présentation.`}>
          <div className="list-editor">
            {draft.aboutPillars.map((pillar, index) => (
              <div key={pillar.id} className="editor-card">
                <div className="editor-card-head">
                  <span className="editor-card-index">Pilier {index + 1}</span>
                  <ItemTools
                    index={index}
                    total={draft.aboutPillars.length}
                    label={`le pilier ${index + 1}`}
                    onMove={(direction) => set('aboutPillars', moveItem(draft.aboutPillars, index, direction))}
                    onRemove={() => set('aboutPillars', draft.aboutPillars.filter((_, itemIndex) => itemIndex !== index))}
                  />
                </div>
                <Field label="Titre" htmlFor={`pf-pillar-title-${pillar.id}`}>
                  <input
                    id={`pf-pillar-title-${pillar.id}`}
                    className="input"
                    maxLength={100}
                    value={pillar.title}
                    onChange={(event) =>
                      set('aboutPillars', draft.aboutPillars.map((item, itemIndex) => (itemIndex === index ? { ...item, title: event.target.value } : item)))
                    }
                  />
                </Field>
                <Field label="Texte" htmlFor={`pf-pillar-text-${pillar.id}`}>
                  <textarea
                    id={`pf-pillar-text-${pillar.id}`}
                    className="textarea"
                    rows={2}
                    maxLength={500}
                    value={pillar.text}
                    onChange={(event) =>
                      set('aboutPillars', draft.aboutPillars.map((item, itemIndex) => (itemIndex === index ? { ...item, text: event.target.value } : item)))
                    }
                  />
                </Field>
              </div>
            ))}
            <div>
              <button
                type="button"
                className="btn btn-outline btn-sm"
                disabled={draft.aboutPillars.length >= 6}
                onClick={() => set('aboutPillars', [...draft.aboutPillars, { id: uid(), title: '', text: '' }])}
              >
                <Plus size={15} aria-hidden="true" />
                Ajouter un pilier
              </button>
            </div>
          </div>
        </Field>

        <Field label="Domaines d’intervention" error={e('aboutFocus')} hint="Affichés dans le hero et sous le chapeau À propos (8 maximum).">
          <div className="list-editor">
            {draft.aboutFocus.map((focus, index) => (
              <div key={index} className="list-row">
                <input
                  className="input"
                  maxLength={120}
                  aria-label={`Domaine ${index + 1}`}
                  value={focus}
                  onChange={(event) =>
                    set('aboutFocus', draft.aboutFocus.map((item, itemIndex) => (itemIndex === index ? event.target.value : item)))
                  }
                />
                <button
                  type="button"
                  className="icon-btn icon-btn--danger"
                  aria-label={`Supprimer le domaine ${index + 1}`}
                  title="Supprimer"
                  onClick={() => set('aboutFocus', draft.aboutFocus.filter((_, itemIndex) => itemIndex !== index))}
                >
                  <X size={16} aria-hidden="true" />
                </button>
              </div>
            ))}
            <div>
              <button
                type="button"
                className="btn btn-outline btn-sm"
                disabled={draft.aboutFocus.length >= 8}
                onClick={() => set('aboutFocus', [...draft.aboutFocus, ''])}
              >
                <Plus size={15} aria-hidden="true" />
                Ajouter un domaine
              </button>
            </div>
          </div>
        </Field>
      </section>

      <section className="admin-card" aria-labelledby="content-sections">
        <h2 id="content-sections" className="admin-card-title">
          Titres des sections de l’accueil
        </h2>

        <div className="form-row">
          <Field label="Projets — surtitre" htmlFor="pf-projectsKicker" optional error={e('projectsKicker')}>
            <input id="pf-projectsKicker" className="input" maxLength={40} value={draft.projectsKicker} onChange={(event) => set('projectsKicker', event.target.value)} />
          </Field>
          <Field label="Projets — titre" htmlFor="pf-projectsTitle" error={e('projectsTitle')} hint="Les *astérisques* mettent le texte en italique.">
            <input id="pf-projectsTitle" className="input" maxLength={120} value={draft.projectsTitle} onChange={(event) => set('projectsTitle', event.target.value)} />
          </Field>
        </div>
        <Field label="Projets — sous-titre" htmlFor="pf-projectsSubtitle" optional error={e('projectsSubtitle')}>
          <textarea id="pf-projectsSubtitle" className="textarea" rows={2} maxLength={400} value={draft.projectsSubtitle} onChange={(event) => set('projectsSubtitle', event.target.value)} />
        </Field>

        <div className="form-row">
          <Field label="Technologies — surtitre" htmlFor="pf-techKicker" optional error={e('techKicker')}>
            <input id="pf-techKicker" className="input" maxLength={40} value={draft.techKicker} onChange={(event) => set('techKicker', event.target.value)} />
          </Field>
          <Field label="Technologies — titre" htmlFor="pf-techTitle" error={e('techTitle')}>
            <input id="pf-techTitle" className="input" maxLength={120} value={draft.techTitle} onChange={(event) => set('techTitle', event.target.value)} />
          </Field>
        </div>
        <Field label="Technologies — sous-titre" htmlFor="pf-techSubtitle" optional error={e('techSubtitle')}>
          <textarea id="pf-techSubtitle" className="textarea" rows={2} maxLength={400} value={draft.techSubtitle} onChange={(event) => set('techSubtitle', event.target.value)} />
        </Field>

        <div className="form-row">
          <Field label="Parcours — surtitre" htmlFor="pf-timelineKicker" optional error={e('timelineKicker')}>
            <input id="pf-timelineKicker" className="input" maxLength={40} value={draft.timelineKicker} onChange={(event) => set('timelineKicker', event.target.value)} />
          </Field>
          <Field label="Parcours — titre" htmlFor="pf-timelineTitle" error={e('timelineTitle')}>
            <input id="pf-timelineTitle" className="input" maxLength={120} value={draft.timelineTitle} onChange={(event) => set('timelineTitle', event.target.value)} />
          </Field>
        </div>
        <Field label="Parcours — sous-titre" htmlFor="pf-timelineSubtitle" optional error={e('timelineSubtitle')}>
          <textarea id="pf-timelineSubtitle" className="textarea" rows={2} maxLength={400} value={draft.timelineSubtitle} onChange={(event) => set('timelineSubtitle', event.target.value)} />
        </Field>
      </section>

      <section className="admin-card" aria-labelledby="content-cta">
        <h2 id="content-cta" className="admin-card-title">
          Bloc collaboration (appel à devis)
        </h2>
        <div className="form-row">
          <Field label="Surtitre" htmlFor="pf-ctaKicker" optional error={e('ctaKicker')}>
            <input id="pf-ctaKicker" className="input" maxLength={40} value={draft.ctaKicker} onChange={(event) => set('ctaKicker', event.target.value)} />
          </Field>
          <Field label="Libellé du bouton devis" htmlFor="pf-ctaButtonLabel" error={e('ctaButtonLabel')}>
            <input id="pf-ctaButtonLabel" className="input" maxLength={40} value={draft.ctaButtonLabel} onChange={(event) => set('ctaButtonLabel', event.target.value)} />
          </Field>
        </div>
        <Field label="Titre" htmlFor="pf-ctaTitle" error={e('ctaTitle')} hint="Les *astérisques* mettent le texte en italique.">
          <input id="pf-ctaTitle" className="input" maxLength={200} value={draft.ctaTitle} onChange={(event) => set('ctaTitle', event.target.value)} />
        </Field>
        <Field label="Texte" htmlFor="pf-ctaText" optional error={e('ctaText')}>
          <textarea id="pf-ctaText" className="textarea" rows={3} maxLength={500} value={draft.ctaText} onChange={(event) => set('ctaText', event.target.value)} />
        </Field>

        <Field label="Atouts affichés dans le bloc" error={e('ctaBenefits')} hint="8 maximum.">
          <div className="list-editor">
            {draft.ctaBenefits.map((benefit, index) => (
              <div key={index} className="list-row">
                <input
                  className="input"
                  maxLength={200}
                  aria-label={`Atout ${index + 1}`}
                  value={benefit}
                  onChange={(event) =>
                    set('ctaBenefits', draft.ctaBenefits.map((item, itemIndex) => (itemIndex === index ? event.target.value : item)))
                  }
                />
                <button
                  type="button"
                  className="icon-btn icon-btn--danger"
                  aria-label={`Supprimer l’atout ${index + 1}`}
                  title="Supprimer"
                  onClick={() => set('ctaBenefits', draft.ctaBenefits.filter((_, itemIndex) => itemIndex !== index))}
                >
                  <X size={16} aria-hidden="true" />
                </button>
              </div>
            ))}
            <div>
              <button
                type="button"
                className="btn btn-outline btn-sm"
                disabled={draft.ctaBenefits.length >= 8}
                onClick={() => set('ctaBenefits', [...draft.ctaBenefits, ''])}
              >
                <Plus size={15} aria-hidden="true" />
                Ajouter un atout
              </button>
            </div>
          </div>
        </Field>
      </section>

      <section className="admin-card" aria-labelledby="content-contact">
        <h2 id="content-contact" className="admin-card-title">
          Page contact & pied de page
        </h2>
        <Field label="Titre de la page contact" htmlFor="pf-contactTitle" error={e('contactTitle')} hint="Les *astérisques* mettent le texte en italique.">
          <input id="pf-contactTitle" className="input" maxLength={120} value={draft.contactTitle} onChange={(event) => set('contactTitle', event.target.value)} />
        </Field>
        <Field label="Introduction de la page contact" htmlFor="pf-contactIntro" optional error={e('contactIntro')}>
          <textarea id="pf-contactIntro" className="textarea" rows={3} maxLength={500} value={draft.contactIntro} onChange={(event) => set('contactIntro', event.target.value)} />
        </Field>
        <Field label="Texte du pied de page" htmlFor="pf-footerText" optional error={e('footerText')} hint="Affiché sous le logo dans le pied de page.">
          <textarea id="pf-footerText" className="textarea" rows={3} maxLength={400} value={draft.footerText} onChange={(event) => set('footerText', event.target.value)} />
        </Field>
      </section>

      <section className="admin-card" aria-labelledby="content-seo">
        <h2 id="content-seo" className="admin-card-title">
          Référencement & mentions légales
        </h2>
        <div className="form-row">
          <Field label="Titre SEO de l’accueil" htmlFor="pf-seoTitle" optional error={e('seoTitle')} hint={`${draft.seoTitle.length} / 90 caractères`}>
            <input id="pf-seoTitle" className="input" maxLength={90} value={draft.seoTitle} onChange={(event) => set('seoTitle', event.target.value)} />
          </Field>
          <Field label="Description SEO de l’accueil" htmlFor="pf-seoDescription" optional error={e('seoDescription')} hint={`${draft.seoDescription.length} / 200 caractères`}>
            <textarea id="pf-seoDescription" className="textarea" rows={2} maxLength={200} value={draft.seoDescription} onChange={(event) => set('seoDescription', event.target.value)} />
          </Field>
        </div>
        <Field
          label="Mentions légales"
          htmlFor="pf-legalText"
          optional
          error={e('legalText')}
          hint="Séparez chaque partie par une ligne vide : la première ligne devient le titre de la partie, les suivantes son texte."
        >
          <textarea id="pf-legalText" className="textarea" rows={14} maxLength={8000} value={draft.legalText} onChange={(event) => set('legalText', event.target.value)} />
        </Field>
      </section>

      <div className="content-form-foot">
        <SaveBar dirty={dirty} saving={saving} label="Enregistrer le profil" />
      </div>
    </form>
  )
}
