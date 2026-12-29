import {
  ExternalLink,
  FileText,
  FolderKanban,
  Inbox,
  LayoutDashboard,
  LogOut,
  Menu,
  Settings,
  X,
  type LucideIcon,
} from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom'
import { Logo } from '../components/Brand'
import { useAdminAuth } from '../lib/adminAuth'
import { useRealtime, type RealtimeStatus } from '../lib/adminRealtime'
import { errorMessage } from '../lib/format'
import { useEscape } from '../lib/hooks'

type NavItem = { to: string; label: string; icon: LucideIcon; end?: boolean }

const NAV: NavItem[] = [
  { to: '/admin', label: 'Tableau de bord', icon: LayoutDashboard, end: true },
  { to: '/admin/projets', label: 'Projets', icon: FolderKanban },
  { to: '/admin/messages', label: 'Messages', icon: Inbox },
  { to: '/admin/contenu', label: 'Contenu', icon: FileText },
  { to: '/admin/compte', label: 'Compte', icon: Settings },
]

const REALTIME_LABEL: Record<Exclude<RealtimeStatus, 'online'>, string> = {
  connecting: 'Connexion temps réel…',
  reconnecting: 'Reconnexion en cours…',
}

function RealtimeIndicator({ status, className }: { status: RealtimeStatus; className: string }) {
  // Rien à signaler quand tout fonctionne : l'indicateur n'apparaît qu'en connexion ou en reconnexion.
  if (status === 'online') return null
  return (
    <p className={`rt-status rt-status--${status} ${className}`} title="État de la messagerie en temps réel">
      <span className="rt-status-dot" aria-hidden="true" />
      <span>{REALTIME_LABEL[status]}</span>
    </p>
  )
}

/** Coquille de l'administration : barre latérale bleu profond, tiroir mobile et zone de contenu. */
export function AdminLayout() {
  const { user, logout } = useAdminAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const [open, setOpen] = useState(false)
  const [busy, setBusy] = useState(false)
  const [logoutError, setLogoutError] = useState<string | null>(null)

  // Compteur non lus et état de connexion fournis par le flux temps réel.
  const { unreadCount, status: realtimeStatus } = useRealtime()
  const unread = unreadCount ?? 0

  useEffect(() => setOpen(false), [location.pathname])
  useEscape(open, () => setOpen(false))

  async function handleLogout() {
    if (busy) return
    setBusy(true)
    setLogoutError(null)
    try {
      await logout()
      navigate('/admin/login', { replace: true })
    } catch (error) {
      setLogoutError(errorMessage(error))
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="admin-shell">
      <aside id="admin-sidebar" className={`admin-sidebar ${open ? 'is-open' : ''}`} aria-label="Administration">
        <div className="admin-sidebar-head">
          <Logo to="/admin" variant="light" label="Administration AFRO DEV" />
          <button type="button" className="admin-drawer-close" onClick={() => setOpen(false)} aria-label="Fermer le menu">
            <X size={20} aria-hidden="true" />
          </button>
        </div>

        <nav className="admin-nav" aria-label="Navigation administration">
          {NAV.map((item) => {
            const Icon = item.icon
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                className={({ isActive }) => `admin-nav-link ${isActive ? 'is-active' : ''}`}
              >
                <Icon size={18} aria-hidden="true" />
                <span>{item.label}</span>
                {item.to === '/admin/messages' && unread > 0 && (
                  <span className="admin-nav-badge" aria-label={`${unread} non lue${unread > 1 ? 's' : ''}`}>
                    {unread}
                  </span>
                )}
              </NavLink>
            )
          })}
        </nav>

        <div className="admin-sidebar-foot">
          <Link to="/" className="admin-side-link" target="_blank" rel="noopener noreferrer">
            <ExternalLink size={16} aria-hidden="true" />
            Voir le site public
          </Link>
          <RealtimeIndicator status={realtimeStatus} className="rt-status--sidebar" />
          <div className="admin-user">
            <span className="admin-user-avatar" aria-hidden="true">
              {(user?.email ?? '?').slice(0, 1).toUpperCase()}
            </span>
            <span className="admin-user-email" title={user?.email}>
              {user?.email}
            </span>
          </div>
          <button type="button" className="admin-logout" onClick={handleLogout} disabled={busy}>
            <LogOut size={16} aria-hidden="true" />
            {busy ? 'Déconnexion…' : 'Se déconnecter'}
          </button>
          {logoutError && (
            <p className="admin-logout-error" role="alert">
              {logoutError}
            </p>
          )}
        </div>
      </aside>

      {open && <button type="button" className="admin-backdrop" aria-label="Fermer le menu" onClick={() => setOpen(false)} />}

      <div className="admin-main">
        <header className="admin-topbar">
          <button
            type="button"
            className="admin-menu-btn"
            onClick={() => setOpen(true)}
            aria-label="Ouvrir le menu"
            aria-expanded={open}
            aria-controls="admin-sidebar"
          >
            <Menu size={22} aria-hidden="true" />
          </button>
          <Logo to="/admin" label="Administration AFRO DEV" />
          <RealtimeIndicator status={realtimeStatus} className="rt-status--topbar" />
        </header>
        <main className="admin-content">
          <Outlet />
        </main>
      </div>
    </div>
  )
}
