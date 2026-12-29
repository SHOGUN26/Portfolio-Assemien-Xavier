import { ArrowRight, FolderKanban, Inbox, MailOpen, Plus, Sparkles } from 'lucide-react'
import { Link } from 'react-router-dom'
import { MESSAGE_STATUSES } from '../../shared/constants.ts'
import type { Message } from '../../shared/schemas.ts'
import { MessageStatusBadge } from '../components/StatusBadge'
import { ErrorBlock, LoadingBlock } from '../components/States'
import { useRealtime } from '../lib/adminRealtime'
import { api } from '../lib/api'
import { formatDate } from '../lib/format'
import { useApi, usePageMeta } from '../lib/hooks'

type Overview = {
  projectsCount: number
  featuredCount: number
  messagesCount: number
  newMessagesCount: number
  unreadCount: number
  statusCounts: Record<string, number>
  categories: { category: string; count: number }[]
  recentMessages: Message[]
}

function BarList({ rows, empty }: { rows: { label: string; count: number }[]; empty: string }) {
  const max = Math.max(1, ...rows.map((row) => row.count))
  const visible = rows.filter((row) => row.count > 0)
  if (visible.length === 0) return <p className="dash-empty">{empty}</p>
  return (
    <ul className="bar-list">
      {visible.map((row) => (
        <li key={row.label}>
          <div className="bar-list-head">
            <span>{row.label}</span>
            <strong>{row.count}</strong>
          </div>
          <div className="bar-track" aria-hidden="true">
            <span style={{ width: `${Math.round((row.count / max) * 100)}%` }} />
          </div>
        </li>
      ))}
    </ul>
  )
}

/** Tableau de bord administrateur : compteurs clés, dernières demandes et répartitions. */
export function DashboardPage() {
  usePageMeta('Tableau de bord — Administration AFRO DEV')
  const { rev } = useRealtime()
  // `rev` change à chaque événement temps réel : les statistiques sont relues depuis la base.
  const { data, loading, error, reload } = useApi((signal) => api<Overview>('/api/admin/overview', { signal }), [rev])

  return (
    <div className="admin-page">
      <header className="admin-page-head">
        <div>
          <h1>Tableau de bord</h1>
          <p>Vue d’ensemble du portfolio, des projets publiés et des demandes reçues.</p>
        </div>
        <Link to="/admin/projets/nouveau" className="btn btn-primary">
          <Plus size={17} aria-hidden="true" />
          Nouveau projet
        </Link>
      </header>

      {loading && !data ? (
        <LoadingBlock label="Chargement des statistiques…" />
      ) : error && !data ? (
        <ErrorBlock message={error} onRetry={reload} />
      ) : data ? (
        <>
          <div className="stat-grid">
            <article className="stat-card">
              <span className="stat-icon" aria-hidden="true">
                <FolderKanban size={20} />
              </span>
              <div>
                <p className="stat-label">Projets</p>
                <p className="stat-value">{data.projectsCount}</p>
                <p className="stat-hint">{data.featuredCount} mis en avant sur l’accueil</p>
              </div>
            </article>
            <article className="stat-card">
              <span className="stat-icon stat-icon--sage" aria-hidden="true">
                <Inbox size={20} />
              </span>
              <div>
                <p className="stat-label">Demandes reçues</p>
                <p className="stat-value">{data.messagesCount}</p>
                <p className="stat-hint">Depuis la mise en ligne du formulaire</p>
              </div>
            </article>
            <article className="stat-card">
              <span className="stat-icon stat-icon--terra" aria-hidden="true">
                <MailOpen size={20} />
              </span>
              <div>
                <p className="stat-label">Non lues</p>
                <p className="stat-value">{data.unreadCount}</p>
                <p className="stat-hint">À ouvrir dans la messagerie</p>
              </div>
            </article>
            <article className="stat-card">
              <span className="stat-icon stat-icon--terra" aria-hidden="true">
                <Sparkles size={20} />
              </span>
              <div>
                <p className="stat-label">Nouvelles demandes</p>
                <p className="stat-value">{data.newMessagesCount}</p>
                <p className="stat-hint">Statut « Nouveau »</p>
              </div>
            </article>
          </div>

          <div className="dash-grid">
            <section className="admin-card dash-recent" aria-labelledby="dash-recent-title">
              <div className="admin-card-head">
                <h2 id="dash-recent-title">Dernières demandes</h2>
                <Link to="/admin/messages" className="text-link">
                  Toute la messagerie <ArrowRight size={14} aria-hidden="true" />
                </Link>
              </div>

              {data.recentMessages.length === 0 ? (
                <p className="dash-empty">Aucune demande reçue pour le moment. Les messages envoyés depuis la page Contact apparaîtront ici.</p>
              ) : (
                <ul className="recent-list">
                  {data.recentMessages.map((message) => (
                    <li key={message.id}>
                      <Link to={`/admin/messages?id=${message.id}`} className={`recent-item ${!message.isRead ? 'is-unread' : ''}`}>
                        <span className="unread-dot" aria-hidden="true" />
                        <span className="recent-main">
                          <span className="recent-top">
                            <strong>{message.fullName}</strong>
                            <time dateTime={message.createdAt}>{formatDate(message.createdAt)}</time>
                          </span>
                          <span className="recent-subject">{message.subject}</span>
                        </span>
                        <MessageStatusBadge status={message.status} />
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </section>

            <div className="dash-side">
              <section className="admin-card" aria-labelledby="dash-status-title">
                <div className="admin-card-head">
                  <h2 id="dash-status-title">Demandes par statut</h2>
                </div>
                <BarList
                  rows={MESSAGE_STATUSES.map((status) => ({
                    label: status.label,
                    count: data.statusCounts[status.value] ?? 0,
                  }))}
                  empty="Aucune demande enregistrée."
                />
              </section>

              <section className="admin-card" aria-labelledby="dash-cat-title">
                <div className="admin-card-head">
                  <h2 id="dash-cat-title">Projets par catégorie</h2>
                </div>
                <BarList rows={data.categories.map((item) => ({ label: item.category, count: item.count }))} empty="Aucun projet." />
              </section>
            </div>
          </div>
        </>
      ) : null}
    </div>
  )
}
