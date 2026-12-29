import { ArrowRight, Mail, MapPin, Phone } from 'lucide-react'
import { Link } from 'react-router-dom'
import { SOCIAL_ICONS } from '../lib/icons'
import { usePortfolio } from '../lib/portfolio'
import { Logo } from './Brand'

/** Pied de page complet : identité, navigation, projets, contact, réseaux et mentions légales. */
export function Footer() {
  const { data } = usePortfolio()
  const { profile, projects, socials } = data
  const year = new Date().getFullYear()
  const isExternal = (url: string) => /^https?:\/\//i.test(url)

  return (
    <footer className="site-footer">
      <div className="container footer-grid">
        <div className="footer-brand">
          <Logo variant="light" />
          {profile.footerText && <p>{profile.footerText}</p>}
          {socials.items.length > 0 && (
            <ul className="social-list" aria-label="Réseaux et contacts">
              {socials.items.map((social) => {
                const Icon = SOCIAL_ICONS[social.icon] ?? SOCIAL_ICONS.globe
                return (
                  <li key={social.id}>
                    <a
                      className="social-link"
                      href={social.url}
                      aria-label={social.label}
                      title={social.label}
                      {...(isExternal(social.url) ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
                    >
                      <Icon size={18} aria-hidden="true" />
                    </a>
                  </li>
                )
              })}
            </ul>
          )}
        </div>

        <div>
          <h2 className="footer-title">Navigation</h2>
          <ul className="footer-list">
            <li>
              <Link to="/">Accueil</Link>
            </li>
            <li>
              <Link to="/projets">Mes projets</Link>
            </li>
            <li>
              <Link to="/contact">Contact</Link>
            </li>
            <li>
              <Link to="/mentions-legales">Mentions légales</Link>
            </li>
          </ul>
        </div>

        <div>
          <h2 className="footer-title">Projets</h2>
          {projects.length > 0 ? (
            <ul className="footer-list">
              {projects.slice(0, 4).map((project) => (
                <li key={project.id}>
                  <Link to={`/projets/${project.slug}`}>{project.title}</Link>
                </li>
              ))}
              {projects.length > 4 && (
                <li>
                  <Link to="/projets" className="footer-more">
                    Tous les projets <ArrowRight size={14} aria-hidden="true" />
                  </Link>
                </li>
              )}
            </ul>
          ) : (
            <p className="footer-empty">Les projets seront bientôt présentés ici.</p>
          )}
        </div>

        <div>
          <h2 className="footer-title">Contact</h2>
          <ul className="footer-list footer-contact">
            {profile.email && (
              <li>
                <a href={`mailto:${profile.email}`} className="footer-contact-item">
                  <Mail size={16} aria-hidden="true" />
                  <span>{profile.email}</span>
                </a>
              </li>
            )}
            {profile.phone && (
              <li>
                <a href={`tel:${profile.phone.replace(/[^+\d]/g, '')}`} className="footer-contact-item">
                  <Phone size={16} aria-hidden="true" />
                  <span>{profile.phone}</span>
                </a>
              </li>
            )}
            {profile.location && (
              <li>
                <span className="footer-contact-item">
                  <MapPin size={16} aria-hidden="true" />
                  <span>{profile.location}</span>
                </span>
              </li>
            )}
          </ul>
          <Link to="/contact?type=devis" className="btn btn-light btn-sm footer-cta">
            {profile.ctaButtonLabel}
            <ArrowRight size={15} aria-hidden="true" />
          </Link>
        </div>
      </div>

      <div className="container footer-bottom">
        <p>
          © {year} {profile.alias} — {profile.fullName}. Tous droits réservés.
        </p>
        <div className="footer-legal">
          <Link to="/mentions-legales">Mentions légales</Link>
          <Link to="/admin" className="footer-admin">
            Administration
          </Link>
        </div>
      </div>
    </footer>
  )
}
