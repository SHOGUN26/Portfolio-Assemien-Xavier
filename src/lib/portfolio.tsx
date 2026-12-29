import { createContext, useContext, type ReactNode } from 'react'
import { api } from './api'
import { useApi } from './hooks'
import { Logo } from '../components/Brand'
import type { Project, SiteContent } from '../../shared/schemas.ts'

export type PortfolioData = SiteContent & { projects: Project[] }

type PortfolioContextValue = { data: PortfolioData; reload: () => void }

const PortfolioContext = createContext<PortfolioContextValue | null>(null)

export function PortfolioProvider({ children }: { children: ReactNode }) {
  const { data, loading, error, reload } = useApi((signal) => api<PortfolioData>('/api/portfolio', { signal }))

  if (loading && !data) {
    return (
      <div className="boot-screen" role="status" aria-live="polite">
        <Logo />
        <span className="spinner" aria-hidden="true" />
        <p>Chargement du portfolio…</p>
      </div>
    )
  }

  if (error || !data) {
    return (
      <div className="boot-screen">
        <Logo />
        <div className="boot-error" role="alert">
          <h1>Le portfolio n'a pas pu être chargé.</h1>
          <p>{error ?? 'Réponse inattendue du serveur.'}</p>
          <button type="button" className="btn btn-primary" onClick={reload}>
            Réessayer
          </button>
        </div>
      </div>
    )
  }

  return <PortfolioContext.Provider value={{ data, reload }}>{children}</PortfolioContext.Provider>
}

export function usePortfolio(): PortfolioContextValue {
  const context = useContext(PortfolioContext)
  if (!context) throw new Error('usePortfolio doit être utilisé dans PortfolioProvider.')
  return context
}
