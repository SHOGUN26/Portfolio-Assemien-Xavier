import { Emphasis } from './Emphasis'

export function SectionHeading({
  kicker,
  title,
  subtitle,
  align = 'left',
  tone = 'light',
  id,
}: {
  kicker?: string
  title: string
  subtitle?: string
  align?: 'left' | 'center'
  tone?: 'light' | 'dark'
  id?: string
}) {
  return (
    <div className={`section-heading section-heading--${align} section-heading--${tone}`}>
      {kicker && <p className="kicker">{kicker}</p>}
      <h2 id={id}>
        <Emphasis text={title} />
      </h2>
      {subtitle && <p className="section-subtitle">{subtitle}</p>}
    </div>
  )
}
