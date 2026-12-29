import { ArrowLeft, Inbox, Mail, MailOpen, Reply, Search, Trash2 } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { MESSAGE_STATUSES, REQUEST_TYPES, labelOf } from '../../shared/constants.ts'
import type { Message, MessagePatch } from '../../shared/schemas.ts'
import { Alert } from '../components/Alert'
import { ConfirmDialog } from '../components/ConfirmDialog'
import { ErrorBlock, LoadingBlock } from '../components/States'
import { MessageStatusBadge } from '../components/StatusBadge'
import { useRealtime } from '../lib/adminRealtime'
import { api } from '../lib/api'
import { errorMessage, formatDate, formatDateTime } from '../lib/format'
import { useApi, usePageMeta } from '../lib/hooks'

function initials(name: string): string {
  const words = name.trim().split(/\s+/).filter(Boolean)
  return (words.slice(0, 2).map((word) => word[0]?.toUpperCase() ?? '').join('') || '?').slice(0, 2)
}

/** Boîte de réception : liste filtrable, lecture du détail, statut, lu/non lu et suppression. */
export function AdminMessagesPage() {
  usePageMeta('Messages — Administration AFRO DEV')

  const [params, setParams] = useSearchParams()
  const selectedId = Number(params.get('id')) || null
  const { event, epoch } = useRealtime()

  // `epoch` change à chaque (re)connexion SSE : la liste est relue depuis la base pour récupérer les événements manqués.
  const { data, loading, error, reload, setData } = useApi(
    (signal) => api<{ messages: Message[] }>('/api/admin/messages', { signal }),
    [epoch],
  )

  const [statusFilter, setStatusFilter] = useState('tous')
  const [readFilter, setReadFilter] = useState('tous')
  const [query, setQuery] = useState('')
  const [busy, setBusy] = useState(false)
  const [actionError, setActionError] = useState<string | null>(null)
  const [toDelete, setToDelete] = useState<Message | null>(null)

  const messages = useMemo(() => data?.messages ?? [], [data])
  const unreadCount = messages.filter((message) => !message.isRead).length

  const filtered = useMemo(() => {
    const needle = query.trim().toLowerCase()
    return messages.filter((message) => {
      if (statusFilter !== 'tous' && message.status !== statusFilter) return false
      if (readFilter === 'unread' && message.isRead) return false
      if (readFilter === 'read' && !message.isRead) return false
      if (!needle) return true
      return [message.fullName, message.email, message.subject, message.message].some((value) =>
        value.toLowerCase().includes(needle),
      )
    })
  }, [messages, statusFilter, readFilter, query])

  const selected = selectedId !== null ? messages.find((message) => message.id === selectedId) ?? null : null

  // Applique les événements temps réel en place, sans doublon (id) ni rechargement.
  useEffect(() => {
    if (!event) return
    const payload = event.data
    if (payload.type === 'message.created') {
      setData((previous) => {
        if (!previous || previous.messages.some((message) => message.id === payload.message.id)) return previous
        const next = [payload.message, ...previous.messages]
        next.sort((a, b) => (a.createdAt === b.createdAt ? b.id - a.id : a.createdAt < b.createdAt ? 1 : -1))
        return { messages: next }
      })
    } else if (payload.type === 'message.updated') {
      setData((previous) =>
        previous
          ? { messages: previous.messages.map((message) => (message.id === payload.message.id ? payload.message : message)) }
          : previous,
      )
    } else if (payload.type === 'message.deleted') {
      setData((previous) => (previous ? { messages: previous.messages.filter((message) => message.id !== payload.id) } : previous))
    }
  }, [event, setData])

  function selectMessage(id: number | null) {
    const next = new URLSearchParams(params)
    if (id === null) next.delete('id')
    else next.set('id', String(id))
    setParams(next, { replace: true })
  }

  async function patchMessage(id: number, patch: MessagePatch): Promise<boolean> {
    setActionError(null)
    setBusy(true)
    try {
      const result = await api<{ message: Message }>(`/api/admin/messages/${id}`, { method: 'PATCH', body: patch })
      setData((previous) =>
        previous
          ? { messages: previous.messages.map((message) => (message.id === id ? result.message : message)) }
          : previous,
      )
      return true
    } catch (caught) {
      setActionError(errorMessage(caught))
      return false
    } finally {
      setBusy(false)
    }
  }

  function openMessage(message: Message) {
    setActionError(null)
    selectMessage(message.id)
    // Ouvrir une demande non lue la marque automatiquement comme lue.
    if (!message.isRead) void patchMessage(message.id, { isRead: true })
  }

  async function confirmDelete() {
    if (!toDelete || busy) return
    const id = toDelete.id
    setActionError(null)
    setBusy(true)
    try {
      await api(`/api/admin/messages/${id}`, { method: 'DELETE' })
      setData((previous) => (previous ? { messages: previous.messages.filter((message) => message.id !== id) } : previous))
      setToDelete(null)
      if (selectedId === id) selectMessage(null)
    } catch (caught) {
      setActionError(errorMessage(caught))
      setToDelete(null)
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="admin-page">
      <header className="admin-page-head">
        <div>
          <h1>Messagerie</h1>
          <p>
            {messages.length} demande{messages.length > 1 ? 's' : ''} reçue{messages.length > 1 ? 's' : ''} · {unreadCount} non lue
            {unreadCount > 1 ? 's' : ''}. Les demandes envoyées depuis la page Contact arrivent ici.
          </p>
        </div>
      </header>

      {actionError && <Alert tone="error">{actionError}</Alert>}

      {loading && !data ? (
        <LoadingBlock label="Chargement des demandes…" />
      ) : error && !data ? (
        <ErrorBlock message={error} onRetry={reload} />
      ) : (
        <div className={`messages-layout ${selected ? 'has-selection' : ''}`}>
          <section className="admin-card messages-list" aria-label="Liste des demandes">
            <div className="messages-filters">
              <div className="search-field">
                <Search size={16} aria-hidden="true" />
                <input
                  type="search"
                  className="input"
                  placeholder="Rechercher (nom, e-mail, sujet…)"
                  aria-label="Rechercher dans les demandes"
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                />
              </div>
              <div className="messages-filter-row">
                <select
                  className="select"
                  aria-label="Filtrer par statut"
                  value={statusFilter}
                  onChange={(event) => setStatusFilter(event.target.value)}
                >
                  <option value="tous">Tous les statuts</option>
                  {MESSAGE_STATUSES.map((status) => (
                    <option key={status.value} value={status.value}>
                      {status.label}
                    </option>
                  ))}
                </select>
                <select
                  className="select"
                  aria-label="Filtrer par état de lecture"
                  value={readFilter}
                  onChange={(event) => setReadFilter(event.target.value)}
                >
                  <option value="tous">Toutes</option>
                  <option value="unread">Non lues</option>
                  <option value="read">Lues</option>
                </select>
              </div>
            </div>

            {messages.length === 0 ? (
              <div className="messages-empty">
                <span className="state-icon" aria-hidden="true">
                  <Inbox size={26} />
                </span>
                <p>
                  <strong>Aucune demande pour le moment.</strong>
                </p>
                <span>Les messages envoyés depuis le formulaire de contact apparaîtront ici.</span>
              </div>
            ) : filtered.length === 0 ? (
              <div className="messages-empty">
                <span className="state-icon" aria-hidden="true">
                  <Search size={24} />
                </span>
                <p>
                  <strong>Aucune demande ne correspond à ces critères.</strong>
                </p>
                <span>Modifiez la recherche ou les filtres pour voir plus de demandes.</span>
              </div>
            ) : (
              <ul className="message-items">
                {filtered.map((message) => (
                  <li key={message.id}>
                    <button
                      type="button"
                      className={`message-item ${message.id === selectedId ? 'is-active' : ''} ${!message.isRead ? 'is-unread' : ''}`}
                      onClick={() => openMessage(message)}
                      aria-current={message.id === selectedId ? 'true' : undefined}
                    >
                      <span className="unread-dot" aria-hidden="true" />
                      <span className="message-item-main">
                        <span className="message-item-top">
                          <strong>{message.fullName}</strong>
                          <time dateTime={message.createdAt}>{formatDate(message.createdAt)}</time>
                        </span>
                        <span className="message-item-subject">{message.subject}</span>
                        <span className="message-item-meta">
                          <span className="message-item-type">{labelOf(REQUEST_TYPES, message.requestType)}</span>
                          <MessageStatusBadge status={message.status} />
                        </span>
                      </span>
                      {!message.isRead && <span className="visually-hidden">Non lue</span>}
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </section>

          <section className="admin-card messages-detail" aria-label="Détail de la demande">
            {selected ? (
              <article className="message-view">
                <button type="button" className="message-back" onClick={() => selectMessage(null)}>
                  <ArrowLeft size={16} aria-hidden="true" />
                  Retour aux demandes
                </button>

                <header className="message-view-head">
                  <div className="message-view-tags">
                    <span className="badge badge-category">{labelOf(REQUEST_TYPES, selected.requestType)}</span>
                    <MessageStatusBadge status={selected.status} />
                  </div>
                  <h2>{selected.subject}</h2>
                  <div className="message-sender">
                    <span className="sender-avatar" aria-hidden="true">
                      {initials(selected.fullName)}
                    </span>
                    <div className="sender-text">
                      <strong>{selected.fullName}</strong>
                      <a href={`mailto:${selected.email}`}>{selected.email}</a>
                    </div>
                    <time dateTime={selected.createdAt}>{formatDateTime(selected.createdAt)}</time>
                  </div>
                </header>

                {(selected.budget || selected.deadline) && (
                  <dl className="message-extra">
                    {selected.budget && (
                      <div>
                        <dt>Budget indicatif</dt>
                        <dd>{selected.budget}</dd>
                      </div>
                    )}
                    {selected.deadline && (
                      <div>
                        <dt>Délai souhaité</dt>
                        <dd>{selected.deadline}</dd>
                      </div>
                    )}
                  </dl>
                )}

                <div className="message-body">{selected.message}</div>

                <footer className="message-actions">
                  <a
                    className="btn btn-primary"
                    href={`mailto:${selected.email}?subject=${encodeURIComponent(`Re: ${selected.subject}`)}`}
                  >
                    <Reply size={16} aria-hidden="true" />
                    Répondre par e-mail
                  </a>

                  <label className="message-status-select">
                    <span>Statut</span>
                    <select
                      className="select"
                      value={selected.status}
                      disabled={busy}
                      onChange={(event) => void patchMessage(selected.id, { status: event.target.value as MessagePatch['status'] })}
                    >
                      {MESSAGE_STATUSES.map((status) => (
                        <option key={status.value} value={status.value}>
                          {status.label}
                        </option>
                      ))}
                    </select>
                  </label>

                  <button
                    type="button"
                    className="btn btn-outline"
                    disabled={busy}
                    onClick={() => void patchMessage(selected.id, { isRead: !selected.isRead })}
                  >
                    {selected.isRead ? <Mail size={16} aria-hidden="true" /> : <MailOpen size={16} aria-hidden="true" />}
                    {selected.isRead ? 'Marquer non lue' : 'Marquer comme lue'}
                  </button>

                  <button
                    type="button"
                    className="btn btn-ghost btn-danger-text"
                    disabled={busy}
                    onClick={() => setToDelete(selected)}
                  >
                    <Trash2 size={16} aria-hidden="true" />
                    Supprimer
                  </button>
                </footer>
              </article>
            ) : (
              <div className="messages-placeholder">
                <span className="messages-placeholder-icon" aria-hidden="true">
                  <MailOpen size={26} />
                </span>
                <h2>Votre boîte de réception</h2>
                <p>Sélectionnez une demande dans la liste pour la lire, changer son statut ou y répondre.</p>
              </div>
            )}
          </section>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(toDelete)}
        danger
        title="Supprimer cette demande ?"
        description={
          toDelete ? `La demande de ${toDelete.fullName} (« ${toDelete.subject} ») sera définitivement supprimée.` : ''
        }
        confirmLabel="Supprimer la demande"
        busy={busy}
        onConfirm={() => void confirmDelete()}
        onCancel={() => setToDelete(null)}
      />
    </div>
  )
}
