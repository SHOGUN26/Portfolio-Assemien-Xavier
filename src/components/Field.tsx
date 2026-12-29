import type { ReactNode } from 'react'

type FieldProps = {
  label: string
  htmlFor?: string
  error?: string | null
  hint?: string
  optional?: boolean
  className?: string
  children: ReactNode
}

/** Enveloppe accessible d'un champ de formulaire : libellé, indice et message d'erreur. */
export function Field({ label, htmlFor, error, hint, optional = false, className = '', children }: FieldProps) {
  const LabelTag = htmlFor ? 'label' : 'span'
  return (
    <div className={`field ${error ? 'has-error' : ''} ${className}`.trim()}>
      <LabelTag className="field-label" {...(htmlFor ? { htmlFor } : {})}>
        {label}
        {optional && <span className="field-optional">Facultatif</span>}
      </LabelTag>
      {children}
      {hint && !error && <p className="field-hint">{hint}</p>}
      {error && (
        <p className="field-error" id={htmlFor ? `${htmlFor}-error` : undefined} role="alert">
          {error}
        </p>
      )}
    </div>
  )
}

/** Renvoie la première erreur trouvée parmi plusieurs clés (ex. « features », « features.0 »). */
export function errorOf(fields: Record<string, string>, ...keys: string[]): string | undefined {
  for (const key of keys) {
    if (fields[key]) return fields[key]
  }
  return undefined
}
