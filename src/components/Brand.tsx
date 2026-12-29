import { Link } from 'react-router-dom'

/** Signature AFRO DEV : monogramme + nom, en variante claire ou sombre. */
export function Logo({
  to = '/',
  variant = 'dark',
  label = 'AFRO DEV — retour à l’accueil',
}: {
  to?: string
  variant?: 'dark' | 'light'
  label?: string
}) {
  return (
    <Link to={to} className={`logo logo--${variant}`} aria-label={label}>
      <span className="logo-mark" aria-hidden="true">
        A
      </span>
      <span className="logo-text">
        <span className="logo-name">AFRO DEV</span>
        <span className="logo-sub">ASSEMIEN XAVIER AIMÉ RUFIN</span>
      </span>
    </Link>
  )
}
