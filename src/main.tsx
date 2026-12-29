import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter, Navigate, Outlet, Route, Routes } from 'react-router-dom'
import '@fontsource-variable/fraunces/index.css'
import '@fontsource-variable/fraunces/wght-italic.css'
import '@fontsource-variable/manrope/index.css'
import './styles.css'

import { AdminAccountPage } from './admin/AdminAccountPage'
import { AdminContentPage } from './admin/AdminContentPage'
import { AdminLayout } from './admin/AdminLayout'
import { AdminMessagesPage } from './admin/AdminMessagesPage'
import { AdminProjectsPage } from './admin/AdminProjectsPage'
import { DashboardPage } from './admin/DashboardPage'
import { LoginPage } from './admin/LoginPage'
import { ProjectFormPage } from './admin/ProjectFormPage'
import { ErrorBoundary } from './components/ErrorBoundary'
import { Footer } from './components/Footer'
import { Header } from './components/Header'
import { ScrollToTop } from './components/ScrollToTop'
import { AdminAuthProvider, RequireAdmin } from './lib/adminAuth'
import { AdminRealtimeProvider } from './lib/adminRealtime'
import { PortfolioProvider } from './lib/portfolio'
import { ContactPage } from './pages/ContactPage'
import { HomePage } from './pages/HomePage'
import { LegalPage } from './pages/LegalPage'
import { NotFoundPage } from './pages/NotFoundPage'
import { ProjectDetailPage } from './pages/ProjectDetailPage'
import { ProjectsPage } from './pages/ProjectsPage'

/** Gabarit public : charge le portfolio une fois, puis affiche en-tête, page et pied de page. */
function PublicLayout() {
  return (
    <PortfolioProvider>
      <div className="site">
        <a className="skip-link" href="#contenu">
          Aller au contenu
        </a>
        <Header />
        <main id="contenu">
          <Outlet />
        </main>
        <Footer />
      </div>
    </PortfolioProvider>
  )
}

function AdminRoot() {
  return (
    <AdminAuthProvider>
      <Outlet />
    </AdminAuthProvider>
  )
}

function App() {
  return (
    <BrowserRouter>
      <ScrollToTop />
      <Routes>
        <Route element={<PublicLayout />}>
          <Route path="/" element={<HomePage />} />
          <Route path="/projets" element={<ProjectsPage />} />
          <Route path="/projets/:slug" element={<ProjectDetailPage />} />
          <Route path="/contact" element={<ContactPage />} />
          <Route path="/mentions-legales" element={<LegalPage />} />
          <Route path="*" element={<NotFoundPage />} />
        </Route>

        <Route path="/admin" element={<AdminRoot />}>
          <Route path="login" element={<LoginPage />} />
          <Route element={<RequireAdmin />}>
            <Route
              element={
                <AdminRealtimeProvider>
                  <AdminLayout />
                </AdminRealtimeProvider>
              }
            >
              <Route index element={<DashboardPage />} />
              <Route path="projets" element={<AdminProjectsPage />} />
              <Route path="projets/nouveau" element={<ProjectFormPage />} />
              <Route path="projets/:id" element={<ProjectFormPage />} />
              <Route path="messages" element={<AdminMessagesPage />} />
              <Route path="contenu" element={<AdminContentPage />} />
              <Route path="compte" element={<AdminAccountPage />} />
            </Route>
          </Route>
          <Route path="*" element={<Navigate to="/admin" replace />} />
        </Route>
      </Routes>
    </BrowserRouter>
  )
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <ErrorBoundary>
      <App />
    </ErrorBoundary>
  </StrictMode>,
)
