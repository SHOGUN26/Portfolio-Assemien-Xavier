import { MESSAGE_STATUSES, PROJECT_STATUSES, labelOf } from '../../shared/constants.ts'

/** Badge de statut d'un projet (En développement / Terminé / Prototype). */
export function StatusBadge({ status }: { status: string }) {
  return (
    <span className={`badge badge-status badge-status--${status}`}>
      <span className="badge-dot" aria-hidden="true" />
      {labelOf(PROJECT_STATUSES, status)}
    </span>
  )
}

/** Badge de statut d'une demande de contact (Nouveau / En cours / Traité / Archivé). */
export function MessageStatusBadge({ status }: { status: string }) {
  return <span className={`badge badge-msg badge-msg--${status}`}>{labelOf(MESSAGE_STATUSES, status)}</span>
}
