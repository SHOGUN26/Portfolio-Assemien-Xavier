import { KeyRound, ShieldCheck } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import { fieldErrors, passwordChangeSchema } from '../../shared/schemas.ts'
import { Alert } from '../components/Alert'
import { Field } from '../components/Field'
import { useAdminAuth } from '../lib/adminAuth'
import { api, ApiError } from '../lib/api'
import { errorMessage } from '../lib/format'
import { usePageMeta } from '../lib/hooks'

/** Compte administrateur : informations de session et changement de mot de passe. */
export function AdminAccountPage() {
  usePageMeta('Compte — Administration AFRO DEV')
  const { user, markLoggedOut } = useAdminAuth()
  const navigate = useNavigate()

  const [currentPassword, setCurrentPassword] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [formError, setFormError] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)

  function clearError(key: string) {
    setErrors((previous) => {
      if (!previous[key]) return previous
      const next = { ...previous }
      delete next[key]
      return next
    })
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (saving) return
    setFormError(null)

    const parsed = passwordChangeSchema.safeParse({ currentPassword, newPassword })
    const nextErrors: Record<string, string> = parsed.success ? {} : fieldErrors(parsed.error)
    if (parsed.success && confirmPassword !== newPassword) {
      nextErrors.confirmPassword = 'Les deux mots de passe ne correspondent pas.'
    }
    setErrors(nextErrors)
    if (!parsed.success || Object.keys(nextErrors).length > 0) return

    setSaving(true)
    try {
      await api('/api/auth/password', { method: 'POST', body: parsed.data })
      // Le serveur invalide toutes les sessions : on revient à la connexion avec un message.
      markLoggedOut()
      navigate('/admin/login', {
        replace: true,
        state: { notice: 'Mot de passe modifié. Reconnectez-vous avec votre nouveau mot de passe.' },
      })
    } catch (error) {
      if (error instanceof ApiError && error.fields) setErrors(error.fields)
      else setFormError(errorMessage(error))
      setSaving(false)
    }
  }

  return (
    <div className="admin-page">
      <header className="admin-page-head">
        <div>
          <h1>Mon compte</h1>
          <p>Informations de connexion et sécurité de l’espace d’administration.</p>
        </div>
      </header>

      <div className="account-grid">
        <section className="admin-card" aria-labelledby="account-info-title">
          <h2 id="account-info-title" className="admin-card-title">
            Informations de connexion
          </h2>
          <dl className="account-list">
            <div>
              <dt>Adresse e-mail</dt>
              <dd>{user?.email}</dd>
            </div>
            <div>
              <dt>Session</dt>
              <dd>Cookie sécurisé httpOnly, valable 7 jours</dd>
            </div>
          </dl>
          <div className="account-tip">
            <ShieldCheck size={18} aria-hidden="true" />
            <p>
              Ne partagez pas vos identifiants. En production, servez le site en HTTPS avec <code>COOKIE_SECURE=true</code> pour
              que le cookie de session ne circule que sur des connexions chiffrées.
            </p>
          </div>
        </section>

        <section className="admin-card" aria-labelledby="account-password-title">
          <h2 id="account-password-title" className="admin-card-title">
            Changer le mot de passe
          </h2>
          <p className="admin-card-sub">
            La modification déconnecte toutes les sessions actives, y compris celle-ci. Vous serez invité à vous reconnecter.
          </p>

          {formError && <Alert tone="error">{formError}</Alert>}

          <form className="account-form" onSubmit={handleSubmit} noValidate>
            <Field label="Mot de passe actuel" htmlFor="account-current" error={errors.currentPassword}>
              <input
                id="account-current"
                className="input"
                type="password"
                autoComplete="current-password"
                maxLength={200}
                value={currentPassword}
                onChange={(event) => {
                  setCurrentPassword(event.target.value)
                  clearError('currentPassword')
                }}
              />
            </Field>
            <div className="form-row">
              <Field label="Nouveau mot de passe" htmlFor="account-new" error={errors.newPassword} hint="10 caractères minimum.">
                <input
                  id="account-new"
                  className="input"
                  type="password"
                  autoComplete="new-password"
                  maxLength={200}
                  value={newPassword}
                  onChange={(event) => {
                    setNewPassword(event.target.value)
                    clearError('newPassword')
                  }}
                />
              </Field>
              <Field label="Confirmer le nouveau mot de passe" htmlFor="account-confirm" error={errors.confirmPassword}>
                <input
                  id="account-confirm"
                  className="input"
                  type="password"
                  autoComplete="new-password"
                  maxLength={200}
                  value={confirmPassword}
                  onChange={(event) => {
                    setConfirmPassword(event.target.value)
                    clearError('confirmPassword')
                  }}
                />
              </Field>
            </div>
            <div>
              <button type="submit" className="btn btn-primary" disabled={saving}>
                {saving ? <span className="spinner spinner--sm" aria-hidden="true" /> : <KeyRound size={16} aria-hidden="true" />}
                {saving ? 'Modification…' : 'Modifier le mot de passe'}
              </button>
            </div>
          </form>
        </section>
      </div>
    </div>
  )
}
