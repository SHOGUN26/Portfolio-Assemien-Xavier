import { ArrowLeft, ArrowRight } from 'lucide-react'
import { Link } from 'react-router-dom'
import { usePageMeta } from '../lib/hooks'

export function NotFoundPage() {
  usePageMeta('Page introuvable — AFRO DEV')
  return (
    <section className="notfound">
      <div className="container notfound-inner">
        <p className="notfound-code" aria-hidden="true">
          404
        </p>
        <h1>
          Cette page n’existe pas <em>(encore).</em>
        </h1>
        <p>Le lien est peut-être obsolète ou mal orthographié. Revenez à l’accueil ou parcourez les projets.</p>
        <div className="notfound-actions">
          <Link to="/" className="btn btn-primary">
            <ArrowLeft size={16} aria-hidden="true" />
            Retour à l’accueil
          </Link>
          <Link to="/projets" className="btn btn-outline">
            Voir mes projets
            <ArrowRight size={16} aria-hidden="true" />
          </Link>
        </div>
      </div>
    </section>
  )
}
