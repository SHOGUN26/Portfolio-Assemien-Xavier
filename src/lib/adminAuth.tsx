import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react'
import { Navigate, Outlet, useLocation } from 'react-router-dom'
import { api, ApiError } from './api'

type AdminUser = { id: number; email: string }
type AuthState = { status: 'loading' | 'authed' | 'anon'; user: AdminUser | null }

type AuthContextValue = {
  status: AuthState['status']
  user: AdminUser | null
  login: (email: string, password: string) => Promise<void>
  logout: () => Promise<void>
  markLoggedOut: () => void
}

const AuthContext = createContext<AuthContextValue | null>(null)

export function AdminAuthProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<AuthState>({ status: 'loading', user: null })

  useEffect(() => {
    let active = true
    api<{ user: AdminUser }>('/api/auth/me')
      .then((result) => {
        if (active) setState({ status: 'authed', user: result.user })
      })
      .catch(() => {
        if (active) setState({ status: 'anon', user: null })
      })
    return () => {
      active = false
    }
  }, [])

  const login = useCallback(async (email: string, password: string) => {
    const result = await api<{ user: AdminUser }>('/api/auth/login', { method: 'POST', body: { email, password } })
    setState({ status: 'authed', user: result.user })
  }, [])

  const logout = useCallback(async () => {
    try {
      await api('/api/auth/logout', { method: 'POST' })
    } catch (error) {
      if (!(error instanceof ApiError) || error.status !== 401) throw error
    }
    setState({ status: 'anon', user: null })
  }, [])

  const markLoggedOut = useCallback(() => setState({ status: 'anon', user: null }), [])

  return <AuthContext.Provider value={{ ...state, login, logout, markLoggedOut }}>{children}</AuthContext.Provider>
}

export function useAdminAuth(): AuthContextValue {
  const context = useContext(AuthContext)
  if (!context) throw new Error('useAdminAuth doit être utilisé dans AdminAuthProvider.')
  return context
}

/** Protège toutes les routes /admin/* : redirige vers la page de connexion si la session est absente. */
export function RequireAdmin() {
  const { status } = useAdminAuth()
  const location = useLocation()

  if (status === 'loading') {
    return (
      <div className="boot-screen boot-screen--admin" role="status" aria-live="polite">
        <span className="spinner" aria-hidden="true" />
        <p>Vérification de la session…</p>
      </div>
    )
  }
  if (status === 'anon') {
    return <Navigate to="/admin/login" replace state={{ from: location.pathname + location.search }} />
  }
  return <Outlet />
}
