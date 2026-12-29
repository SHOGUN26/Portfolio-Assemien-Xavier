import { FileText } from 'lucide-react'
import { EmptyState } from '../components/States'
import { usePageMeta } from '../lib/hooks'
import { usePortfolio } from '../lib/portfolio'

type LegalBlock = { heading: string; paragraphs: string[] }

function parseLegalText(text: string): LegalBlock[] {
  return text
    .split(/\n\s*\n+/)
    .map((block) => block.trim())
    .filter(Boolean)
    .map((block) => {
      const lines = block
        .split('\n')
        .map((line) => line.trim())
        .filter(Boolean)
      return { heading: lines[0] ?? '', paragraphs: lines.slice(1) }
    })
}

/** Mentions légales : texte administrable, une partie par bloc séparé par une ligne vide. */
export function LegalPage() {
  const { data } = usePortfolio()
  const { profile } = data
  usePageMeta(`Mentions légales — ${profile.alias}`, `Mentions légales et politique de confidentialité du site ${profile.alias}.`)

  const blocks = parseLegalText(profile.legalText)

  return (
    <>
      <section className="page-hero page-hero--compact">
        <div className="container">
          <p className="kicker">Informations légales</p>
          <h1>
            Mentions <em>légales.</em>
          </h1>
          <p className="page-hero-sub">
            Éditeur, hébergement, propriété intellectuelle et traitement des données personnelles.
          </p>
        </div>
      </section>

      <section className="section section--tint legal-section">
        <div className="container legal-container">
          {blocks.length > 0 ? (
            <div className="legal-card">
              {blocks.map((block, index) => (
                <section key={index} className="legal-block">
                  <h2>{block.heading}</h2>
                  {block.paragraphs.map((paragraph, pIndex) => (
                    <p key={pIndex}>{paragraph}</p>
                  ))}
                </section>
              ))}
            </div>
          ) : (
            <EmptyState
              icon={FileText}
              title="Mentions légales à compléter"
              text="Le contenu de cette page sera publié prochainement depuis l’administration."
            />
          )}
        </div>
      </section>
    </>
  )
}
