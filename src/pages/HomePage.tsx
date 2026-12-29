import { ArrowRight, ArrowUpRight, Check, Mail, Sparkles } from 'lucide-react'
import { Link } from 'react-router-dom'
import { Emphasis } from '../components/Emphasis'
import { EmptyState } from '../components/States'
import { ProjectCard } from '../components/ProjectCard'
import { Reveal } from '../components/Reveal'
import { SectionHeading } from '../components/SectionHeading'
import { usePageMeta } from '../lib/hooks'
import { SOCIAL_ICONS, TECH_GROUP_ICONS } from '../lib/icons'
import { usePortfolio } from '../lib/portfolio'

/** Page d'accueil : hero, à propos, projets à la une, technologies, parcours et appel à collaboration. */
export function HomePage() {
  const { data } = usePortfolio()
  const { profile, skills, timeline, socials, projects } = data

  usePageMeta(profile.seoTitle || `${profile.alias} — ${profile.role}`, profile.seoDescription || profile.tagline)

  const featured = projects.filter((project) => project.featured)
  const selection = (featured.length > 0 ? featured : projects).slice(0, 4)
  const portrait = profile.heroPortrait || '/images/portrait-placeholder.svg'

  return (
    <>
      <section className="hero" aria-labelledby="hero-title">
        <div className="hero-bg" aria-hidden="true" />
        <div className="container hero-grid">
          <div className="hero-content">
            {profile.heroNote && (
              <p className="hero-badge">
                <span className="pulse-dot" aria-hidden="true" />
                {profile.heroNote}
              </p>
            )}
            <p className="hero-eyebrow">
              {profile.role} <span aria-hidden="true">·</span> {profile.alias}
            </p>
            <h1 id="hero-title" className="hero-title">
              <Emphasis text={profile.heroTitle} />
            </h1>
            <p className="hero-tagline">{profile.tagline}</p>

            <div className="hero-actions">
              <Link to="/projets" className="btn btn-primary btn-lg">
                {profile.heroPrimaryLabel}
                <ArrowRight size={18} aria-hidden="true" />
              </Link>
              <Link to="/contact" className="btn btn-outline btn-lg">
                {profile.heroSecondaryLabel}
                <ArrowUpRight size={18} aria-hidden="true" />
              </Link>
            </div>

            {socials.items.length > 0 && (
              <div className="hero-socials">
                <span>Me retrouver</span>
                <ul>
                  {socials.items.map((social) => {
                    const Icon = SOCIAL_ICONS[social.icon] ?? SOCIAL_ICONS.globe
                    return (
                      <li key={social.id}>
                        <a
                          href={social.url}
                          className="icon-link"
                          aria-label={social.label}
                          title={social.label}
                          {...(/^https?:\/\//i.test(social.url) ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
                        >
                          <Icon size={17} aria-hidden="true" />
                        </a>
                      </li>
                    )
                  })}
                </ul>
              </div>
            )}
          </div>

          <div className="hero-visual">
            <span className="hero-stamp" aria-hidden="true">
              <Sparkles size={16} />
              AFRO DEV
            </span>
            <div className="hero-portrait-frame">
              <img src={portrait} alt={profile.heroPortraitAlt || `Portrait de ${profile.fullName}`} width={900} height={1125} />
            </div>
            <div className="hero-card-id">
              <span className="hero-card-mark" aria-hidden="true">
                AD
              </span>
              <span className="hero-card-text">
                <strong>{profile.fullName}</strong>
                <span>{profile.role}</span>
              </span>
            </div>
          </div>
        </div>

        {profile.aboutFocus.length > 0 && (
          <div className="hero-focus">
            <div className="container hero-focus-inner">
              <span className="focus-strip-label">Domaines d’intervention</span>
              <ul>
                {profile.aboutFocus.map((focus) => (
                  <li key={focus}>
                    <Check size={16} aria-hidden="true" />
                    {focus}
                  </li>
                ))}
              </ul>
            </div>
          </div>
        )}
      </section>

      <section className="section about" id="a-propos" aria-labelledby="about-title">
        <div className="container">
          <div className="about-grid">
            <Reveal className="about-intro">
              <SectionHeading kicker={profile.aboutKicker || undefined} title={profile.aboutTitle} id="about-title" />
              <p className="about-lead">{profile.aboutLead}</p>
              {profile.aboutFocus.length > 0 && (
                <ul className="focus-tags" aria-label="Domaines d’intervention">
                  {profile.aboutFocus.map((focus) => (
                    <li key={focus}>{focus}</li>
                  ))}
                </ul>
              )}
            </Reveal>
            {profile.aboutParagraphs.length > 0 && (
              <Reveal className="about-body" delay={120}>
                {profile.aboutParagraphs.map((paragraph, index) => (
                  <p key={index}>{paragraph}</p>
                ))}
              </Reveal>
            )}
          </div>

          {profile.aboutPillars.length > 0 && (
            <div className="pillars">
              {profile.aboutPillars.map((pillar, index) => (
                <Reveal key={pillar.id} className="pillar" delay={index * 90}>
                  <span className="pillar-number">{String(index + 1).padStart(2, '0')}</span>
                  <h3>{pillar.title}</h3>
                  <p>{pillar.text}</p>
                </Reveal>
              ))}
            </div>
          )}
        </div>
      </section>

      <section className="section section--tint projects-section" id="projets" aria-labelledby="projects-title">
        <div className="container">
          <SectionHeading
            align="center"
            kicker={profile.projectsKicker || undefined}
            title={profile.projectsTitle}
            subtitle={profile.projectsSubtitle || undefined}
            id="projects-title"
          />

          {projects.length === 0 ? (
            <EmptyState
              icon={Sparkles}
              title="Les projets arrivent bientôt"
              text="Cette section présentera prochainement une sélection de réalisations."
            />
          ) : (
            <div className="projects-grid projects-grid--featured">
              {selection.map((project, index) => (
                <ProjectCard key={project.id} project={project} delay={index * 80} />
              ))}
            </div>
          )}

          {projects.length > 0 && (
            <div className="section-cta">
              <Link to="/projets" className="btn btn-primary btn-lg">
                Voir tous mes projets
                <ArrowRight size={18} aria-hidden="true" />
              </Link>
            </div>
          )}
        </div>
      </section>

      <section className="section section--dark tech-section" id="technologies" aria-labelledby="tech-title">
        <div className="container">
          <SectionHeading
            align="center"
            tone="dark"
            kicker={profile.techKicker || undefined}
            title={profile.techTitle}
            subtitle={profile.techSubtitle || undefined}
            id="tech-title"
          />

          <div className="tech-grid">
            {skills.groups.map((group, index) => {
              const Icon = TECH_GROUP_ICONS[group.icon] ?? TECH_GROUP_ICONS.layers
              return (
                <Reveal key={group.id} className="tech-card" delay={index * 80}>
                  <div className="tech-card-head">
                    <span className="tech-icon" aria-hidden="true">
                      <Icon size={22} />
                    </span>
                    <div>
                      <h3>{group.title}</h3>
                      {group.description && <p>{group.description}</p>}
                    </div>
                  </div>
                  {group.items.length > 0 && (
                    <ul className="tech-items" aria-label={`Technologies — ${group.title}`}>
                      {group.items.map((item) => (
                        <li key={item.id}>
                          <span>{item.name}</span>
                          {item.note && <small>{item.note}</small>}
                        </li>
                      ))}
                    </ul>
                  )}
                </Reveal>
              )
            })}
          </div>
        </div>
      </section>

      <section className="section timeline-section" id="parcours" aria-labelledby="timeline-title">
        <div className="container">
          <div className="timeline-layout">
            <div className="timeline-intro">
              <Reveal>
                <SectionHeading
                  kicker={profile.timelineKicker || undefined}
                  title={profile.timelineTitle}
                  subtitle={profile.timelineSubtitle || undefined}
                  id="timeline-title"
                />
              </Reveal>
            </div>

            {timeline.items.length > 0 ? (
              <ol className="timeline">
                {timeline.items.map((item, index) => (
                  <li key={item.id} className="timeline-item">
                    <Reveal className="timeline-card" delay={index * 80}>
                      <div className="timeline-meta">
                        <span className="timeline-period">{item.period}</span>
                        {item.tag && <span className="timeline-tag">{item.tag}</span>}
                      </div>
                      <h3>{item.title}</h3>
                      {item.organization && <p className="timeline-org">{item.organization}</p>}
                      {item.description && <p className="timeline-desc">{item.description}</p>}
                    </Reveal>
                  </li>
                ))}
              </ol>
            ) : (
              <EmptyState title="Parcours à venir" text="Les étapes du parcours seront ajoutées prochainement." />
            )}
          </div>
        </div>
      </section>

      <section className="section cta-section" aria-labelledby="cta-title">
        <div className="container">
          <Reveal className="cta-panel">
            <div className="cta-panel-decor" aria-hidden="true">
              <span />
              <span />
              <span />
            </div>
            <div className="cta-panel-content">
              {profile.ctaKicker && <p className="kicker kicker--light">{profile.ctaKicker}</p>}
              <h2 id="cta-title">
                <Emphasis text={profile.ctaTitle} />
              </h2>
              {profile.ctaText && <p className="cta-text">{profile.ctaText}</p>}

              {profile.ctaBenefits.length > 0 && (
                <ul className="cta-benefits">
                  {profile.ctaBenefits.map((benefit) => (
                    <li key={benefit}>
                      <Check size={18} aria-hidden="true" />
                      <span>{benefit}</span>
                    </li>
                  ))}
                </ul>
              )}

              <div className="cta-actions">
                <Link to="/contact?type=devis" className="btn btn-light btn-lg">
                  {profile.ctaButtonLabel}
                  <ArrowRight size={18} aria-hidden="true" />
                </Link>
                {profile.email && (
                  <a href={`mailto:${profile.email}`} className="cta-mail">
                    <Mail size={16} aria-hidden="true" />
                    {profile.email}
                  </a>
                )}
              </div>
            </div>
          </Reveal>
        </div>
      </section>
    </>
  )
}
