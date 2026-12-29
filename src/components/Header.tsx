import { Menu, X } from 'lucide-react'
import { useEffect, useState } from 'react'
import { NavLink, useLocation } from 'react-router-dom'
import { useEscape } from '../lib/hooks'
import { Logo } from './Brand'

const LINKS = [
  { to: '/', label: 'Accueil', end: true },
  { to: '/projets', label: 'Mes projets', end: false },
  { to: '/contact', label: 'Contact', end: true, cta: true },
]

/** En-tête public : navigation principale sur desktop, menu déroulant sur mobile. */
export function Header() {
  const { pathname } = useLocation()
  const [open, setOpen] = useState(false)

  useEffect(() => setOpen(false), [pathname])
  useEscape(open, () => setOpen(false))

  return (
    <header className="site-header">
      <div className="container site-header-inner">
        <Logo />

        <nav className="site-nav" aria-label="Navigation principale">
          {LINKS.map((link) => (
            <NavLink
              key={link.to}
              to={link.to}
              end={link.end}
              className={({ isActive }) => `nav-link ${link.cta ? 'nav-link--cta' : ''} ${isActive ? 'is-active' : ''}`.trim()}
            >
              {link.label}
            </NavLink>
          ))}
        </nav>

        <button
          type="button"
          className="nav-toggle"
          aria-expanded={open}
          aria-controls="mobile-nav"
          aria-label={open ? 'Fermer le menu' : 'Ouvrir le menu'}
          onClick={() => setOpen((value) => !value)}
        >
          {open ? <X size={22} aria-hidden="true" /> : <Menu size={22} aria-hidden="true" />}
        </button>
      </div>

      {open && (
        <nav id="mobile-nav" className="mobile-nav" aria-label="Navigation mobile">
          {LINKS.map((link) => (
            <NavLink
              key={link.to}
              to={link.to}
              end={link.end}
              className={({ isActive }) => `nav-link ${link.cta ? 'nav-link--cta' : ''} ${isActive ? 'is-active' : ''}`.trim()}
            >
              {link.label}
            </NavLink>
          ))}
        </nav>
      )}
    </header>
  )
}
