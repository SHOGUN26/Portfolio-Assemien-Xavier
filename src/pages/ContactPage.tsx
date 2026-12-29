import { CircleCheck, Mail, MapPin, Phone, Send, ShieldCheck } from 'lucide-react'
import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { REQUEST_TYPES } from '../../shared/constants.ts'
import { contactSchema, fieldErrors } from '../../shared/schemas.ts'
import { Alert } from '../components/Alert'
import { Emphasis } from '../components/Emphasis'
import { Field } from '../components/Field'
import { ApiError, api } from '../lib/api'
import { errorMessage } from '../lib/format'
import { usePageMeta } from '../lib/hooks'
import { SOCIAL_ICONS } from '../lib/icons'
import { usePortfolio } from '../lib/portfolio'

type FormValues = {
  fullName: string
  email: string
  subject: string
  requestType: string
  message: string
  budget: string
  deadline: string
}

const EMPTY_VALUES: FormValues = {
  fullName: '',
  email: '',
  subject: '',
  requestType: 'devis',
  message: '',
  budget: '',
  deadline: '',
}

const FORM_FIELDS = ['fullName', 'email', 'subject', 'requestType', 'message', 'budget', 'deadline'] as const

/** Page Contact : formulaire persistant (validation client + serveur, anti-spam) et coordonnées directes. */
export function ContactPage() {
  const { data } = usePortfolio()
  const { profile, socials } = data
  const [params] = useSearchParams()

  usePageMeta(
    `${profile.contactTitle.replace(/\*/g, '')} — ${profile.alias}`,
    profile.contactIntro || profile.seoDescription,
  )

  const initialType = (() => {
    const requested = params.get('type') ?? ''
    return REQUEST_TYPES.some((type) => type.value === requested) ? requested : 'devis'
  })()

  const [values, setValues] = useState<FormValues>({
    ...EMPTY_VALUES,
    requestType: initialType,
    subject: params.get('sujet') ?? '',
  })
  const [token, setToken] = useState<string | null>(null)
  const [tokenError, setTokenError] = useState<string | null>(null)
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [formError, setFormError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)
  const [successMessage, setSuccessMessage] = useState<string | null>(null)
  const honeypotRef = useRef<HTMLInputElement>(null)
  const formTopRef = useRef<HTMLDivElement>(null)

  const loadToken = useCallback(async () => {
    setToken(null)
    setTokenError(null)
    try {
      const result = await api<{ token: string }>('/api/contact/token')
      setToken(result.token)
    } catch (error) {
      setTokenError(errorMessage(error))
    }
  }, [])

  useEffect(() => {
    void loadToken()
  }, [loadToken])

  const succeeded = successMessage !== null

  function update<K extends keyof FormValues>(key: K, value: FormValues[K]) {
    setValues((previous) => ({ ...previous, [key]: value }))
    setErrors((previous) => {
      if (!previous[key]) return previous
      const next = { ...previous }
      delete next[key]
      return next
    })
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (submitting) return
    setFormError(null)

    const payload = {
      ...values,
      website: honeypotRef.current?.value ?? '',
      token: token ?? '',
    }
    const parsed = contactSchema.safeParse(payload)
    if (!parsed.success) {
      const fields = fieldErrors(parsed.error)
      setErrors(fields)
      if (fields.token) setFormError('Le formulaire se prépare encore. Patientez un instant puis réessayez.')
      else setFormError('Certains champs sont à corriger avant l’envoi.')
      formTopRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' })
      return
    }

    setSubmitting(true)
    setErrors({})
    try {
      const result = await api<{ ok: true; message: string }>('/api/contact', { method: 'POST', body: parsed.data })
      setSuccessMessage(result.message)
      setValues({ ...EMPTY_VALUES, requestType: initialType })
      if (honeypotRef.current) honeypotRef.current.value = ''
    } catch (error) {
      if (error instanceof ApiError) {
        if (error.fields) {
          const known: Record<string, string> = {}
          for (const key of FORM_FIELDS) if (error.fields[key]) known[key] = error.fields[key]
          setErrors(known)
        }
        setFormError(error.message)
        // Jeton expiré ou déjà utilisé : on en redemande un immédiatement pour permettre un nouvel envoi.
        if (error.status === 400 && !error.fields) void loadToken()
      } else {
        setFormError(errorMessage(error))
      }
      formTopRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' })
    } finally {
      setSubmitting(false)
    }
  }

  function startNewRequest() {
    setSuccessMessage(null)
    setFormError(null)
    setErrors({})
    void loadToken()
  }

  return (
    <div className="contact-page">
      <section className="page-hero page-hero--compact">
        <div className="container contact-hero">
          <div>
            <p className="kicker">Contact</p>
            <h1>
              <Emphasis text={profile.contactTitle} />
            </h1>
            {profile.contactIntro && <p className="page-hero-sub">{profile.contactIntro}</p>}
          </div>
        </div>
      </section>

      <section className="section section--tint contact-section">
        <div className="container contact-layout">
          <aside className="contact-aside" aria-label="Coordonnées et informations">
            <div className="contact-channels">
              <h2 className="contact-aside-title">Me joindre directement</h2>
              <ul>
                {profile.email && (
                  <li>
                    <a href={`mailto:${profile.email}`} className="contact-channel">
                      <span className="contact-channel-icon" aria-hidden="true">
                        <Mail size={18} />
                      </span>
                      <span>
                        <strong>E-mail</strong>
                        <span>{profile.email}</span>
                      </span>
                    </a>
                  </li>
                )}
                {profile.phone && (
                  <li>
                    <a href={`tel:${profile.phone.replace(/[^+\d]/g, '')}`} className="contact-channel">
                      <span className="contact-channel-icon" aria-hidden="true">
                        <Phone size={18} />
                      </span>
                      <span>
                        <strong>Téléphone</strong>
                        <span>{profile.phone}</span>
                      </span>
                    </a>
                  </li>
                )}
                {profile.location && (
                  <li>
                    <span className="contact-channel">
                      <span className="contact-channel-icon" aria-hidden="true">
                        <MapPin size={18} />
                      </span>
                      <span>
                        <strong>Localisation</strong>
                        <span>{profile.location}</span>
                      </span>
                    </span>
                  </li>
                )}
              </ul>
            </div>

            {socials.items.length > 0 && (
              <div className="contact-socials">
                <h2 className="contact-aside-title">Réseaux</h2>
                <ul>
                  {socials.items.map((social) => {
                    const Icon = SOCIAL_ICONS[social.icon] ?? SOCIAL_ICONS.globe
                    return (
                      <li key={social.id}>
                        <a
                          href={social.url}
                          className="social-pill"
                          {...(/^https?:\/\//i.test(social.url) ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
                        >
                          <Icon size={16} aria-hidden="true" />
                          {social.label}
                        </a>
                      </li>
                    )
                  })}
                </ul>
              </div>
            )}

            <div className="contact-note">
              <ShieldCheck size={20} aria-hidden="true" />
              <p>
                Les informations transmises servent uniquement à répondre à votre demande. Elles ne sont ni vendues ni
                cédées à des tiers.
              </p>
            </div>
          </aside>

          <div className="contact-card">
            {succeeded ? (
              <div className="contact-success" role="status">
                <span className="success-icon" aria-hidden="true">
                  <CircleCheck size={32} />
                </span>
                <h2>Votre demande a bien été envoyée.</h2>
                <p>
                  {successMessage} Je vous réponds dès que possible{profile.email ? ` à l’adresse que vous avez indiquée.` : '.'}
                </p>
                <div className="contact-success-actions">
                  <button type="button" className="btn btn-primary" onClick={startNewRequest}>
                    Envoyer une autre demande
                  </button>
                  <Link to="/" className="btn btn-outline">
                    Retour à l’accueil
                  </Link>
                </div>
              </div>
            ) : (
              <form className="contact-form" onSubmit={handleSubmit} noValidate>
                <div ref={formTopRef} className="contact-form-top">
                  {formError && <Alert tone="error">{formError}</Alert>}
                  {tokenError && (
                    <Alert tone="warning">
                      Impossible de préparer le formulaire ({tokenError}).{' '}
                      <button type="button" className="link-btn" onClick={() => void loadToken()}>
                        Réessayer
                      </button>
                    </Alert>
                  )}
                </div>

                <fieldset className="contact-types">
                  <legend>Type de demande</legend>
                  <div className="type-options">
                    {REQUEST_TYPES.map((type) => (
                      <label key={type.value} className={`type-option ${values.requestType === type.value ? 'is-selected' : ''}`}>
                        <input
                          type="radio"
                          name="requestType"
                          value={type.value}
                          checked={values.requestType === type.value}
                          onChange={() => update('requestType', type.value)}
                        />
                        <span>{type.label}</span>
                      </label>
                    ))}
                  </div>
                  {errors.requestType && (
                    <p className="field-error" role="alert">
                      {errors.requestType}
                    </p>
                  )}
                </fieldset>

                <div className="form-row">
                  <Field label="Nom complet" htmlFor="contact-fullName" error={errors.fullName}>
                    <input
                      id="contact-fullName"
                      className="input"
                      type="text"
                      autoComplete="name"
                      maxLength={100}
                      placeholder="Votre nom et prénom"
                      value={values.fullName}
                      onChange={(event) => update('fullName', event.target.value)}
                      aria-invalid={Boolean(errors.fullName)}
                      aria-describedby={errors.fullName ? 'contact-fullName-error' : undefined}
                    />
                  </Field>
                  <Field label="Adresse e-mail" htmlFor="contact-email" error={errors.email}>
                    <input
                      id="contact-email"
                      className="input"
                      type="email"
                      autoComplete="email"
                      maxLength={200}
                      placeholder="vous@exemple.com"
                      value={values.email}
                      onChange={(event) => update('email', event.target.value)}
                      aria-invalid={Boolean(errors.email)}
                    />
                  </Field>
                </div>

                <Field label="Sujet" htmlFor="contact-subject" error={errors.subject}>
                  <input
                    id="contact-subject"
                    className="input"
                    type="text"
                    maxLength={150}
                    placeholder="Ex. Création d’une application de gestion"
                    value={values.subject}
                    onChange={(event) => update('subject', event.target.value)}
                    aria-invalid={Boolean(errors.subject)}
                  />
                </Field>

                <div className="form-row">
                  <Field label="Budget indicatif" htmlFor="contact-budget" optional error={errors.budget}>
                    <input
                      id="contact-budget"
                      className="input"
                      type="text"
                      maxLength={120}
                      placeholder="Ex. 500 000 FCFA, à définir…"
                      value={values.budget}
                      onChange={(event) => update('budget', event.target.value)}
                    />
                  </Field>
                  <Field label="Délai souhaité" htmlFor="contact-deadline" optional error={errors.deadline}>
                    <input
                      id="contact-deadline"
                      className="input"
                      type="text"
                      maxLength={120}
                      placeholder="Ex. sous 2 mois, flexible…"
                      value={values.deadline}
                      onChange={(event) => update('deadline', event.target.value)}
                    />
                  </Field>
                </div>

                <Field
                  label="Votre message"
                  htmlFor="contact-message"
                  error={errors.message}
                  hint={`${values.message.trim().length} / 5000 caractères — 20 caractères minimum.`}
                >
                  <textarea
                    id="contact-message"
                    className="textarea"
                    rows={7}
                    maxLength={5000}
                    placeholder="Décrivez votre besoin : objectifs, fonctionnalités attendues, public visé, contraintes…"
                    value={values.message}
                    onChange={(event) => update('message', event.target.value)}
                    aria-invalid={Boolean(errors.message)}
                  />
                </Field>

                {/* Pot de miel anti-robot : invisible pour les visiteurs, ne doit jamais être rempli. */}
                <div className="hp-field" aria-hidden="true">
                  <label htmlFor="contact-website">Site web</label>
                  <input ref={honeypotRef} id="contact-website" name="website" type="text" tabIndex={-1} autoComplete="off" />
                </div>

                <div className="contact-submit-row">
                  <button type="submit" className="btn btn-primary btn-lg" disabled={submitting || (!token && !tokenError)}>
                    {submitting ? (
                      <>
                        <span className="spinner spinner--sm" aria-hidden="true" />
                        Envoi en cours…
                      </>
                    ) : (
                      <>
                        <Send size={17} aria-hidden="true" />
                        Envoyer la demande
                      </>
                    )}
                  </button>
                  <p className="contact-submit-note">
                    Réponse par e-mail. Vos coordonnées ne sont utilisées que pour vous répondre.
                  </p>
                </div>
              </form>
            )}
          </div>
        </div>
      </section>
    </div>
  )
}
