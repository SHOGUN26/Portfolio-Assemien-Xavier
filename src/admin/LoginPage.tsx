import { ArrowLeft, Eye, EyeOff, Lock } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom'
import { loginSchema } from '../../shared/schemas.ts'
import { Alert } from '../components/Alert'
import { Logo } from '../components/Brand'
import { Field } from '../components/Field'
import { useAdminAuth } from '../lib/adminAuth'
import { errorMessage } from '../lib/format'
import { usePageMeta } from '../lib/hooks'

type LoginState = { notice?: string; from?: string } | null

/** Page de connexion à l'administration. */
export function LoginPage() {
  const { status, login } = useAdminAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const state = location.state as LoginState

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  usePageMeta('Connexion — Administration AFRO DEV')

  const from = state?.from && state.from.startsWith('/admin') && !state.from.startsWith('/admin/login') ? state.from : '/admin'

  if (status === 'authed') return <Navigate to={from} replace />

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (busy) return
    setError(null)
    const parsed = loginSchema.safeParse({ email, password })
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? 'Vérifiez les champs puis réessayez.')
      return
    }
    setBusy(true)
    try {
      await login(parsed.data.email, parsed.data.password)
      navigate(from, { replace: true })
    } catch (caught) {
      setError(errorMessage(caught))
      setBusy(false)
    }
  }

  return (
    <div className="login-screen">
      <div className="login-decor" aria-hidden="true">
        <span />
        <span />
        <span />
      </div>

      <div className="login-card">
        <Logo to="/" />
        <span className="login-badge">
          <Lock size={14} aria-hidden="true" />
          Espace réservé
        </span>
        <h1>Administration</h1>
        <p className="login-sub">Connectez-vous pour gérer les projets, les demandes et le contenu du portfolio.</p>

        {state?.notice && <Alert tone="success">{state.notice}</Alert>}
        {error && <Alert tone="error">{error}</Alert>}

        <form className="login-form" onSubmit={handleSubmit} noValidate>
          <Field label="Adresse e-mail" htmlFor="login-email">
            <input
              id="login-email"
              className="input"
              type="email"
              autoComplete="username"
              placeholder="admin@exemple.com"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              autoFocus
            />
          </Field>

          <Field label="Mot de passe" htmlFor="login-password">
            <div className="input-with-action">
              <input
                id="login-password"
                className="input"
                type={showPassword ? 'text' : 'password'}
                autoComplete="current-password"
                placeholder="Votre mot de passe"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
              />
              <button
                type="button"
                className="input-action"
                onClick={() => setShowPassword((value) => !value)}
                aria-label={showPassword ? 'Masquer le mot de passe' : 'Afficher le mot de passe'}
                title={showPassword ? 'Masquer' : 'Afficher'}
              >
                {showPassword ? <EyeOff size={18} aria-hidden="true" /> : <Eye size={18} aria-hidden="true" />}
              </button>
            </div>
          </Field>

          <button type="submit" className="btn btn-primary btn-lg btn-block" disabled={busy}>
            {busy && <span className="spinner spinner--sm" aria-hidden="true" />}
            {busy ? 'Connexion…' : 'Se connecter'}
          </button>
        </form>

        <Link to="/" className="login-back">
          <ArrowLeft size={15} aria-hidden="true" />
          Retour au site
        </Link>
      </div>
    </div>
  )
}
